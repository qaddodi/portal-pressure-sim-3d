// Renderer instruments (code review 21 Nov, #4 #5 #6): what the frame cost the GPU side (draw calls, triangles, programs, geometries, textures from three's `gl.info`), the live
// geometry and texture counts the audit watches for a leak, and "bound by": was a slow frame waiting on the scripts or on the GPU / compositor. Measures only; nothing here changes a pixel.
// Pure apart from the one `latest` snapshot Stage.tsx fills once a frame, so a Node test drives it with a stand-in `info`.
export interface RenderStats {
  calls: number; triangles: number; lines: number; points: number; programs: number; geometries: number; textures: number;
  /** textures sent to the GPU for the first time during this frame (a 2048 px picture and its mipmaps can hold a phone's frame for 100 ms or more); absent outside a frame */
  newTextures?: number;
  /** the large pictures sent to the GPU during this frame, in words ("2048 x 2048 bitmap, levels"), largest first: what a slow frame's upload was */
  uploads?: string[];
  /** ?perf's chip meter (clock/gpu-meter.ts), when it runs: whether the chip had finished the frame before when this one began, and what this frame made on the chip */
  chipBefore?: { done: boolean; ms: number };
  created?: import('./gpu-meter.ts').Created;
}
/** What the chip meter adds to a frame's numbers. */
export type FrameExtra = Pick<RenderStats, 'chipBefore' | 'created'>;
/** The chip meter's hooks at a drawn frame's start and end (gpu-meter.ts sets them when ?perf starts it; none by default, so nothing runs). */
export interface FrameHook { begin(): void; end(): FrameExtra }
let hook: FrameHook | null = null;
export const setFrameHook = (h: FrameHook | null): void => { hook = h; };
/** The part of three's `WebGLRenderer.info` this reads (a test hands in a stand-in). */
export interface InfoLike {
  render: { calls: number; triangles: number; lines: number; points: number };
  memory: { geometries: number; textures: number };
  programs?: readonly unknown[] | null;
  autoReset?: boolean;
  reset(): void;
}

export const readStats = (info: InfoLike): RenderStats => ({
  calls: info.render.calls, triangles: info.render.triangles, lines: info.render.lines, points: info.render.points,
  programs: info.programs?.length ?? 0, geometries: info.memory.geometries, textures: info.memory.textures,
});

let latest: RenderStats | null = null;
/** The drawn frame before the last one: what it sent to the GPU is named on a slow gap (slowFrameStats). */
let prior: RenderStats | null = null;
/** Start of the frame: three resets `info.render` on every `render()` call by default, and the scene draws several times a frame (the figure, the glow, the resolve), so the count is taken by hand over the whole frame instead. */
let texAt = 0;
export function frameBegin(info: InfoLike): void { info.autoReset = false; info.reset(); texAt = info.memory.textures; hook?.begin(); }
/** Names the programs a frame drew for the first time, from three's own list (`info.programs`: each has the context's `program` and its material's `name`). */
function nameDraws(made: FrameExtra['created'], programs: InfoLike['programs']): void {
  if (!made?.drew) return;
  const list = (programs ?? []) as readonly { program?: unknown; name?: string }[];
  made.names = [...new Set(made.drew.map((p) => list.find((q) => q.program === p)?.name || 'unnamed'))];
  delete made.drew;
}
/** End of the frame: keep what the whole frame drew, and how many textures it uploaded for the first time (?perf names them on a slow frame). */
export function frameEnd(info: InfoLike): void {
  prior = latest;
  const extra = hook ? hook.end() : null;
  const uploads = sentNow.length ? { uploads: sentNow.sort((a, b) => b[0] - a[0]).slice(0, 8).map(([, w]) => w) } : {};
  nameDraws(extra?.created, info.programs);
  latest = { ...readStats(info), newTextures: Math.max(0, info.memory.textures - texAt), ...uploads, ...extra };
  sentNow = [];
}

