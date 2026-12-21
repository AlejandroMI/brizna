package es.brizna.campo;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Bitmap;
import android.net.Uri;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.util.Base64;
import java.io.*;
import java.util.*;
import java.util.concurrent.*;
import java.nio.*;
import java.net.*;
import java.security.*;
import org.tensorflow.lite.Interpreter;
import org.json.*;

final class Field {
    private final Activity activity;
    private final WebView ui;
    private final Map<String,Interpreter> experts = new HashMap<>();
    private final Map<String,ByteBuffer> buffers = new HashMap<>();
    private final NatureAssistant assistant;
    final Packs packs;
    Field(Activity a,WebView w){
        activity=a;ui=w;readTitles();
        assistant=new NatureAssistant(a,this);
        packs=new Packs(a,this,false);
        ui.addJavascriptInterface(packs,"Packs");
    }

    // Only the shipped models can be selected. Invocations share the classifier worker.
    String identify(Bitmap bmp){
        JSONObject result=new JSONObject();
        for(String name:new String[]{"herps","birds","insects","plants","mammals"}){
            try{
                Interpreter engine=experts.get(name);
                if(engine==null){
                    ByteBuffer data=ModelAssets.open(activity.getAssets(),name+".tflite");
                    engine=new Interpreter(data,new Interpreter.Options().setNumThreads(3));
                    buffers.put(name,data);
                    experts.put(name,engine);
                }
                int size=engine.getInputTensor(0).shape()[1], side=bmp.getWidth(), pad=side/16;
                Bitmap crop=Bitmap.createBitmap(bmp,pad,pad,side-2*pad,side-2*pad);
                Bitmap scaled=Bitmap.createScaledBitmap(crop,size,size,true);
                if(crop!=scaled && crop!=bmp)crop.recycle();
                int[] rgb=new int[size*size];
                scaled.getPixels(rgb,0,size,0,0,size,size);
                if(scaled!=bmp)scaled.recycle();
                ByteBuffer input=ByteBuffer.allocateDirect(rgb.length*3);
                for(int p:rgb)input.put((byte)(p>>16)).put((byte)(p>>8)).put((byte)p);
                input.rewind();
                byte[][] out=new byte[1][engine.getOutputTensor(0).shape()[1]];
                engine.run(input,out);
                JSONObject top=new JSONObject();
                for(int j=0;j<out[0].length;j++)if((out[0][j]&255)>2)top.put(""+(j+1),out[0][j]&255);
                result.put(name,top);
            }catch(Exception e){android.util.Log.w("Brizna",name,e);}
        }
        return result.toString();
    }

    void refreshVera(){
        activity.runOnUiThread(()->{
            if(!activity.isDestroyed())ui.evaluateJavascript("window.veraChanged?.()",null);
        });
    }
    void send(int token,String status,String text){
        String js="window.fieldReply("+token+","+JSONObject.quote(status)+","+JSONObject.quote(text)+")";
        activity.runOnUiThread(()->{if(!activity.isDestroyed())ui.evaluateJavascript(js,null);});
    }
    // Keep article requests separate from model downloads. Only bundled, curated
    // Wikipedia titles are eligible. No question, photo or observation leaves the device.
    private final ExecutorService articles=Executors.newSingleThreadExecutor();
    private final Map<String,String> titles=new HashMap<>();
    private void readTitles() {
        try(BufferedReader br=new BufferedReader(new InputStreamReader(activity.getAssets().open("articles.txt"),"UTF-8"))){
            String line;
            while((line=br.readLine())!=null){
                int split=line.indexOf(' ');
                if(split>0)titles.put(line.substring(0,split),line.substring(split+1));
            }
        }catch(IOException e){android.util.Log.w("Brizna","Article index",e);}
    }

    @JavascriptInterface public void article(int token,String key){
        String title=titles.get(key);
        if(title==null){send(token,"unknown","");return;}
        articles.execute(()->{
            HttpURLConnection connection=null;
            try{
                String endpoint="https://es.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&prop=extracts%7Cinfo&exintro=1&explaintext=1&exchars=2400&redirects=1&titles=";
                connection=(HttpURLConnection)new URL(endpoint+Uri.encode(title)).openConnection();
                connection.setConnectTimeout(6000);
                connection.setReadTimeout(8000);
                connection.setInstanceFollowRedirects(false);
                connection.setRequestProperty("User-Agent","Brizna/0.5 (Android; offline nature guide; es.brizna.campo)");
                if(connection.getResponseCode()!=200)throw new IOException();
                try(InputStream in=connection.getInputStream(); ByteArrayOutputStream data=new ByteArrayOutputStream()){
                    byte[] buf=new byte[4096]; int n;
                    while((n=in.read(buf))!=-1) {
                        if(data.size()+n>65536)throw new IOException();
                        data.write(buf,0,n);
                    }
                    JSONObject page=new JSONObject(data.toString("UTF-8")).getJSONObject("query").getJSONArray("pages").getJSONObject(0);
                    String text=page.getString("extract").trim();
                    if(text.isEmpty())throw new IOException();
                    send(token,"ok",new JSONObject().put("text",text).put("rev",page.getLong("lastrevid")).put("title",page.getString("title")).toString());
                }
            }catch(Exception e){send(token,"failed","");}
            finally{if(connection!=null)connection.disconnect();}
        });
    }

