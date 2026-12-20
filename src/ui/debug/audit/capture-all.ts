// ?audit=here > "Capture all decks": the Capture pipeline (ui/capture/capture.ts) run over every slide of every talk, on this device. It opens each talk, steps to each stop, waits until the page is still
// (the camera, the cards, the charts, the callouts) twice over, captures the screen, and keeps: a JPEG of the slide and a JSON of its state (for the ZIP), and a small copy of it for the deck's
// contact sheet (one PNG per deck: a grid of its slides with their numbers and titles). The ZIP holds every slide, its state and the contact sheets. Started by a tap, can be stopped (what was
// captured so far is kept); nothing is sent anywhere: the person saves the file with the share sheet (iPhone, iPad) or the download (Mac).
import { builtinDecks } from '../../../decks/registry.ts';
import { loadAllDecks, liveCatalog, openEntry } from '../page/live.ts';
import { cel } from '../../../scene/api.ts';
import { BLOCKED_SAYS } from '../../../scene/labels/cath-show.ts';
import { useUi } from '../../ui-store.ts';
import { talkOn, talkId } from '../../../state/deck.ts';
import { leaveTalk } from '../../shell/talk.ts';
import { clock } from '../../../clock/frame.ts';
import { latest } from '../../../engine/index.ts';
import { drawShot } from './capture-shot.ts';
import { cardBoxes } from './card-boxes.ts';
import { readPictureLive } from './figure-scene.ts';
import { aiExtras } from './review-page.ts';
import { sleep, until, pad2, blobOf, bytesOf, STATE_WAIT, tagWords, stillPage, sheet, startCaptureClock, deckKit, RELEASED } from './capture-settle.ts';
import { captureViews, CHOICE_SEL, CHOICE_ON_SEL, CHOICE_MAX, choiceName, collageLayout, countWords, slug, stampTime } from '../../capture/capture-model.ts';
import { isSideways, layoutOf } from '../../layout/card-rules.ts';
import { lastPicked, stopKey, pickWords, deckFolder } from './capture-pick.ts';
import { wantedStops, needsBackJump, stepToEnd } from './capture-jump.ts';
import { growCaptureTotal } from './progress.ts';
import type { CaptureDetail } from './capture-progress.ts';
import { zipBlob, type ZipFile } from '../../capture/zip.ts';
import { feedbackBuild, commitOf } from '../../../boot/release.ts';
import type { CapturePace } from './capture-pace.ts';
import type { PictureCounts } from './capture-fast-plan.ts';
import { standing, cardIds, reopenQuestion } from './capture-choices.ts';

export interface AllUi {
  /** the snapshot method's per-slide events (what each slide waits on, how it ended): the progress panel's words and counts (capture-progress-ui.ts); the walk sends none */
  detail?(d: CaptureDetail): void;
  /** a line for the README about what was asked for: the audit request and its seed, or the random draw's seed, so the same slides can be asked for again (capture-request.ts) */
  about?: string;
  /** only these talks (ids); absent: every talk */ decks?: ReadonlySet<string> | null; /** only these slides (`deck:k`, k the stop: 1 the first slide); null or absent: every slide */ pick?: ReadonlySet<string> | null; status(s: string): void; progress(done: number, total: number): void; stop(): boolean; /** the page clock's speed for the run (default 8) */ speed?: number; /** land every slide on its settled state at once: no CSS or script animation plays (see skipAnimations) */ skip?: boolean;
  /** the page's own speed, as the promotion set runs it (the stress capture: at 60x the page's waits end before a card's content is there) */
  realTime?: boolean;
  /** no choice pictures (the stress capture takes one picture a view, never presses a teaching slide's choices) */ noChoices?: boolean;
  /** the promotion set (?promotion): one picture a slide at this pixel ratio, as a PNG, no choice pictures, no contact sheets */ promo?: { ratio: number };
  /** capture this one talk only (its id); default every talk */ only?: string;
  /** the slides on the snapshot method (capture-fast.ts), default yes; `false` (`&fast=0`) is this file's walk, which also takes the choice pictures and a phone's second view. Read by runCapture. */
  fast?: boolean;
  /** the default is the static renderer (src/debug/snapshot/static: compiled states, direct pointer apply, the patient bank);
   *  `snapshot` (`&method=snapshot`) is the presenter's way in the snapshot host. Read by captureFastDecks. */
  method?: 'snapshot';
  /** the static capture's two opt-in speed options (capture-pace.ts); absent: the address's `&panels=expanded` and `&quiet=stable`, else both off. Read by captureFastDecks. */
  pace?: CapturePace;
  /** called with each talk's finished files (its pictures, states and contact sheet) as soon as the talk ends, so a page that holds the run can keep them if the run never ends */
  partial?(files: ZipFile[]): void | Promise<void>;
  /** let each talk's bytes go from memory once `partial` has them (the frame, whose parent keeps them; a page that writes them to storage):
   *  the result then holds only the files not handed up, and no zip */
  release?: boolean;
  /** leave the talk open on this stop at the end (the talk the person was in); default the talk is left */ restore?: number }
