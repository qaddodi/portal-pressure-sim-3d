// ?audit's capture on the snapshot method (docs/snapshot.md): the same zip as the walk (capture-all.ts), the pictures taken through the snapshot host's own prepare, commit and check
// (src/debug/snapshot) on THIS page, in a person's own browser on the real GPU. Per slide the page reaches the state with the figure not drawn and its time run fast, draws the figure once,
// and the screen is drawn into the picture (the capture's drawShot) while the page still vouches for that state; the check after it refuses a picture the page moved under. The pure parts
// (the plan, the loop, the log) are capture-fast-plan.ts; this file is the page's side. Not taken here, by name in the README: a slide's choice pictures and its second view on a phone
// (use `&fast=0` for the walk that takes them) and the title and check stops. A slide that plays a time-lapse has two pictures, day 0 (`-start`) and the days done, the page set on each rest without
// a day being played (decks/hp/lapse-view.ts); a slide with a moving instrument (a Doppler, the vital signs, a trace) is taken with the page's time frozen
// at the commit (host.ts, `frozen` in its json).
// While it runs the screen shows only the audit's own panel: a curtain covers the app, the live view is never drawn (the host's `liveDraw: false`, the drawing gate held to the end), and the
// only figure draw a picture costs is the capture's own, in the task it is read (figure-shot.ts). Every step of every picture is timed (timing.csv, timing-summary.txt).
import { pageHolds } from './page-holds.ts';
import { raiseCurtain } from './curtain.ts';
import { deckOrder, loadBuiltin } from '../../../decks/registry.ts';
import { requestedTalks } from './capture-scope.ts';
import { stopsOf } from '../../deck/presenter-machine.ts';
import { procOfStop } from '../../deck/proc-of-stop.ts';
import { pictureKey } from '../../../debug/snapshot/static/pictures.ts';
import { useUi } from '../../ui-store.ts';
import { useSettings } from '../../../state/settings.ts';
import { talkOn } from '../../../state/deck.ts';
import { leaveTalk } from '../../shell/talk.ts';
import { clock, type TimerId } from '../../../clock/frame.ts';
import type { Phase } from './capture-progress.ts';
import { figureShot } from '../../../scene/figure-shot.ts';
import { flagValue, searchNow } from '../flags.ts';
import { LOOK_IDS } from '../../../looks/looks.ts';
import { feedbackBuild, commitOf } from '../../../boot/release.ts';
import { zipBlob, type ZipFile } from '../../capture/zip.ts';
import { countWords, slug, stampTime, captureViews } from '../../capture/capture-model.ts';
import { isSideways, layoutOf } from '../../layout/card-rules.ts';
import { drawShot, type Shot } from './capture-shot.ts';
import { pictureEncoder } from '../../capture/picture-encoder.ts';
import { cardBoxes } from './card-boxes.ts';
import { readPictureLive } from './figure-scene.ts';
import { aiExtras } from './review-page.ts';
import { sheet, bytesOf, pad2, RELEASED } from './capture-settle.ts';
import { deckFolder, pickWords } from './capture-pick.ts';
import { compileSlideStates, type StaticDeck } from '../../../debug/snapshot/static/compile.ts';
import { renderStatic, warmCold, warmColdText } from '../../../debug/snapshot/static/renderer.ts';
import { setStaticLayout } from '../../../debug/snapshot/static/layout-once.ts';
import { setCaptureStill } from '../../a11y/motion.ts';
import { setCaptureSettle } from '../../cards/arrival.ts';
import { holdCssStill } from './capture-still-css.ts';
import { setModelBank, modelBank, resetBankCounts } from '../../talk/model-bank.ts';
import { patients } from '../../talk/deck-model.ts';
import { setStaticApply } from '../../../debug/snapshot/static/apply-pos.ts';
import { createShotPools, fixedShotSize } from '../../../debug/snapshot/static/framebuffer.ts';
import { bytesHash, markIdentical, opLines, perfLines, planFast, runFast, targetId, dockItemOf, extraView, lapseStartOf, timingCsv, timingSummary, timingSummaryText, createCostMeter, FastUnavailable,
  type FastDeck, type FastDeps, type FastItem, type FastRow, type RunSteps, pictureCounts } from './capture-fast-plan.ts';
