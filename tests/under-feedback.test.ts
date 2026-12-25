// ROOT CAUSE of the black stomach (owner, 2 Dec 2026: "black endoscopy of stomach"; the card pictures' context said "Feedback loop formed between Framebuffer and active Texture"): the stomach's
// field is drawn once into a texture and then copied into the chart. On the first draw it bound its new framebuffer to attach the texture and only THEN read "what was bound" to put back
// afterwards, so it put back its own framebuffer: the copy drew the texture into itself, WebGL refused the draw, and the disc stayed black. A picture that draws into a texture now does it
// only through drawIntoTexture (charts/gl.ts), which takes the texture off every unit and binds the chart's own target back by name. This test runs the pictures under the shapes on a GL
// that keeps state and fails any draw that reads a texture attached to the framebuffer it writes, or that leaves the chart's picture anywhere but the chart's own target.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gastricUnder } from '../src/ui/tests/endo/gastric-under.ts';
import { endoUnder } from '../src/ui/tests/endo/endo-under.ts';
import { drawIntoTexture } from '../src/ui/charts/gl.ts';
import { spectrumUnder } from '../src/ui/tests/doppler/spectrum-gl.ts';
import { elastogramUnder } from '../src/ui/tests/fibro/kit/fibro-gl.js';
import { elastogramInputs } from '../src/ui/tests/fibro/kit/fibro-model.js';

const { F: FIELDS } = elastogramInputs();

/** A WebGL2 stand-in that keeps the bindings a feedback loop is made of, and records every draw. */
function fakeGL() {
  let id = 0;
  const obj = (kind: string) => ({ kind, id: ++id });
  const units = new Map<number, unknown>(); let unit = 0x84C0;
  let fb: { kind: string; att?: unknown } | null = null;
  const enabled = new Set<number>();
  const draws: { fb: unknown; loop: boolean }[] = [];
  const C = {
    TEXTURE0: 0x84C0, TEXTURE1: 0x84C1, TEXTURE_2D: 0x0DE1, FRAMEBUFFER: 0x8D40, ACTIVE_TEXTURE: 0x84E0, TEXTURE_BINDING_2D: 0x8069, FRAMEBUFFER_BINDING: 0x8CA6,
    SCISSOR_TEST: 0x0C11, STENCIL_TEST: 0x0B90, BLEND: 0x0BE2, COMPILE_STATUS: 1, LINK_STATUS: 2, VERTEX_SHADER: 3, FRAGMENT_SHADER: 4, ARRAY_BUFFER: 5, STATIC_DRAW: 6, TRIANGLES: 7,
    RGBA32F: 8, RGBA8: 9, RGBA: 10, FLOAT: 11, UNSIGNED_BYTE: 12, NEAREST: 13, TEXTURE_MIN_FILTER: 14, TEXTURE_MAG_FILTER: 15, TEXTURE_WRAP_S: 16, TEXTURE_WRAP_T: 17, CLAMP_TO_EDGE: 18,
    COLOR_ATTACHMENT0: 19,
  };
  const gl: Record<string, unknown> = {
    ...C,
    isContextLost: () => false,
    createShader: () => obj('shader'), createProgram: () => obj('program'), createBuffer: () => obj('buffer'), createVertexArray: () => obj('vao'),
    createTexture: () => obj('texture'), createFramebuffer: () => obj('framebuffer'),
    getShaderParameter: () => true, getProgramParameter: () => true, getUniformLocation: (_p: unknown, n: string) => ({ n }),
    activeTexture: (u: number) => { unit = u; },
    bindTexture: (_t: number, tex: unknown) => { units.set(unit, tex); },
    bindFramebuffer: (_t: number, f: { kind: string; att?: unknown } | null) => { fb = f; },
    framebufferTexture2D: (_a: number, _b: number, _c: number, tex: unknown) => { if (fb) fb.att = tex; },
    getParameter: (p: number) => (p === C.ACTIVE_TEXTURE ? unit : p === C.TEXTURE_BINDING_2D ? units.get(unit) ?? null : p === C.FRAMEBUFFER_BINDING ? fb : 0),
    enable: (c: number) => enabled.add(c), disable: (c: number) => enabled.delete(c), isEnabled: (c: number) => enabled.has(c),
    deleteTexture: () => undefined, deleteFramebuffer: () => undefined,
    drawArrays: () => { draws.push({ fb, loop: !!fb?.att && [...units.values()].includes(fb.att) }); },
  };
  const proxy = new Proxy(gl, { get: (t, k: string) => (k in t ? t[k] : () => undefined) });
  return { gl: proxy as unknown as WebGL2RenderingContext, draws, bound: () => fb };
}