// ---- what a frame sent to the GPU --------------------------------------------------------------------------------------------------------------------------------------------------------
// iPhone ?perf at c54bbe78: "186 ms, most in render, 7 new textures uploaded" said how many and not which. The context's own upload calls are watched (a call is rare: a picture
// sent once), and each one of at least UPLOAD_NAMED_TEXELS is kept for the frame in words: its size, its kind (bitmap, canvas, image, data, room only), and whether it is a band.
/** The smallest upload named (texels): 512 x 512. */
export const UPLOAD_NAMED_TEXELS = 512 * 512;
let sentNow: [number, string][] = [];
type Src = { width?: number; height?: number; constructor?: { name?: string } } | ArrayBufferView | null | number | undefined;
const kindOf = (src: Src): string => {
  if (src == null) return 'room only';
  if (typeof src === 'number' || ArrayBuffer.isView(src)) return 'data';
  const n = (src as { constructor?: { name?: string } }).constructor?.name ?? '';
  return n === 'ImageBitmap' ? 'bitmap' : /Canvas/.test(n) ? 'canvas' : /Image/.test(n) ? 'image' : /Video/.test(n) ? 'video' : n || 'picture';
};
const note = (w: number, h: number, what: string): void => { if (w * h >= UPLOAD_NAMED_TEXELS) sentNow.push([w * h, `${w} x ${h} ${what}`]); };
const watched = new WeakSet<object>();
let figureCx: object | null = null;
/** The first context watched: the figure's (?perf's chip meter measures it). */
export const watchedContext = (): object | null => figureCx;
/** Watches a context's uploads (Stage, once): each large one is named in the frame it was made in. Changes nothing the context does. */
export function watchUploads(cx: object): void {
  if (watched.has(cx)) return;
  watched.add(cx);
  figureCx ??= cx;
  const c = cx as Record<string, (...a: unknown[]) => unknown>;
  const wrap = (name: string, read: (a: unknown[]) => void): void => {
    const f = c[name];
    if (typeof f !== 'function') return;
    c[name] = function (this: unknown, ...a: unknown[]) { try { read(a); } catch { /* (a reading never stops an upload) */ } return f.apply(this, a); };
  };
  // texImage2D(target, level, internalformat, width, height, border, format, type, source) or (target, level, internalformat, format, type, source)
  wrap('texImage2D', (a) => {
    if (a[1] !== 0) return;
    if (a.length >= 9) note(a[3] as number, a[4] as number, kindOf(a[8] as Src));
    else { const s = a[5] as { width?: number; height?: number } | null; note(s?.width ?? 0, s?.height ?? 0, kindOf(s as Src)); }
  });
  // texSubImage2D(target, level, x, y, width, height, format, type, source) or (target, level, x, y, format, type, source)
  wrap('texSubImage2D', (a) => {
    if (a[1] !== 0) return;
    if (a.length >= 9) note(a[4] as number, a[5] as number, `${kindOf(a[8] as Src)} band`);
    else { const s = a[6] as { width?: number; height?: number } | null; note(s?.width ?? 0, s?.height ?? 0, `${kindOf(s as Src)} band`); }
  });
  wrap('texStorage2D', (a) => { note(a[3] as number, a[4] as number, `room (${a[1] as number} levels)`); });
  // (a geometry's buffers, sent by its first draw, and a program linked in the frame: the other things a first draw can wait on. iPhone ?perf at 5db72842: a 154 ms vessel pass when
  //  the Doppler, EUS-PPG and the endoscope came in named no texture)
  wrap('bufferData', (a) => {
    const d = a[1] as ArrayBufferView | number | null;
    const bytes = typeof d === 'number' ? d : d && ArrayBuffer.isView(d) ? d.byteLength : 0;
    if (bytes >= BUFFER_NAMED_BYTES) sentNow.push([bytes / 4, `buffer ${(bytes / 1048576).toFixed(1)} MB`]);
  });
  wrap('linkProgram', () => { sentNow.push([UPLOAD_NAMED_TEXELS, 'program linked']); });
}
/** The smallest geometry buffer named (bytes): 256 KB. */
export const BUFFER_NAMED_BYTES = 1 << 18;
/** The last frame's numbers (null before the first frame). */
export const renderStats = (): RenderStats | null => latest;
/**
 * A slow frame's numbers for ?perf: the last frame's, and what the drawn frame BEFORE it sent to the GPU (`sentBefore`). The GPU's process copies a picture after the frame that sent it,
 * so the wait is the gap before the NEXT frame, and that frame is the one listed: iPhone ?perf at 6572469e, 6 Dec, gaps of 206 to 579 ms in the Lobule named no picture, as the frame
 * that sent its zoom window was a quick one and not listed.
 */
