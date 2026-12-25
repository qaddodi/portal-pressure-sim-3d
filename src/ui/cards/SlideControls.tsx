// The live controls of a teaching card, as the presenter's DOM and classes draw them (pz-ab / pz-abb buttons, pz-wi slider, the scale pill): compare buttons that switch the live
// model (treatments, a patient, another slide's state, the vessel lens), the beta-blocker response, a what-if slider, and the Anatomy / Lobule / Sinusoid pill.
import { normalOf } from '../controls/normal-band.ts';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { fitChoiceRow, labelPxOf } from './ab-short.ts';
import { useUi } from '../ui-store.ts';
import type { Deck, Slide } from '../../decks/schema.ts';
import { useLapse, lapseText } from '../../decks/hp/lapse.ts';
import { pickCompare, dragWhatIf, whatIfStart, pickScale, dragToolOption, toolOptionStart, strainHold } from '../talk/controls-run.ts';
import { FAR_HOLD } from '../deck/remote/far-hold.ts';
import { useVariant } from '../talk/variant-words.ts';
import { notePartPress, partPress } from './part-press.ts';
import { useStates } from '../../decks/hp/calc.ts';
import { SliderRow } from '../controls/SliderRow.tsx';
import { midSentence } from './what-if-name.ts';
import { capturePointer } from '../surface/gesture.ts';
import { Control } from '../surface/Button.tsx';
import { useStood } from '../live/standing.ts';

/** No scale pill (Anatomy, Lobule, Sinusoid) in a talk. */
export const SCALE_PILL = false;
const SCALE_LABEL = { anatomy: 'Anatomy', lobule: 'Lobule', sinusoid: 'Sinusoid' } as const;

export function SlideControls({ slide, deck }: { slide: Slide; deck: Deck }) {
  const c = slide.controls;
  const i = deck.slides.findIndex((s) => s.id === slide.id);
  if (!c || i < 0) return null;
  return (
    <>
      {/* No scale pill on any slide (presenter-scales.js scalesOf; Mohammad, 12 Nov: "Remove the pill anyways"): a slide that wants the lobule or the sinusoid dives into it with its own camera */}
      {SCALE_PILL && c.scales && <ScalePill slide={slide} deck={deck} i={i} />}
      {c.compare && <Compare slide={slide} deck={deck} i={i} />}
      {c.whatIf && <WhatIf slide={slide} deck={deck} i={i} />}
      {c.strain && <Strain label={c.strain.label} slideKey={slide.id} />}
    </>
  );
}

/** The one row (ab-short.ts) for ANY row of choices on a teaching card: measured with the full names, then the compact names where it would wrap, then closed up and scaled, then two
 * balanced rows; again whenever
 *  the card's width changes or the fonts arrive. One hook for every row (the compare chips and the scale pill alike), so a row of choices cannot stand unfitted: Mohammad, 25 Nov, "in
  * teaching slides make sure
 *  the buttons are one row if possible; if two rows, never one button alone on row 2". */
function useChoiceRowFit<T extends HTMLElement>(deps: readonly unknown[]) {
  const row = useRef<T>(null);
  const vw = useUi((st) => st.vp.w), vh = useUi((st) => st.vp.h);
  useLayoutEffect(() => {
    const el = row.current, host = el?.parentElement;
    if (!el) return;
    const fit = () => { fitChoiceRow(el, labelPxOf(vw, vh)); };
    fit();
    let live = true;
    if (typeof document !== 'undefined' && document.fonts) void document.fonts.ready.then(() => { if (live) fit(); });
    if (typeof ResizeObserver === 'undefined' || !host) return () => { live = false; };
    let w = host.clientWidth;
    const ro = new ResizeObserver(() => { if (host.clientWidth !== w) { w = host.clientWidth; fit(); } });
    ro.observe(host);
    return () => { live = false; ro.disconnect(); };
  }, [...deps, vw, vh]);
  return row;
}

