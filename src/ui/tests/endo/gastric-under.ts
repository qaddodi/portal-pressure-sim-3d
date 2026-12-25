// The retroflexed stomach's picture, ray-marched per pixel (gastric-shader.ts) on the shared chart drawer's context under the chart's shapes, as the esophagus's field is (endo-under.ts):
// the same square, the same cut, the same even side. What it reads is the gastric motion's state (gastric-motion.ts): the varices' pieces are written into a small float texture each time
// they change, sized by the varix and weighted by how much of each type shows.
//
// The march is drawn into a texture once and copied while its inputs hold (the same program with uCopy): a bleed's jet animating over the field, a sheet gliding, costs one copy a frame.
// The texture is written only through drawIntoTexture (charts/gl.ts), which takes it off every unit and puts the chart's own target back by name (2 Dec: reading the bound framebuffer AFTER
// binding the new one to attach it sent the copy back into the texture it read, a feedback loop, and the field stayed black).
import { drawIntoTexture, chartTarget, onContext, type Under } from '../../charts/gl.ts';
import { GASTRIC_PROGRAM, takeWarm } from '../../../boot/warm-programs.ts';
import { fieldBox } from './scope-geometry.ts';
import { CASTS, GASTRIC_VS, MAX_PIECES, SPOTS, gastricShaderSource } from './gastric-shader.ts';
import { SARIN_TYPES, type SarinType } from './gastric-layout.ts';
import { scene, type V3 } from './gastric-scene.ts';
import type { GastricState } from './gastric-motion.ts';

const UNIS = ['uSize', 'uOrigin', 'uRed', 'uGlue', 'uBleed', 'uCopy', 'uVx', 'uPrev', 'uRange', 'uVB', 'uCast', 'uSpot', 'uTrail'] as const;
interface Built {
  gl: WebGL2RenderingContext; gen: number; prog: WebGLProgram; U: Record<string, WebGLUniformLocation | null>; vao: WebGLVertexArrayObject; buf: WebGLBuffer;
  vx: WebGLTexture; fbo: WebGLFramebuffer | null; prev: WebGLTexture | null; side: number; key: string;
  /** the picture whose state `key` is of */
  of: object | null;
}

function build(gl: WebGL2RenderingContext, gen: number): Built {
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`gastric shader: ${gl.getShaderInfoLog(s)}`);
    return s;
  };
  // (the preload ladder compiled this program beside the page, on this same context: src/boot/warm-programs.ts)
  let prog = takeWarm(GASTRIC_PROGRAM, gl, gen);
  if (!prog) {
    prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, GASTRIC_VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, gastricShaderSource()));
    gl.bindAttribLocation(prog, 0, 'p');
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(`gastric program: ${gl.getProgramInfoLog(prog)}`);
  }
  const U: Record<string, WebGLUniformLocation | null> = {};
  for (const n of UNIS) U[n] = gl.getUniformLocation(prog, n);
  const buf = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  const vx = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, vx);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 2, MAX_PIECES, 0, gl.RGBA, gl.FLOAT, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) {
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
  gl.bindTexture(gl.TEXTURE_2D, null);
  return { gl, gen, prog, U, vao, buf, vx, fbo: null, prev: null, side: 0, key: '', of: null };
}

/** One draw's inputs, from the gastric state (pure: the test reads it). */
export interface GastricInputs {
  /** two texels a piece: (a.xyz, ra), (b.xyz, rb) */
  pieces: Float32Array;
  range: [number, number, number, number];
  bounds: Float32Array;
  cast: Float32Array;
  spot: Float32Array;
  trail: [number, number, number, number];
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number, out: Float32Array, k: number) => { out[k] = lerp(a[0], b[0], t); out[k + 1] = lerp(a[1], b[1], t); out[k + 2] = lerp(a[2], b[2], t); };