import { paceOfAddress } from './capture-pace.ts';
import { prepareDeck, prepareLine, prepareDoubt } from '../../../debug/snapshot/prepare-deck.ts';
import { pagePrepare } from './capture-prepare.ts';
import { liveFiles, logText, eventLines, watchPage } from './capture-live.ts';
import { choicesNow } from './capture-choices.ts';
import type { Ledger } from '../../../clock/ledger.ts';
import type { AllUi, AllResult } from './capture-all.ts';

/** The views the page shows of the slide it stands on, as the walk takes them (capture-model.ts captureViews): a phone on its side with both cards,
 *  or an upright phone or tablet with an instrument card, has two (the words and the instrument; the card up and tucked); anything else one.
 *  Read while the slide is up: the cards' boxes say whether it has an instrument card. */
const viewsNow = (): readonly string[] => captureViews(
  { w: innerWidth, h: innerHeight, layout: layoutOf(innerWidth, innerHeight), sideways: isSideways(innerWidth, innerHeight) },
  { data: !!useUi.getState().boxes.data, words: !!useUi.getState().boxes.words },
);

/** The page's own first figure draw is waited for this long (real ms) before the snapshot host is called unavailable (no GPU: the layout-only page never draws). */
const READY_MS = 60000;
/** The timing, the log and the README are written to storage after this many slides of a talk, and at the end of every talk. */
const SAVE_EVERY = 3;