export interface AllResult {
  /** every file of the zip (name and bytes), for a page that joins several runs */
  files: ZipFile[];
  /** wall seconds for the whole run, and per slide: waiting for the slide to be still, drawing it */
  secs: number;
  perSlide: { waitMs: number; drawMs: number };
  speed: number;
  zip: Blob;
  zipName: string;
  collages: { name: string; blob: Blob }[];
  shots: number;
  /** the snapshot method's own count of where every slide went (capture-fast-plan.ts pictureCounts); the walk has none */
  counts?: PictureCounts;
  decks: number;
  stopped: boolean;
  notes: string[];
}

/** The talk NAMED is open and showing a card. (Not just "a talk": the one before is still open while the next loads, and its stops and cards passed the old check: capture 2c00c0ce took Circuit 2 with the gastric varices title and the circuit outline's picture.) */
const talkUp = (id: string) => talkId() === id && useUi.getState().stops.length > 0 && !!document.querySelector('.dk-card[data-phase="in"]');
/** A slide whose catheter stands against a blocked vein (its words "Occluded" and "No reading" must be on the figure). */
const blockedSlide = (k: number): boolean => { const st = useUi.getState().stops[k]; return !!st && st.kind === 'slide' && st.slide.cath === 'blocked'; };
const stopName = (k: number): string => { const st = useUi.getState().stops[k]; return st ? (st.kind === 'slide' ? st.slide.title : st.kind) : `stop ${k + 1}`; };


