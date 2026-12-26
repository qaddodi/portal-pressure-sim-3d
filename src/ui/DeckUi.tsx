import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { mark } from '../clock/blocks.ts';
import './styles/index.css';   // the app's base stylesheets (src/ui/styles); the shell imports the same file, loaded once
import './deck-ui.css';
import { useEngine } from '../engine/index.ts';
import { useUi } from './ui-store.ts';
import type { Deck } from '../decks/schema.ts';
import { stopsOf } from './deck/presenter-machine.ts';
import { stopOfSlide, slideIdAt } from './deck/slide-at.ts';
import { layoutClassOf } from './layout/card-rules.ts';
import { slideClasses, slideVars } from './layout/slide-scale.ts';
import { CardLayer } from './cards/CardLayer.tsx';
import { CardBoundary } from './cards/CardBoundary.tsx';
import { PresenterBar } from './deck/PresenterBar.tsx';
import { useDeckInput } from './deck/useDeckInput.ts';
import { linkScene } from './deck/scene-link.ts';
import { linkLanding } from './deck/landing.ts';
import { linkProcs } from './deck/procs-link.ts';
import { linkFigure } from './deck/figure-link.ts';
import { linkScopeWant } from './scope/scope-want.ts';
import { ScopeLens } from './scope/ScopeLens.tsx';
import { linkModel } from './talk/deck-model.ts';
import { linkStates } from '../decks/hp/link.ts';
import { JumpList, BlackScreen } from './deck/JumpList.tsx';
import { RemoteJoin } from './deck/remote/remote-join.tsx';
import { noteResume } from './deck/resume.ts';
import { noteAnswered, openingAt } from './deck/answered.ts';
import { HV_VALID_KEY } from './cuts.ts';
import { landOn } from './deck/deck-of.ts';
import { observeThenFit } from './layout/fit-later.ts';

/** A talk's stops, on the slide it was asked to open on. */
function lay(deck: Deck): void {
  const stops = stopsOf(deck), { startSlide, startAt, setStops } = useUi.getState();
  // (a slide named by id opens where it is now, whatever its number; else the number, and a link's slide past the end opens the last one)
  setStops(stops, stopOfSlide(stops, startSlide) ?? landOn(deck.id, startAt, stops.length), (p) => openingAt(deck.id, stops, p));
}

// (a list or a black screen that failed to draw must not stay open in the store: the arrow keys are the list's while it is)
const shutSlideList = (): void => useUi.getState().setJump(false);
const shutBlackScreen = (): void => useUi.getState().setBlack(false);

