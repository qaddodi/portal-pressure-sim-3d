# GPU robustness (WP10)

Two bugs reached an iPhone that no node test could see: a redeclared vertex attribute (the Circuit block and the vessel both declared `rk`, 19 Nov: every vessel vanished) and a tube of
no radius (NaN geometry: the black varix spindle). Three layers now stand between a shader and the owner's device.

1. **`tests/glsl-compile.test.ts` (node, about a second).** `src/debug/gl-programs.ts` rebuilds the source three.js hands the driver (its prefix, then ours) for every program: the
   ShaderMaterials found on `new CelScene().scene` (hidden views included), the late ones (Circuit resistors, dye), and the raw ones (charts, Doppler, FibroScan). Each goes through
   **glslang**, the Khronos reference compiler (`apt-get install glslang-tools` or `brew install glslang`; without it the compile tests skip with a note). The same file checks that no
   program declares a name twice or one three.js declares, that every uniform a shader declares is in its material with a value, and that no program asks for more than the ES 3.0 floor
   (16 attributes, 15 varying vectors, 16 samplers, 256 / 224 uniform vectors). It fails on the pre-`c1013dc` vessel shader with `'rk' : redefinition`.
   **A new shader**: put its file in `GL_FILES` in `src/debug/gl-registry.ts` (a test fails until you do) and, if the scene graph does not hold its material at start, register its program there.
2. **`?gl` on the device.** One line per program, green or red, with this device's driver log, the device's limits (attributes, varyings, uniforms, texture units, highp in the fragment
   stage) and Copy. ShaderMaterial programs are built by three.js itself (`renderer.compileAsync` over the whole scene), the rest from their text on the same context. It makes no context
   of its own (the app makes two, ever). Open it once per build on the iPhone, the iPad and the Mac.
3. **Fail loud.** `src/scene/gl/shader-guard.ts` answers `renderer.debug.onShaderError`: the meshes that wore the refused program are drawn flat in their own tone colour (a veil is not drawn),
   the `?perf` bar shows a red pill (`vessel shader failed: 1`), `?perf`'s Copy text leads with it, and the bug packet's first finding names it with the driver's log.

**Pixel ratio and anti-aliasing** (`src/scene/quality.ts`, `src/scene/post-aa.ts`; GFX-02, owner's choice 2 Dec 2026): the figure draws only at a ratio the screen divides by a whole number (`ratioLadder`:
the screen's ratio over 1, 2, 3 ..., from 1x to `MAX_FIGURE_DPR` 2x), so the browser never resamples an ink line: 2x on a 2x Mac or iPad, 1.5x on a 3x iPhone (a capture will decide whether it goes to 3x). The Figure
detail steps aim at rungs of that ladder (Soft the 1x floor, Standard the rung nearest 1.5x, Sharp the top), and a governor notch is one rung down it. Edges are taken by a **4x multisampled render target**
(`WebGLRenderTarget({ samples: 4 })`, resolved by three after each draw and copied to the canvas by one full-screen pass); the canvas itself is never multisampled. Fallbacks: no samples offered (fewer than 2) draws
the same target with FXAA (`?aa=fxaa` shows it on purpose); a refused FXAA program resolves with the plain copy; a refused copy makes the canvas again with a depth buffer and a stencil (`PostAA.onDirect`) and the
figure draws straight to it. `?perf` names the canvas ratio and what takes the edges. Tests: `tests/figure-detail.test.ts`, `tests/post-aa.test.ts`.

## Plan 41: the gate over every program (22 Nov 2026)

`tests/shader-bindings.test.ts` checks every shader the app draws with (125 programs and variants), built by one loader, `tests/gl-all-programs.ts` (the organs, the micro views, the late classes, three's per-mesh prefix via `assemble(m, { vcol, valpha, inst, instcol })`, the skin's diagnostics, the stand-ins). Per program: nothing undeclared, samplers unique and declared (preprocessed text), every live uniform in the material with the right kind and length, vertex outs equal fragment ins, no derivative or implicit-LOD texture call after a discard (`tests/gl-derivative.ts`), the budget with the vessel pinned at 16 attributes and 15 varyings (`VESSEL_PIN` in `tests/gl-gate.ts`: any change is a named decision in a plan), raw hosts' uniform lists, and `precision highp sampler2D` on raw fragment shaders (`src/ui/tests/highp-samplers.js`). Liveness fixtures make each check fail on a wrong program. It takes about 3 minutes in node, so run it only when a shader or material file changed.
