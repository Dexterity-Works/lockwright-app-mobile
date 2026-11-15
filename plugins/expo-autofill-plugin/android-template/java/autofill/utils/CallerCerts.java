package com.pears.pass.autofill.utils;

import android.content.Context;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/** SHA-256 of an installed app's APK signing certs, for UriMatchHelper.trustedWebDomain. */
public final class CallerCerts {
    private static final String TAG = "CallerCerts";

    private CallerCerts() {}

    /** Upper-case colon hex per signer; empty when the package is unknown or has no signers. */
    public static List<String> fingerprints(Context context, String packageName) {
        if (context == null || packageName == null || packageName.trim().isEmpty()) {
            return Collections.emptyList();
        }
        try {
            PackageInfo info = context.getPackageManager().getPackageInfo(
                    packageName.trim(), PackageManager.GET_SIGNING_CERTIFICATES);
            if (info.signingInfo == null) return Collections.emptyList();
            Signature[] signers = info.signingInfo.getApkContentsSigners();
            if (signers == null) return Collections.emptyList();
            List<String> out = new ArrayList<>();
            for (Signature signer : signers) {
                String fp = AssetLinksVerifier.fingerprint(signer.toByteArray());
                if (fp != null) out.add(fp);
            }
            return out;
        } catch (PackageManager.NameNotFoundException e) {
            SecureLog.w(TAG, "Caller package not found");
            return Collections.emptyList();
        }
    }
}
