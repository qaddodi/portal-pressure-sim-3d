# theme flash at startup

Logged: 21 Dec 2026 8:52 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "I'm using black theme, but for some reason on iphone it always starts with dark theme then switches to black."
**Fix:** since 20 Dec (6517f01e) settings are saved under the page folder's prefix, but index.html's first script still read the plain key, so every saved look first painted as the device's Light or Dark.
It now reads the app's key (the plain one as fallback). The Home Screen launch picture was also only Light or Dark: there is now one per look, swapped in at boot and on a change in Settings.
**To test:** choose Black, reload: black from the first frame. From the Home Screen icon, remove it and add it again first (iOS takes the picture then; not checked on a device).
`node --test tests/boot-look.test.ts tests/startup-images.test.ts`