    @JavascriptInterface public boolean onlineAvailable(){return assistant.available();}
    private static boolean supported(String code){
        return "es".equals(code) || "en".equals(code);
    }

    // On Android 13+ the system picker owns the override, including a reset to automatic.
    @JavascriptInterface public String languageSetting(String legacy){
        android.content.SharedPreferences prefs=activity.getSharedPreferences("language",0);
        String old=prefs.getString("choice",supported(legacy)?legacy:"system");
        if(android.os.Build.VERSION.SDK_INT<33){
            if(!prefs.contains("choice"))prefs.edit().putString("choice",old).apply();
            return old;
        }
        android.app.LocaleManager manager=activity.getSystemService(android.app.LocaleManager.class);
        android.os.LocaleList locales=manager.getApplicationLocales();
        if(!prefs.getBoolean("migrated",false)){
            if(locales.isEmpty() && supported(old)){
                locales=android.os.LocaleList.forLanguageTags(old);
                manager.setApplicationLocales(locales);
            }
            prefs.edit().remove("choice").putBoolean("migrated",true).apply();
        }
        return locales.isEmpty()?"system":locales.get(0).getLanguage();
    }
    @JavascriptInterface public String deviceLanguage(){
        if(android.os.Build.VERSION.SDK_INT>=33)
            return activity.getSystemService(android.app.LocaleManager.class).getSystemLocales().get(0).getLanguage();
        return Locale.getDefault().getLanguage();
    }
    @JavascriptInterface public boolean changeLanguage(String code){
        if(!supported(code) && !"system".equals(code))return false;
        if(android.os.Build.VERSION.SDK_INT>=33){
            android.app.LocaleManager manager=activity.getSystemService(android.app.LocaleManager.class);
            manager.setApplicationLocales("system".equals(code)?android.os.LocaleList.getEmptyLocaleList():
                    android.os.LocaleList.forLanguageTags(code));
        }else{
            activity.getSharedPreferences("language",0).edit().putString("choice",code).apply();
        }
        // A system locale update may recreate the activity. Also refresh when the
        // effective locale stays the same, without relying on a page navigation.
        activity.runOnUiThread(()->{
            if(!activity.isDestroyed() && !activity.isFinishing())ui.reload();
        });
        return true;
    }
    @JavascriptInterface public boolean needsVeraChoice(){return assistant.needsChoice();}
    @JavascriptInterface public boolean onlineActive(){return assistant.active();}
    @JavascriptInterface public void setVeraOnline(boolean enabled){assistant.setEnabled(enabled);}
    @JavascriptInterface public void cancel(int token){assistant.cancel(token);}
    @JavascriptInterface public void ask(int token,String task,String prompt,String jpeg){assistant.ask(token,task,prompt,jpeg);}

    @JavascriptInterface public void source(String url){
        Uri u=Uri.parse(url);
        if(!"https".equals(u.getScheme())||!Arrays.asList("es.wikipedia.org","www.vertebradosibericos.org","seo.org","herbarivirtual.uib.es","www.arbolapp.es","journals.plos.org","elmedinaturaldelbages.cat","www.inaturalist.org","www.gbif.org","commons.wikimedia.org","creativecommons.org","content.ces.ncsu.edu","people.eecs.berkeley.edu","www.allaboutbirds.org","www.bristol.ac.uk","www.cats.org.uk","www.fisheries.noaa.gov","www.montereybayaquarium.org","www.nhm.ac.uk","www.nps.gov").contains(u.getEncodedAuthority())) return;
        activity.runOnUiThread(()->{try{activity.startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception e){
            String choice=languageSetting("");
            android.widget.Toast.makeText(activity,"en".equals("system".equals(choice)?deviceLanguage():choice)?"No browser available":"No hay navegador disponible",android.widget.Toast.LENGTH_SHORT).show();
        }});
    }
    File cached(String id){return packs.cached(id);}
    @JavascriptInterface public boolean present(String id){return packs.present(id);}
    @JavascriptInterface public void model(int token,String id){packs.figure(token,id);}
    void releaseExperts(){
        for(Interpreter t:experts.values())t.close();
        experts.clear();buffers.clear();
    }
    void close(){
        releaseExperts();
        articles.shutdownNow();packs.close();assistant.close();
    }
}
