// Print notes' figures on the snapshot method (14 Dec 2026, Mohammad: "Why would it take min to draw figures and takes milliseconds to draw entire slides ... make it work fast").
// The old walk (in-app.ts walkInApp) pressed through every card of each figure's slide and waited for the page to come to rest after each press, as a person would see it: seconds a figure
// on a phone, and most of the notes' wait. The audit's capture takes a whole slide in about a quarter of a second on his iPhone with the snapshot host (docs/snapshot.md): the slide's final
// state is set in one step (its patient put back from the baked states, the stop and beat applied directly, the cards' and names' layout solved once), the figure is drawn once, and the
// check after the picture refuses one the page moved under. This walk asks that same host for each figure's slide at the state a person is left on (its last beat, the end of its
// procedure: capture-fast-plan.ts planFast with a pick, the jump's own end) and crops the figure out of that one draw with the walk's own code (in-app.ts drawFigure), so a figure is
// framed, named and judged exactly as before. A talk the host cannot take (one of your own, a page with no GPU) is walked the old way (notes-page.ts / frame-walk.ts fall back).
import { clock } from '../../../clock/frame.ts';
import { useUi } from '../../ui-store.ts';
import { useSettings } from '../../../state/settings.ts';
import { useBlood } from '../../../scene/blood/options.ts';
import { sceneApi } from '../../../scene/api.ts';
import { figureShot } from '../../../scene/figure-shot.ts';
import { talkOn } from '../../../state/deck.ts';
import { leaveTalk } from '../../shell/talk.ts';
import { caseOf, type Deck } from '../../../decks/schema.ts';
import type { LookChoice } from '../../../looks/looks.ts';
import { MICRO_QUALITY, MICRO_RATIO, isMicroscope, widenOf, type FigureAsk } from './blocks.ts';
import { nearPair, paperWedge } from './svg.ts';
import { notesCamera } from '../camera-ask.ts';
import { notesFrame } from '../../../scene/camera/notes-frame.ts';
import { aloneInBlock, frameInset } from './fit.ts';
import { notesNames } from '../../../scene/labels/notes-names.ts';
import { tagPanel } from './group.ts';
import { walkOrder } from './timeline.ts';
import { pressSlider, settingHere } from './slider-step.ts';
import { labelForm, labelOf } from './slider-stops.ts';
import type { WalkHooks } from './run.ts';
import { endOf, itemFor } from './item-of.ts';
export { endOf, itemFor };
import { pressOption } from './press-opt.ts';
import { sameAs, sameKey, stampState } from './states.ts';
import { stampStep } from './proc-steps.ts';
import { chartsAscites, foldAlike, foldButtons, foldRepeat, foldSliders, keepsFor } from './pair-alike.ts';
import type { ChoiceRef } from '../../debug/audit/capture-fast-plan.ts';
import { allInstrumentSlides, instrumentKey, takeScopes, type ScopeSlide } from './instruments.ts';
import { patience } from '../../capture/patience.ts';

/** The longest the page may take to draw its first figure before the host is called unavailable (then the old walk draws the notes' figures), ms of real time. */
const READY_MS = 30000;
/** One figure's longest: past it the figure prints without a picture and the next is asked for (as the old walk). */
const FIGURE_MS = 45000;
/** Tries a figure gets when the page moved under its picture (the capture's own retake). */
const TRIES = 2;
/** A figure past this (real ms) says in the console what it waited on. */
const SLOW_MS = 1500;

/** The host could not start on this page: the caller walks the talk the old way. */
export class SnapUnavailable extends Error { constructor(why: string) { super(why); this.name = 'SnapUnavailable'; } }

/** Laps of the walk, real ms (the notes page's console line, and the test). */
export interface SnapLaps { warm: number; prepare: number; figures: number[] }

/** A button's figure marked as the figure of a button (states.ts stampState), or, where it is exactly a figure of its slide already drawn, the mark of that one
 *  (`shown`: slide, then picture to key). */
function markButton(svg: string, a: FigureAsk, shown: Map<string, Map<string, string>>): string {
  const seen = shown.get(a.slide) ?? new Map<string, string>(), pic = sameKey(svg, a.block), twin = seen.get(pic);
  shown.set(a.slide, seen);
  if (twin) return sameAs(twin, a.button!.own);
  seen.set(pic, a.block);
  return stampState(svg, a);
}

const waitReal = (ms: number): Promise<null> => new Promise((ok) => { clock.afterReal(() => ok(null), ms, 'notes-snap'); });

/**
 * Draws `asks` of built-in talk `deck` on the snapshot method in this page, handing each figure over as it is drawn. Throws SnapUnavailable before drawing anything when the host cannot start
 * (nothing of the page was changed then, so the caller may walk the talk the old way). Puts back what it changed when it ends: the look, the flow marks, the drawing, the talk.
 */
