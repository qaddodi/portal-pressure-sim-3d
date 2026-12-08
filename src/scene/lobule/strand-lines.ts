// The strands' thin lines drawn by the shader (Mohammad, 2 Dec 2026, on the Reticulin in fibrosis: "low quality?"; graphics review GFX-03, his pick "only the thin lines first").
// ROOT CAUSE it answers: every strand was a raster painted once at about 840 px per lobule radius, so a hair-thin line (the bright fine fibres, the black nodule rim of the silver) was
// an upscaled picture at any zoom. These lines are now geometry: the painter's own centre lines (strands.ts strandLines, worked out once in the plate worker), drawn as ribbons whose
// edge is a distance across the ribbon read in the fragment, so a line is as sharp at the triad's zoom as at the fit, with nothing to repaint and no texture. The soft body of the septa,
// the rings and the floors stay in the raster: they are washes, which upscale invisibly.
//   - the ribbon is widened to at least MIN_HALF_PX device px each side and its alpha scaled by the true width over the widened one, so a line thinner than a pixel fades instead of breaking up
//   - each sample carries the slider value at which the strand reaches it (the times raster's own rule), so the lines grow tip first with the septa (uSG), as the raster's strands do
//   - the dissolve (`fade`), the marks' dip (`opacity`) and the stain's amount (`uTri`) are the plate's own uniform objects, shared, so the lines go and come with the plate
import { BufferGeometry, InterleavedBuffer, InterleavedBufferAttribute, ShaderMaterial, Uint32BufferAttribute, Vector2, Vector3 } from 'three';
import { LINE_MIN_HALF_PX, STRAND_LINES_FLAGS, STRAND_LINES_FS, STRAND_LINES_VS, type StrandLine } from './strands.ts';
import { hexAbout } from './geometry.ts';
import { lobClipUniforms, type LobClipUniforms } from './plate.ts';

export { STRAND_LINES_FS, STRAND_LINES_VS };

/** Each side of a line is at least this many device px wide. */
export const MIN_HALF_PX = LINE_MIN_HALF_PX;
/** One vertex: plate px x, y, an unused z, the normal (x, y), the side (-1 or 1 across the ribbon), the half width in plate px,
 *  the arrival (0 to 1, 1 never), the alpha, the hue, the kind (2 fibre, 3 rim). */
export const LINE_STRIDE = 11;

export interface LineBuffers { data: Float32Array; index: Uint32Array }
/** The lines as two typed arrays the page uses as they are (made in the worker, transferred): a vertex pair for each sample, two triangles for each stretch between samples. */
export function packStrandLines(lines: readonly StrandLine[]): LineBuffers {
  let nv = 0, ni = 0;
  for (const l of lines) { const n = l.x.length; if (n < 2) continue; nv += 2 * n; ni += 6 * (n - 1); }
  const data = new Float32Array(nv * LINE_STRIDE), index = new Uint32Array(ni);
  let v = 0, k = 0;
  for (const l of lines) {
    const n = l.x.length; if (n < 2) continue;
    const base = v;
    for (let i = 0; i < n; i++) for (const side of [-1, 1]) {
      const o = v * LINE_STRIDE;
      data[o] = l.x[i]!; data[o + 1] = l.y[i]!; data[o + 3] = l.nx[i]!; data[o + 4] = l.ny[i]!; data[o + 5] = side; data[o + 6] = l.hw[i]!; data[o + 7] = l.t[i]!;
      data[o + 8] = l.al; data[o + 9] = l.hue; data[o + 10] = l.layer;
      v++;
    }
    for (let i = 0; i + 1 < n; i++) {
      const a = base + 2 * i, b = a + 1, c = a + 2, d = a + 3;
      index[k++] = a; index[k++] = b; index[k++] = c; index[k++] = b; index[k++] = d; index[k++] = c;
    }
  }
  return { data, index };
}

/** The geometry over the packed arrays (nothing is copied: the interleaved buffer is the worker's array). */
export function lineGeometry(b: LineBuffers): BufferGeometry {
  const g = new BufferGeometry(), ib = new InterleavedBuffer(b.data, LINE_STRIDE);
  g.setAttribute('position', new InterleavedBufferAttribute(ib, 3, 0));
  g.setAttribute('aN', new InterleavedBufferAttribute(ib, 2, 3));
  g.setAttribute('aS', new InterleavedBufferAttribute(ib, 3, 5));
  g.setAttribute('aC', new InterleavedBufferAttribute(ib, 3, 8));
  g.setIndex(new Uint32BufferAttribute(b.index, 1));
  return g;
}

/** The lines' material: the plate's own `fade`, `opacity`, `uTri` and `uSG` objects (shared, so nothing is copied each frame), and its own colours, rim and least width. */
type LineShared = { fade: { value: number }; opacity: { value: number }; uTri: { value: number }; uSG: { value: number }; uWarp?: { value: unknown }; clip?: LobClipUniforms };
export function lineMaterial(shared: LineShared, side: number, platepx: number): ShaderMaterial {
  return new ShaderMaterial({ name: 'lobule strand lines',
    vertexShader: STRAND_LINES_VS, fragmentShader: STRAND_LINES_FS,
    uniforms: {
      fade: shared.fade, opacity: shared.opacity, uTri: shared.uTri, uSG: shared.uSG,
      uWarp: shared.uWarp ?? { value: hexAbout([0, 0]).map(([x, y]) => new Vector2(x, y)) }, ...(shared.clip ?? lobClipUniforms()),
      uSide: { value: side }, uPlatePx: { value: platepx }, uMinHalf: { value: 0 },
      uLineL: { value: new Vector3() }, uLineS: { value: new Vector3() }, uRimInk: { value: new Vector3() }, uRim: { value: 0 },
    },
    ...STRAND_LINES_FLAGS,
  });
}
