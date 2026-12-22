// Settings > Capture screen: one PNG of the whole screen as the person sees it, for troubleshooting. The figure (the stage drawn once at the device's pixel ratio) and everything over it
// (cards, tags, legends, pills, the dock) laid in the order the page paints them (capture-dom.ts), no build or time stamped on it
// (they ride inside the file, in its name and in the note), and the state that makes the
// view (patient, slide, look, lens, camera, sliders) inside the file as a text chunk (png-text.ts) and as a link that reopens the exact view (share-wire.ts). A phone or an iPad hands the
// file to the share sheet (Save Image, Messages, Mail, Files); a laptop downloads it. The toast that follows offers the link. Runs on a tap or the shortcut, never in a frame.
import { copyText } from '../shell/copy-text.ts';
import { patient as engPatient } from '../../engine/index.ts';
import { isCustomCase } from '../action/case-name.ts';
import { figureShot } from '../../scene/figure-shot.ts';
import { clock } from '../../clock/frame.ts';
import { useShell } from '../shell/store.ts';
import { saveBlob } from '../deck/download.ts';
import { useEngine } from '../../engine/index.ts';
import { shareLinkNow } from '../shell/share-wire.ts';
import { SHARE_WORDS } from '../shell/share.ts';
import { giveLink } from '../shell/give-link.ts';
import { ACTION_NAMES } from '../shell/action-names.ts';
import { FEEDBACK_SHEET_MS } from '../shell/feedback.ts';
import { feedbackBuild, commitOf } from '../../boot/release.ts';
import { CAPTURE } from '../shell/words.ts';
import { readBox, readStyle } from '../layout-snap.ts';
import { readScreen, paintScreen, loadMasks } from './capture-dom.ts';
import { captureScale, captureFileName, captureRecord, deliverWay, captureNote, deviceWords, type CaptureRecord } from './capture-model.ts';
import { useUi } from '../ui-store.ts';
import { useSettings } from '../../state/settings.ts';
import { UI } from '../strings.generated.ts';
import { pngWithText, asciiJson } from './png-text.ts';
import { pictureEncoder, pageEncode } from './picture-encoder.ts';

const say = (text: string, tone?: 'info' | 'bad', action?: { label: string; run: () => void }) => useShell.getState().say(text, tone, action);
let busy = false;
/** How long a worker that is still loading is waited for before the picture is encoded on the page instead. */
const ENCODER_WAIT_MS = 400;

/** The picture and what rides with it. Null when the page could not be drawn. */
export interface Made { blob: Blob; name: string; link: string; /** the text the toast's Copy puts on the clipboard: what was captured, with the link */ note: string }

async function stateRecord(): Promise<unknown> {
  try { const { stateNow } = await import('../debug/packet/sources.ts'); return stateNow(); } catch { return null; }
}

/** The screen drawn on one canvas, with what rides with it (the record, the build, the link). Null when the page could not be drawn. */
export interface Drawn {
  canvas: HTMLCanvasElement; record: CaptureRecord; build: string; link: string; scale: number;
  /** pictures of the page (icons, the mark) that would not load: left out of this one */
  missing: string[];
  /** real ms of each part, when asked `timed`: the state record, the figure's draw (to the GPU's finish) and its read back,
   *  the page's boxes and styles read (the cards' layout), the pictures loaded, the page's own paint */
  ms?: { state: number; draw: number; readback: number; read: number; masks: number; paint: number; pre: number; alloc: number; take_other: number };
}

/** The whole screen on one canvas at the device's pixel ratio (or `opts.ratio`), as the person sees it: no build or time on the picture
 *  (the build is in the file's name, its state record and the note). `at` is when it was pressed (the record). */
