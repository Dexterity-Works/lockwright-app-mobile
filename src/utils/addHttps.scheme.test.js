import { addHttps } from './addHttps'

// LoginRecordDetailsForm.tsx:222 opens Linking.openURL(addHttps(website)).
// website is record data, editable by any member of a shared vault. Desktop
// refuses anything but http(s) and mailto (electron/openExternalPolicy.cjs).
// Here every scheme://... passes through to the OS untouched.
describe('Open website', () => {
  test.each([
    'file:///sdcard/Download/x.html',
    'content://com.android.externalstorage.documents/document/primary%3Ax',
    'market://details?id=com.attacker.app',
    'shortcuts://run-shortcut?name=Wipe',
    'someapp://pay?to=attacker&amount=100'
  ])('does not hand %s to the OS as is', (website) => {
    expect(addHttps(website)).toMatch(/^https?:\/\//)
  })
})