/** Every slide of every talk (or the picked ones), on the snapshot method. Throws FastUnavailable before taking anything when the page cannot run the host. */
export async function captureFastDecks(ui: AllUi): Promise<AllResult> {
  const at = new Date(), enc = new TextEncoder(), notes: string[] = [], files: ZipFile[] = [], collages: { name: string; blob: Blob }[] = [], encoding: Promise<void>[] = [];
  const t0 = clock.nowReal(), steps: RunSteps = {};
  const lap = (name: string, from: number): number => { const t = clock.nowReal(); steps[name] = t - from; return t; };
  const everyId = deckOrder();
  const ids = requestedTalks(everyId, ui);
  const loaded = await Promise.all(ids.map(async (id) => {
    try { return await loadBuiltin(id); } catch { return null; }
  }));
  const failed = ids.filter((_, i) => !loaded[i]);
  const decks = loaded.flatMap((deck) => deck ? [deck] : []);
  let t = lap('read_talks_in', t0);
  if (failed.length) notes.push(`these talks would not load, so they are not captured: ${failed.join(', ')}`);
  const build = feedbackBuild(import.meta.env.VITE_RELEASE, import.meta.env.VITE_BUILD, import.meta.env.VITE_CHANNEL);
  const pick = ui.pick && ui.pick.size ? ui.pick : null;
  const plan: FastDeck[] = decks.map((d) => ({
    id: d.id, title: d.title,
    stops: stopsOf(d).map((s, stop, all) => (s.kind === 'slide'
      ? { kind: 'slide' as const, slideId: s.slide.id, title: s.slide.title, beats: s.beats, proc: procOfStop(d, all, stop), ...(s.slide.lapse?.plays ? { lapse: true } : {}) }
      : { kind: s.kind, title: s.kind, beats: 1 })),
  }));
  const items = planFast(plan, pick, (id) => deckFolder(everyId, id));
  // (Static method: every slide compiled once, from the talks' own data and before the page is touched, into an immutable state; one that is no still never reaches the page)
  const useStatic = ui.method !== 'snapshot';
  const staticDecks: StaticDeck[] = decks.map((d) => ({
    id: d.id, title: d.title,
    stops: stopsOf(d).map((s, stop, all) => (s.kind === 'slide'
      ? { kind: 'slide' as const, slideId: s.slide.id, title: s.slide.title, beats: s.beats, tool: s.slide.tool?.kind, lapsePlays: !!s.slide.lapse?.plays, proc: procOfStop(d, all, stop) }
      : { kind: s.kind, title: s.kind, beats: 1 })),
  }));
  const names = new Map(items.map((i) => [pictureKey(i.deck, i.stop, i.beat, i.step), i]));
  const coldIds = new Set<string>();
  // (Static, the default: one fixed-size page canvas for the whole batch, the cards' and names' layout solved in a bounded number of passes,
  //  the stop and beat set in one step (`&apply=walk` presses to them as a person does) and each slide's patient put back from the bank)
  // (the encoder worker is started with the run, so it is ready by the first pictures: until it says so a picture is encoded on the page as before)
  pictureEncoder.warm();
  const encAt = { ...pictureEncoder.used };
  const ratio = Math.min(devicePixelRatio, 2), pools = useStatic ? createShotPools(fixedShotSize(innerWidth, innerHeight, ratio)) : undefined;
  const direct = flagValue('apply', searchNow()) !== 'walk', bank = flagValue('bank', searchNow()) !== '0';
  // (the opt-in speed option: the panel's tick box, or the address of a capture frame; off by default, capture-pace.ts)
  const pace = ui.pace ?? paceOfAddress(searchNow());
  const expandedOnly = useStatic && pace.skipTucked;
  // (the last wait is event-driven: skipped when the layout converged, nothing animates and the page is idle, host.ts `quiet`; `&quiet=timer` keeps the 24 ms hold)
  const stableQuiet = useStatic && direct && flagValue('quiet', searchNow()) !== 'timer';
  const about = [ui.about, expandedOnly && 'Partial review. Tucked views and their choices omitted. Do not use as a full baseline.'].filter(Boolean).join(' ');
  let omitted = 0;
  let unholdCss = (): void => {};
  if (useStatic) { setStaticLayout(true); setStaticApply(direct); setCaptureStill(true); setCaptureSettle(true); unholdCss = holdCssStill(); resetBankCounts(); setModelBank(bank); }
  if (!items.length) notes.push('no slide to take: the request named none that these talks have');

  // the snapshot host of this page (a page that cannot draw the figure has none: the caller falls back to the walk)
  const [{ createSnapshotApi }, { SPEED }, { pressStep, restoreStep }] = await Promise.all([
    import('../../../debug/snapshot/mount.ts'), import('../../../debug/snapshot/host-lib.ts'), import('../../../debug/snapshot/host-press.ts'),
  ]);
  // (the live view is never drawn: the commit only lets the page's frames place the cards and names; the picture's one draw is the capture's own)
  const api = createSnapshotApi({ liveDraw: false, direct: true, stableQuiet });
  const up = await Promise.race([api.ready.then(() => true), new Promise<boolean>((ok) => { clock.afterReal(() => ok(false), READY_MS, 'capture-fast-ready'); })]);
  if (!up) throw new FastUnavailable(`the figure had not drawn after ${READY_MS / 1000} s, so the snapshot host could not start`);
  t = lap('start_host', t);
  // (from here the screen is the audit's panel and nothing else, and the clock's frames are metered: where the page's own work went)
  const curtain = raiseCurtain();
  const meter = createCostMeter(() => clock.scale || 1), prevLedger: Ledger | null = clock.ledger;
  clock.setLedger({
    frame: (...a) => { prevLedger?.frame(...a); meter.frame(...a); }, rows: () => prevLedger?.rows() ?? [], get counted() { return prevLedger?.counted ?? 0; },
    get overOwn() { return prevLedger?.overOwn ?? 0; }, reset: () => { prevLedger?.reset(); meter.reset(); },
  });
  const look = (LOOK_IDS as readonly string[]).includes(useSettings.getState().look) ? useSettings.getState().look : 'light';
  const flushed = new Set<string>();
  const flush = async (): Promise<void> => {
    await Promise.all(encoding);
    const fresh = files.filter((f) => !flushed.has(f.name));
    for (const f of fresh) flushed.add(f.name);
    if (fresh.length) await ui.partial?.(fresh);
    if (ui.release) for (const f of fresh) f.data = RELEASED;
  };
  const rows: FastRow[] = [], decksSeen = new Set<string>(), slidesSeen = new Set<string>(), prepLines: string[] = [];
  // (a talk's contact sheet and its files written to storage run behind the next talk's pictures, one after another: they are never waited for in the loop, only at the end)
  // (the hash of each picture's bytes, made when its encoder ends: a press that changed nothing gives a picture byte-identical to its slide's own)
  const hashes = new Map<string, string>();
  let stopped = false, shape = { w: 0, h: 0 }, done = 0, extraSeen = 0, behind: Promise<void> = Promise.resolve();
  const say = (text: string): void => { ui.status(text); curtain.say(text); };
  // (the timing, the log and a README written to storage as the run goes, beside the pictures: a page that ends mid-run still leaves them. `liveRows` are the rows of the talk
  //  in hand, which `rows` takes when the talk ends; the write is queued behind the talk's files, never waited for in the loop, and one is queued at most)
  const liveRows: FastRow[] = [], talkCount = new Set(items.map((i) => i.deck)).size;
  let working = '';
  let talksDone = 0, at1: { deck: string; n: string; title: string } | null = null, sinceSave = 0, saveQueued = false;
  const watch = watchPage(document, window, () => clock.nowReal() - t0, () => rows.length + liveRows.length);
  const saveLive = async (): Promise<void> => {
    await flush();
    if (!ui.partial) return;
    const now = clock.nowReal();
    await ui.partial(liveFiles({
      rows: [...rows, ...liveRows], steps, wallMs: now - t0, total: items.length, build, startedWords: `${stampTime(at)} on ${innerWidth}x${innerHeight} at ${devicePixelRatio}x`,
      writtenWords: stampTime(new Date()), ...(about ? { about } : {}), now: at1, decksDone: talksDone, decks: talkCount, events: watch.events, working, facts: pageHolds(),
    }));
  };
  const queueSave = (): void => {
    if (saveQueued) return;
    saveQueued = true;
    // (a write that fails here is a note, not the run's end: the talk's own write at its end tells the same failure)
    behind = behind.then(async () => {
      saveQueued = false;
      try { await saveLive(); } catch (e) { notes.push(`the timing and log could not be written to storage as the run went: ${String((e as Error)?.message ?? e)}`); }
    });
  };
  // (what the slide waits on, told to the progress panel as each step begins; while the page sets the slide up, the host's own phases say when the model is in and the page is settling: read four
  //  times a second from the real-time clock, never in the capture's own steps)
  let phaseTimer: TimerId | null = null;
  const stopPhasePoll = (): void => { if (phaseTimer !== null) { clock.cancel(phaseTimer); phaseTimer = null; } };
  const announce = (phase: Phase, it: FastItem, i: number, of: number): void => {
    stopPhasePoll();
    if (!ui.detail) return;
    const send = (p: Phase): void => { ui.detail!({ kind: 'phase', phase: p, i, of, deck: it.deckTitle, n: it.n, title: it.title }); };
    send(phase);
    if (phase !== 'model') return;
    let shown: Phase = 'model';
    phaseTimer = clock.every(() => { const now: Phase = api.stats().phases.ui !== undefined ? 'settle' : 'model'; if (now !== shown) { shown = now; send(now); } }, 250, 'capture-phase');
  };
  try {
    // (the live view is not drawn from here on, not even while the first talk opens: only each picture's own draw)
    clock.setDrawing(false);
    // (what the opening of the run took, by part: it was 5.5 s in the 13 Dec run of 0f1fdb44 with nothing said of where)
    const pickedSlides = new Set(items.map((i) => `${i.deck}/${i.slideId}`));
    const warmSaid = items.length ? await api.warm?.([...new Set(items.map((i) => i.deck))], items[0]!.deck, pickedSlides) : undefined;
    if (warmSaid) notes.push(`The run's opening (open_first_talk): ${warmSaid}.`);
    t = lap('open_first_talk', t);
    const slides0 = t;
    for (const d of plan) {
      const mine = items.filter((i) => i.deck === d.id);
      if (!mine.length) continue;
      if (ui.stop()) { stopped = true; break; }
      // (THE TALK'S NUMBERS FIRST, before its first picture, in a step of their own: its states, one chain on the second engine, and the charts worked out from them. A picture then
      // waits on nothing the talk
      //  could have made ahead, and the time is a line of its own in the run's steps, not a slide's. 13 Dec: Landmark trials 14 took 54.8 s of a run's 98 s waiting for them)
      say(`Preparing ${d.title}: its states and charts…`);
      const prep = await prepareDeck(d.id, pagePrepare(ui.stop, pickedSlides));
      steps.prepare_states = (steps.prepare_states ?? 0) + prep.statesMs; steps.prepare_charts = (steps.prepare_charts ?? 0) + prep.chartsMs;
      prepLines.push(prepareLine(prep));
      const doubt = prepareDoubt(prep);
      if (doubt && !notes.includes(doubt)) notes.push(doubt);
      if (ui.stop()) { stopped = true; break; }
      const thumbs: { n: string; title: string; img: HTMLCanvasElement }[] = [];
      const deps: FastDeps<Shot> = {
        api, look, now: () => clock.nowReal(), stop: ui.stop, status: say, meter,
        // (the total grows by the second views found as the run goes: this talk's list is longer than its plan by the extra pictures met so far)
        progress: (n, of) => { ui.progress(done + n, items.length + extraSeen + Math.max(0, of - mine.length)); },
        // (the phone's second view of a slide: the same slide and beat with the cards docked, taken as an item of its own right after the first)
        // (the phone's second view follows its slide's days done, and day 0 follows both: the days' two rests are met once, not flipped twice; and a day 0 has its own second view after it)
        extra: (it) => {
          if (it.dock) return [];
          const views = viewsNow(), next = extraView(views, expandedOnly), start = lapseStartOf(it);
          if (!next && views.length === 2) omitted++;
          return [...(next ? [dockItemOf(it, next)] : []), ...(start ? [start] : [])];
        },
        phase: (phase, it, i, of) => { working = `${it.deckTitle} ${it.n} "${it.title}" (${phase})`; announce(phase, it, i, of); },
        row: (row, it, i, of) => {
          stopPhasePoll();
          liveRows.push(row); at1 = { deck: it.deckTitle, n: it.n, title: it.title };
          if (++sinceSave >= SAVE_EVERY) { sinceSave = 0; queueSave(); }
          ui.detail?.({
            kind: 'slide', i, of, deck: it.deckTitle, n: it.n, title: it.title, status: row.status, code: row.code, tries: row.tries,
            ms: row.totalMs, setupMs: row.prepareMs, pictureMs: row.drawMs, ...(row.op ? { op: row.op } : {}),
          });
        },
        // (every button of the slide's cards pressed after its own picture, in the same held request: choices are a picture each, named for the button; the stress capture takes none)
        ...(ui.noChoices ? {} : { choices: { list: choicesNow, press: pressStep, restore: restoreStep } }),
        note: (text) => { if (!notes.includes(text)) notes.push(text); },
        shoot: () => drawShot({ ratio, thumb: true, fast: true, finish: flagValue('finish', searchNow()) === '1', ...(pools ? { pools } : {}) }),
        shotMs: (shot) => ({ ...(shot.ms ?? {}) }),
        taken: (it, shot, ticket, row) => {
          shape = shot.shape;
          // (a slide with two views names both: `-untucked` and `-tucked` on an upright phone or tablet, `-teaching` and `-instrument` on a phone on its side; one view keeps the plain name)
          const views = it.dock ? [] : viewsNow(), two = views.length === 2, view = it.dock ? (it.view ?? '') : two ? views[0]! : '';
          // (a choice picture carries its slide's view before the button, as the walk names it: `-untucked-choice01-<button>`)
          const base = it.dock || !two ? it.base : it.choice ? it.base.replace(/-choice(\d\d-.*)$/, `-${view}-choice$1`) : `${it.base}-${view}`;
          row.file = base;
          for (const m of shot.missing) {
            const note = `${it.deckTitle} ${it.n}: a picture of the page did not load and is missing from the pictures: ${m}`;
            if (!notes.includes(note)) notes.push(note);
          }
          const meta = enc.encode(JSON.stringify({
            deck: it.deck, deckTitle: it.deckTitle, stop: it.stop + 1, step: pick ? 1 : it.beat + 1, of: plan.find((p) => p.id === it.deck)!.stops.length, beat: it.beat + 1, beats: it.beats,
            ...(it.step === null ? {} : { procedureStep: it.step + 1, procedureSteps: it.stepsOf }),
            page: useUi.getState().page, title: it.title, ...(view ? { card: view } : {}), ...(it.edge ? { edge: it.edge } : {}),
            ...(it.choice ? { choice: it.choice } : {}), ...(it.lapse ? { timeLapse: it.lapse === 'start' ? 'day 0' : 'days done' } : {}), ...(ticket.frozen ? { frozen: true } : {}),
            cards: cardBoxes(document), ...readPictureLive(document), ai: aiExtras(document), ...shot.record,
            snapshot: {
              ticket: { id: ticket.id, revision: ticket.revision, draw: ticket.draw, slide: ticket.slide },
              ms: { total: row.totalMs, setup: row.prepareMs, picture: row.drawMs, verify: row.verifyMs, phases: row.phases, frames: row.frames, shot: row.shot }, figureDraws: row.draws,
            },
          }, null, 1));
          // (the encoder works off this thread while the next slide is reached; its own ms are put in the row when it ends)
          encoding.push(Promise.all([shot.encoded, shot.encodeMs]).then(([data, ms]) => {
            row.shot.encode = ms;
            if (data) { files.push({ name: `${base}.jpg`, data }); hashes.set(base, bytesHash(data)); }
          }));
          files.push({ name: `${base}.json`, data: meta });
          thumbs.push({ n: view ? `${it.n} ${view}` : it.n, title: it.title, img: shot.thumb });
          slidesSeen.add(`${it.deck}/${it.stop}`);
        },
      };
      const res = useStatic
        ? await renderStatic<Shot>(compileSlideStates(staticDecks.filter((x) => x.id === d.id), { pick, look, idOf: targetId }), names, deps)
          .then((r) => { for (const k of r.coldKeys) coldIds.add(k); return r; })
        : await runFast<Shot>(mine, deps);
      // (the pictures this talk took beyond its plan, the second views: the progress total and the count done both carry them from here)
      // (the progress counts the slide's pictures; a choice picture is a part of the slide's own step)
      const slideRows = res.rows.filter((r) => !r.choice).length;
      // (a choice picture that is the same bytes as another picture of its slide is a press that did nothing, and a failure of the audit: judged once at the run's end, when every picture
      //  is encoded. The loop never waits for the encoders here: 140 to 300 ms at each of a run's talk boundaries, 1.8 s in the 13 Dec run of b7c816d2)
      rows.push(...res.rows); liveRows.length = 0; extraSeen += Math.max(0, slideRows - mine.length); done += Math.max(mine.length, slideRows); talksDone++;
      for (const r of res.rows) {
        if (r.status === 'skipped') notes.push(`${d.title} ${r.stop + 1}.${r.beat + 1}: not taken (${r.code}): ${r.note}`);
        else if (r.status === 'failed' && !r.choice) {
          const next = r.code === 'deadline' ? 'it was not taken again, its deadline was spent' : 'retake it';
          notes.push(`${d.title} ${r.stop + 1}.${r.beat + 1}: CAPTURE FAILED (${r.code}): ${r.note}; ${next}`);
        }
        // (a picture taken only after a timeout or a long wait: not a clean one, named apart from the failures, perfOf)
        else if (r.status === 'taken' && r.perf) {
          const p = r.perf, how = p.kind === 'retake' ? `only on try ${p.tries}, ${(p.ms / 1000).toFixed(1)} s lost${p.dep ? `; waited longest on ${p.dep}` : ''}` : p.why;
          notes.push(`${d.title} ${r.stop + 1}.${r.beat + 1}: PERFORMANCE FAILURE (taken, but ${how})`);
        }
      }
      const dir = deckFolder(everyId, d.id), shape1 = shape;
      if (thumbs.length) decksSeen.add(d.id);
      behind = behind.then(async () => {
        if (thumbs.length) {
          const png = await sheet(d.title, thumbs, shape1);
          // (the small copies are drawn into the sheet: let their pixels go now, not when the page next collects them)
          for (const th of thumbs) { th.img.width = 0; th.img.height = 0; }
          thumbs.length = 0;
          if (png) { const name = `${dir}-contact-sheet.png`; collages.push({ name, blob: png }); files.push({ name, data: await bytesOf(png) }); }
        }
        await saveLive();
      });
      if (res.stopped) { stopped = true; break; }
    }
    t = lap('slides', slides0);
    stopPhasePoll();
    ui.detail?.({ kind: 'phase', phase: 'files', i: 0, of: 0, deck: '', n: '', title: '' });
    say('Writing the files…');
    await behind;
    await Promise.all(encoding);
    notes.push(...markIdentical(rows, (f) => hashes.get(f)));
    t = lap('contact_sheets_and_files', t);
  } finally {
    stopPhasePoll(); watch.stop();
    // (the screen is the app again: the talk left or put back, the drawing allowed, one frame asked for, the clock's ledger as it was)
    clock.setLedger(prevLedger);
    if (useStatic) { setStaticLayout(false); setStaticApply(false); setCaptureStill(false); setCaptureSettle(false); unholdCss(); setModelBank(false); pools?.page.release(); pools?.alt.release(); }
    // (the renderer kept the pictures' pixel ratio for the whole batch: back at the one it rests at, once)
    figureShot.release();
    useUi.getState().setDocked(false);   // (the phone's second view is a request's own: the cards are put back)
    if (ui.restore !== undefined && talkOn()) useUi.getState().go(ui.restore); else if (talkOn()) leaveTalk();
    curtain.down();
    // (a page that keeps its own cover, the audit's menu, keeps the figure undrawn too)
    if (!document.getElementById('capture-curtain')) clock.setDrawing(true);   // (it asks the figure's frame itself: the live view is drawn again)
  }
  const wallMs = clock.nowReal() - t0, secs = Math.round(wallMs / 100) / 10, sum = timingSummary(rows);
  files.push({ name: 'timing.csv', data: enc.encode(timingCsv(rows)) });
  const warm = useStatic ? warmColdText(warmCold(rows, coldIds)) : [];
  files.push({ name: 'timing-summary.txt', data: enc.encode(timingSummaryText(rows, steps, wallMs) + (warm.length ? `\n${warm.join('\n')}\n` : '')) });
  files.push({ name: 'log.txt', data: enc.encode(logText(rows)) });
  files.push({ name: 'README.txt', data: enc.encode([
    'Portal pressure simulator: slides taken on the snapshot method',
    ...(about ? [about] : []),
    ...(expandedOnly ? [`Omitted ${omitted} tucked base views, plus any associated choices.`] : []),
    `Build: ${build}`, `Made: ${stampTime(at)} on ${innerWidth}x${innerHeight} at ${devicePixelRatio}x; the pictures are ${shape.w}x${shape.h} px`,
    countWords(files.filter((f) => f.name.endsWith('.jpg')).length, slidesSeen.size, decksSeen.size) + `${stopped ? ' (stopped early)' : ''}${pick ? ` (picked slides: ${pickWords([...pick])})` : ''}`,
    ...(useStatic ? [
      'Static method settings: one-solve layout on, decorative motion held still, fixed framebuffer, '
      + `slide patients ${bank ? 'restored from the bank (made once, kept for the next run)' : 'loaded as a person would (&bank=0)'}, `
      + `pointer apply ${direct ? 'direct' : 'by the presenter (&apply=walk)'}.`,
    ] : []),
    ...(useStatic && bank ? [
      `Patient bank: ${modelBank.requests} asked (slides with a patient of their own), ${patients.stat.memory} from memory, `
      + `${patients.stat.disk} from the browser's storage, ${patients.stat.made} made now, `
      + `${modelBank.failed.length} failed${modelBank.failed.length ? ` (${modelBank.failed.join('; ')})` : ''}, ${modelBank.bypassed} bypassed.`,
      `Slides whose patient the talk's chain sets: ${modelBank.instant} landed by an instant restore (a morph of no length), not an ease.`,
    ] : []),
    `Picture encoder: ${pictureEncoder.used.worker - encAt.worker} encoded in a worker, ${pictureEncoder.used.page - encAt.page} on the page `
    + '(the first pictures, before the worker says it is ready, and any the browser would not hand over).',
    ...warm, ...opLines(rows), ...perfLines(rows),
    ...(prepLines.length ? ['Prepared before each talk\'s pictures (its states, then its charts; real time):', ...prepLines.map((l) => `  ${l}`)] : []),
    ...eventLines(watch.events, rows.length),
    `Took ${secs} s (real time, the page's own clock run ${SPEED} times faster): ${sum.taken} taken, ${sum.skipped} not taken, ${sum.failed} failed.`,
    `Per picture, real ms: median ${sum.medianMs}, 90th percentile ${sum.p90Ms}; on average ${sum.meanPrepareMs} reaching the slide`,
    `and drawing the figure once, ${sum.meanDrawMs} drawing the screen into the picture.`,
    'timing.csv has one line a picture with the ms of every step (the state set up by phase, the labels\' solve, the page\'s frames, the card layout read, the GPU draw, the read back, the encoder);',
    'log.txt has, for every picture, what the page waited on and for how long (ms since its request began).',
    'timing-summary.txt has the run\'s own steps and, for every step, the sum, mean, median, 90th percentile and worst, and the five slowest pictures.',
    '',
    'The screen showed only the audit panel while this ran (a curtain over the app), and the live view was never drawn: each picture\'s one figure draw is the capture\'s own.',
    'Each talk has a folder: one JPEG per beat of each slide (a picked slide: its last beat, the state a person is left on) and a JSON beside it',
    '(what the page vouched for, the link that reopens it, the patient, the look, the lens, the view and the ms of each step).',
    'Each picture was checked after it was drawn: the figure had not drawn again and nothing had moved since the page said it was still.',
    'A picture that failed the check was taken again; one that still failed is named below, with no picture.',
    expandedOnly ? 'Upright panels stay expanded. Sideways slides keep both teaching and instrument views when present.'
      : 'A slide with two views on a phone has two pictures: -untucked and -tucked (upright phone or tablet with an instrument card), '
        + 'or -teaching and -instrument (a phone on its side with both cards).',
    'A run of whole talks also takes each talk\'s title stop (\'title\') and check stop (\'check\').',
    'A slide\'s buttons (tabs, toggles, options) each have a picture after the slide\'s own, named -choiceNN-<the button> and taken in the same held page:',
    'the control is pressed, the page waits until the press has reached the slide and the model is paused again, the same checks as the slide\'s own picture are made,',
    'and every control is put back as it stood. A question the room answers keeps its first answer, so each option is pressed from the question asked again, and the card\'s feedback is read',
    'against the answer the slide authored (a mismatch is a failure, `wrong-feedback`).',
    'A choice picture that is byte-identical to another picture of its slide is a failure too (`identical-picture`).',
    'A slide that plays a time-lapse has two pictures: the days done (the plain name) and day 0 (`-start`: the figure at the state the days begin from,',
    'the counter at its first word). No day is played for either.',
    'A slide with a moving instrument (a Doppler, the vital signs, a trace) is taken with the page\'s time frozen from the commit to its picture',
    '(`"frozen": true` in its json), the model paused, the instrument drawn from the engine\'s kept record.',
    'The contact sheets (one PNG per talk) sit at the top.', ...notes,
  ].join('\n')) });
  const left = ui.release ? files.filter((f) => !flushed.has(f.name)) : files;
  const stamp = `${at.getFullYear()}${pad2(at.getMonth() + 1)}${pad2(at.getDate())}-${pad2(at.getHours())}${pad2(at.getMinutes())}${pad2(at.getSeconds())}`;
  const commit = commitOf(import.meta.env.VITE_BUILD) || 'local';
  return {
    files: left, secs, perSlide: { waitMs: sum.meanPrepareMs, drawMs: sum.meanDrawMs }, speed: SPEED, zip: ui.release ? new Blob([]) : zipBlob(files, at),
    zipName: `portal-pressure-${ui.only ? slug(ui.only) : 'all-decks'}-${commit}-${stamp}.zip`, collages, shots: sum.taken, counts: pictureCounts(rows), decks: decksSeen.size, stopped, notes,
  };
}
