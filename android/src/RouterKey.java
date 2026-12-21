package es.brizna.campo;

import android.content.Context;
import android.content.pm.PackageManager;
import android.content.pm.PackageInfo;
import android.os.Build;
import java.io.DataInputStream;

/** Only the native HTTP transport calls this. The certificate is public. */
final class RouterKey {
    // A clean checkout builds without any access material.
    static int resource(Context context) {
        return context.getResources().getIdentifier("vera_access","raw",context.getPackageName());
    }
    @SuppressWarnings("deprecation")
    static String read(Context context) throws Exception {
        PackageManager pm=context.getPackageManager();
        String id=context.getPackageName();
        byte[] cert;
        if(Build.VERSION.SDK_INT>=28){
            PackageInfo app=pm.getPackageInfo(id,PackageManager.GET_SIGNING_CERTIFICATES);
            cert=app.signingInfo.getApkContentsSigners()[0].toByteArray();
        }else{
            cert=pm.getPackageInfo(id,PackageManager.GET_SIGNATURES).signatures[0].toByteArray();
        }
        byte[] packet=new byte[101];
        try(DataInputStream in=new DataInputStream(context.getResources().openRawResource(resource(context)))){
            in.readFully(packet);
        }
        return BetaAccess.open(packet,cert);
    }
}