export async function walkSnapshot(deck: Deck, asks: readonly FigureAsk[], on: WalkHooks, ratio: number, laps?: SnapLaps, shape?: (wide: boolean) => Promise<void>): Promise<void> {
  const t0 = clock.nowReal();
  const [{ createSnapshotApi }, plan, { stopsOf }, { procOfStop }, { prepareDeck }, { pagePrepare }, { setStaticLayout }, { setStaticApply }, { setCaptureStill }, { setCaptureSettle },
    { setCaptureFigureOnly }, { holdCssStill }, { setModelBank }, { drawFigure }, { restoreStep }, { choicesNow }] = await Promise.all([
    import('../../../debug/snapshot/mount.ts'), import('../../debug/audit/capture-fast-plan.ts'), import('../presenter-machine.ts'), import('../proc-of-stop.ts'),
    import('../../../debug/snapshot/prepare-deck.ts'), import('../../debug/audit/capture-prepare.ts'), import('../../../debug/snapshot/static/layout-once.ts'),
    import('../../../debug/snapshot/static/apply-pos.ts'), import('../../../shared/a11y/motion.ts'), import('../../cards/arrival.ts'),
    import('../../debug/audit/capture-settle.ts'), import('../../debug/audit/capture-still-css.ts'), import('../../talk/model-bank.ts'),
    import('./in-app.ts'), import('../../../debug/snapshot/host-press.ts'), import('../../debug/audit/capture-choices.ts'),
  ]);
  // (the pictures to take: each figure's slide at the state a person is left on, as the capture plans a picked slide)
  const stops = stopsOf(deck);
  const fast = [{
    id: deck.id, title: deck.title,
    stops: stops.map((s, stop, all) => (s.kind === 'slide'
      ? { kind: 'slide' as const, slideId: s.slide.id, title: s.slide.title, beats: s.beats, proc: procOfStop(deck, all, stop), ...(s.slide.lapse?.plays ? { lapse: true } : {}) }
      : { kind: s.kind, title: s.kind, beats: 1 })),
  }];
  const stopOf = (slide: string): number => stops.findIndex((s) => s.kind === 'slide' && s.slide.id === slide);
  // (the slides whose scope or abdomen prints too, instruments.ts: their state is set as a figure's is, after the figures)
  const scopes = allInstrumentSlides(deck);
  const pick = new Set([...asks.map((a) => a.slide), ...scopes.map((x) => x.slide)].map((id) => `${deck.id}:${stopOf(id)}`));
  const items = plan.planFast(fast, pick, () => 'notes');
  const picked = new Set([...asks.map((a) => a.slide), ...scopes.map((x) => x.slide)].map((id) => `${deck.id}/${id}`));
  const shown = new Map<string, Map<string, string>>();

  // (the host of this page: the live view is never drawn, each picture's one draw is the figure's own; a slide lands at once, its layout solved once)
  const api = createSnapshotApi({ liveDraw: false, direct: true, stableQuiet: true });
  const up = await Promise.race([api.ready.then(() => true), waitReal(READY_MS).then(() => false)]);
  if (!up) throw new SnapUnavailable(`the figure had not drawn after ${READY_MS / 1000} s`);

  const s = useSettings.getState(), look = { look: s.look, lookChosen: s.lookChosen };
  const b = useBlood.getState(), marks = { chevrons: b.chevrons, keyChevrons: b.keyChevrons };
  setStaticLayout(true); setStaticApply(true); setCaptureStill(true); setCaptureSettle(true); setCaptureFigureOnly(true);
  const unholdCss = holdCssStill();
  setModelBank(true);
  try {
    // the look the notes print in (Light), the flow marks off and the figure's own detail pinned: in memory only, and put back below
    s.setUnsaved({ look: 'light' as LookChoice, lookChosen: true });
    notesCamera.still = true;
    notesFrame.inset = frameInset;
    notesNames.on = true;
    if (marks.chevrons) { b.setUnsaved({ chevrons: false, keyChevrons: false }); sceneApi.setBlood({}); }
    clock.setDrawing(false);
    // (the talk read in and opened, the lobule made when a figure needs it; then its states and its charts, before the first figure)
    await api.warm?.([deck.id], deck.id, picked);
    const p0 = clock.nowReal();
    await prepareDeck(deck.id, pagePrepare(() => on.stopped(), picked));
    if (laps) { laps.warm = p0 - t0; laps.prepare = clock.nowReal() - p0; }
    // (the renderer set to the pictures' pixel ratio once, before the first figure: set inside the first figure's own draw, it read as "the size changed" to the check after it, and the
    //  figure was taken twice; 14 Dec headless run)
    // (a microscope figure is drawn finer, at least MICRO_RATIO: the renderer is set again, before its picture is begun, only where a figure's ratio differs from the one before)
    let sizedAt = 0;
    const sizeTo = (want: number): void => {
      if (want === sizedAt) return;
      sizedAt = want;
      const sized = figureShot.take(want, { keepSize: true, restore: false });
      if (sized) { sized.canvas.width = 0; sized.canvas.height = 0; }
    };
    const restOf = keepsFor(asks), kept = new Map<number, string>(), recent: { block: string; svg: string }[] = [];
    const keptButtons = new Map<number, string>(), foldedButtons = new Map<number, string[]>();
    const keptSliders = new Map<number, string>(), foldedSliders = new Map<number, string[]>();
    const scopeBySlide = new Map<string, ScopeSlide[]>();
    for (const sc of scopes) { const list = scopeBySlide.get(sc.slide) ?? []; list.push(sc); scopeBySlide.set(sc.slide, list); }
    const takenScopes = new Set<string>();
    const scopeMods = scopes.length
      ? await Promise.all([import('../../tests/endo/print.ts'), import('../../tests/endo/readings.ts'), import('../../tests/abdomen/print.ts')])
      : null;
    // (a timeline's day 0 is drawn after the days done of its slide: timeline.ts walkOrder)
    // (`shape`: the frame made wide for a figure of a wide view and back, inside this one walk, so the talk is opened once for all its figures, 20 Dec)
    let wideNow = false;
    for (const i of walkOrder(asks)) {
      if (on.stopped()) break;
      const a = asks[i]!, f0 = clock.nowReal();
      if (shape && !!a.wide !== wideNow) { wideNow = !!a.wide; await shape(wideNow); sizedAt = 0; }
      on.at(i);
      notesCamera.stationWiden = widenOf(asks, a);
      paperWedge.tenths = nearPair(deck.slides, a.slide);
      const slide = deck.slides.find((x) => x.id === a.slide);
      const it = itemFor(items, a, slide && caseOf(slide) ? 1 : 0, (stop, beat) => plan.targetId(deck.id, stop, beat));
      const title = slide?.title ?? a.slide;
      const micro = !!slide && isMicroscope(slide), want = micro ? Math.max(ratio, MICRO_RATIO) : ratio;
      let svg: string | null = null;
      if (it) {
        sizeTo(want);
        api.beginPicture?.(it.id);
        const one = async (): Promise<string | null> => {
          for (let t = 0; t < TRIES && !on.stopped(); t++) {
            let ticket;
            const q0 = clock.nowReal();
            try { ticket = await api.prepare(plan.slideTargetOf(it, 'light')); } catch (e) { console.warn(`[notes] ${a.slide}: ${String((e as Error)?.message ?? e)}`); continue; }
            // (a compare button's figure: the button is pressed as the room presses it and the page waited for until the press has reached the slide; the controls are put back below)
            const press = a.button && !a.button.own ? pressOption(a.button.k, a.button.of) : null, was: ChoiceRef[] = press ? choicesNow() : [];
            try {
              if (press) {
                ticket = await api.again!(ticket, press.run);
                if (press.outcome() !== 'pressed') {
                  console.warn(`[notes] ${a.slide}: the button "${a.button!.label}" was ${press.outcome() === 'gone' ? 'not on the slide' : 'one that opens another card'}`);
                  return null;
                }
              }
              // (a figure along a slide's slider: the slider is put at the figure's value as a finger would, and the picture is of the state that gives; slider-step.ts)
              if (a.at.k === 'slider') {
                try { ticket = await pressSlider(api, ticket, deck, a.slide, a.at.x); } catch (e) { console.warn(`[notes] ${a.slide} at ${a.at.x}: ${String((e as Error)?.message ?? e)}`); continue; }
              }
              const d0 = clock.nowReal();
              const setting = a.at.k === 'slider' ? await settingHere(deck, deck.slides.find((x) => x.id === a.slide)!, a.at.x) : null;
              const words = a.button && a.button.k > 0 ? `${title}, ${a.button.label}` : title;
              const made = await drawFigure(words, want, a.block, setting ?? undefined, micro ? MICRO_QUALITY : undefined, aloneInBlock(asks, a));
              if (clock.nowReal() - q0 > SLOW_MS) {
                const ph = Object.entries(plan.phasesOf(api.stats())).filter(([, ms]) => ms >= 50).map(([k, ms]) => `${k} ${Math.round(ms)}`).join(', ');
                console.warn(`[notes] ${a.slide}: setting the slide ${Math.round(d0 - q0)} ms (${ph}), the figure ${Math.round(clock.nowReal() - d0)} ms`);
              }
              if ('why' in made) { console.warn(`[notes] ${a.slide} printed without a picture: ${made.why}`); return null; }
              const v = api.verify(ticket);
              if (v.valid) {
                // Capture any scope/abdomen instrument for this slide while its state is already prepared and settled (avoids a second api.prepare pass).
                if (!press && a.at.k !== 'slider' && on.extra && scopeMods && scopeBySlide.has(a.slide)) {
                  const [{ scopePaperSvg }, { scopeOptions }, { abdomenPaperSvg }] = scopeMods;
                  for (const sc of scopeBySlide.get(a.slide)!) {
                    const key = instrumentKey(sc);
                    if (takenScopes.has(key)) continue;
                    try {
                      const id = `${sc.kind.slice(0, 2)}-${sc.slide}`;
                      const scSvg = sc.kind === 'scope' ? await scopePaperSvg(scopeOptions(sc.tool), id) : abdomenPaperSvg(id);
                      if (scSvg) { on.extra(key, scSvg); takenScopes.add(key); }
                    } catch (e) { console.warn(`[notes] ${sc.slide}: the ${sc.kind}: ${String((e as Error)?.message ?? e)}`); }
                  }
                }
                return setting ? tagPanel(made.svg, { label: labelOf(setting, labelForm(deck.slides.find((x) => x.id === a.slide)!)), lens: a.lens }) : made.svg;
              }
              console.warn(`[notes] ${a.slide}: the page moved under the picture (${v.reasons.join('; ')})`);
            } finally {
              if (press && api.act) {
                try { await api.act(ticket, restoreStep(was)); } catch (e) { console.warn(`[notes] ${a.slide}: the controls could not be put back: ${String((e as Error)?.message ?? e)}`); }
              }
              api.release(ticket);
            }
          }
          return null;
        };
        svg = await Promise.race([one().catch((): null => null), waitReal(FIGURE_MS * patience())]);
        // (a slow figure says what it waited on, in the console and the notes page's laps: the picture's own deadline record, deadline.ts)
        if (clock.nowReal() - f0 > SLOW_MS) {
          const w = (api.waits?.() ?? []).filter((x) => x.ms >= 100).map((x) => `${x.dep} ${Math.round(x.ms)} ms`).join(', ');
          console.warn(`[notes] ${a.slide} took ${Math.round(clock.nowReal() - f0)} ms${w ? `, waiting on ${w}` : ''}`);
        }
        api.endPicture?.();
        // (a button's figure is marked with its words and lens; one that came out as another figure of its slide is kept as a mark of it, never a second picture)
        if (svg && a.button) svg = markButton(svg, a, shown);
      }
      laps?.figures.push(clock.nowReal() - f0);
      // (a figure of a group with a name of its own, the lobule's views: its label and lens go on it as a panel, group.ts tagPanel; a button's is marked by states.ts)
      let out = svg && a.label && !a.button ? stampStep(tagPanel(svg, { label: a.label, lens: a.lens }), a) : svg;
      // (a timeline whose two pictures look alike prints the days done once, with a note: pair-alike.ts)
      if (restOf.has(a.of) && out) {
        const apart = chartsAscites(deck.id, a.slide);
        out = await foldAlike(asks, i, out, kept, on.took, apart);
        if (out?.startsWith('<svg') && !out.startsWith('<svg data-same')) kept.set(i, out);
      }
      // (a compare button whose picture looks like another button's of its slide is kept as a mark of it, with a note on the one that prints: pair-alike.ts foldButtons)
      out = await foldButtons(asks, i, out, keptButtons, foldedButtons, on.took);
      // (a slider's stop whose picture looks like a stop already kept is kept as a mark of it, with a note on the one that prints: pair-alike.ts foldSliders)
      out = await foldSliders(asks, i, out, keptSliders, foldedSliders, on.took);
      // (a block's one picture that only repeats an earlier block's, the same picture with names it already has: kept as a mark of that figure, never printed twice)
      out = await foldRepeat(asks, i, out, recent);
      on.took(i, out);
    }
    // (any remaining instruments on slides that had no 3D figure ask: instruments.ts)
    const leftScopes = scopes.filter((sc) => !takenScopes.has(instrumentKey(sc)));
    if (!on.stopped() && on.extra && leftScopes.length) {
      await takeScopes({ api, plan, items, scopes: leftScopes, extra: on.extra, stopped: on.stopped, real: waitReal, limit: FIGURE_MS * patience() });
    }
  } finally {
    notesCamera.still = false;
    notesCamera.stationWiden = 1;
    paperWedge.tenths = false;
    notesFrame.inset = null;
    notesNames.on = false;
    setStaticLayout(false); setStaticApply(false); setCaptureStill(false); setCaptureSettle(false); setCaptureFigureOnly(false); unholdCss(); setModelBank(false);
    figureShot.release();
    useSettings.getState().setUnsaved(look);
    if (marks.chevrons) { useBlood.getState().setUnsaved(marks); sceneApi.setBlood({}); }
    useUi.getState().setDocked(false);
    if (talkOn()) leaveTalk();
    clock.setDrawing(true);
  }
}
