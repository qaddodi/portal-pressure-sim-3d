// The talk draws what the slide's own fields ask of the figure: the stations its words light (in their colours), the vessels it names (one after another for a glowSeq), the organs it
// outlines, a spotlight, the cards of its marks, sites, steps and calipers, the Circuit's brackets (`span`), the Circuit's resistors, and the colours of a `since` lens counted from another slide's state. It reads the
// copied slide (copiedOf), works out its plan (figure-plan.ts) and the scene's calls (figure-calls.ts), and applies them; a slide change starts from nothing, so what the slide before
// lit never stays. The shot, the lens and the catheter are scene-link.ts's; the station names' own placing is the labels'.
// Nothing here runs per frame: the glow sequence's steps are page-time waits (clock.after).
import { setSlidePressures, setLiveReads } from '../../scene/lobule/read-model.ts';
import { sceneApi } from '../../scene/api.ts';
import { setLayer, clearLayer } from '../../scene/intent.ts';
import { earlierFp, setEarlierFp } from '../../scene/labels/earlier.ts';
import { deltaFpAt } from '../cards/counts-from.ts';
import { clock, type TimerId } from '../../clock/frame.ts';
import { edgeIndex, liveFp, tenthsKey, engineFrames } from '../../decks/hp/figure-engine.ts';
import { useSlidePin } from '../tests/slide/pin.ts';
import { useUi } from '../ui-store.ts';
import { viewAt } from './presenter-machine.ts';
import { useFigure } from '../../scene/labels/store.ts';
import { copiedSlideOf } from '../../decks/hp/copied-of.ts';
import { useStates } from '../../decks/hp/calc.ts';
import { useLapse, startFpOf } from '../../decks/hp/lapse.ts';
import { useVariant } from '../talk/variant-words.ts';
import { shownResult } from '../talk/shown-state.ts';
import { copiedOf } from '../../decks/hp/copied-of.ts';
import { figurePlan } from './figure-plan.ts';
import { marksFollow } from '../../decks/hp/variant-marks.ts';
import { slideLanded, onLanded } from './landing.ts';
import { figureCalls, EMPTY_CALLS, type FigureCalls, type Fp, type Reads } from './figure-calls.ts';


/** The node pressures a `since` slide counts from: the named slide's state, the lapse's own start, or the slide before's (hp/calc.ts keeps each slide's state; a slide with none is the one before's). */
export function sinceP(deckId: string, index: number, plan: ReturnType<typeof figurePlan>): ArrayLike<number> | null {
  if (!plan.since) return null;
  const results = useStates.getState().results[deckId] ?? [];
  const copied = copiedOf(deckId);
  const at = (i: number) => (results[i]?.fp as Fp | undefined)?.at?.P ?? null;
  if (plan.since.from === 'lapse') return ((results[index]?.start as { fp?: Fp } | undefined)?.fp?.at?.P) ?? null;
  if (plan.since.from === 'previous') return index > 0 ? at(index - 1) : null;
  const j = copied?.slides.findIndex((s) => s.id === plan.since!.from) ?? -1;
  return j >= 0 ? at(j) : null;
}

/** The numbers a slide's cards read: its state's fingerprint and parameters once they are in, the live model until then. */
function readsOf(deckId: string, index: number, action?: { kind?: string; site?: string } | null): Reads {
  // (the state the slide stands at: a pressed control's, else its own, shown-state.ts)
  const r = shownResult(deckId, useStates.getState().results[deckId], index);
  return {
    bleed: action?.kind === 'rupture' ? (action.site === 'GV' ? 'GV' : 'VAR') : null,
    fp: (r?.fp as Fp | undefined) ?? null, params: (r?.params as Reads['params']) ?? null,
    indexOf: edgeIndex,
  };
}