/** The talk's UI: cards, the wallet, the presenter bar. One overlay above the stage; it measures itself, so it needs only a positioned, full-size parent. */
export function DeckUi() {
  useState(() => { mark('deck-ui:render'); return 0; });   // (the first render of the talk's UI, so a main-thread block at a talk's opening says where it ended: clock/blocks.ts)
  const root = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLDivElement>(null);
  const device = useUi((s) => s.device);
  const vp = useUi((s) => s.vp);
  const setViewport = useUi((s) => s.setViewport);
  const deck = useUi((s) => s.deck);
  const nonce = useUi((s) => s.nonce);
  const hasStops = useUi((s) => s.stops.length > 0);
  const stopKey = useUi((s) => JSON.stringify(s.pos) + ':' + String(s.page));
  useDeckInput();
  useEffect(() => { root.current?.focus({ preventScroll: true }); }, []);   // (the talk takes the keyboard when it opens; the free-play chrome under it is inert, shell/talk-focus.ts)

  // the talk: its stops (slide 0 is the title); `useUi` is the one place the scene and the cards read where the talk is (state/deck.ts)
  useEffect(() => {
    if (!deck) return;
    const ui = useUi.getState();
    // (an aside comes with its stops in, and is no place to resume at; the way back brings the talk's own again)
    if (ui.placed !== ui.nonce) lay(deck);
    const note = () => { const s = useUi.getState(); if (!s.aside) noteResume(deck.id, s.pos.stop, s.stops.length, slideIdAt(s.stops, s.pos.stop)); };
    // (an aside's stops may be another talk's, so the answer is noted under the deck that is in)
    return useUi.subscribe((s, prev) => { if (s.pos !== prev.pos && s.deck) noteAnswered(s.deck.id, s.stops, s.pos); if (s.pos.stop !== prev.pos.stop) note(); });
  }, [deck, nonce]);

  // "the slide has landed" (the camera still, its cards in): what waits for the end of a slide's move asks it (landing.ts)
  useEffect(() => linkLanding(), []);
  // the scene follows the talk: the shot, the room the cards leave, the catheter
  useEffect(() => linkScene(), []);
  // the slide's procedures, stented veins, lobule layers and wash
  useEffect(() => linkProcs(), []);
  // what the slide's own fields draw on the figure: names in colour, glow, outlined organs, marks, sites, steps, calipers, the since lens's reference
  useEffect(() => linkFigure(), []);
  // the slides the rule gives the scope ring on the varices (every deck): the ring and its lens are ScopeLens's
  useEffect(() => linkScopeWant(), []);
  // the slide's patient, when it names one
  useEffect(() => linkModel(), []);

  // a talk whose slides each have their own state: the cards print that state, and the figure eases to it
  const ownStates = deck?.numbers === 'states';
  useEffect(() => (deck && ownStates ? linkStates(deck) : undefined), [deck, ownStates, nonce]);

  // the engine's headline numbers, mirrored for the cards (a talk with states of its own prints those instead)
  useEffect(() => {
    if (ownStates) return;
    const push = (s: ReturnType<typeof useEngine.getState>) => {
      useUi.getState().setReadings({ whvp: s.whvp, fhvp: s.fhvp, hvpg: s.hvpg, ivc: s.ivc, ra: s.ra, pv: s.pv, [HV_VALID_KEY]: s.hvBlocked ? 0 : 1 });
    };
    push(useEngine.getState());
    return useEngine.subscribe(push);
  }, [ownStates]);

  // the screen: its size and its safe areas, measured when either changes (never per frame)
  useLayoutEffect(() => {
    const el = root.current, pr = probe.current;
    if (!el || !pr) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(pr);
      const px = (v: string) => Math.round(parseFloat(v) || 0);
      setViewport({ w: Math.round(r.width), h: Math.round(r.height), safe: { top: px(cs.paddingTop), right: px(cs.paddingRight), bottom: px(cs.paddingBottom), left: px(cs.paddingLeft) } });
    };
    measure();
    const off = observeThenFit([el], measure);   // (after the observer's delivery: what it sets changes the size of a box above it)
    window.addEventListener('orientationchange', measure);
    return () => { off(); window.removeEventListener('orientationchange', measure); };
  }, [setViewport]);

  useLayoutEffect(() => { mark('deck-ui:committed'); }, []);
  useEffect(() => { mark('deck-ui:effects'); }, []);

  const layout = layoutClassOf(vp.w, vp.h);
  // (the card layer's root classes and type variables: layout/slide-scale.ts)
  const vars = slideVars(vp.w, vp.h);
  const cls = `deck-ui ${slideClasses(vp.w, vp.h)}`;
  return (
    <div ref={root} className={cls} tabIndex={-1} data-device={device} data-layout={layout} style={{ position: 'fixed', zIndex: 'var(--z-cards)' as unknown as number, ...vars }}>
      <div ref={probe} aria-hidden="true" style={{ position: 'absolute', visibility: 'hidden', pointerEvents: 'none', paddingTop: 'var(--safe-t)', paddingRight: 'var(--safe-r)', paddingBottom: 'var(--safe-b)', paddingLeft: 'var(--safe-l)' }} />
      {/* (each part has a net of its own, tried again on the next slide: one that throws is dropped alone and the talk goes on; the arrow keys and swipes stay) */}
      {deck && hasStops && <CardBoundary name="scope-lens" resetKey={`${deck.id}:${stopKey}`}><ScopeLens /></CardBoundary>}   {/* (under the cards: the lens never covers one) */}
      {deck && hasStops && <CardBoundary name="slide-bar" resetKey={`${deck.id}:${stopKey}`}><PresenterBar /></CardBoundary>}
      {deck && hasStops && <CardBoundary resetKey={`${deck.id}:${stopKey}`}><CardLayer deck={deck} /></CardBoundary>}
      {deck && hasStops && <CardBoundary name="slide-list" resetKey={`${deck.id}:${stopKey}`} onFail={shutSlideList}><JumpList /></CardBoundary>}
      {deck && hasStops && <CardBoundary name="remote" resetKey={`${deck.id}:${stopKey}`}><RemoteJoin /></CardBoundary>}
      {deck && <CardBoundary name="black-screen" resetKey={`${deck.id}:${stopKey}`} onFail={shutBlackScreen}><BlackScreen /></CardBoundary>}
    </div>
  );
}
