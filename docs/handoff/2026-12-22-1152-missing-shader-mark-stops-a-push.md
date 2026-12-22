# missing shader mark stops a push

Logged: 22 Dec 2026 11:52 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the server gate went red on 6ea0b33a: a sweep for unused exports had removed three marks the shader compile check reads by name (`GL_ON_SCENE_GRAPH` in the ascites pool and the focus reveal, the hull's `GL_PROGRAMS`; restored by its own thread in 3e6c8ca1). The check that catches it sits in `tests/glsl-compile.test.ts`, which takes three minutes and is left to the server (`tests/global-slow.json`), so no push gate ran it and the red reached the preview.
**Fix:** one more case in `tests/gl-unique-names.test.ts` (a second): every scanned file that holds GLSL and is not on the hand list must give its programs or say the scene graph holds them. The file now reads the scan, so it is a tree-wide test and every push runs it. With the marks taken out again it fails and names the two files.
**To test:** `node --test tests/gl-unique-names.test.ts`. Nothing on screen. Could still be wrong: a removed `GL_PROGRAMS` beside a `_VS`/`_FS` pair still gives one program, so a lost variant is caught only by a test of that file (the hull has one).