export interface DrawOpts {
  ratio?: number;
  /** each part's real ms in `ms` */
  timed?: boolean;
  /** with `timed`: the GPU's finish is waited for after the draw (a profile) */
  finish?: boolean;
  /** the figure is not drawn again at its resting size (the audit's fast capture: the live view is not drawn) */
  keepFigure?: boolean;
  /** the static renderer's pooled framebuffer: the page canvas for a picture of this pixel size, reused across a batch (default: a new canvas each time) */
  into?: (w: number, h: number) => HTMLCanvasElement;
  /** a light picture this many px wide, made while the talk runs (the iPhone remote): the figure as it stands, no record and no link */
  live?: number;
}
export async function drawScreen(at: Date, opts: DrawOpts = {}): Promise<Drawn | null> {
  const q0 = clock.nowReal();
  const want = opts.ratio ?? devicePixelRatio;
  const root = document.getElementById('root') ?? document.body, rb = readBox(root);
  const vp = { w: rb.width, h: rb.height };
  if (vp.w <= 0 || vp.h <= 0) return null;
  let link = '';
  if (!opts.live) { try { link = shareLinkNow(); } catch { link = location.href; } }
  const build = feedbackBuild(import.meta.env.VITE_RELEASE, import.meta.env.VITE_BUILD, import.meta.env.VITE_CHANNEL);
  const m0 = clock.nowReal();
  const record = captureRecord({ at, build, screen: `${innerWidth}x${innerHeight} at ${devicePixelRatio}x`, link, state: opts.live ? null : await stateRecord() });
  const m1 = clock.nowReal();
  // the figure at the device's pixel ratio, drawn now (before anything can clear its canvas), then the page over it
  let taken: ReturnType<typeof figureShot.take> = null;
  const how = { restore: !opts.keepFigure, timed: !!opts.timed, keepSize: !!opts.keepFigure, finish: !!opts.finish, asIs: !!opts.live };
  try { taken = figureShot.take(captureScale(vp, want), how); } catch { taken = null; }
  const m2 = clock.nowReal();
  const s = opts.live ? Math.min(1, opts.live / vp.w) : taken ? taken.canvas.width / taken.css.w : captureScale(vp, want);
  const ow = Math.round(vp.w * s), oh = Math.round(vp.h * s);
  const out = opts.into ? opts.into(ow, oh) : Object.assign(document.createElement('canvas'), { width: ow, height: oh });
  const g = out.getContext('2d');
  if (!g) return null;
  g.setTransform(1, 0, 0, 1, 0, 0);
  const bs = readStyle(document.body);
  g.fillStyle = !bs.backgroundColor || bs.backgroundColor === 'transparent' || /,\s*0\)$/.test(bs.backgroundColor) ? (readStyle(document.documentElement).getPropertyValue('--bg').trim() || '#fff') : bs.backgroundColor;
  g.fillRect(0, 0, out.width, out.height);
  const m3 = clock.nowReal();
  const items = readScreen(taken ? { x: taken.css.x, y: taken.css.y, w: taken.css.w, h: taken.css.h } : null, taken?.canvas ?? null);
  const m4 = clock.nowReal();
  const missing = await loadMasks(items);
  const m5 = clock.nowReal();
  g.setTransform(s, 0, 0, s, -rb.left * s, -rb.top * s);
  paintScreen(g, items, s);
  const m6 = clock.nowReal();
  if (missing.length) console.warn('[capture] pictures that did not load, left out:', missing.join(', '));
  const r1 = (v: number): number => Math.round(v * 10) / 10;
  const takeOther = r1(m2 - m1 - (taken?.ms ? taken.ms.draw + taken.ms.readback : 0));
  const ms = opts.timed ? {
    pre: r1(m0 - q0), state: r1(m1 - m0), alloc: r1(m3 - m2), take_other: takeOther, draw: r1(taken?.ms?.draw ?? m2 - m1),
    readback: r1(taken?.ms?.readback ?? 0), read: r1(m4 - m3), masks: r1(m5 - m4), paint: r1(m6 - m5),
  } : undefined;
  return { canvas: out, record, build, link, scale: s, missing, ...(ms ? { ms } : {}) };
}

/** The file's name for a capture of the screen as it is now. */
export function nameNow(at: Date): string {
  const sh = useShell.getState();
  return captureFileName(sh.view, useEngine.getState().presetId ?? sh.patientId, commitOf(import.meta.env.VITE_BUILD) || 'local', at);
}

/** The whole screen as one PNG with its state inside. */
export async function composeScreen(at: Date): Promise<Made | null> {
  pictureEncoder.warm();   // (the encoder's worker loads while the screen is drawn)
  const d = await drawScreen(at);
  if (!d) return null;
  // Encoded in a worker (Safari's `toBlob` holds the page's thread for a few hundred ms on a whole screen); a worker still loading is waited for, but not for long, and a picture the worker
  // could not make is encoded on the page as it always was.
  await Promise.race([pictureEncoder.settled(), new Promise<void>((ok) => clock.afterReal(ok, ENCODER_WAIT_MS))]);
  const enc = pictureEncoder.encode(d.canvas, 'image/png');
  const png = (await enc.bytes) ?? (await pageEncode(d.canvas, 'image/png'));
  if (!png) return null;
  const bytes = pngWithText(png, 'portal-state', asciiJson(d.record));
  const name = nameNow(at);
  return { blob: new Blob([bytes as BlobPart], { type: 'image/png' }), link: d.link, name, note: noteFor(d.record, d.build, d.link, name, at) };
}