const st = { grow: 1, lay: { GOV2: 0, IGV1: 1 }, red: 1, glue: 0, blood: 0, tear: { x: 0, y: 0 }, cast: { x: 0, y: 0, r: 0 } };

test('the stomach\'s field: its first draw, a redraw with new inputs and a copy never read the texture they write, and the copy lands on the chart\'s own target', () => {
  const f = fakeGL();
  let s = st;
  const under = gastricUnder(() => ({ st: s, size: 300 }), () => assert.fail('the program failed'));
  under(f.gl, 600, 600, 1);
  s = { ...st, blood: 1 };
  under(f.gl, 600, 600, 1);
  under(f.gl, 600, 600, 1);
  under(f.gl, 800, 800, 1);
  assert.ok(f.draws.length >= 7, `${f.draws.length} draws`);
  assert.deepEqual(f.draws.filter((d) => d.loop), [], 'no draw reads the texture attached to the framebuffer it writes');
  assert.equal(f.draws.at(-1)!.fb, null, 'the last draw is the copy, into the chart\'s own target');
  assert.equal(f.bound(), null, 'the chart\'s target is bound after the picture');
  // (the very first frame: render into the texture, then copy into the chart)
  assert.notEqual(f.draws[0]!.fb, null); assert.equal(f.draws[1]!.fb, null);
});

test('drawIntoTexture takes the texture off every unit before it writes it, and binds the chart\'s target back after', () => {
  const f = fakeGL(), g = f.gl, tex = g.createTexture()!, fbo = g.createFramebuffer()!;
  g.bindFramebuffer(g.FRAMEBUFFER, fbo); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tex, 0);
  // (the texture left bound on two units, and the framebuffer left bound, as a careless caller would)
  g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, tex); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tex);
  drawIntoTexture(g, fbo, tex, 64, () => g.drawArrays(g.TRIANGLES, 0, 3));
  assert.deepEqual(f.draws.map((d) => d.loop), [false]);
  assert.equal(f.bound(), null);
});

test('the esophagus\'s field draws straight into the chart\'s target', () => {
  const f = fakeGL();
  const under = endoUnder(() => ({ st: { grow: 1, vis: 1, red: 0, cols: [], def: [0, 0, 0, 0], kn: [] } as never, size: 300 }) as never, () => undefined);
  under(f.gl, 600, 600, 1);
  assert.deepEqual(f.draws.filter((d) => d.loop || d.fb !== null), []);
});

test('a pane mounted again on the same context makes no new program, buffer or texture, and marches its own field', () => {
  const f = fakeGL(), made: string[] = [], g = f.gl as unknown as Record<string, (...a: unknown[]) => unknown>;
  const gl = new Proxy(g, { get: (t, k: string) => (/^create/.test(k) ? (...a: unknown[]) => { made.push(k); return t[k]!(...a); } : t[k]) }) as unknown as WebGL2RenderingContext;
  const field = () => gastricUnder(() => ({ st, size: 300 }), () => assert.fail('the program failed'));
  const scope = () => endoUnder(() => ({ st: { grow: 1, vis: 1, red: 0, cols: [], def: [0, 0, 0, 0], kn: [] } as never, size: 300 }) as never, () => undefined);
  const spectrum = () => spectrumUnder(() => ({ dx: 0, dy: 0, RW: 8, RH: 8, colA: new Float32Array(32), colB: new Float32Array(32) }) as never, () => assert.fail('the program failed'), () => 0);
  const map = () => { const u = elastogramUnder(FIELDS); u.set({ NB: 1, t0: 0, N: 140, c: 1, t: 0, rad: 0 } as never); return u; };
  for (const make of [field, scope, spectrum, map]) make()(gl, 600, 600, 1);
  const first = made.length;
  assert.ok(first > 0);
  made.length = 0;
  const before = f.draws.length;
  for (const make of [field, scope, spectrum, map]) make()(gl, 600, 600, 1);
  assert.deepEqual(made, []);
  // (the stomach's field is marched into its texture and then copied, as a new pane always did)
  assert.ok(f.draws.slice(before).some((d) => d.fb !== null));
  // (a context made again makes them again)
  field()(gl, 600, 600, 2);
  assert.ok(made.length > 0);
});