/** The varices' pieces sized by the varix (grow: 0 the smallest, 1 the largest) and weighted by how much of each type shows (a type that leaves sinks into the wall). */
export function gastricInputs(st: GastricState, out?: GastricInputs): GastricInputs {
  const o = out ?? {
    pieces: new Float32Array(MAX_PIECES * 8), range: [0, 0, 0, 0], bounds: new Float32Array(8),
    cast: new Float32Array(CASTS * 4), spot: new Float32Array(SPOTS * 4), trail: [0, 0, 0, 0],
  };
  const sc = scene(), g = Math.min(1, Math.max(0, st.grow));
  let i = 0, heavy: SarinType | null = null;
  for (let k = 0; k < SARIN_TYPES.length; k++) {
    const t = SARIN_TYPES[k]!;
    const L = sc.types[t], w = st.lay[t], start = i;
    if (w > 0.001 && (!heavy || w > st.lay[heavy])) heavy = t;
    let cx = 0, cy = 0, cz = 0, m = 0;
    for (const q of L.pieces) {
      if (i >= MAX_PIECES) break;
      const b = i * 8, ra = lerp(q.ra0, q.ra1, g) * w, rb = lerp(q.rb0, q.rb1, g) * w;
      lerp3(q.a0, q.a1, g, o.pieces, b); o.pieces[b + 3] = ra;
      lerp3(q.b0, q.b1, g, o.pieces, b + 4); o.pieces[b + 7] = rb;
      if (ra + rb > 1e-4) { cx += o.pieces[b]!; cy += o.pieces[b + 1]!; cz += o.pieces[b + 2]!; m++; }
      i++;
    }
    o.range[k * 2] = start; o.range[k * 2 + 1] = w > 0.001 ? i - start : 0;
    // (the bound: a sphere round every piece that stands, with room for the lumps)
    let R = 0;
    if (m) { cx /= m; cy /= m; cz /= m; }
    for (let j = start; j < i; j++) {
      const b = j * 8;
      for (const e of [0, 4]) if (o.pieces[b + e + 3]! > 0) R = Math.max(R, Math.hypot(o.pieces[b + e]! - cx, o.pieces[b + e + 1]! - cy, o.pieces[b + e + 2]! - cz) + o.pieces[b + e + 3]!);
    }
    o.bounds.set([cx, cy, cz, m && w > 0.001 ? R + 0.05 : 0], k * 4);
  }
  o.cast.fill(0); o.spot.fill(0);
  const hv = heavy as SarinType | null;
  if (hv) {
    const L = sc.types[hv], c = new Float32Array(3);
    lerp3(L.cast[0], L.cast[1], g, c, 0);
    const r = lerp(L.castR[0], L.castR[1], g) * st.glue;
    // (the cast: one lump at the puncture and two smaller ones beside it, extruding)
    const off: [number, number, number, number][] = [[0, 0, 0, 1], [0.12, 0.10, -0.05, 0.62], [-0.10, 0.12, -0.04, 0.45]];
    off.forEach(([dx, dy, dz, k], j) => o.cast.set([c[0]! + dx * r * 2, c[1]! + dy * r * 2, c[2]! + dz * r * 2, r * k], j * 4));
    L.spots.slice(0, SPOTS).forEach((s, j) => {
      const amt = lerp(s.show0, 1, g);
      o.spot.set([lerp(s.at[0][0], s.at[1][0], g), lerp(s.at[0][1], s.at[1][1], g), 0.016 * (0.8 + 0.4 * ((j * 7) % 5) / 4), amt], j * 4);
    });
    o.trail = [lerp(L.tear[0][0], L.tear[1][0], g), lerp(L.tear[0][1], L.tear[1][1], g), L.poolEdge[0], L.poolEdge[1]];
  }
  return o;
}

const builtOn = onContext(build);

/** What the picture is drawn from: the gastric state and the chart's box in CSS px. */
export interface GastricDraw { st: GastricState; size: number }

/** The stomach as the picture under the chart's shapes; `read` gives the state of this draw (null draws nothing), `onFail` is called once if the program cannot be made. */
export function gastricUnder(read: () => GastricDraw | null, onFail: () => void = () => undefined): Under {
  let failed = false, inp: GastricInputs | undefined;
  const me = {};
  return (gl, pw, ph, gen) => {
    const d = read();
    if (!d || failed) return;
    try {
      const g = gl as WebGL2RenderingContext;
      const b = builtOn(g, gen);
      // (another pane's field is in the texture: this one marches its own, as a new pane always has)
      if (b.of !== me) { b.of = me; b.key = ''; }
      const { side, o } = fieldBox(pw, d.size), s = d.st;
      const q = (x: number) => Math.round(x * 512);
      const key = [side, q(s.grow), q(s.lay.GOV2), q(s.lay.IGV1), q(s.red), q(s.glue), q(s.blood)].join('|');
      g.useProgram(b.prog);
      g.disable(g.BLEND);
      g.bindVertexArray(b.vao);
      const draw = (copy: boolean, ox: number, oy: number) => {
        g.uniform1f(b.U.uSize!, side); g.uniform2f(b.U.uOrigin!, ox, oy); g.uniform1f(b.U.uCopy!, copy ? 1 : 0);
        g.drawArrays(g.TRIANGLES, 0, 3);
      };
      if (key !== b.key || !b.prev) {
        // (the field into its own texture: the inputs changed)
        if (!b.prev || b.side !== side) {
          if (b.prev) g.deleteTexture(b.prev);
          if (b.fbo) g.deleteFramebuffer(b.fbo);
          b.prev = g.createTexture()!;
          g.bindTexture(g.TEXTURE_2D, b.prev);
          g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, side, side, 0, g.RGBA, g.UNSIGNED_BYTE, null);
          g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST);
          g.bindTexture(g.TEXTURE_2D, null);
          b.fbo = g.createFramebuffer()!;
          g.bindFramebuffer(g.FRAMEBUFFER, b.fbo);
          g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, b.prev, 0);
          g.bindFramebuffer(g.FRAMEBUFFER, chartTarget(g));
          b.side = side;
        }
        inp = gastricInputs(s, inp);
        g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, b.vx);
        g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, 2, MAX_PIECES, g.RGBA, g.FLOAT, inp.pieces);
        g.uniform1i(b.U.uVx!, 0);
        g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, null); g.uniform1i(b.U.uPrev!, 1);
        g.uniform1f(b.U.uRed!, s.red); g.uniform1f(b.U.uGlue!, s.glue); g.uniform1f(b.U.uBleed!, s.blood);
        g.uniform4i(b.U.uRange!, ...inp.range); g.uniform4fv(b.U.uVB!, inp.bounds); g.uniform4fv(b.U.uCast!, inp.cast); g.uniform4fv(b.U.uSpot!, inp.spot);
        g.uniform4f(b.U.uTrail!, ...inp.trail);
        drawIntoTexture(g, b.fbo!, b.prev, side, () => draw(false, 0, 0));
        b.key = key;
      }
      // (then the copy, into the chart's square; GL counts rows from the bottom)
      g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, b.prev); g.uniform1i(b.U.uPrev!, 1);
      g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, b.vx); g.uniform1i(b.U.uVx!, 0);
      g.viewport(o, ph - o - side, side, side);
      draw(true, o, ph - o - side);
      g.bindVertexArray(null);
      g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, null);
      g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, null);
      g.useProgram(null);
      g.viewport(0, 0, pw, ph);
    } catch { failed = true; onFail(); }
  };
}
