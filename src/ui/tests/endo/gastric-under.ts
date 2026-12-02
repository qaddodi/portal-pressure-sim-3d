// The retroflexed stomach's picture, shaded per pixel (gastric-shader.ts) on the shared chart drawer's context under the chart's shapes, as the esophagus's field is (endo-under.ts):
// the same square, the same cut, the same even side. What it reads is the gastric motion's state (gastric-motion.ts); the layout's lobes and columns are given each draw with their weights.
import type { Under } from '../../charts/gl.ts';
import { GASTRIC_PROGRAM, takeWarm } from '../../../boot/warm-programs.ts';
import { fieldBox } from './scope-geometry.ts';
import { GASTRIC_VS, gastricShaderSource } from './gastric-shader.ts';
import { CAPS, GASTRIC_LAYOUT, LOBES, SARIN_TYPES } from './gastric-layout.ts';
import type { GastricState } from './gastric-motion.ts';

const UNIS = ['uSize', 'uOrigin', 'uRed', 'uGlue', 'uBleed', 'uTear', 'uCast', 'uLobe', 'uCapA', 'uCapR'] as const;
interface Built { gl: WebGL2RenderingContext; gen: number; prog: WebGLProgram; U: Record<string, WebGLUniformLocation | null>; vao: WebGLVertexArrayObject; buf: WebGLBuffer }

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
  return { gl, gen, prog, U, vao, buf };
}

/** The uniforms of one draw: every type's lobes and columns, each weighted by how much of that type shows and sized by the varix (pure: the test reads it). */
export function gastricUniforms(st: GastricState, out = { lobe: new Float32Array(LOBES * 4), capA: new Float32Array(CAPS * 4), capR: new Float32Array(CAPS * 4) }) {
  // (a small varix: smaller lobes, lower; a large one: the mock's size)
  const rk = 0.55 + 0.45 * st.grow, hk = 0.45 + 0.55 * st.grow;
  let li = 0, ci = 0;
  for (const t of SARIN_TYPES) {
    const w = st.lay[t] * hk, L = GASTRIC_LAYOUT[t];
    // (a cluster draws in toward its centre as it shrinks; written in place: a draw makes no arrays)
    for (const c of L.clusters) for (const l of c.lobes) {
      const k = li * 4, o = out.lobe;
      o[k] = c.x + (l.x - c.x) * rk; o[k + 1] = c.y + (l.y - c.y) * rk; o[k + 2] = l.r * rk; o[k + 3] = w; li++;
    }
    for (const c of L.caps) {
      const k = ci * 4, a = out.capA, r = out.capR;
      a[k] = c.ax; a[k + 1] = c.ay; a[k + 2] = c.bx; a[k + 3] = c.by;
      r[k] = c.ra * rk; r[k + 1] = c.rb * rk; r[k + 2] = w; r[k + 3] = 0; ci++;
    }
  }
  return out;
}

/** What the picture is drawn from: the gastric state and the chart's box in CSS px. */
export interface GastricDraw { st: GastricState; size: number }

/** The stomach as the picture under the chart's shapes; `read` gives the state of this draw (null draws nothing), `onFail` is called once if the program cannot be made. */
export function gastricUnder(read: () => GastricDraw | null, onFail: () => void = () => undefined): Under {
  let b: Built | null = null, failed = false;
  const bufs = { lobe: new Float32Array(LOBES * 4), capA: new Float32Array(CAPS * 4), capR: new Float32Array(CAPS * 4) };
  return (gl, pw, ph, gen) => {
    const d = read();
    if (!d || failed) return;
    try {
      const g = gl as WebGL2RenderingContext;
      if (!b || b.gl !== g || b.gen !== gen) b = build(g, gen);
      // (the esophagus's square: an even side, the same margin each side; GL counts rows from the bottom)
      const { side, o } = fieldBox(pw, d.size), s = d.st;
      g.useProgram(b.prog);
      g.disable(g.BLEND);
      g.viewport(o, ph - o - side, side, side);
      g.uniform1f(b.U.uSize!, side); g.uniform2f(b.U.uOrigin!, o, ph - o - side);
      g.uniform1f(b.U.uRed!, s.red); g.uniform1f(b.U.uGlue!, s.glue); g.uniform1f(b.U.uBleed!, s.blood);
      g.uniform2f(b.U.uTear!, s.tear.x, s.tear.y); g.uniform3f(b.U.uCast!, s.cast.x, s.cast.y, s.cast.r);
      gastricUniforms(s, bufs);
      g.uniform4fv(b.U.uLobe!, bufs.lobe); g.uniform4fv(b.U.uCapA!, bufs.capA); g.uniform4fv(b.U.uCapR!, bufs.capR);
      g.bindVertexArray(b.vao);
      g.drawArrays(g.TRIANGLES, 0, 3);
      g.bindVertexArray(null);
      g.useProgram(null);
      g.viewport(0, 0, pw, ph);
    } catch { failed = true; onFail(); }
  };
}
