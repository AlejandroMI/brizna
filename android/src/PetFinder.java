package es.brizna.campo;

import android.content.res.AssetManager;
import android.graphics.Bitmap;
import java.io.*;
import java.nio.*;
import java.util.*;
import org.tensorflow.lite.Interpreter;
import org.json.JSONObject;
import org.json.JSONArray;

/** EfficientDet Lite2. Returns the strongest cat or dog proposal in frame.
 * The proposal is used for framing only after checking the scene classifier. */
final class PetFinder implements AutoCloseable {
    private static final int WIDTH=448, COUNT=37629, CLASSES=90;
    private static final int CAT=16, DOG=17;
    private final AssetManager assets;
    private Interpreter detector;
    private ByteBuffer weights,input;
    private FloatBuffer boxes,classes;
    private boolean disabled;
    PetFinder(AssetManager assets){this.assets=assets;}
    private void load() throws IOException {
        weights=ModelAssets.open(assets,"petfinder.tflite");
        detector=new Interpreter(weights,new Interpreter.Options().setNumThreads(2));
        if(!Arrays.equals(detector.getOutputTensor(0).shape(),new int[]{1,COUNT,CLASSES}) ||
           !Arrays.equals(detector.getOutputTensor(1).shape(),new int[]{1,COUNT,4}))
            throw new IOException("Unexpected detector outputs");
        input=ByteBuffer.allocateDirect(3*WIDTH*WIDTH);
        classes=ByteBuffer.allocateDirect(CLASSES*COUNT*4).order(ByteOrder.nativeOrder()).asFloatBuffer();
        boxes=ByteBuffer.allocateDirect(COUNT*16).order(ByteOrder.nativeOrder()).asFloatBuffer();
    }
    String find(Bitmap photo, VisualIndex scene){
        if(disabled)return "null";
        try{
            if(detector==null)load();
            Bitmap scaled=Bitmap.createScaledBitmap(photo,WIDTH,WIDTH,true);
            int[] rgb=new int[WIDTH*WIDTH];
            scaled.getPixels(rgb,0,WIDTH,0,0,WIDTH,WIDTH);
            if(scaled!=photo)scaled.recycle();
            input.clear();
            for(int p:rgb)input.put((byte)(p>>16)).put((byte)(p>>8)).put((byte)p);
            input.rewind();classes.clear();boxes.clear();
            Map<Integer,Object> results=new HashMap<>();
            results.put(0,classes);results.put(1,boxes);
            detector.runForMultipleInputsOutputs(new Object[]{input},results);
            float best=.25f;
            int index=-1,label=-1;
            for(int i=0;i<COUNT;i++)for(int k=CAT;k<=DOG;k++){
                float score=classes.get(CLASSES*i+k);
                if(score>best){best=score;index=i;label=k;}
            }
            if(index<0)return "null";
            // Five feature maps, nine anchors per cell, three scales and
            // three aspect ratios, with center offsets relative to the anchor.
            int residual=index,anchor=index%9;
            for(int n:new int[]{56,28,14,7,4}){
                if(residual>=9*n*n){residual-=9*n*n;continue;}
                double scale=4*Math.pow(2,(anchor/3)/3.0)/n;
                double ratio=anchor%3==0?1:anchor%3==1?Math.sqrt(2):Math.sqrt(.5);
                double w=scale*ratio,h=scale/ratio;
                double x=(residual/9%n+.5)/n+w*boxes.get(index*4+1);
                double y=(residual/9/n+.5)/n+h*boxes.get(index*4);
                double side=Math.max(h*Math.exp(boxes.get(index*4+2)),w*Math.exp(boxes.get(index*4+3)));
                JSONObject proposal=new JSONObject().put("id",label==CAT?"cat":"dog").put("score",best)
                  .put("x",x).put("y",y).put("side",side);
                // Recheck a small subject at a useful scale. Keep the saved
                // photo unchanged until the user accepts a new frame.
                if(side>.005 && side<.64 && best>=.32f && "ready".equals(scene.status())){
                    int length=photo.getWidth();
                    int crop=(int)Math.round(length*Math.max(.2,side*1.35));
                    int left=Math.max(0,Math.min(length-crop,(int)Math.round(x*length-.5*crop)));
                    int top=Math.max(0,Math.min(length-crop,(int)Math.round(y*length-.5*crop)));
                    Bitmap region=Bitmap.createBitmap(photo,left,top,crop,crop);
                    try{
                        JSONArray inner=new JSONArray(scene.compare(region));
                        if(inner.length()>0)proposal.put("detail",inner.getJSONArray(0));
                    }finally{if(region!=photo)region.recycle();}
                }
                return proposal.toString();
            }
        }catch(Exception|LinkageError|OutOfMemoryError e){
            android.util.Log.w("Brizna","Pet detection unavailable",e);
            close();disabled=true;
        }
        return "null";
    }
    @Override public void close(){
        if(detector!=null)detector.close();
        detector=null;input=null;boxes=null;classes=null;weights=null;
    }
}
