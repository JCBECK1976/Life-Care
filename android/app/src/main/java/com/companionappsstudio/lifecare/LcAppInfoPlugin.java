package com.companionappsstudio.lifecare;

import android.content.Context;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.security.MessageDigest;

/**
 * v2.103.1 (P1 [16], Architect 3 Dec 22:50): what the sign-in "Details" shows — the RUNNING app's package and the SHA-1
 * of the certificate it is signed with (Play App Signing for a Play install), version name/code and Android version.
 * The same SHA-1 the Google sign-in plugin logs under GoogleProvider. Public identifiers only; no secrets.
 */
@CapacitorPlugin(name = "LcAppInfo")
public class LcAppInfoPlugin extends Plugin {
    @PluginMethod
    public void info(PluginCall call) {
        JSObject o = new JSObject();
        Context c = getContext();
        o.put("package", c.getPackageName());
        o.put("sdk", Build.VERSION.SDK_INT);
        try {
            PackageManager pm = c.getPackageManager();
            PackageInfo pi;
            Signature[] sigs;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                pi = pm.getPackageInfo(c.getPackageName(), PackageManager.GET_SIGNING_CERTIFICATES);
                sigs = pi.signingInfo != null ? (pi.signingInfo.hasMultipleSigners() ? pi.signingInfo.getApkContentsSigners() : pi.signingInfo.getSigningCertificateHistory()) : null;
            } else {
                pi = pm.getPackageInfo(c.getPackageName(), PackageManager.GET_SIGNATURES);
                sigs = pi.signatures;
            }
            o.put("versionName", pi.versionName);
            o.put("versionCode", Build.VERSION.SDK_INT >= Build.VERSION_CODES.P ? pi.getLongVersionCode() : pi.versionCode);
            if (sigs != null && sigs.length > 0) o.put("signingSha1", sha1(sigs[sigs.length - 1]));
        } catch (Exception e) {
            o.put("error", String.valueOf(e.getMessage()));
        }
        call.resolve(o);
    }

    private static String sha1(Signature s) throws Exception {
        byte[] d = MessageDigest.getInstance("SHA-1").digest(s.toByteArray());
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < d.length; i++) { if (i > 0) b.append(':'); b.append(String.format("%02X", d[i])); }
        return b.toString();
    }
}
