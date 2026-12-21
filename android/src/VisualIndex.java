package es.brizna.campo;

import android.app.Activity;
import android.app.ActivityManager;
import android.content.res.AssetFileDescriptor;
import android.content.res.AssetManager;
import android.graphics.Bitmap;
import android.os.Process;
import java.io.*;
import java.nio.*;
import java.nio.channels.FileChannel;
import java.util.*;
import org.json.*;
import org.tensorflow.lite.Interpreter;

/** One local image embedding compared against the precomputed text bank.
 * Used only from Main's sequential worker. "-" represents an out-of-guide scene. */
final class VisualIndex implements AutoCloseable {
    private static final int WIDTH=224, AREA=WIDTH*WIDTH, DIM=768;
    private static final long MIB=1024L*1024L;
    private final AssetManager assets;
    private final ActivityManager manager;
    private final List<String> groups=new ArrayList<>();
    private float[] text;
    private Interpreter encoder;
    private MappedByteBuffer model;
    private boolean unsupported;
    private volatile String state="initial";

    private final Packs packs;
    VisualIndex(Activity context,Packs packs){
        this.packs=packs;
        manager=context.getSystemService(ActivityManager.class);
        assets=context.getAssets();
        ActivityManager.MemoryInfo info=new ActivityManager.MemoryInfo();
        manager.getMemoryInfo(info);
        unsupported=!Process.is64Bit()||manager.isLowRamDevice()||info.totalMem<2600*MIB;
        if(unsupported)state="limited";
    }

    String status(){return state;}
    private void load() throws IOException {
        if(text==null){
            groups.clear();
            try(BufferedReader br=new BufferedReader(new InputStreamReader(assets.open("encounters.tsv"),"UTF-8"))){
                String row;
                while((row=br.readLine())!=null)groups.add(row.split("\t",2)[0]);
            }
            byte[] data=new byte[groups.size()*DIM*4];
            try(DataInputStream bank=new DataInputStream(assets.open("encounters.bin"))){bank.readFully(data);}
            text=new float[groups.size()*DIM];
            ByteBuffer.wrap(data).order(ByteOrder.LITTLE_ENDIAN).asFloatBuffer().get(text);
        }
        File downloaded=packs.cached("vision");
        if(downloaded!=null){
            try(FileInputStream in=new FileInputStream(downloaded)){
                model=in.getChannel().map(FileChannel.MapMode.READ_ONLY,0,in.getChannel().size());
            }
        }else try(AssetFileDescriptor fd=assets.openFd("siglip2.tflite");FileInputStream in=fd.createInputStream()){
            model=in.getChannel().map(FileChannel.MapMode.READ_ONLY,fd.getStartOffset(),fd.getLength());
        }
        encoder=new Interpreter(model,new Interpreter.Options().setNumThreads(3));
        if(!Arrays.equals(encoder.getInputTensor(0).shape(),new int[]{1,3,WIDTH,WIDTH}) ||
           !Arrays.equals(encoder.getOutputTensor(0).shape(),new int[]{1,DIM}))
            throw new IOException("Unexpected SigLIP 2 dimensions");
    }

    String compare(Bitmap source){
        if(unsupported)return "[]";
        if(!packs.present("vision")){
            close();state="basic";return "[]";
        }
        try{
            ActivityManager.MemoryInfo info=new ActivityManager.MemoryInfo();
            manager.getMemoryInfo(info);
            if(info.lowMemory || (encoder==null && info.availMem<info.threshold+600*MIB)){
                close();state="memory";return "[]";
            }
            if(encoder==null)load();
            Bitmap image=Bitmap.createScaledBitmap(source,WIDTH,WIDTH,true);
            int[] pixels=new int[AREA];
            image.getPixels(pixels,0,WIDTH,0,0,WIDTH,WIDTH);
            if(image!=source)image.recycle();
            ByteBuffer input=ByteBuffer.allocateDirect(AREA*12).order(ByteOrder.nativeOrder());
            for(int shift=16;shift>=0;shift-=8)
                for(int pixel:pixels)input.putFloat(((pixel>>shift)&255)/127.5f-1f);
            input.rewind();
            float[][] output=new float[1][DIM];
            encoder.run(input,output);
            Map<String,Float> scores=new LinkedHashMap<>();
            for(int i=0;i<groups.size();i++){
                float dot=0;
                for(int j=0;j<DIM;j++)dot+=output[0][j]*text[DIM*i+j];
                String key=groups.get(i);
                if(dot>scores.getOrDefault(key,-Float.MAX_VALUE))scores.put(key,dot);
            }
            List<String> keys=new ArrayList<>(scores.keySet());
            keys.sort((a,b)->Float.compare(scores.get(b),scores.get(a)));
            JSONArray top=new JSONArray();
            for(String key:keys.subList(0,Math.min(keys.size(),3)))
                top.put(new JSONArray().put(key).put((double)scores.get(key)));
            state="ready";
            return top.toString();
        }catch(Exception|LinkageError|OutOfMemoryError error){
            android.util.Log.w("Brizna","Visual index unavailable",error);
            close();state="failed";
            return "[]";
        }
    }

    @Override public void close(){
        if(encoder!=null)encoder.close();
        encoder=null;
        model=null;
    }
}
