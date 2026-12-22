# Shader check: three markers the dead code sweep removed are back

**Problem.** The sweep removed `GL_ON_SCENE_GRAPH` (ascites pool, focus reveal) and the hull's `GL_PROGRAMS`. Nothing imports them; the shader check reads them by name. The server gate went red, and the hull's back-sheet program was no longer compiled.

**Fix.** Restored all three. The compiled program list matches the one from before the sweep, and a hull test now pins both programs.

**To test.** `node --test tests/glsl-compile.test.ts`. Nothing on screen. Pushed, not yet seen.
