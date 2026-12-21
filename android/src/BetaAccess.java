package es.brizna.campo;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

/** Casual obfuscation for a capped beta credential only. The APK contains all inputs.
 * Revoke the limited credential before wider distribution. */
final class BetaAccess {
    static String open(byte[] blob,byte[] certificate) throws Exception {
        if(blob.length!=101)throw new IllegalArgumentException();
        MessageDigest hash=MessageDigest.getInstance("SHA-256");
        hash.update(certificate);
        hash.update(blob,0,12);
        Cipher aes=Cipher.getInstance("AES/GCM/NoPadding");
        aes.init(Cipher.DECRYPT_MODE,new SecretKeySpec(hash.digest(),"AES"),new GCMParameterSpec(128,blob,0,12));
        aes.updateAAD("es.brizna.campo/vera-beta-v1".getBytes(StandardCharsets.UTF_8));
        byte[] raw=aes.doFinal(blob,12,blob.length-12);
        try{return new String(raw,StandardCharsets.US_ASCII);}finally{Arrays.fill(raw,(byte)0);}
    }
}