export const slowFrameStats = (): (RenderStats & { sentBefore?: string[]; createdBefore?: RenderStats['created'] }) | null => {
  if (!latest) return null;
  // (what the frame before made on the chip, when the meter runs: a pipeline built for it is paid in the gap after it, like an upload)
  const made = prior?.created, madeAny = !!made && made.targets + made.rooms.length + made.textures + made.programs + made.layouts + made.firstDraws > 0;
  if (!prior?.uploads?.length && !madeAny) return latest;
  return { ...latest, ...(prior?.uploads?.length ? { sentBefore: prior.uploads } : {}), ...(madeAny ? { createdBefore: made } : {}) };
};

/** A wait outside the frames over this, longer than the frame's own work, is the GPU or the compositor; work of CPU_MS or more that is the longer part is the scripts. */
export const WAIT_GAP_MS = 20, CPU_MS = 8;
export type Bound = 'cpu' | 'gpu/compositor';
/**
 * What a slow frame was waiting on. `ms`: the frame's own work; `wait`: the time before it that no frame's work filled (its gap less the frame before's work and the cadence the clock chose
 * itself, frame.ts). The longer of the two is what it waited on: its own work (cpu), or what ran outside the frames, the GPU or the compositor; null when neither stood out.
 * Root cause, 6 Dec (iPhone ?perf at 6572469e): the gap was set against THIS frame's work, so a frame of 10 ms after a 579 ms gap read "waited on cpu", and the gap was read as the
 * scene's own systems, which were 10 ms of it.
 */
export function boundBy(ms: number, wait: number): Bound | null {
  if (wait > WAIT_GAP_MS && wait > ms) return 'gpu/compositor';
  return ms >= CPU_MS && ms + wait > WAIT_GAP_MS ? 'cpu' : null;
}

/** A leak: geometries or textures still held at the end of a run well past what the app held once every view had been built. `rows` are the per-step counts, in order. */
export const LEAK_GEOMETRIES = 30, LEAK_TEXTURES = 10, LEAK_BASELINE_STEPS = 4;
export interface MemoryClimb { geometries: number; textures: number; from: number; to: number }
export function memoryClimb(rows: readonly (Pick<RenderStats, 'geometries' | 'textures'> | null | undefined)[]): MemoryClimb | null {
  const have = rows.map((r, i) => ({ r, i })).filter((x): x is { r: Pick<RenderStats, 'geometries' | 'textures'>; i: number } => !!x.r);
  if (have.length <= LEAK_BASELINE_STEPS) return null;
  // (the baseline is the count three fifths of the way through, never before the fourth step: the lobule, the circuit, the scope and each patient's vessels are built the first time they are shown and kept, so
  //  a count taken after four steps called every one of them a leak; a real one keeps climbing in the last two fifths too)
  const base = have[Math.max(LEAK_BASELINE_STEPS - 1, Math.floor((have.length - 1) * 0.6))]!, last = have[have.length - 1]!;
  const g = last.r.geometries - base.r.geometries, t = last.r.textures - base.r.textures;
  return g > LEAK_GEOMETRIES || t > LEAK_TEXTURES ? { geometries: g, textures: t, from: base.i, to: last.i } : null;
}
