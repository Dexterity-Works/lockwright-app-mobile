import { toOpenableUrl } from './addHttps'

// LoginRecordDetailsForm opens a record's website with Linking.openURL.
// website is record data, editable by any member of a shared vault. Desktop
// refuses anything but http(s) and mailto (electron/openExternalPolicy.cjs).
describe('Open website', () => {
  test.each([
    'file:///sdcard/Download/x.html',
    'content://com.android.externalstorage.documents/document/primary%3Ax',
    'market://details?id=com.attacker.app',
    'shortcuts://run-shortcut?name=Wipe',
    'someapp://pay?to=attacker&amount=100',
    'androidapp://com.twitter.android',
    'https://androidapp://com.twitter.android'
  ])('does not hand %s to the OS', (website) => {
    expect(toOpenableUrl(website)).toBeNull()
  })

  test.each([
    ['example.com', 'https://example.com'],
    ['https://example.com', 'https://example.com'],
    ['http://example.com:8080/x', 'http://example.com:8080/x'],
    ['mailto:support@example.com', 'mailto:support@example.com']
  ])('opens %s as %s', (website, url) => {
    expect(toOpenableUrl(website)).toBe(url)
  })

  test('has nothing to open for an empty website', () => {
    expect(toOpenableUrl('  ')).toBeNull()
  })
})
