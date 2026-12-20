// Simple organs inflated from the original organ outlines (art/organs-simple/build.py). Shared frame:
// X=(x-700)/300, Y=-(y-556)/300, organs straddle z=0, every front face at z <= 0.26. The esophagus is part of 'stomach' (the original SEAM_D).
// The vertex data is a static asset (public/anatomy/organs.bin, int16 positions at 1/q, uint16 indices), fetched once at boot so it
// stays out of the entry chunk. ORGAN_MESHES[id]() is synchronous and works once `organsReady` has resolved.
import { BufferGeometry, Float32BufferAttribute, Uint16BufferAttribute } from 'three';
import manifest from './organs-manifest.json' with { type: 'json' };
import { decodeOrgans, type BakedOrgans } from './baked.ts';
import { spanAsync } from '../../boot/spans.ts';
import { fetchBin } from '../../boot/fetch-bin.ts';
import { reportFileLoss } from '../file-loss.ts';
import { placedMesh } from './placed.ts';

type Entry = [posByte: number, verts: number, idxByte: number, indices: number];
const M = manifest as unknown as { q: number; organs: Record<string, Entry> };
export const ORGAN_IDS = Object.keys(M.organs);

let buf: ArrayBuffer | null = null;
let loaded: () => void = () => {};
let failed: (e: Error) => void = () => {};
const inBrowser = typeof fetch === 'function' && typeof window !== 'undefined';
/**
 * Resolves once the organ file is in; the scene adds the organs then. Outside a browser it waits for setOrganData.
 * It REJECTS when the file could not be had after the one more try (the note over the figure says so, file-loss.ts):
 * the scene's waits end instead of hanging for ever on organs that will not come.
 */
export const organsReady: Promise<void> = new Promise((res, rej) => { loaded = res; failed = rej; });
organsReady.catch(() => undefined);   // (handled here, so a rejection before the scene has asked is not an unhandled one; whoever awaits it still sees it)
/** Takes the organ file's bytes (the browser fetch below; tests read it from disk). */
export function setOrganData(b: ArrayBuffer): void { buf = b; loaded(); }

const env = (import.meta as { env?: { BASE_URL?: string; VITE_ORGANS_DIGEST?: string } }).env;
const base = env?.BASE_URL ?? '/';

// The organs finished at build time (organs/baked.ts, scripts/bake-organs.mjs): with that file in, the page does none of
// prepare.ts's work (about 2 s of CPU a start) and never fetches organs.bin (the raw stomach the scope fits to is in the file).
// A page whose build made no such file, a browser with no gunzip, a digest that is not this build's, or a file that does not
// decode: organs.bin as before, and the organs are made live.
let baked: BakedOrgans | null = null, lateIn = false;
/** The finished organs, once the baked file is in (null: none; the layer makes them from the organs file). */
export const bakedOrgans = (): BakedOrgans | null => baked;
/** Takes the baked organs (the browser fetch below; a test hands it a decoded file). */
export function setBakedOrgans(b: BakedOrgans): void {
  baked = b;
  // (a file handed in with the late levels already laid on it, as the tests do, counts as in)
  lateIn = Object.keys(b.fine ?? {}).length > 0 || Object.keys(b.lod).some((id) => !b.coarseFirst?.has(id));
  loaded();
}

async function fetchBaked(want: string): Promise<BakedOrgans | null> {
  try {
    const buf = await fetchBin(`${base}anatomy/organs-baked.bin`, { gunzip: true, label: 'organs-baked' });
    if (!buf) return null;
    const out = await spanAsync('decode:organs-baked', async () => decodeOrgans(buf));
    if (out && out.digest !== want) { console.warn('[boot] baked organs are for another build, making them live'); return null; }
    return out;
  } catch (e) { console.warn('[boot] baked organs unavailable, making them live:', e instanceof Error ? e.message : e); return null; }
}
// The late file (organs-lod.bin, scripts/bake-organs.mjs), which the first picture does not wait for: the warm ladder reads it after the cover (boot/warm.ts, rung 'organs-lod'). It holds the
// fine level of the organs every fit draws coarse (LOD_BY_SIZE: their coarse level is in the boot file, review 19 Dec A-5), the coarse level of the rest, and the raw stomach the scope fits to.
// The layers that are up take each level on arrival (layer.ts adoptLate); until then, and on a page that never reads it (data saver, a failed fetch), each organ keeps the level it was built at.
const lodWatchers = new Set<(b: BakedOrgans) => void>();
/** The second levels now in, by organ id (the boot file's coarse-first organs at once; the rest once the late file is in). */
export const organLods = (): Record<string, BufferGeometry> => baked?.lod ?? {};
/** Takes the late file's levels and raw organs (the fetch below; a test hands it a decoded file) and tells every layer that is waiting for them. */
export function setOrganLod(lod: Record<string, BufferGeometry>, fine: Record<string, BufferGeometry> = {}, raw: BakedOrgans['raw'] = {}): void {
  if (!baked) return;
  baked.lod = { ...baked.lod, ...lod }; baked.fine = { ...baked.fine, ...fine }; baked.raw = { ...baked.raw, ...raw };
  lateIn = true;
  for (const w of [...lodWatchers]) w(baked);
}
/** Calls `fn` with the organs once the late file is in (at once when it already is); returns what ends the wait. */
export function onOrganLod(fn: (b: BakedOrgans) => void): () => void {
  if (baked && lateIn) { fn(baked); return () => undefined; }
  lodWatchers.add(fn);
  return () => { lodWatchers.delete(fn); };
}
/**
 * Reads the late file in (the warm ladder's rung; touches no GL): resolves to the decoded file `setOrganLod` takes, or null when there is nothing to take
 * (organs made live, no gunzip, another build's file, a failed read).
 */
