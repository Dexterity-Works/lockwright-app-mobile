import { ConfigPlugin, withAndroidManifest as withAndroidManifestMod } from '@expo/config-plugins';
import { AutofillPluginOptions } from '../index';

const AUTOFILL_THEME = '@style/Theme.Lockwright.Autofill.Fullscreen';

/** Dedicated affinity: empty is dropped from the merged manifest. */
function applyFillHostActivityAttrs(activity: any) {
  activity.$ = activity.$ || {};
  activity.$['android:theme'] = AUTOFILL_THEME;
  activity.$['android:taskAffinity'] = '.autofill';
  activity.$['android:excludeFromRecents'] = 'true';
  activity.$['android:exported'] = 'false';
  activity.$['android:windowSoftInputMode'] = 'adjustPan';
  activity.$['android:configChanges'] =
    'keyboard|keyboardHidden|orientation|screenSize|screenLayout|uiMode';
  activity.$['android:launchMode'] = 'singleTop';
}

/**
 * UriMatchHelper.BROWSER_PACKAGES. Autofill reads their signing certs to
 * trust webDomain; without a <queries> entry Android 11+ hides them.
 */
const BROWSER_PACKAGES = [
  'com.android.chrome',
  'com.chrome.beta',
  'com.chrome.dev',
  'com.chrome.canary',
  'org.mozilla.firefox',
  'org.mozilla.firefox_beta',
  'org.mozilla.focus',
  'org.mozilla.fenix',
  'com.vivaldi.browser',
  'com.vivaldi.browser.snapshot',
  'com.microsoft.emmx',
  'com.opera.browser',
  'com.opera.mini.native',
  'com.brave.browser',
  'com.sec.android.app.sbrowser',
  'com.duckduckgo.mobile.android',
  'com.android.browser',
];

export const withAndroidManifest: ConfigPlugin<AutofillPluginOptions> = (config, _options) => {
  return withAndroidManifestMod(config, (cfg) => {
    const manifest = cfg.modResults.manifest as any;
    const mainApplication = manifest.application?.[0];
    if (!mainApplication) return cfg;

    manifest.queries = manifest.queries || [{}];
    const queries = manifest.queries[0];
    queries.package = queries.package || [];
    for (const name of BROWSER_PACKAGES) {
      if (!queries.package.some((p: any) => p.$?.['android:name'] === name)) {
        queries.package.push({ $: { 'android:name': name } });
      }
    }

    // Add Autofill Service
    mainApplication.service = mainApplication.service || [];

    // Check if service already exists
    const serviceExists = mainApplication.service.some(
      (s: any) => s.$?.['android:name'] === '.autofill.service.PearPassAutofillService'
    );

    if (!serviceExists) {
      mainApplication.service.push({
        $: {
          'android:name': '.autofill.service.PearPassAutofillService',
          'android:permission': 'android.permission.BIND_AUTOFILL_SERVICE',
          'android:exported': 'true',
        },
        'intent-filter': [{
          action: [{ $: { 'android:name': 'android.service.autofill.AutofillService' } }],
        }],
        'meta-data': [{
          $: {
            'android:name': 'android.autofill',
            'android:resource': '@xml/autofill_service_config',
          },
        }],
      } as any);
    }

    // Add (or update) Authentication Activity
    mainApplication.activity = mainApplication.activity || [];

    const authActivity = mainApplication.activity.find(
      (a: any) => a.$?.['android:name'] === '.autofill.ui.AuthenticationActivity'
    );

    if (authActivity) {
      applyFillHostActivityAttrs(authActivity);
    } else {
      const activity = { $: { 'android:name': '.autofill.ui.AuthenticationActivity' } };
      applyFillHostActivityAttrs(activity);
      mainApplication.activity.push(activity as any);
    }

    // Add (or update) Passkey Registration Activity
    const passkeyActivity = mainApplication.activity.find(
      (a: any) => a.$?.['android:name'] === '.autofill.ui.PasskeyRegistrationActivity'
    );

    if (passkeyActivity) {
      applyFillHostActivityAttrs(passkeyActivity);
    } else {
      const activity = { $: { 'android:name': '.autofill.ui.PasskeyRegistrationActivity' } };
      applyFillHostActivityAttrs(activity);
      mainApplication.activity.push(activity as any);
    }

    // Add Credential Provider Service (Android 14+ passkey support)
    const credProviderExists = mainApplication.service.some(
      (s: any) => s.$?.['android:name'] === '.autofill.service.PearPassCredentialProviderService'
    );

    if (!credProviderExists) {
      mainApplication.service.push({
        $: {
          'android:name': '.autofill.service.PearPassCredentialProviderService',
          'android:enabled': 'true',
          'android:exported': 'true',
          'android:label': '@string/app_name',
          'android:permission': 'android.permission.BIND_CREDENTIAL_PROVIDER_SERVICE',
        },
        'intent-filter': [{
          action: [{ $: { 'android:name': 'android.service.credentials.CredentialProviderService' } }],
        }],
        'meta-data': [{
          $: {
            'android:name': 'android.credentials.provider',
            'android:resource': '@xml/credential_provider_config',
          },
        }],
      } as any);
    }

    return cfg;
  });
};
