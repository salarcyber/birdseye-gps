# The phone app

The same GPS as the website, wrapped with Capacitor so the phone lets it do three things a web page can't:

- keep giving directions while another app (DoorDash) is on screen or the phone is locked
- open and guide with no signal
- use the phone's own voice in the background

`scripts/web.mjs` copies the website into `www/` with its libraries inside. `scripts/setup.mjs ios|android` makes the phone project. The phone-only code is `../native.js`.

GitHub builds both on every change (Actions, "Phone app"). Each run has two downloads: the Android app (`.apk`, installs directly) and the iPhone app (`.ipa`, unsigned: it needs an Apple signature before an iPhone accepts it).

To build by hand: Node 24, `npm ci`, `node scripts/setup.mjs android`, then `cd android && ./gradlew assembleDebug`. iPhone builds need a Mac with Xcode.

No keys belong in this folder. Each person types their own in the app's Settings, as on the website.