/** The text Copy gives: the deck and slide the person was on, the patient and look, the screen, the build, the time, the file and the link. */
function noteFor(rec: CaptureRecord, build: string, link: string, file: string, at: Date): string {
  const ui = useUi.getState(), sh = useShell.getState(), k = ui.pos.stop, st = ui.deck ? ui.stops[k] : undefined;
  const preset = useEngine.getState().presetId ?? sh.patientId, patient = isCustomCase(preset, engPatient.params) ? 'Custom' : UI.presets.find((p) => p.id === preset)?.label ?? preset;
  const state = (rec.state && typeof rec.state === 'object' ? rec.state : {}) as Record<string, unknown>;
  const part = (label: string, v: unknown) => (typeof v === 'string' && v ? `${label} ${v}` : '');
  const scenario = [patient ? `patient ${patient}` : '', part('look', useSettings.getState().look), part('lens', state.lens), part('view', sh.view)].filter(Boolean).join(', ');
  return captureNote({
    deck: ui.deck?.title, slideNo: ui.deck ? k + 1 : undefined, slideCount: ui.deck ? ui.stops.length : undefined,
    slideTitle: st ? (st.kind === 'slide' ? st.slide.title : st.kind) : undefined,
    scenario, device: deviceWords(innerWidth, innerHeight, devicePixelRatio), build, at, file, link,
  });
}

function copyNote(text: string): void {
  const done = () => say(CAPTURE.linkCopied), fail = () => say(CAPTURE.linkFailed, 'bad');
  void copyText(text).then((ok) => { if (ok) done(); else fail(); });
}

function download(m: Made): void {
  saveBlob(m.blob, m.name, 10000);
}

/** Capture the screen and hand it over. `settle`: the Settings sheet is open (the tap came from it), so it is let go first and not in the picture. */
export async function captureScreen(opts: { settle?: boolean } = {}): Promise<void> {
  if (busy) return;
  busy = true;
  try {
    if (opts.settle) { useShell.getState().close(); await new Promise<void>((ok) => clock.after(ok, FEEDBACK_SHEET_MS)); }
    const made = await composeScreen(new Date());
    if (!made) { say(CAPTURE.failed, 'bad'); return; }
    const file = new File([made.blob], made.name, { type: 'image/png' });
    const way = deliverWay({ touchPoints: navigator.maxTouchPoints || 0, canShareFiles: !!navigator.canShare?.({ files: [file] }) });
    // (the laptop's button copies the troubleshooting note; a phone's or tablet's sends the link itself, since the picture went without it)
    const withLink = (text: string) => say(text, 'info', way === 'share'
      ? { label: ACTION_NAMES.copyLink.short, run: () => giveLink(made.link, SHARE_WORDS.copied) }
      : { label: CAPTURE.copyLink, run: () => copyNote(made.note) });
    if (way === 'download') { download(made); withLink(CAPTURE.saved); return; }
    try { await navigator.share({ files: [file], title: CAPTURE.title }); withLink(CAPTURE.shared); }
    catch (e) {
      if ((e as { name?: string })?.name === 'AbortError') { withLink(CAPTURE.notShared); return; }   // (the sheet was closed: nothing was sent, the link is still there)
      // the tap's permission ran out before the picture was ready, or the sheet would not open: the picture waits for one more tap
      say(CAPTURE.ready, 'info', { label: CAPTURE.share, run: () => { navigator.share({ files: [file], title: CAPTURE.title }).then(() => withLink(CAPTURE.shared), (e2: unknown) => { if ((e2 as { name?: string })?.name === 'AbortError') return; download(made); withLink(CAPTURE.saved); }); } });
    }
  } catch (e) {
    console.warn('[capture] the screen could not be captured', e);
    say(CAPTURE.failed, 'bad');
  } finally { busy = false; }
}