function Compare({ slide, deck, i }: { slide: Slide; deck: Deck; i: number }) {
  const { opts, name, noun } = slide.controls!.compare!;
  const own = Math.max(0, opts.findIndex((o) => o.own));
  const [on, setOn] = useState(own);
  // a slide shown again starts with its own words and its own button; a part of a cut slide opens with the button pressed on the part before it (part-press.ts)
  useEffect(() => {
    const k = partPress(deck.id, slide.id, own);
    setOn(k); useVariant.getState().set(`${deck.id}/${slide.id}`, null);
    const o = opts[k];
    if (k !== own && o) void pickCompare(deck, i, o);
  }, [slide.id, own, deck.id]);   // (the row's buttons are the slide's: a new slide id brings them)
  const row = useChoiceRowFit<HTMLDivElement>([slide.id, opts]);
  // the noun above the row says what the buttons change (B3, docs/approved/choice-noun.md): noun and row are one group, so the row's fit and zoom rules stay on the row alone
  const buttons = (
    <div ref={row} className="pz-ab" role="group" aria-label={name}>
      {opts.map((o, k) => (
        <Control key={k} type="button" className="pz-abb" aria-pressed={on === k} {...(o.short ? { 'data-full': o.label, 'data-short': o.short, 'aria-label': o.label, title: o.label } : {})}
          onClick={() => { setOn(k); notePartPress(deck.id, slide.id, k, own); void pickCompare(deck, i, o); }}>
          {o.short ? <><span className="ab-f">{o.label}</span><span className="ab-s" aria-hidden="true">{o.short}</span></> : o.label}
        </Control>
      ))}
    </div>
  );
  return noun ? <div className="pz-abg"><p className="pz-ab-k" aria-hidden="true">{noun}</p>{buttons}</div> : buttons;
}

function WhatIf({ slide, deck, i }: { slide: Slide; deck: Deck; i: number }) {
  const w = slide.controls!.whatIf!;
  const [v0, setV0] = useState(() => (w.tool ? toolOptionStart(deck, i, w.tool, w.min) : whatIfStart(deck, i, w.paths, w.min)));
  const [v, setV] = useState(v0);
  // the slide's own value comes in when its state is worked out (the first slide opens before the engine has answered)
  // (the slide's computed state is a dependency: a slide opened by a jump, a link or behind a slow second engine takes its own value when the state arrives, never `min` for good; audit W7)
  const state = useStates((s) => s.results[deck.id]?.[i]);
  useEffect(() => { const x = w.tool ? toolOptionStart(deck, i, w.tool, w.min) : whatIfStart(deck, i, w.paths, w.min); setV0(x); setV(x); }, [slide.id, deck, i, w, state]);
  // a slide shown again starts with its own state: the charts read the slide's own until the slider is moved
  useEffect(() => { useVariant.getState().set(`${deck.id}/${slide.id}`, null); }, [slide.id, deck.id]);
  const bare = !!w.unit && w.label.toLowerCase().startsWith(w.unit.toLowerCase());
  const shown = (x: number) => (w.unit ? `${x.toFixed(w.step >= 1 ? 0 : 1)}${bare ? '' : ` ${w.unit}`}` : '');
  return (
    <div className="pz-wi" role="group" aria-label={`What if: ${w.label}`}>
      <SliderRow name={<><span className="sl-k">What if</span> {midSentence(w.label)}</>} label={`What if: ${w.label}`} min={w.min} max={w.max} step={w.step} value={v} start={v0}
        normal={w.tool ? null : normalOf(w.paths[0])} show={shown} blurOnLetGo onValue={(x) => { setV(x); if (w.tool) dragToolOption(deck, i, w.tool, x); else dragWhatIf(deck, i, w.paths, x); }} />
    </div>
  );
}

