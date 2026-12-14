// ?audit on a Mac: "Capture" beside the self-test's own buttons. It takes the slides the form names (every slide, ticked ones, or a random 5, 10, 25) in each size ticked in
// the bar, one frame at a time (the
// way the self-test does: the app in an iframe at the device's size, `?audit=capture`, capture-child.ts), and joins every size's files into one zip, a folder a size, to save with a tap.
import { FRAME_DEVICES, fitScale } from '../frame/frame.ts';
import { flagValue, queryWithout, searchNow } from '../flags.ts';
import { builtinDecks, lazyDecks, loadBuiltin } from '../../../decks/registry.ts';
import { pickerUi, packPick } from './capture-pick.ts';
import { pickFromSearch } from './capture-request.ts';
import { appWorld } from '../request/world.ts';
import { whatUi } from './capture-what.ts';
import { frameSink, stopOverdue, STOP_GRACE_MS } from './capture-keep.ts';
import { openSession, idbBackend, type Session } from './capture-store.ts';
import { recoverUi } from './capture-recover.ts';
import { deliverUi } from './capture-deliver.ts';
import { whatOf, joinManifests, manifestJson, type CaptureWhat, type Manifest } from './capture-cases-plan.ts';
import type { ZipFile } from '../../capture/zip.ts';
import { commitOf } from '../../../boot/release.ts';
import type { CaptureMsg } from './capture-child.ts';
import { readBox } from '../../layout-snap.ts';
import { clock } from '../../../clock/frame.ts';
import { captureUnified } from './capture-unified.ts';
import { progressUi } from './capture-progress-ui.ts';
import { paceUi, paceQuery, type CapturePace } from './capture-pace.ts';
import { notesUi } from './notes-ui.ts';

/** The address of the app in a capture frame: the same path with the capture flags (and none of the self-test's). */
export function captureSrc(pathname: string, search: string, o: {
  speed: number; pick: string[] | null; decks: string[] | null; what?: CaptureWhat; cases?: string | null; fast?: boolean; method?: 'snapshot'; pace?: CapturePace;
}): string {
  const rest = queryWithout(search, ['audit', 'sizes', 'depth', 'parallel', 'speed', 'noglass', 'sequence', 'pick', 'only', 'decks', 'fast', 'method', 'panels', 'quiet', 'cases', 'slides', 'req']);
  const what = o.what ?? 'slides', cases = what === 'slides' ? '' : `&cases=${o.cases && /^[\w,-]+$/.test(o.cases) ? o.cases : 'all'}${what === 'both' ? '&slides=1' : ''}`;
  // (cases alone take no slide pick: a pick or a talk list in the address would add the slides)
  const slides = what === 'cases' ? '' : `${o.pick ? `&pick=${packPick(o.pick)}` : ''}${o.decks ? `&decks=${o.decks.join(',')}` : ''}`;
  // (the slides are taken on the snapshot method unless `fast=0`: capture-fast.ts)
  // (the two speed options are the static capture's: the older walk takes neither)
  const how = o.fast === false ? '&fast=0' : `${o.method === 'snapshot' ? '&method=snapshot' : ''}${o.pace ? paceQuery(o.pace) : ''}`;
  return `${pathname}?audit=capture&speed=${o.speed}${how}${slides}${cases}${rest ? `&${rest}` : ''}`;
}
/** The zip's file name: what, where and when. */
export const captureZipName = (commit: string, sizes: readonly string[], at: Date): string => {
  const p = (n: number) => String(n).padStart(2, '0');
  return `portal-pressure-capture-${commit || 'local'}-${sizes.join('+')}-${at.getFullYear()}${p(at.getMonth() + 1)}${p(at.getDate())}-${p(at.getHours())}${p(at.getMinutes())}${p(at.getSeconds())}.zip`;
};

export interface OuterKit { doc: Document; win: Window; bar: HTMLElement; room: HTMLElement; status: HTMLElement; sizes(): string[]; speed(): number; busy(): boolean; setBusy(b: boolean): void }