export async function fetchOrganLod(): Promise<BakedOrgans | null> {
  const want = env?.VITE_ORGANS_DIGEST;
  if (!baked || !want || typeof DecompressionStream === 'undefined' || !inBrowser) return null;
  try {
    const buf = await fetchBin(`${base}anatomy/organs-lod.bin`, { gunzip: true, label: 'organs-lod' });
    if (!buf) return null;
    const out = await spanAsync('decode:organs-lod', async () => decodeOrgans(buf));
    if (!out || out.digest !== want) { console.warn('[boot] the organs\' late file is for another build, left out'); return null; }
    return out;
  } catch (e) { console.warn('[boot] the organs\' late file is unavailable, each organ keeps its first level:', e instanceof Error ? e.message : e); return null; }
}
/** The raw organs file, the last resort: asked for twice (boot/fetch-bin.ts); if it still does not come the organs are missing and the figure SAYS so (file-loss.ts, ContextNote), with Reload. */
const liveFile = async (): Promise<void> => {
  try {
    const buf = await fetchBin(`${base}anatomy/organs.bin`, { label: 'organs' });
    if (!buf) throw new Error('organs.bin was not found');
    setOrganData(buf);
  } catch (e) {
    console.error(e);
    reportFileLoss('organs');
    failed(e instanceof Error ? e : new Error('the organs did not load'));
  }
};
if (inBrowser) {
  const want = env?.VITE_ORGANS_DIGEST;
  (want && typeof DecompressionStream !== 'undefined' ? fetchBaked(want) : Promise.resolve(null)).then((b) => { if (b) setBakedOrgans(b); else void liveFile(); });
}

const make = (id: string) => (): BufferGeometry => {
  if (!buf) { const r = baked?.raw[id]; if (r) return r(); throw new Error('organs: data not loaded (await organsReady)'); }
  // (the approved placement: the organ moved and re-inflated, or the gut tube, made from the file's outline: placed.ts. The baked file's raw organs are already these)
  return placedMesh(id, fileMesh(id)) ?? fileMesh(id)();
};
const fileMesh = (id: string) => (): BufferGeometry => {
  if (!buf) throw new Error('organs: data not loaded (await organsReady)');
  const [pb, nv, ib, ni] = M.organs[id];
  const q = new Int16Array(buf, pb, nv * 3), pos = new Float32Array(nv * 3);
  for (let i = 0; i < pos.length; i++) pos[i] = q[i] / M.q;
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(new Uint16BufferAttribute(new Uint16Array(buf, ib, ni), 1));
  g.computeVertexNormals();
  return g;
};
export const ORGAN_MESHES: Record<string, () => BufferGeometry> = Object.fromEntries(ORGAN_IDS.map((id) => [id, make(id)]));
/** The organs that have a coarser second level (placed.ts LEVELS: the same surface split where it bends by about a pixel, not by a third of one) for a figure drawn small. The liver is
 *  not one of them: the scarring reshapes
  *  it vertex by vertex (liver-shape.ts) and its triangles are already 3 to 4 px; the heart's second level saves a sixth of it. The gut's tubes are made at two (gut-tubes.ts GUT_LEVELS);
  *  the lobe's egg at one. */
export const LOD_IDS: readonly string[] = ['stomach', 'spleen', 'kidney-l', 'heart-ra', 'duodenum', 'bowel', 'colon'];
/** The organs whose coarse level a figure drawn small takes by its size (lod.ts levelFor); the gut joined on his yes to the 16-side mock (docs/decisions.md, 19 Dec). */
export const LOD_BY_SIZE: readonly string[] = ['stomach', 'spleen', 'kidney-l', 'heart-ra', 'duodenum', 'bowel', 'colon'];
/** The gut's tubes share rings where one hands over to the next, so they change level together, on one decision (layer.ts setDetail). */
export const LOD_TOGETHER: readonly (readonly string[])[] = [['duodenum', 'bowel', 'colon']];
/** The LOD organs' second-level meshes (placed.ts LEVELS[1]): the surface only; prepare.ts prepareLevelOne gives them the first level's fields. */
const levelOne = (id: string) => (): BufferGeometry => {
  if (!buf) throw new Error('organs: data not loaded (await organsReady)');
  return placedMesh(id, fileMesh(id), 1)!;
};
export const LOD_MESHES: Record<string, () => BufferGeometry> = Object.fromEntries(LOD_IDS.map((id) => [id, levelOne(id)]));
