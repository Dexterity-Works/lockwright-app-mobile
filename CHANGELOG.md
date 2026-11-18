# Changelog

All notable changes to Lockwright mobile are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Headings are App versions (`package.json` / `app.json` `expo.version`). Play versionCode is noted when it moves. Neither is the superproject Release tag.

Starts at 0.0.17, after the Lockwright package rename. Earlier history is git.

## [Unreleased]

## [0.0.35] - 2026-11-17

`67691d86ea670f1d67d7803ce209c0e3e4ce0835`

### Security

- On Android, an app that used the package name of a listed browser could have a website's logins offered to it without being that browser. Autofill now trusts a browser's website only when the app's signing certificate matches that browser. Bromite, Kiwi Browser, Huawei Browser and Tor Browser are no longer on the list, because there is no certificate to check them against; autofill treats them like any other app.
- On iOS, copied passwords and codes went to Universal Clipboard and could reach your other Apple devices. Every copy, with or without a clear timer, now stays on this device.
- Open website on a login passed any link in the website field to the system, including another app's deep link or a `file://` path that a shared vault member had set. The button now shows only for http, https and mailto addresses.
- An encrypted export wrote the whole vault, passwords included, in plain text to the vault process log, which Share diagnostic logs includes, and to the system log even with logging off. Export, import and autofill queue commands now log only their size.
- A member of any vault you share could make this device delete a different vault. A request to remove a device or delete a vault now runs only when it comes from a current member of that vault, and a removal only when it names this device.
- Joining a vault now refuses an invite whose vault id is malformed or matches a vault on this device in a different case. On Windows and macOS such an invite paired into the existing vault's storage and corrupted it.

### Changed

- Play versionCode 25.
- Generator: Generate and Copy sit next to the "Generated Password" caption, above the password, as on desktop. The Generator tab has no bottom buttons; when filling in a password field, the bottom keeps only Use Password.
- The vault process runs on react-native-bare-kit 0.16.0, bare-fetch 3, hyperswarm 4.17.2 and hyperdht 6.35.0.

### Removed

- The `--defer @tetherto/swarmconf` flag in `bundle:android`, `bundle:ios` and `bundle:autofill`, and the `:dev` bundle scripts that only added it. vault-core no longer requires that package.
- The F-Droid build: its scripts, the `fdroid` Android flavor and the `android:fdroid` script. Android ships through Play and Forgejo releases.
- The GitHub Actions checks on pull requests and pushes.

### Fixed

- A passkey saved through autofill while the app was working through the autofill queue could be deleted with the queue, so the site had the passkey and Lockwright did not. The app now removes only the queue items it handled.
- Devices that came back from the background at the same moment could stop syncing with each other. Each device now looks for its peers again 3 seconds after it resumes.
- A damaged block in the local vault database crashed the vault process each time a write reached it. The store that hit the error now stops, its actions fail with `STORAGE_CORRUPT` (or `STORAGE_ERROR` for other write failures), and the rest of the app keeps working.
- Two parts of the app opening the encryption store at the same time could leave it locked so every read from it failed until the app restarted. They now share one open, and locking during an unlock closes the store.
- A deleted entry could come back after sync on a slow device and stay in the list. Sync now runs its reconcile steps one at a time, and a delete removes the entry's older-format copy first.
- A master password change that stopped partway, because the app was closed or one vault failed to open, left vaults that neither password opened. The change now records its progress, and the next unlock finishes it: with the new password, or with the old one if the change stopped before the switch. Vaults already stuck from an earlier change are not recovered by this.
- Changing a protected vault's password stored a wrap of a new random key instead of the vault's own key. Unlocking still worked because the app reads the key kept on the device, but the stored wrap did not open the vault. A password change now wraps the vault's key, and a vault changed earlier gets a correct wrap the next time you unlock it with its password.
- Cancelling a pairing just after the other device accepted it left a vault and its network connections open in the background. Cancelling now closes them.
- Connections a site closed after a favicon fetch stayed open in the vault process and piled up. bare-http1 moves to 4.6.3, which fixes it.