export function addCaptureControls(k: OuterKit): void {
  const { doc, win, bar, room, status } = k;
  const decks = () => builtinDecks().map((d) => ({ id: d.id, title: d.title, slides: d.slides }));
  const picker = pickerUi(doc, decks, flagValue('seed') ?? '');
  // (an address that names cases starts on them: `?audit=frames&capture=1&cases=all`, and `&slides=1` for both)
  const casesFlag = flagValue('cases'), what = whatUi(doc, whatOf({ cases: !!casesFlag, slides: flagValue('slides'), pick: !!flagValue('pick'), decks: !!flagValue('decks') }));
  // (an address that carries a request says so on the panel, so a Random 5 left ticked below is not taken for what the run will take)
  const addressSays = (): void => {
    const a = pickFromSearch(searchNow(), appWorld());
    if (a) status.textContent = a.ok ? `From the address: ${a.sel.words}` : `Request not understood: ${a.error}`;
    picker.setAddress(a?.ok ? a.sel.words : null);
  };
  void Promise.all(lazyDecks().map((l) => loadBuiltin(l.id).catch(() => null))).then(() => { picker.refresh(); addressSays(); });   // (the talks' data only: the app itself is started in the frames)
  const wrap = doc.createElement('div'); wrap.className = 'ao-cap'; wrap.style.cssText = 'flex:1 1 100%;display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center';
  const b = (label: string, on: () => void) => { const e = doc.createElement('button'); e.type = 'button'; e.textContent = label; e.onclick = on; return e; };
  let stop = false, stopAt = -1, session: Session | null = null;
  const go = b('Capture', () => { void run(); }); go.className = 'ao-primary';
  const stopBtn = b('Stop', () => {
    stop = true; stopAt = clock.now();
    status.textContent = `Stopping: each frame finishes its slide, then what is done in every size is kept and the Save buttons come (a frame that has not ended in ${STOP_GRACE_MS / 1000} s is cut off, keeping its finished talks).`;
  });
  // (the finished run is offered here: written straight to a file where the browser can, else as zips of a size Safari holds, one Save a part; capture-deliver.ts)
  const deliver = deliverUi(doc);
  // (a capture the page was ended in the middle of, or before its zip was saved, is offered back: capture-store.ts)
  const recover = recoverUi(doc, (t) => { status.textContent = t; });
  void recover.refresh();
  // (the slides are taken by the static renderer; `&fast=0` is the older walk and `&method=snapshot` the presenter's way in the snapshot host, by address only)
  // (what each size is doing, how far along it is and when the run will end: capture-progress-ui.ts; the form steps aside while a run is going, so the frames have the room)
  // (the two opt-in speed options: both off unless the address asks; they only speed the static capture, so the older walk and the snapshot method do not show them)
  const pace = paceUi(doc); pace.show(flagValue('fast') !== '0' && flagValue('method') !== 'snapshot');
  const prog = progressUi(doc), form = [recover.el, what.el, picker.el];
  // (Notes pages: paste the notes-pages command, get a zip of printed Lecture-notes pages. The figures are drawn in a frame shown in the room, as the capture's frames are; the form
  // steps aside as in a capture)
  const notes = notesUi(doc, {
    win, prog, status: (t) => { status.textContent = t; },
    begin: () => {
      if (k.busy()) return false;
      k.setBusy(true); stop = false; stopAt = -1; deliver.clear(); go.disabled = true; for (const f of form) f.hidden = true;
      notes.el.hidden = true; pace.aside(true);
      return true;
    },
    end: () => { k.setBusy(false); go.disabled = false; what.el.hidden = false; picker.el.hidden = false; notes.el.hidden = false; pace.aside(false); recover.el.hidden = true; },
    stopped: () => stop,
    placeFrame: (f) => {
      const box = doc.createElement('div'); box.className = 'ao-wrap'; box.style.margin = '0 6px';
      room.textContent = ''; box.append(f); room.append(box);
      const r = readBox(room), s = fitScale(1280, 800, Math.max(1, r.width - 24), Math.max(1, r.height - 24));
      box.style.width = `${Math.round(1280 * s)}px`; box.style.height = `${Math.round(800 * s)}px`;
      f.style.width = '1280px'; f.style.height = '800px'; f.style.transform = `scale(${s})`;
      return () => { box.remove(); };
    },
  }, flagValue('notespages') ?? '');
  wrap.append(prog.el, recover.el, what.el, picker.el, pace.el, go, stopBtn, notes.el, deliver.el); bar.append(wrap);

  /** What a size says while its app loads or starts again: a line under its bar. */
  const say = (id: string, t: string) => { prog.loading(id, t); };
  /** One size: a fresh frame; its files go to the session as they arrive, and it says how many it gave when it ends. */
  type Sel = { decks: string[] | null; pick: string[] | null; what: CaptureWhat };
  const one = (id: string, sel: Sel, speed: number, again = 0, of = 1): Promise<{ count: number; notes: string[]; why?: string }> => new Promise((done) => {
    const d = FRAME_DEVICES[id]!;
    const box = doc.createElement('div'), frame = doc.createElement('iframe'); box.className = 'ao-wrap'; frame.title = `${d.label} ${d.w}x${d.h}`;
    const method = flagValue('method') === 'snapshot' ? 'snapshot' as const : undefined;
    const q = { speed, pick: sel.pick, decks: sel.decks, what: sel.what, cases: casesFlag, fast: flagValue('fast') !== '0', method, pace: pace.read() };
    frame.src = captureSrc(win.location.pathname, searchNow(), q) + (again ? `&retry=${again}-${new Date().getTime()}` : '');
    box.append(frame); room.append(box); box.style.margin = '0 6px';
    const r = readBox(room), s = fitScale(d.w, d.h, Math.max(1, (r.width - 24 - 12 * (of - 1)) / of), Math.max(1, r.height - 24));
    box.style.width = `${Math.round(d.w * s)}px`; box.style.height = `${Math.round(d.h * s)}px`;
    frame.style.width = `${d.w}px`; frame.style.height = `${d.h}px`; frame.style.transform = `scale(${s})`;
    // (every file the frame handed up as its talks ended, and the ones it ends with: a frame that crashes, hangs or is cut off after Stop still gives what it had finished)
    const kept = frameSink((fs) => session!.add(fs), `${id}/`);
    let finished = false, silent = clock.after(() => end({ files: [], notes: [], why: 'silent for 5 minutes (the frame crashed or never booted)' }), 300000);
    const end = (res: { files: ZipFile[]; notes: string[]; why?: string }) => {
      if (finished) return;
      finished = true; clock.cancel(silent); clock.cancel(poll); win.removeEventListener('message', on); box.remove();
      void kept.end(res).then(done);
    };
    const on = (e: MessageEvent) => {
      if (e.origin !== win.location.origin || e.source !== frame.contentWindow) return;
      const m = e.data as CaptureMsg | null; if (!m || typeof m !== 'object' || !('capture' in m)) return;
      clock.cancel(silent); silent = clock.after(() => end({ files: [], notes: [], why: 'silent for 5 minutes (the frame crashed or never booted)' }), 300000);
      if (m.capture === 'hello') say(id, 'The app has started; getting the talks ready');
      else if (m.capture === 'progress') prog.progress(id, m.n, m.total, m.text);
      else if (m.capture === 'detail') prog.detail(id, m.d);
      else if (m.capture === 'part') kept.add(m.files);
      else if (m.capture === 'done') end({ files: m.files, notes: m.notes });
      else if (m.capture === 'failed') end({ files: [], notes: [], why: m.why });
    };
    const poll = clock.every(() => {
      if (stop && stopOverdue(stopAt, clock.now())) { end({ files: [], notes: [], why: `it did not stop within ${STOP_GRACE_MS / 1000} s of Stop` }); return; }
      if (stop) { try { (frame.contentWindow as (Window & { pps?: { audit?: { stop(): void } } }) | null)?.pps?.audit?.stop(); } catch { /* same origin */ } } }, 1000);
    win.addEventListener('message', on);
  });

  async function run(): Promise<void> {
    if (k.busy()) return;
    // (an address that carries a request, `&req=random:10@4471`, picks the slides and, with `layout:`, the sizes: the seed is printed in the README)
    const asked = pickFromSearch(searchNow(), appWorld());
    if (asked && !asked.ok) { status.textContent = `Request not understood: ${asked.error}`; return; }
    const sel0 = asked ? asked.sel : picker.read(), ids = asked?.sel.sizes?.filter((z) => Object.hasOwn(FRAME_DEVICES, z)) ?? k.sizes(), sel = { ...sel0, what: what.read() };
    if (!ids.length) { status.textContent = 'Tick at least one size in the bar.'; return; }
    if (sel.none && sel.what !== 'cases') { status.textContent = 'Tick at least one talk first.'; return; }
    k.setBusy(true); stop = false; stopAt = -1; deliver.clear(); go.disabled = true;
    for (const f of form) f.hidden = true;
    pace.aside(true);
    prog.start(ids.map((id) => ({ id, label: `${FRAME_DEVICES[id]!.label} ${FRAME_DEVICES[id]!.w}` })));
    const at = new Date(), enc = new TextEncoder(), notes: string[] = [], speed = k.speed() > 1 ? k.speed() : 20;
    const zipName = captureZipName(commitOf(import.meta.env.VITE_BUILD) || 'local', ids, at);
    const takenWords = sel.what === 'cases' ? 'every history case, played' : sel.what === 'both' ? `${sel.words}, and every history case played` : sel.words;
    // (every picture is written to the device's storage as its talk ends and the page keeps only the names: a page the browser ends keeps the capture, and "Recover last capture" offers it back)
    let offered = false;
    const sess = session = await openSession(await idbBackend().catch(() => null), { startedAt: at.toISOString(), build: buildOf(), words: takenWords, sizes: ids, zipName });
    try {
      // every size at once, side by side in the room (a frame is its own page: its own clock, its own GPU canvas; a Mac holds well over six). Each size's pictures wait for its
      // own frames, so the sizes slow one another a little and the whole run is about as long as the slowest.
      room.textContent = '';
      const done = await Promise.all(ids.map(async (id) => {
        say(id, 'Loading the app');
        let r = await one(id, sel, speed, 0, ids.length);
        // a frame that could not fetch a part of the app (a deploy landed while it started) is started again, up to twice, on a fresh address
        for (let again = 1; r.why && /module script|dynamically imported|Load failed|Failed to fetch/i.test(r.why) && again <= 2 && !stop; again++) { prog.restart(id, `A part of the app would not load; trying again (${again} of 2)`); r = await one(id, sel, speed, again, ids.length); }
        prog.ended(id, r.why, stop);
        return { id, r };
      }));
      prog.finish(stop);
      const manifests: Record<string, Manifest> = {};
      for (const { id, r } of done) {
        if (r.why) notes.push(`${FRAME_DEVICES[id]!.label}: ${r.why}`);
        // (a size that played the cases has a manifest of them: the zip's own, at the top, joins every size's)
        const raw = await sess.read(`${id}/cases/manifest.json`);
        if (!raw) continue;
        try { manifests[id] = JSON.parse(new TextDecoder().decode(raw)) as Manifest; } catch { notes.push(`${FRAME_DEVICES[id]!.label}: its cases manifest could not be read`); }
      }
      if (sess.degraded) notes.push(`NOTE: the device's storage would not take the pictures (${sess.degraded}); they were held in memory, and a crash would lose them`);
      const extra: ZipFile[] = [];
      // (the audit's one format at the top: README-FIRST, REPORT, sections, findings.json, manifest.json; the folders of pictures stay as they are)
      const labelOf = (n: string): string => FRAME_DEVICES[n.split('/')[0]!]?.label ?? n.split('/')[0]!;
      const unified = await captureUnified({
        search: searchNow(), names: sess.names(), read: (n) => sess.read(n), labelOf, sizes: ids, ...(sel.pick ? { slides: sel.pick } : {}),
        ends: done.map(({ id, r }) => ({ layout: FRAME_DEVICES[id]!.label, notes: r.notes, ...(r.why ? { ended: r.why } : {}) })),
        build: buildOf(), startedAt: at.toISOString(), seconds: (new Date().getTime() - at.getTime()) / 1000, device: `${navigator.userAgent}; ${ids.join(', ')}`,
        speed, sideBySide: ids.length > 1, stopped: stop, cases: sel.what !== 'slides',
      });
      if (unified) extra.push(...unified); else notes.push('the request could not be read again at the end: no REPORT.md or findings.json');
      if (Object.keys(manifests).length) extra.push({ name: 'cases-manifest.json', data: enc.encode(manifestJson(joinManifests(manifests))) });
      const readme = [
        `Portal pressure simulator: captured on a computer at the sizes ${ids.join(', ')}`, `Taken: ${takenWords}`, `Build: ${buildOf()}`, `Made: ${at.toISOString()}`,
        'One folder per size (each with its own README, pictures, state files and contact sheets).',
        'README-FIRST.md, REPORT.md, sections/, findings.json and manifest.json are the audit\'s own format: start there.', ...notes,
      ];
      extra.push({ name: 'README.txt', data: enc.encode(readme.join('\n')) });
      await sess.add(extra);
      await sess.finish(stop ? 'stopped' : 'finished');
      const pictures = sess.names().filter((n) => /\.(jpg|png)$/.test(n) && !n.endsWith('contact-sheet.png')).length;
      status.textContent = `${stop ? 'Stopped. ' : 'Done. '}${pictures} pictures in ${ids.length} size${ids.length > 1 ? 's' : ''}. ${notes.length ? ` ${notes.join('; ')}` : ''}`;
      // (no zip is made here: the delivery makes each from storage when it is saved, so the page never holds the whole of it)
      deliver.offer(sess, zipName, at, () => { void sess.saved(); }, { partial: stop || !!sel.pick }); offered = true;
    } catch (e) { status.textContent = `Capture failed: ${String((e as Error)?.message ?? e)}`; }
    finally {
      k.setBusy(false); go.disabled = false; prog.stop();
      // (the run just made is offered below: a recovery box is for a run nobody has been offered, so it comes back only when there was no offer, and only if storage holds one)
      what.el.hidden = false; picker.el.hidden = false; pace.aside(false); recover.el.hidden = true;
      if (!offered) void recover.refresh();
    }
  }
  const buildOf = () => commitOf(import.meta.env.VITE_BUILD) || 'local';
  if (flagValue('audit') === 'frames' && flagValue('capture') === '1') clock.after(() => { void run(); }, 600);   // (an address that asks for it starts it)
}
