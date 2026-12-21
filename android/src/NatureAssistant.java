package es.brizna.campo;

import android.app.Activity;
import android.content.SharedPreferences;
import java.io.*;
import java.util.concurrent.*;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONObject;

/** Android beta. The WebView never receives the shared credential. */
final class NatureAssistant {
    private final Activity host;
    private final Field bridge;
    private final SharedPreferences preferences;
    private final ExecutorService queue=Executors.newSingleThreadExecutor();
    private final ConcurrentHashMap<Integer,HttpsURLConnection> calls=new ConcurrentHashMap<>();
    private volatile boolean closed;
    NatureAssistant(Activity a,Field b){
        host=a;bridge=b;
        preferences=a.getSharedPreferences("vera-options",Activity.MODE_PRIVATE);
        // Retire the separate user-supplied key from 0.6.3 on upgrade.
        SharedPreferences old=a.getSharedPreferences("vera-private",Activity.MODE_PRIVATE);
        if(old.contains("sealed"))queue.execute(()->{
            old.edit().clear().apply();
            try{
                java.security.KeyStore store=java.security.KeyStore.getInstance("AndroidKeyStore");
                store.load(null);
                store.deleteEntry("brizna.vera.personal.v1");
            }catch(Exception ignored){}
        });
    }
    boolean available(){return RouterKey.resource(host)!=0;}
    boolean needsChoice(){return available() && !preferences.contains("enabled");}
    boolean active(){return available() && !closed && preferences.getBoolean("enabled",false);}
    void setEnabled(boolean enabled){
        preferences.edit().putBoolean("enabled",enabled).apply();
        if(!enabled)for(int token:calls.keySet())cancel(token);
        bridge.refreshVera();
    }
    void cancel(int token){
        HttpsURLConnection c=calls.remove(token);
        if(c!=null)c.disconnect();
    }
    void ask(int token,String task,String json,String jpeg){
        if(!active()||!"chat".equals(task)||!jpeg.isEmpty()||json.length()>820000||!calls.isEmpty()){
            bridge.send(token,"unavailable","");return;
        }
        try{
            HttpsURLConnection c=(HttpsURLConnection)new URL("https://openrouter.ai/api/v1/chat/completions").openConnection();
            c.setInstanceFollowRedirects(false);
            c.setUseCaches(false);
            c.setRequestMethod("POST");c.setDoOutput(true);
            c.setConnectTimeout(6000);c.setReadTimeout(30000);
            c.setRequestProperty("Content-Type","application/json");
            calls.put(token,c);
            queue.execute(()->{
                String status="unavailable",answer="";
                try{
                    if(calls.get(token)!=c||!active())return;
                    String key=RouterKey.read(host);
                    byte[] body=RouterChat.body(json).getBytes(StandardCharsets.UTF_8);
                    if(calls.get(token)!=c||!active())return;
                    c.setRequestProperty("Authorization","Bearer "+key);
                    c.setFixedLengthStreamingMode(body.length);
                    try(OutputStream stream=c.getOutputStream()){stream.write(body);}
                    int code=c.getResponseCode();
                    if(code==200){
                        ByteArrayOutputStream data=new ByteArrayOutputStream();
                        try(InputStream in=c.getInputStream()){
                            byte[] buf=new byte[2048];int n;
                            while((n=in.read(buf))!=-1){if(data.size()+n>98304)throw new IOException();data.write(buf,0,n);}
                        }
                        JSONObject result=new JSONObject(data.toString("UTF-8"));
                        String text=RouterChat.answer(result,key);
                        if(!text.isEmpty()&&text.length()<=65536){answer=text;status="ok";}
                    }else if(code==429)status="quota";
                    else if(code==401)status="key";
                    else if(code==402)status="credit";
                    else if(code==403||code==404)status="route";
                    else if(code==504)status="timeout";
                }catch(java.net.SocketTimeoutException e){status="timeout";}
                catch(Exception ignored){}
                finally{
                    if(calls.remove(token,c)&&!closed)bridge.send(token,status,answer);
                    c.disconnect();
                }
            });
        }catch(Exception e){cancel(token);bridge.send(token,"unavailable","");}
    }
    void close(){closed=true;for(int token:calls.keySet())cancel(token);queue.shutdownNow();}
}
