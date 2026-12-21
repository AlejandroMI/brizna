package es.brizna.campo;

import android.app.Activity;
import android.app.ActivityManager;
import android.content.SharedPreferences;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.webkit.JavascriptInterface;
import java.io.*;
import java.util.*;
import java.net.*;
import java.security.*;
import java.util.concurrent.*;
import org.json.JSONObject;

/** Only resources in the signed APK index can be retrieved. No URL or path
 * can be supplied by a WebView. A complete file is published by atomic rename. */
final class Packs {
    private static final String VISION="vision";
    private static final String SIG_URL="https://huggingface.co/litert-community/SigLIP2-base-patch16-224/resolve/509b5cbcf1a849f37696be08f8297c6cd3050bf4/siglip2_base_224_fp16.tflite";
    private final Map<String,Item> catalog=new LinkedHashMap<>();
    private final ConnectivityManager network;
    private final File dir;
    private final SharedPreferences prefs;
    private final Field bridge;
    private final boolean assistant, capable;
    private final long memory;
    private final ExecutorService queue=Executors.newSingleThreadExecutor();
    private final ExecutorService pictures=Executors.newSingleThreadExecutor();
    private volatile long received, expected;
    private volatile String active="",result="",last="";
    private volatile boolean cancelled,closed;
    private volatile HttpURLConnection current;
    private final Set<String> writing=ConcurrentHashMap.newKeySet();
    volatile Runnable onRemoveVision;
    private static final class Item {
        final String id,slug,hash;
        final long size;
        final File file;
        final boolean vision,regional;
        Item(File dir,String[] row){
            id=row[0];slug=row[1];hash=row[2];size=Long.parseLong(row[3]);vision=id.equals(VISION);regional="iberia".equals(row[4]);
            file=new File(dir,hash+(vision?".tflite":".glb"));
        }
        boolean present(){return file.length()==size;}
    }
    Packs(Activity a,Field bridge,boolean assistant){
        this.bridge=bridge;this.assistant=assistant;
        network=a.getSystemService(ConnectivityManager.class);
        dir=new File(a.getNoBackupFilesDir(),"packs");
        dir.mkdirs();
        prefs=a.getSharedPreferences("packs",0);
        ActivityManager m=a.getSystemService(ActivityManager.class);
        ActivityManager.MemoryInfo info=new ActivityManager.MemoryInfo();m.getMemoryInfo(info);
        memory=info.totalMem/1048576;
        capable=android.os.Process.is64Bit()&&!m.isLowRamDevice()&&memory>=2600;
        try(BufferedReader br=new BufferedReader(new InputStreamReader(a.getAssets().open("packs.txt"),"UTF-8"))){
            String line;
            while((line=br.readLine())!=null){
                if(line.isEmpty())continue;
                Item item=new Item(dir,line.split(" "));
                catalog.put(item.id,item);
            }
        }catch(IOException e){throw new IllegalStateException("Missing pack index",e);}
        // Never reuse an incomplete response. After an interrupted process only
        // a uniquely named partial may remain, never a published model.
        File[] leftovers=dir.listFiles();
        Set<File> allowed=new HashSet<>();
        for(Item t:catalog.values())allowed.add(t.file);
        if(leftovers!=null)for(File f:leftovers){
            if(f.getName().endsWith(".part") && System.currentTimeMillis()-f.lastModified()>3600000)f.delete();
            if(f.getName().matches("[a-f0-9]{64}[.](glb|tflite)")&&!allowed.contains(f))f.delete();
        }
    }
    File cached(String id){
        Item item=catalog.get(id);
        return item!=null&&item.present()?item.file:null;
    }
    boolean present(String id){return !catalog.containsKey(id)||cached(id)!=null;}
    private String connection(){
        NetworkCapabilities c=network.getNetworkCapabilities(network.getActiveNetwork());
        if(c==null||!c.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET))return "offline";
        return c.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_METERED)?"free":"metered";
    }
    private String policy(){return prefs.getString("mode","wifi");}
    @JavascriptInterface public void mode(String value){
        if(Arrays.asList("never","wifi","all").contains(value))prefs.edit().putString("mode",value).apply();
    }
    @JavascriptInterface public String info(){
        try{
            int count=0,installed=0;
            long total=0,saved=0,regionalBytes=0;int left=0;
            for(Item t:catalog.values())if(!t.vision){
                count++;total+=t.size;
                if(t.present()){installed++;saved+=t.size;}else if(t.regional){left++;regionalBytes+=t.size;}
            }
            Item v=catalog.get(VISION);
            return new JSONObject().put("adult",assistant).put("memory",memory)
              .put("capable",capable).put("free",dir.getUsableSpace())
              .put("vision",v==null?"included":v.present()?"saved":"absent")
              .put("visionBytes",v==null?0:v.size)
              .put("name",("unknown".equalsIgnoreCase(android.os.Build.MANUFACTURER)?"":android.os.Build.MANUFACTURER+" ")+android.os.Build.MODEL)
              .put("api",android.os.Build.VERSION.SDK_INT)
              .put("regionLeft",left).put("regionBytes",regionalBytes)
              .put("optional",count).put("installed",installed).put("total",total).put("saved",saved)
              .put("mode",policy()).put("network",connection()).put("active",active)
              .put("done",received).put("expected",expected).put("last",last).put("result",result).toString();
        }catch(Exception e){return "{}";}
    }
    private String blocked(){
        if(closed||Thread.currentThread().isInterrupted())return "cancelled";
        String s=policy();
        if("never".equals(s)||"ask".equals(s))return "disabled";
        String c=connection();
        if("offline".equals(c))return "offline";
        if("metered".equals(c)&&!"all".equals(s))return "metered";
        return null;
    }
    private String transfer(Item t,boolean batch,long offset){
        if(t.present())return "ok";
        while(!writing.add(t.id)){
            if(closed||(batch&&cancelled))return "cancelled";
            try{Thread.sleep(120);}catch(InterruptedException e){Thread.currentThread().interrupt();return "cancelled";}
            if(t.present())return "ok";
        }
        File tmp=null;
        try{
            if(t.present())return "ok";
            if(dir.getUsableSpace()<t.size+64000000L)return "space";
            URL url=new URL(t.vision?SIG_URL:"https://mint.gg/free-3d-models/download/"+t.slug);
            for(int i=0;i<6;i++){
                String block=blocked();if(block!=null)return block;
                if(batch&&cancelled)return "cancelled";
                String h=url.getHost().toLowerCase(Locale.ROOT);
                boolean known=t.vision?("huggingface.co".equals(h)||h.endsWith(".hf.co")||"cas-bridge.xethub.hf.co".equals(h)):
                  Arrays.asList("mint.gg","cdn.mint.gg","www.mint.gg").contains(h);
                if(!known||!"https".equals(url.getProtocol())||url.getUserInfo()!=null||(url.getPort()!=-1&&url.getPort()!=443))return "source";
                HttpURLConnection c=(HttpURLConnection)url.openConnection();
                if(batch)current=c;
                try{
                    c.setInstanceFollowRedirects(false);c.setConnectTimeout(12000);c.setReadTimeout(19000);
                    c.setRequestProperty("Accept-Encoding","identity");
                    c.setRequestProperty("User-Agent","Brizna/0.5 Android");
                    int code=c.getResponseCode();
                    if(code>=300&&code<400){url=new URL(url,c.getHeaderField("Location"));continue;}
                    if(code!=200)return "source";
                    long length=c.getContentLengthLong();
                    if(length>0&&length!=t.size)return "integrity";
                    MessageDigest hash=MessageDigest.getInstance("SHA-256");
                    tmp=File.createTempFile("pack-",".part",dir);
                    long bytes=0,next=0;
                    try(InputStream in=c.getInputStream();FileOutputStream stream=new FileOutputStream(tmp)){
                        byte[] buffer=new byte[65536];int n;
                        while((n=in.read(buffer))!=-1){
                            if(closed||(batch&&cancelled))return "cancelled";
                            if(bytes>=next){
                                block=blocked();if(block!=null)return block;
                                next=bytes+262144;
                            }
                            bytes+=n;if(bytes>t.size)return "integrity";
                            hash.update(buffer,0,n);stream.write(buffer,0,n);
                            if(batch)received=offset+bytes;
                        }
                        stream.getFD().sync();
                    }
                    StringBuilder hex=new StringBuilder();
                    for(byte b:hash.digest())hex.append(String.format(Locale.ROOT,"%02x",b&255));
                    if(bytes!=t.size||!t.hash.contentEquals(hex))return "integrity";
                    if(closed||(batch&&cancelled))return "cancelled";
                    return tmp.renameTo(t.file)?"ok":"space";
                }finally{if(batch)current=null;c.disconnect();}
            }
            return "source";
        }catch(Exception e){return batch&&cancelled?"cancelled":"failed";}
        finally{if(tmp!=null)tmp.delete();writing.remove(t.id);}
    }
    void figure(int token,String id){
        Item item=catalog.get(id);
        if(item==null||item.vision){bridge.send(token,"unknown","");return;}
        pictures.execute(()->{
            String answer=transfer(item,false,0);
            if(!closed)bridge.send(token,answer,"");
        });
    }
    @JavascriptInterface public synchronized void start(String pack){
        if(closed||!active.isEmpty()||(!"models".equals(pack)&&!"iberia".equals(pack)&&!VISION.equals(pack)))return;
        boolean vision=VISION.equals(pack);
        if(vision&&!capable)return;
        List<Item> selection=new ArrayList<>();long bytes=0;
        for(Item i:catalog.values())if(i.vision==vision&&!i.present()&&(!"iberia".equals(pack)||i.regional)){selection.add(i);bytes+=i.size;}
        last=pack;result="";cancelled=false;expected=bytes;received=0;
        if(bytes==0){result="ok";return;}
        if(dir.getUsableSpace()<bytes+64000000L){result="space";return;}
        active=pack;
        queue.execute(()->{
            String answer="ok";long offset=0;
            try{
                for(Item i:selection){
                    if(cancelled){answer="cancelled";break;}
                    answer=transfer(i,true,offset);
                    if(!"ok".equals(answer))break;
                    offset+=i.size;received=offset;
                }
            }finally{result=answer;active="";}
        });
    }
    @JavascriptInterface public void cancel(){
        cancelled=true;
        HttpURLConnection c=current;
        if(c!=null)new Thread(c::disconnect,"stop-transfer").start();
    }
    @JavascriptInterface public synchronized boolean remove(String pack){
        if(!active.isEmpty()||!writing.isEmpty()||(!"models".equals(pack)&&!VISION.equals(pack)))return false;
        boolean vision=VISION.equals(pack);
        for(Item t:catalog.values())if(t.vision==vision&&t.file.exists()&&!t.file.delete())return false;
        if(vision&&onRemoveVision!=null)onRemoveVision.run();
        last=result="";return true;
    }
    void close(){closed=true;cancel();pictures.shutdownNow();queue.shutdownNow();}
}