## [0.0.34] - 2026-11-01

`2e18e9a33c64916ad54576ff6af442bacbf4509c`

### Changed

- Play versionCode 24.

### Fixed

- Locking, or switching to another vault, while a vault was applying synced changes could crash the vault process with `Cannot read properties of null (reading 'flushing')`. hypercore moves to 11.39.6, which fixes it.
- Quitting the app while the vault database was still opening could crash it. rocksdb-native moves to 3.19.2, which fixes it.

## [0.0.33] - 2026-10-26

`415c39865b5b2a0d2491b3b7b6ad78f659512043`

### Changed

- Play versionCode 23.
- The unique-id, password check, password generator, QR and validator utils come from one package, lockwright-lib-utils.

### Security

- A use-after-free in the network library (host lookups and network-interface watching) could corrupt the vault process's memory and crash it. udx-native moves to 1.22.0, which fixes it.

## [0.0.32] - 2026-10-03

`c76e7f5dd00bb7779c2bc378e1dc1175c5829f5f`

### Added

- Generate button in the Generator makes a new password with the current settings.

### Changed

- Play versionCode 22.
- Build the UI kit from source; pnpm no longer runs install scripts for the UI kit, unique-id or QR packages.

### Fixed

- Generator history names the vault entries that hold each password, including ones saved before labels were stamped.
- Generator history shows as soon as the Generator opens and refreshes when it regains focus.
- Generator history no longer loses entries when another device writes at the same time or has not synced yet.
- A password generated on a device whose clock is behind another device's stays at the top of generator history instead of dropping out.
- Cleared generator history stays cleared when another device or an older app version has not caught up. Generating and using a password at once no longer adds it twice.
- With a category selected, the empty list's Add item button opens that type's create screen, like the + button.
- Android release builds run R8. app.json used a key expo-build-properties ignores. Keep rules now cover the bare-kit JNI bridge, JNA and lazysodium.

## [0.0.31] - 2026-09-30

`c8e4cbca39a0824d6f03f8dc9d487de11d3cd4ba`

### Security

- The KeePass importer's kdbxweb uses @xmldom/xmldom 0.8.15 instead of the unsupported 0.7 line.

### Changed

- Onboarding shows the desktop's animated SVG vault instead of the PearPass lock videos. It holds the open vault under reduced motion.

### Removed

- The Jest mapping for the retired theme-provider package.
- expo-video, expo-transparent-video and 4.7 MB of onboarding lock videos.
- The tether-dev-docs git dependency. The ESLint config lives in the repo, and its plugins are pinned dev dependencies.

## [0.0.30] - 2026-09-26

`78ccbccb70065c4000adbf9b5a9fffe462bd0fc5`

### Security

- The autofill session locks with the app, on screen off, and after one hour at most. It follows the app's auto-lock timeout.
- Android backup is off.
- A native app only sees passkey entries for a site whose assetlinks.json vouches for it.
- expo-av and the RECORD_AUDIO, USE_FINGERPRINT, SYSTEM_ALERT_WINDOW and external-storage permissions are gone.

### Changed

- Play versionCode 20.
- 20 dependencies removed. The haptics layer, the PIN screens, ten unused components, dead autofill client code and about 7 MB of unreferenced assets are deleted. The onboarding video ships per platform.
- Every git dependency is pinned, and the libraries sit on commits without install hooks.

### Fixed

- The test suite and the type check run green.

## [0.0.29] - 2026-09-26

`dc42813535c4961e31f9693a7541de3f80b7abf7`

### Security

- Passkey assertions are bound to the calling app. A browser on Google's privileged list may assert a web origin; any other app gets an apk-key-hash origin the site checks.
- Autofill no longer matches an app or WebView domain by guess. A native app matches only a login that stores its `androidapp://` package.
- Release logs no longer carry vault data on a parse error.
- Vault screens and the fill sheet block screenshots and recents thumbnails.
- A copy with the "Never" clipboard timeout is marked sensitive on Android 13+.
- Cleartext HTTP is off.

