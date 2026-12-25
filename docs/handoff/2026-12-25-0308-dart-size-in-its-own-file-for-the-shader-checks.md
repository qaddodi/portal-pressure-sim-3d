# dart size in its own file for the shader checks

Logged: 25 Dec 2026 3:08 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** 28610d1d made the dart size uniform a plain object; `glsl-compile.test.ts` and `shader-bindings.test.ts` want a vec4 uniform's value to be a vector, and went red on 7118c0e5.
**Fix:** `CHEV_UNIFORMS` is in `blood/chevron-uniforms.ts` as a `Vector4` again; `chevron-glsl.ts`, which the route worker reaches, still imports no three.
**To test:** `node --test tests/glsl-compile.test.ts tests/shader-bindings.test.ts tests/worker-math.test.ts`.
**Open:** on 7118c0e5 the WebKit walk also read a blank Sinusoid view in iPhone free play. It passed on dc2d1fa2; cause not known, read the next server run.
