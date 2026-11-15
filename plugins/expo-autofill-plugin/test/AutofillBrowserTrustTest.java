package com.pears.pass.autofill.utils;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * Red loop: the autofill service trusts a view tree's webDomain when the
 * calling package NAME is on UriMatchHelper.BROWSER_PACKAGES. Nothing checks
 * the signing cert. A sideloaded app that takes a browser's package name on a
 * device without that browser (Bromite, Kiwi, AOSP Browser) and loads
 * https://paypal.com into a WebView gets the paypal.com login as a site match.
 *
 * Run: javac -d /tmp/x android-template/java/autofill/utils/UriMatchHelper.java \
 *        test/AutofillBrowserTrustTest.java && java -cp /tmp/x \
 *        com.pears.pass.autofill.utils.AutofillBrowserTrustTest
 */
public final class AutofillBrowserTrustTest {
    public static void main(String[] args) {
        List<String> websites = Arrays.asList("https://paypal.com");
        int failures = 0;
        for (String pkg : new String[] {
                "org.bromite.bromite", "com.kiwibrowser.browser", "com.android.browser"}) {
            int rank = UriMatchHelper.bestRecordSiteMatchRank(
                    websites, new ArrayList<>(),
                    UriMatchHelper.pageUrlsForAutofill("paypal.com", pkg));
            if (rank > 0) {
                System.err.println("FAIL: unverified package " + pkg
                        + " claiming paypal.com gets the paypal.com login (rank " + rank + ")");
                failures++;
            }
        }
        if (failures > 0) System.exit(1);
        System.out.println("ok");
    }
}
