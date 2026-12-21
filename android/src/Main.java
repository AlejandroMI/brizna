package es.brizna.campo;

import android.app.Activity;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.view.*;
import android.webkit.*;
import android.graphics.*;
import android.util.Base64;
import java.io.*;
import java.util.concurrent.*;
import java.nio.*;
import org.tensorflow.lite.Interpreter;
import org.json.JSONArray;

public class Main extends Activity {
    private static final String HOME = "https://appassets.androidplatform.net/";
    private WebView ui;
    private Field field;
    private VisualIndex index;
    private PetFinder pets;
    private PermissionRequest pending;
    private ValueCallback<Uri[]> picker;
    private final ScheduledExecutorService worker = Executors.newSingleThreadScheduledExecutor();
    private ScheduledFuture<?> idleRelease;
    private void releaseVision(){
        if(idleRelease!=null)idleRelease.cancel(false);
        idleRelease=null;
        index.close();pets.close();
        field.releaseExperts();
        if(model!=null){model.close();model=null;weights=null;}
        if(segmenter!=null){segmenter.close();segmenter=null;segmentWeights=null;}
    }
    private void releaseWhenIdle(){
        if(worker.isShutdown())return;
        if(idleRelease!=null)idleRelease.cancel(false);
        try{idleRelease=worker.schedule(this::releaseVision,16,TimeUnit.SECONDS);}
        catch(RejectedExecutionException ignored){}
    }
    private Interpreter model,segmenter;
    private ByteBuffer weights,segmentWeights;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        ui = new WebView(this);
        field=new Field(this,ui);
        index=new VisualIndex(this,field.packs);
        field.packs.onRemoveVision=()->{if(!worker.isShutdown())worker.execute(Main.this::releaseVision);};
        pets=new PetFinder(getAssets());
        ui.addJavascriptInterface(field,"Field");
        android.widget.FrameLayout layout=new android.widget.FrameLayout(this);
        layout.addView(ui);
        layout.setBackgroundColor(0xfff5f5f5);
        ui.setBackgroundColor(0xfff5f5f5);
        getWindow().setStatusBarColor(0xfff5f5f5);
        getWindow().setNavigationBarColor(0xfff5f5f5);
        getWindow().getDecorView().setSystemUiVisibility(0x2010);
        if (android.os.Build.VERSION.SDK_INT >= 35) {
            layout.setOnApplyWindowInsetsListener((v,i)->{
                Insets s=i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(s.left,s.top,s.right,s.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(layout);
        if (android.os.Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::navigateBack);
        }
        WebSettings s = ui.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        ui.setWebViewClient(new WebViewClient(){
            public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){ return true; }
            public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){
                String path=r.getUrl().getPath();
                if(path==null||path.length()<2)return new WebResourceResponse("text/plain",null,null);
                path=path.substring(1);
                if(r.getUrl().toString().startsWith(HOME) && path.matches("[a-zA-Z0-9_/-]+[.](html|js|css|woff2|webp|glb|jpg|svg)")){
                    if(path.matches("models/[a-z0-9_-]+[.]glb")){
                        File f=field.cached(path.substring(7,path.length()-4));
                        if(f!=null&&f.exists())try{return new WebResourceResponse("model/gltf-binary",null,new FileInputStream(f));}catch(IOException ignored){}
                    }
                    String mime=path.endsWith(".svg")?"image/svg+xml":path.endsWith(".jpg")?"image/jpeg":path.endsWith(".glb")?"model/gltf-binary":path.endsWith(".js")?"application/javascript":path.endsWith(".woff2")?"font/woff2":path.endsWith(".webp")?"image/webp":path.endsWith(".css")?"text/css":"text/html";
                    try {return new WebResourceResponse(mime,null,getAssets().open(path));}catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","utf-8",null);
            }
        });
        ui.setWebChromeClient(new WebChromeClient(){
            public void onPermissionRequest(PermissionRequest p){
                if(!HOME.equals(p.getOrigin().toString()) || pending!=null){p.deny();return;}
                pending=p;
                if(checkSelfPermission(android.Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED) resolve(true);
                else requestPermissions(new String[]{android.Manifest.permission.CAMERA},7);
            }
            public void onPermissionRequestCanceled(PermissionRequest p){if(p==pending)pending=null;}
            public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> cb,FileChooserParams f){
                if(picker!=null)picker.onReceiveValue(null);
                picker=cb;
                try {
                    String types=java.util.Arrays.toString(f.getAcceptTypes());
                    boolean text=types.contains("text/")||types.contains(".txt")||types.contains(".md");
                    Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                        .setType(text?"text/*":"image/*");
                    if(text)pick.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"text/plain","text/markdown","text/x-markdown"});
                    startActivityForResult(pick,9);
                }
                catch(ActivityNotFoundException e){picker=null;cb.onReceiveValue(null);}
                return true;
            }
        });
        ui.addJavascriptInterface(new Vision(),"Brizna");
        ui.loadUrl(HOME+"index.html");
    }
    private void resolve(boolean yes){
        if(pending==null)return;
        if(yes)pending.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});else pending.deny();
        pending=null;
    }
    public void onRequestPermissionsResult(int code,String[] p,int[] result){resolve(result.length>0&&result[0]==0);}
    protected void onActivityResult(int code,int result,Intent data){
        if(code==9&&picker!=null){
            Uri uri=result==RESULT_OK&&data!=null?data.getData():null;
            picker.onReceiveValue(uri!=null&&"content".equals(uri.getScheme())?new Uri[]{uri}:null);
            picker=null;
        }
    }
    public final class Vision {
        @JavascriptInterface public void finishScan(){
            if(!worker.isShutdown())worker.execute(Main.this::releaseVision);
        }
        @JavascriptInterface public String visualStatus(){return index.status();}
        @JavascriptInterface public void detect(String jpeg,int id){
            worker.execute(()->{
                try{
                    if(model==null){
                        weights=ModelAssets.open(getAssets(),"fauna.tflite");
                        model=new Interpreter(weights,new Interpreter.Options().setNumThreads(3));
                    }
                    byte[] data=Base64.decode(jpeg,0);
                    Bitmap bmp=BitmapFactory.decodeByteArray(data,0,data.length);
                    int size=model.getInputTensor(0).shape()[1];
                    Bitmap square=Bitmap.createScaledBitmap(bmp,size,size,true);
                    int[] rgb=new int[size*size];
                    square.getPixels(rgb,0,size,0,0,size,size);
                    ByteBuffer input=ByteBuffer.allocateDirect(rgb.length*3);
                    for(int pixel:rgb)input.put((byte)(pixel>>16)).put((byte)(pixel>>8)).put((byte)pixel);
                    input.rewind();
                    byte[][] out=new byte[1][1000];
                    model.run(input,out);
                    JSONArray values=new JSONArray();
                    for(byte b:out[0])values.put(b&255);
                    String experts=field.identify(bmp);
                    String ranked=id<0?"[]":index.compare(bmp);
                    String pet=id<0?"null":pets.find(bmp,index);
                    reply(id,values.toString()+","+experts+","+ranked+","+pet);
                }catch(OutOfMemoryError e){releaseVision();reply(id,"null");}
                catch(Exception|LinkageError e){android.util.Log.e("Brizna","Vision",e);reply(id,"null");}
                finally{releaseWhenIdle();}
            });
        }
        @JavascriptInterface public void fur(String jpeg,int token){
            worker.execute(()->{
                String result="null";
                try{
                    if(segmenter==null){
                        segmentWeights=ModelAssets.open(getAssets(),"deeplab.tflite");
                        segmenter=new Interpreter(segmentWeights,new Interpreter.Options().setNumThreads(3));
                    }
                    byte[] data=Base64.decode(jpeg,0);
                    Bitmap bmp=BitmapFactory.decodeByteArray(data,0,data.length);
                    int size=257;
                    Bitmap square=Bitmap.createScaledBitmap(bmp,size,size,true);
                    int[] rgb=new int[size*size];
                    square.getPixels(rgb,0,size,0,0,size,size);
                    FloatBuffer input=ByteBuffer.allocateDirect(rgb.length*12).order(ByteOrder.nativeOrder()).asFloatBuffer();
                    for(int pixel:rgb)for(int bit=16;bit>=0;bit-=8)input.put(((pixel>>bit)&255)/127.5f-1);
                    input.rewind();
                    FloatBuffer logits=ByteBuffer.allocateDirect(rgb.length*21*4).order(ByteOrder.nativeOrder()).asFloatBuffer();
                    segmenter.run(input,logits);
                    byte[] map=new byte[64*64*4];
                    int p=0;
                    for(int y=2;y<256;y+=4)for(int x=2;x<256;x+=4){
                        int idx=y*size+x;
                        int label=0;
                        for(int k=1;k<21;k++)if(logits.get(idx*21+k)>logits.get(idx*21+label))label=k;
                        int pixel=rgb[idx];
                        map[p++]=(byte)(pixel>>16);map[p++]=(byte)(pixel>>8);map[p++]=(byte)pixel;
                        map[p++]=(byte)((label==8||label==12)?label:0);
                    }
                    result="'"+Base64.encodeToString(map,Base64.NO_WRAP)+"'";
                }catch(OutOfMemoryError e){releaseVision();}
                catch(Exception|LinkageError e){android.util.Log.e("Brizna","Pelaje",e);}
                finally{releaseWhenIdle();}
                final String r=result;
                runOnUiThread(()->{if(!isDestroyed())ui.evaluateJavascript("window.furResult("+token+","+r+")",null);});
            });
        }
        @JavascriptInterface public void exit(){runOnUiThread(()->finish());}
    }
    void reply(int id,String result){runOnUiThread(()->{if(!isDestroyed())ui.evaluateJavascript("window.result("+id+","+result+")",null);});}
    @Override public void onBackPressed(){navigateBack();}
    private void navigateBack(){ui.evaluateJavascript("window.back?window.back():Brizna.exit()",null);}
    protected void onPause(){ui.evaluateJavascript("window.suspendCamera?.()",null);ui.onPause();super.onPause();}
    protected void onResume(){super.onResume();ui.onResume();ui.evaluateJavascript("window.resumeCamera?.()",null);}
    @Override protected void onStop(){
        super.onStop();
        if(index!=null && !worker.isShutdown())worker.execute(this::releaseVision);
    }
    @Override public void onTrimMemory(int level){
        super.onTrimMemory(level);
        if(level>=TRIM_MEMORY_RUNNING_LOW && index!=null && !worker.isShutdown())worker.execute(this::releaseVision);
    }
    protected void onDestroy(){worker.execute(()->{releaseVision();field.close();});worker.shutdown();ui.destroy();super.onDestroy();}
}