### Changed

- Play versionCode 19.
- The revoke sheet says the device keeps reading until the vault is moved.
- Pin lib-data-import `5178ac2` (KDBX size cap, linear CSV split).

### Fixed

- An oversize autofill reply is drained instead of corrupting the next read, and the fill sheet stops re-listing the vault every 150 ms.

## [0.0.28] - 2026-09-24

`651ec59c022888ccbb14d5c44a979ee39bd736d5`

### Changed

- Play versionCode 18.

### Fixed

- Generator history shows each site and entry a generated password was used for.

## [0.0.27] - 2026-09-22

`d70e254eeab8cb114ca335938635a452047a8975`

### Changed

- Play versionCode 17.

- Autofill logs a vault-list reply that does not fit one pipe read: the command, the byte length, and why parsing stopped. The browser crash is still open.

## [0.0.26] - 2026-09-21

`ec25ef988a7947ac468e58726b18eb0e70073196`

### Changed

- Play versionCode 16.

### Fixed

- Unlock-to-fill after fingerprint does not replace the live fill response. That replacement crashed the browser. Empty Personal after activate waits for logins instead of caching an empty unlock.

## [0.0.25] - 2026-09-15

`4e7c54e87feea739d4d360e35f6a9dbfc80e32da`

### Changed

- Play versionCode 15.

### Fixed

- Unlock-to-fill keeps the sheet when the vault worklet dies after unlock, instead of showing an empty Personal list.

## [0.0.24] - 2026-09-11

`4b889ab19581cd1c1393e5bbf0fdcf1cec0ad7a4`

### Changed

- Play versionCode 14.

### Fixed

- Unlock-to-fill lists the GitHub logins already in Personal. Backgrounding the app releases vault files so fill can read them.
- github.com still in the search field is the page, not a typed exclusive search.
- Fill sheet sits over Vivaldi: dedicated task, shorter height, full width.

## [0.0.23] - 2026-09-10

`f674ba47ac1c2ca5fdc674ebadbebc7563d40d7b`

### Changed

- Play versionCode 13.

### Fixed

- Unlock-to-fill keeps the sheet when the keyboard opens. Typing no longer drops the host into recents.
- Prefill of the page is not a typed search. A login titled GitHub still shows when the URI list missed the site.

## [0.0.22] - 2026-09-06

`f7ea6444b70cd14fb5d024072ae34de142c08eed`

### Changed

- Play versionCode 12.

### Fixed

- Unlock-to-fill floats over the browser. Vivaldi no longer minimizes under a full Lockwright window.
- Unlock-to-fill search field shows the page or app being matched. Edit it to find the login (type `github.com` when Vivaldi sent no page).
- Unlock-to-fill from Vivaldi (and other browsers) no longer guesses the browser vendor site when the page domain is missing.
- `androidapp://com.github.android` matches `github.com` in a browser.

## [0.0.21] - 2026-09-05

`0a5877bb714a8cae30fd19966cf6808e92c8b067`

### Changed

- Play versionCode 11.

### Fixed

- Login URIs store as typed. Edit unwraps glued `https://androidapp://` so Save writes the app URI.
- Unlock-to-fill matches `androidapp://` package URIs and searches website fields.

## [0.0.20] - 2026-09-05

`00ca6a1ef5fd79cab19fc35ea33d514a21e51c7d`

### Changed

- Unlock does not wait on Autobase catching up other writers.

## [0.0.19] - 2026-09-04

`5adbf7d9490cadf272f66864bba042717b44313e`

### Changed

- Play versionCode 8, then 9, then 10.

### Fixed

- Unlock-to-fill no longer generates a TOTP for every login before URI search.
- Authenticator asks for OTP codes. Home list does not.