/** A button that works only while it is held: pressed, the engine's Valsalva starts; let go (a lost pointer, a blur, a hidden page, the slide leaving too), the model recovers. */
function Strain({ label, slideKey }: { label: string; slideKey: string }) {
  const [down, setDown] = useState(false), held = useRef<HTMLDivElement>(null);
  const release = () => { setDown(false); strainHold(false); };
  const press = () => { setDown(true); strainHold(true); };
  useEffect(() => {
    const hidden = () => { if (document.hidden) release(); };
    document.addEventListener('visibilitychange', hidden);
    // (a phone running the talk holds it too, deck/remote/remote-knobs.ts)
    const el = held.current, far = (e: Event) => { if ((e as CustomEvent<boolean>).detail) press(); else release(); };
    el?.addEventListener(FAR_HOLD, far);
    return () => { document.removeEventListener('visibilitychange', hidden); el?.removeEventListener(FAR_HOLD, far); strainHold(false); };
  }, [slideKey]);
  return (
    <div ref={held} className="pz-ab pz-strain" role="group" aria-label="Strain on the live model" data-own="">
      <Control className="pz-abb pz-strain-b" data-hold="" aria-pressed={down} aria-label={`${label}: press and hold, let go to recover`} title="Press and hold"
        onPointerDown={(e) => { if (e.button) return; capturePointer(e.currentTarget, e.pointerId); press(); }}
        onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release} onBlur={release} onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press(); } }}
        onKeyUp={(e) => { if (e.key === ' ' || e.key === 'Enter') release(); }}>{label}</Control>
    </div>
  );
}

export function ScalePill({ slide, deck, i }: { slide: Slide; deck: Deck; i: number }) {
  const { own, list, cam } = slide.controls!.scales!;
  const [on, setOn] = useState(own);
  useEffect(() => setOn(own), [slide.id, own]);
  const row = useChoiceRowFit<HTMLDivElement>([slide.id, list]);
  return (
    <div ref={row} className="pz-ab" role="group" aria-label="Scale">
      {list.map((sc) => (
        <Control key={sc} type="button" className="pz-abb" aria-pressed={on === sc} onClick={() => { setOn(sc); pickScale(deck, i, sc, sc === own ? undefined : cam[sc]); }}>{SCALE_LABEL[sc]}</Control>
      ))}
    </div>
  );
}

/** The time-lapse's counter under the words: a bar and "Day 12 of 60" (or "from → to"), as the presenter draws it; a lapse that does not play on the figure reads as done. */
/** Every time-lapse slide says, on its card, that the days are the model's and run fast (Mohammad's ruling Q10, 3 Dec: "time-lapse slides say 'model, accelerated'"; the human range is in
 *  the notes). One line under the counter, from this one place, in every deck: plain card words in the caption role, no chip or badge. */
export const LAPSE_MODEL = 'Model, accelerated';
export function LapseRow({ slide, deck }: { slide: Slide; deck: Deck }) {
  const l = slide.lapse!;
  const mine = useLapse((s) => s.key === `${deck.id}/${slide.id}`), d = useLapse((s) => s.d), done = useLapse((s) => s.done);
  const { d: shownD, done: shownDone } = useStood({ d: l.plays ? (mine ? d : 0) : l.days, done: l.plays ? mine && done : true });
  // (the words while the days run, the words when they are done, and the longest count, unseen, all in one cell: the row is one width from the start and the two cross-fade)
  const running = lapseText({ lapse: l }, shownD, l.days, false), after = lapseText({ lapse: l }, l.days, l.days, true), longest = lapseText({ lapse: l }, l.days, l.days, false);
  const word = (t: string, on: boolean, w: string) => <span className="pzl-w" data-w={w} data-var={on ? 'on' : 'off'} aria-hidden={on ? undefined : true}>{t}</span>;
  const style = { ['--k' as string]: (shownD / l.days).toFixed(3) } as CSSProperties;
  return (
    <div className={`pz-lapse${shownDone ? ' done' : ''}`} role="status" style={style}>
      <span className="pzl-bar"><i /></span>
      <span className="pzl-t">
        <span className="pzv-t pz-vars">{word(running, !shownDone, 'run')}{word(after, shownDone, 'done')}{l.plays ? word(longest, false, 'room') : null}</span>
        <span className="pzl-model">{LAPSE_MODEL}</span>
      </span>
    </div>
  );
}