export function linkFigure(): () => void {
  let key = '';
  let t0 = 0;
  // (the glow sequence's steps are page-time waits, not a held clock: between steps nothing moves, so no frame is asked for;
  //  each step's setLayer asks the figure for its own frames, 10 Dec audit 2.2.1)
  let seqTimers: TimerId[] = [];
  // The slide's glows and marks are painted after its move has landed (presenter.js paintOverlays: the camera still, the cards in), and clears the old slide's at the press: what a slide asks waits
  let pending: FigureCalls | null = null, applied = true, lastMarked = '';
  const flush = () => { if (pending && !applied) { applied = true; const c = pending; pending = null; apply(c); } };

  const stopSeq = () => { for (const id of seqTimers) clock.cancel(id); seqTimers = []; };
  /** The vessels named, one step after another: each distinct `at` lights the ones due by then. */
  const startSeq = (named: FigureCalls['named']) => {
    const show = (upTo: number) => { setLayer('talk', { named: named.filter((g) => g.at <= upTo).map((g) => g.id) }); };
    show(0);
    for (const at of [...new Set(named.map((g) => g.at).filter((x) => x > 0))].sort((x, y) => x - y)) seqTimers.push(clock.after(() => { show(at); }, at, 'figure-glow-seq'));
  };

  const apply = (c: FigureCalls) => {
    stopSeq();
    // the vessels named: all at once, or in the glow's order (glowSeq: the pressure passing back from the heart), one step after another
    const late = c.named.some((g) => g.at > 0);
    if (late) startSeq(c.named); else setLayer('talk', { named: c.named.map((g) => g.id) });
    setLayer('talk', { marked: c.marked });
    lastMarked = c.marked.join();
    setLayer('talk', { pins: c.pins, normalSpleen: c.normalSpleen, resistors: c.res, caudate: c.caudate, caudateVeins: c.caudateVeins, focus: c.focus });
    t0 = clock.now();
    useFigure.getState().set({ cards: c.cards, calipers: c.calipers, spans: c.spans, reads: c.reads, readsTone: c.readsTone, lit: c.lit, t0 });
  };

  // What the slide asked of the figure and the numbers it read, kept so the callout and the figure's cards can be worked out again from the live model while the slide's cards follow it.
  let lastPlan: ReturnType<typeof figurePlan> | null = null, lastReads: Reads | null = null, lastSlide = '', liveSig = '', lastDeck = '', lastIndex = -1;
  const sync = () => {
    const { stops, pos, deck } = useUi.getState();
    lastPlan = null; lastReads = null; lastSlide = ''; lastDeck = ''; lastIndex = -1;
    let calls: FigureCalls = EMPTY_CALLS, since: ArrayLike<number> | null = null, next = '', slideP: ArrayLike<number> | null = null, slideLymph: number | null = null, earlier: Fp | null = null;
    const stop = stops[pos.stop];
    if (deck && stop?.kind === 'slide') {
      const v = viewAt(stops, pos);
      const copied = v.slide && v.words !== 'case' ? copiedSlideOf(deck.id, v.slide) : undefined;
      if (copied) {
        const index = copiedOf(deck.id)!.slides.indexOf(copied);
        const reads = readsOf(deck.id, index, (copied as { action?: { kind?: string; site?: string } }).action);
        // (a pressed compare button's state: the marks name the shunts it opened, not the ones it closed, variant-marks.ts)
        const own = useStates.getState().results[deck.id]?.[index]?.params as Record<string, unknown> | undefined;
        const plan = figurePlan(marksFollow(copied, own, reads.params as Record<string, unknown> | null));
        calls = figureCalls(plan, reads);
        lastPlan = plan; lastReads = reads; lastSlide = `${deck.id}/${copied.id}`; lastDeck = deck.id; lastIndex = index;
        slideP = reads.fp?.at?.P ?? null;
        slideLymph = (reads.fp as { hepLymph?: number } | null | undefined)?.hepLymph ?? null;
        since = sinceP(deck.id, index, plan);
        earlier = deltaFpAt(copiedOf(deck.id)!.slides, useStates.getState().results[deck.id] as Parameters<typeof deltaFpAt>[1], index) as Fp | null;
        // one signature for what the slide asks and the numbers its cards print: a repeat of either changes nothing
        next = `${deck.id}/${copied.id}|${JSON.stringify(calls)}|${since ? since.length : ''}`;
      }
    }
    setSlidePressures(slideP, slideLymph);   // (the lobule's and the sinusoid's names print the slide's own pressures, as its cards do)
    if (earlierFp() !== earlier) { setEarlierFp(earlier); clock.invalidate('labels-earlier'); }   // (the figure's labels compare with the state the card counts from)
    if (next === key) return;
    const sameSlide = key.split('|')[0] === next.split('|')[0] && !!next;
    key = next;
    if (sameSlide) {
      // the numbers arrived (the slide's state came in): only the cards' words change, never what is lit
      // (a compare button that opens or closes a shunt moves the slide's marks, variant-marks.ts: what they light goes with them)
      if (applied) {
        useFigure.getState().set({ cards: calls.cards, calipers: calls.calipers, spans: calls.spans });
        // (a live or lapse reading that stood on the cards is read again by the next frame)
        liveSig = '';
        if (calls.marked.join() !== lastMarked) { lastMarked = calls.marked.join(); setLayer('talk', { marked: calls.marked }); }
      } else pending = calls;
    } else {
      // the slide before's marks go at the press; this one's come once it has landed
      apply(EMPTY_CALLS); pending = calls; applied = false;
      if (slideLanded()) flush();
    }
    setLayer('talk', { sinceRef: since });
  };

  sync();
  // While the slide's cards follow the live model (slide-live.ts) the callout, the figure's cards and the lobule's names do too, so the words, the tiles and the figure print one number
  // (7 Dec: WHVP 17.8 on the tile, 18.2 on the callout). Set again only when a number they can print moves; when it ends the slide's own numbers come back.
  // A time-lapse's days play on the live figure, so the callout reads what the tiles read (TilesCard useSlideTiles): the start state at day 0, the live model once a day has run, the slide's
  // own end when the days are done (Ascites "How fast does it build": the callout said 5.6 L at day 22 over a chart at 1.5 L, 11 Dec outside review).
  const lapseFp = (): Fp | null | undefined => {
    const l = useLapse.getState();
    if (!lastSlide || l.key !== lastSlide || l.done) return undefined;
    if (l.d >= 1) return liveFp() as Fp | null;
    return startFpOf(useStates.getState().results[lastDeck], lastIndex, !!copiedOf(lastDeck)?.slides[lastIndex]?.preset) as Fp | null;
  };
  const follow = () => {
    const live = useSlidePin.getState().live;
    const own = lastSlide ? lapseFp() : undefined;
    if (!lastPlan || !lastReads || (own === undefined && (!live || live !== lastSlide))) {
      setLiveReads(false);
      if (!liveSig) return;
      liveSig = '';
      // the slide's own numbers come back into the cards alone: what is lit stays as it is
      if (lastPlan && lastReads && lastSlide) {
        const c = figureCalls(lastPlan, lastReads);
        if (applied) useFigure.getState().set({ cards: c.cards, calipers: c.calipers, spans: c.spans });
      } else { key = ''; sync(); }
      return;
    }
    const fp = own !== undefined ? own : liveFp();
    const sig = tenthsKey(fp);
    if (!fp || sig === liveSig) return;
    liveSig = sig;
    setLiveReads(true);
    const c = figureCalls(lastPlan, { ...lastReads, fp: fp as Fp });
    if (applied) useFigure.getState().set({ cards: c.cards, calipers: c.calipers, spans: c.spans });
  };
  const offLive = engineFrames.on(follow);
  // (the days end between frames: the callout goes back to the slide's own numbers at once)
  const offLapse = useLapse.subscribe((s, p) => { if (s.done !== p.done || s.key !== p.key) follow(); });
  const off = useUi.subscribe((s, p) => { if (s.pos !== p.pos || s.stops !== p.stops || s.deck !== p.deck) sync(); });
  const offStates = useStates.subscribe(() => sync());
  const offVariant = useVariant.subscribe((s, p) => { if (s.state !== p.state || s.key !== p.key) sync(); });
  const offLanded = onLanded(flush);
  return () => {
    off(); offLive(); offLapse(); setLiveReads(false); offStates(); offVariant(); offLanded(); stopSeq(); pending = null;
    apply(EMPTY_CALLS); clearLayer('talk'); setSlidePressures(null); setEarlierFp(null);
  };
}