## [0.0.18] - 2026-09-02

`ea23b521f63467ebebb11c3a1db471f11763ba37`

### Changed

- Play versionCode 6, then 7.

### Fixed

- Autofill sheet restyled with hatch brass.
- Unlock-to-fill stays open across a fingerprint prompt.

## [0.0.17] - 2026-09-02

`9da0527af89de74b9b5f37409c5b6fc339ac8e73`

### Fixed

- A locked initialized vault counts as set up. Unlock-to-fill setup no longer loops.

[unreleased]: https://github.com/Dexterity-Works/lockwright-app-mobile/compare/78ccbccb70065c4000adbf9b5a9fffe462bd0fc5...HEAD
[0.0.30]: https://github.com/Dexterity-Works/lockwright-app-mobile/compare/dc42813535c4961e31f9693a7541de3f80b7abf7...78ccbccb70065c4000adbf9b5a9fffe462bd0fc5
[0.0.29]: https://github.com/Dexterity-Works/lockwright-app-mobile/compare/651ec59c022888ccbb14d5c44a979ee39bd736d5...dc42813535c4961e31f9693a7541de3f80b7abf7
[0.0.28]: https://github.com/Dexterity-Works/lockwright-app-mobile/compare/d70e254eeab8cb114ca335938635a452047a8975...651ec59c022888ccbb14d5c44a979ee39bd736d5
[0.0.27]: https://github.com/Dexterity-Works/lockwright-app-mobile/compare/ec25ef988a7947ac468e58726b18eb0e70073196...d70e254eeab8cb114ca335938635a452047a8975
[0.0.26]: https://github.com/Dexterity-Works/lockwright-app-mobile/compare/4e7c54e87feea739d4d360e35f6a9dbfc80e32da...ec25ef988a7947ac468e58726b18eb0e70073196
[0.0.25]: https://github.com/Dexterity-Works/lockwright-app-mobile/compare/4b889ab19581cd1c1393e5bbf0fdcf1cec0ad7a4...4e7c54e87feea739d4d360e35f6a9dbfc80e32da
[0.0.24]: https://github.com/Dexterity-Works/lockwright-app-mobile/compare/f674ba47ac1c2ca5fdc674ebadbebc7563d40d7b...4b889ab19581cd1c1393e5bbf0fdcf1cec0ad7a4
[0.0.23]: https://github.com/Dexterity-Works/lockwright-app-mobile/compare/f7ea6444b70cd14fb5d024072ae34de142c08eed...f674ba47ac1c2ca5fdc674ebadbebc7563d40d7b
[0.0.22]: https://github.com/Dexterity-Works/lockwright-app-mobile/compare/0a5877bb714a8cae30fd19966cf6808e92c8b067...f7ea6444b70cd14fb5d024072ae34de142c08eed
[0.0.21]: https://github.com/Dexterity-Works/lockwright-app-mobile/compare/00ca6a1ef5fd79cab19fc35ea33d514a21e51c7d...0a5877bb714a8cae30fd19966cf6808e92c8b067
[0.0.20]: https://github.com/Dexterity-Works/lockwright-app-mobile/compare/5adbf7d9490cadf272f66864bba042717b44313e...00ca6a1ef5fd79cab19fc35ea33d514a21e51c7d
[0.0.19]: https://github.com/Dexterity-Works/lockwright-app-mobile/compare/ea23b521f63467ebebb11c3a1db471f11763ba37...5adbf7d9490cadf272f66864bba042717b44313e
[0.0.18]: https://github.com/Dexterity-Works/lockwright-app-mobile/compare/9da0527af89de74b9b5f37409c5b6fc339ac8e73...ea23b521f63467ebebb11c3a1db471f11763ba37
[0.0.17]: https://github.com/Dexterity-Works/lockwright-app-mobile/compare/1f2fa5c1e1a77bc55ad6b41fd6568fc1567e6c4e...9da0527af89de74b9b5f37409c5b6fc339ac8e73