/** Every slide of every talk, captured. */
export async function captureAllDecks(ui: AllUi): Promise<AllResult> {
  const encoding: Promise<void>[] = [];
  // (a wait for the page to be still ends when Stop is pressed)
  const kit = { ...deckKit, stop: ui.stop };
  const at = new Date(), notes: string[] = [], files: ZipFile[] = [], collages: { name: string; blob: Blob }[] = [], enc = new TextEncoder();
  const { failed } = ui.only && builtinDecks().some((d) => d.id === ui.only) ? { failed: [] as string[] } : await loadAllDecks();
  if (failed.length) notes.push(`these talks would not load, so they are not captured: ${failed.join(', ')}`);
  // (a talk's folder number is its place among ALL the talks in the registered order, never its place among the ones this run takes or the order they loaded in: 35-shunts is
  // 35-shunts on every device and every sample)
  const everyId = builtinDecks().map((d) => d.id);
  const decks = builtinDecks().filter((d) => (!ui.only || d.id === ui.only) && (!ui.decks || ui.decks.has(d.id))), build = feedbackBuild(import.meta.env.VITE_RELEASE, import.meta.env.VITE_BUILD, import.meta.env.VITE_CHANNEL);
  // (the promotion set runs at the page's own speed: a clock run faster can leave a card short of its settled height)
  const speed = ui.promo || ui.realTime ? 1 : ui.speed && ui.speed > 1 ? ui.speed : 60, real = (ms: number) => ms * speed, t0 = new Date().getTime();
  // (every glide, fade and wait of the page runs `speed` times faster: a camera flight lands in a few frames. The audit's own speed mode, audit/speed.ts)
  const putBack = startCaptureClock(speed, !!ui.skip);
  // the talk's files, handed up as it ends (the encoders have finished them first): a run that dies or is cut off keeps every talk that was done
  const flushed = new Set<string>();
  const flush = async (): Promise<void> => {
    await Promise.all(encoding);
    const fresh = files.filter((f) => !flushed.has(f.name));
    for (const f of fresh) flushed.add(f.name);
    if (fresh.length) await ui.partial?.(fresh);
    if (ui.release) for (const f of fresh) f.data = RELEASED;
  };
  const seen = new Set<string>(), single = !!(ui.pick && ui.pick.size);
  let reached = 0;
  const writes = new Map<string, number>();
  const put = (f: ZipFile): void => { const i = files.findIndex((x) => x.name === f.name); if (i >= 0) files[i] = f; else files.push(f); };
  let waitMs = 0, drawMs = 0, shape0 = { w: 0, h: 0 };
  const pick = ui.pick && ui.pick.size ? ui.pick : null;
  const slidesSeen = new Set<string>();   // (the slides that have a picture: the README counts these and the pictures apart, a slide on a phone on its side has two)
  let total = pick ? pick.size : decks.reduce((n, d) => n + d.slides.length + 2, 0), done = 0, shots = 0, stopped = false, decksDone = 0;
  try {
    for (const d of decks) {
      if (ui.stop()) { stopped = true; break; }
      const last = pick ? lastPicked(pick, d.id) : Infinity;
      if (last < 0) continue;   // (no slide of this talk is picked)
      const entry = liveCatalog().find((e) => e.id === `slide:${d.id}:0`);
      if (!entry) { notes.push(`talk ${d.id} is not in the catalog`); continue; }
      ui.status(`${d.title}: opening`);
      clock.setDrawing(true);   // (skip mode holds the draw back between slides: a talk always opens with it on)
      await openEntry(entry);
      await until(() => talkUp(d.id), real(25000));   // (25 s of the WALL: `until` counts page time, which at 300x passes 300 times faster, so a bare 25000 was 83 ms and the cold first talk never had time to load)
      const stops = useUi.getState().stops.length;
      if (!stops) { notes.push(`${d.title}: the talk did not open (no stops after 25 s)`); continue; }
      total = growCaptureTotal(total, stops, single);   // (the talk's stops are a floor: the steps within them add more as they are met)
      const dir = deckFolder(everyId, d.id), thumbs: { n: string; title: string; img: HTMLCanvasElement }[] = [];
      let shape = { w: innerWidth, h: innerHeight };
      // one picture of what stands now: the talk's own position says which (stop, then the step within it: the case card, each beat, each page, each procedure step and reading)
      const choicesDone = new Set<string>();   // (each group of choices is pressed once per stop and view, whichever step of the stop it first stands on)
      let prevIds = '', sub = 0, lastStop = -1, presses = 0, shownNow = '', inStop = 0, inStopAt = -1, lastThumbs = 0;
      const showLanded = async (): Promise<void> => { if (!ui.skip) return; let drawn = 0; const offR = clock.on('render', () => { drawn++; }, 0, { name: 'capture-all' }); clock.setDrawing(true); await until(() => drawn >= 1, real(2000)); offR(); };   // (the landed slide is drawn, a frame or two, before the picture)
      // (a picture whose figure, strip, menu or pressed control has not reached the state it shows would show the case wrong, whatever the cards say: it waits up to a minute more, and if
      // it still has not, the README says the picture FAILED, so it is retaken, never read: One patient, ten years 9, reviewer 24 Nov 2026. Every picture waits this way, a slide's and a
      // choice's alike)
      const stillAndState = async (needWords: boolean): Promise<{ moving: string; words: string; perpetual: string }> => {
        let r = await stillPage(real, needWords, !!ui.skip, kit);
        for (let tries = 0; r.moving && !ui.stop() && STATE_WAIT.test(r.moving) && tries < 11; tries++) r = await stillPage(real, needWords, !!ui.skip, kit);
        return r;
      };
      const grab = async (): Promise<void> => {
        const p = useUi.getState().pos, k = p.stop;
        const fresh = k !== lastStop;   // (the first picture of this slide)
        sub = single ? 0 : fresh ? 0 : sub + 1; lastStop = k;   // (a random sample is one picture a slide, its last step: each step replaces the one before it)
        if (pick && !pick.has(stopKey(d.id, k))) {   // (a slide that is not picked is walked past, not taken: the walk still presses Next, so the steps the next slide stands on are the ones a person would reach)
          shownNow = '';
          const t = clock.now();
          await sleep(real(ui.skip ? 16 : 40));
          while (clock.now() - t < real(1500) && (cel.rig.isMoving || document.querySelector('.dk-card[data-phase="out"], .dk-plate[data-phase="out"]'))) await sleep(real(15));
          return;
        }
        const title = stopName(k), n = sub ? `${k + 1}.${sub + 1}` : `${k + 1}`;
        if (single && fresh) reached++;
        ui.status(single ? `${reached} of ${pick!.size}: ${d.title} “${title}”` : `${d.title}: ${n} of ${stops} “${title}”`);
        const w0 = new Date().getTime();
        if (ui.skip && fresh && prevIds) await until(() => cardIds() !== prevIds || !!document.querySelector('.dk-card[data-phase="out"]'), real(1200));   // (skip mode: the press has reached the screen before anything is judged still; else the slide before reads as settled)
        let { moving, words, perpetual } = await stillAndState(blockedSlide(k));
        // (Stop pressed while the slide was still arriving: no picture of a page that was not still; what is done is kept)
        if (moving && ui.stop()) return;
        if (moving) notes.push(STATE_WAIT.test(moving) ? `${d.title} ${n}: CAPTURE FAILED, the picture does not show the slide's own state (${moving}); retake it` : `${d.title} ${n}: still not still after 5 s (${moving}); captured as it was`);
        shownNow = words; prevIds = cardIds();
        await showLanded();
        if (perpetual && !seen.has(perpetual)) { seen.add(perpetual); notes.push(`${d.title} ${n}: ${perpetual}; the picture was taken anyway`); }
        // a phone on its side with both cards (the words and the instrument stand in one column that a swipe up slides): two pictures of the slide, the teaching card in view, then the column slid up so the instrument is
        const views = captureViews({ w: innerWidth, h: innerHeight, layout: layoutOf(innerWidth, innerHeight), sideways: isSideways(innerWidth, innerHeight) }, { data: !!useUi.getState().boxes.data, words: !!useUi.getState().boxes.words }), both = views.length === 2;   // (an upright phone or tablet: the instrument card up, then tucked)
        const base0 = ui.promo ? `${d.id}-${k}` : `${dir}/${pad2(k + 1)}-${pad2(sub + 1)}-${slug(title)}`;
        if (single && !fresh) { thumbs.length = Math.max(0, thumbs.length - lastThumbs); }   // (a step replaces the one before it: its pictures' small copies go too)
        let pushed = 0;
        const shoot = async (view: string, choice?: string): Promise<boolean> => {
          const t1 = new Date().getTime();
          // (the device's own sharpness, 2x at most; the build and time are in the README and each JSON)
          const drawn = await drawShot({ ratio: ui.promo ? ui.promo.ratio : Math.min(devicePixelRatio, 2), png: !!ui.promo, thumb: !ui.promo });
          if (!drawn) { notes.push(`${d.title}: ${n}${view ? ` ${view}` : ''} could not be drawn`); return false; }
          for (const m of drawn.missing) {
            if (seen.has(`missing ${m}`)) continue;
            seen.add(`missing ${m}`);
            notes.push(`${d.title} ${n}: a picture of the page did not load and is missing from the pictures: ${m}`);
          }
          const jpegP = drawn.encoded, thumb = drawn.thumb;
          shape = drawn.shape; shape0 = shape;
          drawMs += new Date().getTime() - t1;
          const base = view ? `${base0}-${view}` : base0;
          const meta = enc.encode(JSON.stringify({
            deck: d.id, deckTitle: d.title, stop: k + 1, step: sub + 1, of: stops, beat: p.beat + 1, page: useUi.getState().page, title, ...(view ? { card: view } : {}), ...(choice ? { choice } : {}),
            cards: cardBoxes(document), ...readPictureLive(document), ai: aiExtras(document), ...drawn.record,
          }, null, 1));
          const wrote = (writes.get(base) ?? 0) + 1; writes.set(base, wrote);   // (the encoder's answers can arrive out of order: only the latest picture of a name is kept)
          encoding.push(jpegP.then((data) => { if (data && writes.get(base) === wrote) put({ name: `${base}.${ui.promo ? 'png' : 'jpg'}`, data }); }));
          put({ name: `${base}.json`, data: meta });
          if (!ui.promo) thumbs.push({ n: view ? `${n} ${view}` : n, title, img: thumb });
          pushed++;
          slidesSeen.add(`${d.id}/${k}`);
          if (!single || fresh) shots++;
          return true;
        };
        // a teaching slide with several choices (tabs, toggles, options): each is pressed and the result taken, named for the button; the first picture's choice is put back before the next state
        const choiceShots = async (view: string): Promise<void> => {
          if (ui.promo || ui.noChoices) return;   // (the promotion set and the stress capture are one picture a view)
          // (the choices to press are fixed from the slide as it arrived: every one that is not standing, by name. Looking again after each press for "the first not pressed yet" found the choice the press had just put down,
          //  so on a group of three the last was never shot and the first was shot twice: Gastric varices 11, capture f23a4c59, "Removed")
          const nameOf = (e: HTMLElement, j: number): string => choiceName(e.textContent, e.getAttribute('aria-label'), j);
          const every = (): HTMLElement[] => standing(`${CHOICE_SEL}, ${CHOICE_ON_SEL}`);
          const list0 = every(), names = list0.filter((e) => !e.matches(CHOICE_ON_SEL)).map((e) => nameOf(e, list0.indexOf(e))), was = list0.filter((e) => e.matches(CHOICE_ON_SEL)).map((e) => nameOf(e, list0.indexOf(e)));
          // (a stop's first picture is not always the one that holds the controls: a slide with a case card shows the case first and its chips and toggles on the next step, Sites and
          // causes 9, whose Normal-heart toggle was never pressed in capture 36b7deac. So every step looks, and a group is pressed once, the first time it stands)
          const sig = `${k}|${view}|${list0.map((e, j) => nameOf(e, j)).join('/')}`;
          if (!list0.length || choicesDone.has(sig)) return;
          choicesDone.add(sig);
          const pressed = new Set<string>(), ids0 = cardIds(), tests0 = !!document.querySelector('.t-card');
          for (let i = 0; i < Math.min(names.length, CHOICE_MAX); i++) {
            if (ui.stop()) break;
            const nm = names[i]!;
            // (a question keeps its first answer: each option is pressed from the question asked again, and the button looked for in the card as it stands then)
            if (reopenQuestion()) await stillAndState(false);
            const t = every().find((e, j) => !e.matches(CHOICE_ON_SEL) && nameOf(e, j) === nm);
            if (!t) continue;
            pressed.add(nm);
            if (ui.skip) clock.setDrawing(false);
            t.click();
            const after = await stillAndState(false); await showLanded();
            if (after.moving && STATE_WAIT.test(after.moving)) notes.push(`${d.title} ${n}: CAPTURE FAILED, the picture after pressing "${nm}" does not show its state (${after.moving}); retake it`);
            if (cardIds() !== ids0 || (!tests0 && !!document.querySelector('.t-card'))) { notes.push(`${d.title} ${n}: pressing "${nm}" changed which cards stand (it opened another card); put back, and no more choices on this slide`); if (t.isConnected) t.click(); break; }
            await shoot(`${view ? `${view}-` : ''}choice${pad2(i + 1)}-${nm}`, nm);
            if (t.isConnected && t.hasAttribute('aria-expanded')) t.click();   // (an opener is closed again: the next choice and the next state start from the slide as it arrived)
          }
          if (pressed.size) {   // (put back what stood: the first of the cards' choices)
            if (reopenQuestion()) await stillAndState(false);
            for (const nm of was) { const back = every().find((e, j) => !e.matches(CHOICE_ON_SEL) && nameOf(e, j) === nm); if (back) { if (ui.skip) clock.setDrawing(false); back.click(); await stillAndState(false); await showLanded(); } }
          }
        };
        const d0 = new Date().getTime(); waitMs += d0 - w0;
        const ok = await shoot(ui.promo ? '' : views[0]);
        if (ok) await choiceShots(views[0]);
        if (both && ok) {
          useUi.getState().setDocked(true);   // (sideways: the swipe up, the column slides until the instrument card is the one in view; upright: the instrument card tucks into its strip)
          await stillAndState(false);
          const ok2 = await shoot(views[1]!);
          if (ok2) await choiceShots(views[1]!);
          useUi.getState().setDocked(false);   // (and back: the next slide starts on its words)
          await sleep(real(60));
        }
        lastThumbs = pushed;
        if (!ok) { if (!single || fresh) done++; ui.progress(done, total); return; }
        if (!single || fresh) done++;
        if (!single && done >= total) total = done + stops;
        ui.progress(done, total);
      };
      // the talk from its first stop, then Next as a person presses it, to the end: every beat (the case card first, then the slide), every page of a split card, every step of a procedure
      // (a catheter's advance, the EUS-PPG and HVPG readings) and every reading of a tracing. Next says whether it did anything: when it does not, the talk is over.
      // a catheter against a blocked vein says "Occluded" at its tip, then 2.6 s later "No reading" (cath-show.ts): the second words are a picture of their own, taken once they stand
      const blockedThen = async (): Promise<void> => {
        if (!blockedSlide(useUi.getState().pos.stop) || !shownNow.includes(BLOCKED_SAYS.first)) return;
        await until(() => tagWords().includes(BLOCKED_SAYS.then), BLOCKED_SAYS.afterMs + real(2000));   // (the words come on the label layer's FRAMES, a few a second on a slow screen: so the wait is two REAL seconds past the 2.6 s, not 1.5 s of page time, which at speed N is 1/N of a second and a handful of frames)
        if (tagWords().includes(BLOCKED_SAYS.then)) await grab(); else notes.push(`${d.title} ${sub + 1}: the words "${BLOCKED_SAYS.then}" did not come`);
      };
      // the talk's contact sheet, once its pictures are taken
      const wrapUp = async (): Promise<void> => {
        if (thumbs.length) {
          const png = await sheet(d.title, thumbs, shape);
          if (png) { const name = `${dir}-contact-sheet.png`; collages.push({ name, blob: png }); files.push({ name, data: await bytesOf(png) }); }
          decksDone++;
        }
        await flush();
      };
      // a picked slide is gone to directly, as an opened link does, never through the slides before it (Random 5, 10, 25, ticked slides, ?promotion).
      // The audit's pictures stand on the slide's END state (the last Next within it, a procedure done); the promotion pictures on the slide as it opens.
      // Tool-only: the app's own shape changes still ease.
      if (pick) {
        const store = useUi.getState;
        const walker = {
          stop: () => store().pos.stop,
          move: (m: 'next' | 'back') => store().move(m),
          still: async (): Promise<void> => { if (ui.skip) clock.setDrawing(false); await stillPage(real, false, !!ui.skip, kit); },
        };
        for (const k of wantedStops(pick, d.id)) {
          if (ui.stop()) { stopped = true; break; }
          if (k >= stops) { notes.push(`${d.title}: slide ${k} is past the last stop (${stops - 1})`); continue; }
          if (ui.skip) clock.setDrawing(false);
          if (needsBackJump(store().pos.stop, k, stops)) store().go(stops - 1);
          store().go(k);
          if (!ui.promo) {
            const how = await stepToEnd(walker, k);
            if (how !== 'end') {
              store().go(k);
              const why = how === 'stuck' ? 'Next never reached the end of the slide' : 'Back did not return to the slide';
              notes.push(`${d.title} slide ${k}: ${why}; its picture is of the slide as it opens`);
            }
          }
          await grab(); await blockedThen();
        }
        await wrapUp();
        if (stopped) break;
        continue;
      }
      if (ui.skip) clock.setDrawing(false); useUi.getState().go(0);
      await grab(); await blockedThen();
      for (; presses < stops * 40; presses++) {
        if (ui.stop()) { stopped = true; break; }
        if (ui.skip) clock.setDrawing(false);
        if (!useUi.getState().move('next')) break;
        // a Next that keeps saying yes without the talk leaving its stop (a page that is never the last, a step that never ends): after 30 presses the walk jumps on and says so, so one stuck slide costs one picture, not the rest of the talk
        const here = useUi.getState().pos.stop;
        inStop = here === inStopAt ? inStop + 1 : 1; inStopAt = here;
        if (inStop > 30) {
          const st = useUi.getState();
          notes.push(`${d.title} stop ${here + 1}: Next was pressed ${inStop} times and the talk stayed on it (page ${typeof st.page === 'number' ? st.page + 1 : st.page} of ${st.pageCount}, beat ${st.pos.beat + 1}); the walk jumped on. On a phone this could be a slide Next cannot leave: check it`);
          st.go(here + 1); inStop = 0;
          if (useUi.getState().pos.stop === here) break;
        }
        if (useUi.getState().pos.stop > last) break;   // (past the last picked slide of this talk)
        await grab(); await blockedThen();
      }
      if (!stopped && presses >= stops * 40) notes.push(`${d.title}: stopped after ${presses} presses (the talk did not end)`);
      await wrapUp();
      if (stopped) break;
    }
  } finally {
    putBack();
    if (ui.restore !== undefined && talkOn()) useUi.getState().go(ui.restore); else if (talkOn()) leaveTalk();   // (the talk the person was in stays open where they were)
  }
  await Promise.all(encoding);
  const secs = Math.round((new Date().getTime() - t0) / 100) / 10;
  files.push({ name: 'README.txt', data: enc.encode([`Portal pressure simulator: every slide of every talk`, ...(ui.about ? [ui.about] : []), `Build: ${build}`, `Made: ${stampTime(at)} on ${innerWidth}x${innerHeight} at ${devicePixelRatio}x; the pictures are ${shape0.w}x${shape0.h} px`, countWords(files.filter((f) => f.name.endsWith('.jpg')).length, slidesSeen.size, decksDone)+`${stopped ? ' (stopped early)' : ''}${pick ? ` (picked slides: ${pickWords([...pick])})` : ''}`, `Took ${secs} s at ${speed}x: about ${shots ? Math.round(waitMs / shots) : 0} ms waiting for each slide to be still and ${shots ? Math.round(drawMs / shots) : 0} ms drawing it (real time)`, '', 'Each talk has a folder: one JPEG per slide and a JSON beside it (the link that reopens that slide, and the patient, the look, the lens and the view it was taken with).', 'On a phone on its side a slide with both cards has two pictures: -teaching (the words in view) and -instrument (the column swiped up). On an upright iPhone or iPad a slide with an instrument card has two: -untucked (the card up) and -tucked (the card in its strip). A slide with several choices (tabs, options, toggles) has a picture for each, named -choiceNN-<the button> (after -untucked, -tucked, -teaching or -instrument when it has those). A random sample counts slides, not pictures.', 'The contact sheets (one PNG per talk) sit at the top.', ...notes].join('\n')) });
  const commit = commitOf(import.meta.env.VITE_BUILD) || 'local';
  const stamp = `${at.getFullYear()}${pad2(at.getMonth() + 1)}${pad2(at.getDate())}-${pad2(at.getHours())}${pad2(at.getMinutes())}${pad2(at.getSeconds())}`;
  // (released: only the files not yet handed up, and no zip made from nothing)
  const left = ui.release ? files.filter((f) => !flushed.has(f.name)) : files;
  return { files: left, secs, perSlide: { waitMs: shots ? Math.round(waitMs / shots) : 0, drawMs: shots ? Math.round(drawMs / shots) : 0 }, speed, zip: ui.release ? new Blob([]) : zipBlob(files, at), zipName: `portal-pressure-${ui.only ? slug(ui.only) : 'all-decks'}-${commit}-${stamp}.zip`, collages, shots, decks: decksDone, stopped, notes };
}

export { saveFiles } from '../../capture/save-files.ts';
