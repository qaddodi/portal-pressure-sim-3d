// The flip button and the back of a widget card (docs/approved/card-edit.md, owner's pick D1, 1 Dec 2026): the card stays the plain card it is, a small button in its head turns it over
// (on its vertical axis, out then in) to the card's own settings, in the same box, and the same button turns it back. The back replaces the picture's place only: the picture stays
// mounted and keeps its size under it, so the card never changes size. Only a card with a choice has the button (HAS_BACK).
import { createContext, useContext, useRef, useState, type ReactNode } from 'react';
import { useDopplerProbe, setDopplerProbe } from '../tests/doppler/probe-state.ts';
import { VesselMenu } from './VesselMenu.tsx';
import { Words, row } from './back-parts.tsx';
import { clock } from '../../clock/frame.ts';
import { DOPPLER_MODES } from '../tests/doppler/copied/doppler-colours.copied.js';
import { Tabs } from '../surface/Tabs.tsx';
import { D_SURFACE } from '../motion.ts';
import { hasBack, nameOf, type CardId } from './catalogue-list.ts';
import { DEFAULT_TUNE, useWidgets, type Tunes } from './store.ts';
import type { DopMode } from '../tests/doppler/model.ts';
import { AbdomenPane } from '../tests/abdomen/AbdomenPane.tsx';
import { StentBack } from './stent.tsx';
import { HE_CHOICES, LAB_CHOICES, type ScoreLabs } from './scores-live.ts';
import { SWEEPS } from './decide-tools.ts';
import './flip.css';
import './controls.css';

/** Where a back reads and writes its settings: the widget card's kept ones (no provider), or a slide card's own
 *  for as long as the slide is up (talk/SlideFlip.tsx), starting from what the slide says. */
export interface TuneSource { tunes: Tunes; defaults: Partial<Tunes>; set<K extends keyof Tunes>(id: K, t: NonNullable<Tunes[K]>): void }
export const TuneCtx = createContext<TuneSource | null>(null);
function useTuneOf<K extends keyof Tunes>(id: K): [NonNullable<Tunes[K]>, (t: NonNullable<Tunes[K]>) => void] {
  const src = useContext(TuneCtx), kept = useWidgets((st) => st.tune[id]), setKept = useWidgets((st) => st.setTune);
  const own = src ? src.tunes[id] ?? src.defaults[id] : kept;
  return [(own ?? DEFAULT_TUNE[id]) as NonNullable<Tunes[K]>, (t) => (src ? src.set(id, t) : setKept(id, t))];
}

/** The turn of the whole card: out (the card turns edge-on), the face changes, in. Written on the card's element with the Web Animations API (the individual `rotate` property composes with the
 *  card's own transform and entrance), so the card's box never changes. Under Reduce Motion it fades out and in. `target` is the element that turns, read when the button is pressed. */
export function useFlip(id: CardId, target: () => HTMLElement | null) {
  const [face, setFace] = useState<'front' | 'back'>('front');
  const busy = useRef(false);
  const can = hasBack(id);
  const flip = () => {
    if (!can || busy.current) return;
    busy.current = true;
    const el = target(), swap = () => setFace((f) => (f === 'front' ? 'back' : 'front'));
    if (!el || typeof el.animate !== 'function') { swap(); busy.current = false; return; }
    const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches, ms = Math.round(D_SURFACE * 0.62);
    const away = calm ? [{ opacity: 1 }, { opacity: 0 }] : [{ rotate: 'y 0deg', opacity: 1 }, { rotate: 'y 90deg', opacity: 0.4 }];
    const out = el.animate(away, { duration: ms, easing: 'cubic-bezier(.4, 0, 1, 1)', fill: 'forwards' });
    // (a turn that is cancelled from outside never finishes: the clock lets the button go after the turn's own time and a margin)
    const guard = clock.after(() => { busy.current = false; }, ms * 2 + 300, 'card-flip');
    void out.finished.then(() => {
      swap();
      const round = calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ rotate: 'y -90deg', opacity: 0.4 }, { rotate: 'y 0deg', opacity: 1 }];
      const back = el.animate(round, { duration: ms, easing: 'cubic-bezier(.2, .8, .2, 1)' });
      out.cancel();
      return back.finished;
    }).catch(() => { out.cancel(); }).finally(() => { clock.cancel(guard); busy.current = false; });
  };
  return { can, face, flip };
}

const GLYPH = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0 1 13.5-5.8L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.5 5.8L4 15.5M4 20v-4.5h4.5" /></svg>;
export function FlipButton({ face, onFlip }: { face: 'front' | 'back'; onFlip(): void }): ReactNode {
  return (
    <button
      type="button" className="wg-flip" title="Card settings" aria-label={face === 'front' ? 'Card settings' : 'Back to the card'}
      onClick={onFlip} onPointerDown={(e) => e.stopPropagation()}
    >{GLYPH}</button>
  );
}

const WINDOWS = [3, 6, 12] as const;

/** The Doppler card's settings: the vessel (the model's one probe, as the card's own menu sets it), the display, the sweep window and the flow direction. */
function DopplerBack(): ReactNode {
  const probe = useDopplerProbe((s) => s.probe);
  const [tune, setTuneOf] = useTuneOf('doppler'), setTune = (_: 'doppler', t: typeof tune) => setTuneOf(t);
  const modes = DOPPLER_MODES as { id: DopMode; label: string }[];
  return (
    <>
      {row('Vessel', <VesselMenu value={probe} onPick={setDopplerProbe} />)}
      {row('Display', (
        <Tabs variant="text" className="wg-tabs" label="Doppler display" value={tune.mode} items={modes.map((x) => ({ id: x.id, label: x.label }))}
          onPick={(id) => setTune('doppler', { ...tune, mode: id as DopMode })} />
      ))}
      {row('Window', (
        <Tabs variant="text" className="wg-tabs" label="Sweep window" value={String(tune.sweep)} items={WINDOWS.map((w) => ({ id: String(w), label: `${w} s` }))}
          onPick={(id) => setTune('doppler', { ...tune, sweep: Number(id) })} />
      ))}
      {row('Flow above the line', (
        <span className="wg-words" role="group" aria-label="Flow above the line">
          <button type="button" aria-pressed={!tune.invert} onClick={() => setTune('doppler', { ...tune, invert: false })}>Toward</button>
          <button type="button" aria-pressed={tune.invert} onClick={() => setTune('doppler', { ...tune, invert: true })}>Away</button>
        </span>
      ))}
    </>
  );
}

const ORGANS = [['liver', 'Liver'], ['spleen', 'Spleen']] as const;
const VIEWS = [['scope', 'Scope'], ['wall', 'Wall']] as const;
/** FibroScan's back (docs/approved/card-controls.md, A1): the organ the exam reads. */
function FibroBack(): ReactNode {
  const [{ organ }, setTune] = useTuneOf('fibroscan');
  return row('Organ', <Words label="Organ" items={ORGANS} value={organ} onPick={(o) => setTune({ organ: o })} />);
}
/** Endoscopy's back (A1): the scope's view or the varix wall. */
function EndoBack(): ReactNode {
  const [{ view }, setTune] = useTuneOf('endoscopy');
  return row('View', <Words label="View" items={VIEWS} value={view} onPick={(v) => setTune({ view: v })} />);
}

/** The cross-section's back: the vessel the picture shows, from the vessels the Doppler probe can sample (each has its own lumen, a stent's included). */
function LumenBack(): ReactNode {
  const [{ vessel }, setTune] = useTuneOf('lumen');
  return row('Vessel', <VesselMenu value={vessel} onPick={(id) => setTune({ vessel: id })} />);
}

/** Child–Pugh and MELD's back: the labs the model does not hold (the albumin and the ascites are the model's). "Not given" leaves it out, and the card names it. */
function ScoresBack(): ReactNode {
  const labs = useWidgets((s) => s.tune.scores) ?? DEFAULT_TUNE.scores, setTune = useWidgets((s) => s.setTune);
  const pick = (k: 'bili' | 'inr' | 'creatinine' | 'na', name: string, unit: string, d: number) => row(name, (
    <select className="select wg-sel" aria-label={name} value={labs[k] == null ? '' : String(labs[k])}
      onChange={(e) => setTune('scores', { ...labs, [k]: e.target.value === '' ? undefined : Number(e.target.value) })}>
      <option value="">Not given</option>
      {LAB_CHOICES[k].map((v) => <option key={v} value={String(v)}>{`${v.toFixed(d)}${unit}`}</option>)}
    </select>
  ));
  return (
    <>
      {pick('bili', 'Bilirubin', ' mg/dL', 1)}
      {pick('inr', 'INR', '', 1)}
      {pick('creatinine', 'Creatinine', ' mg/dL', 1)}
      {pick('na', 'Sodium', ' mmol/L', 0)}
      {row('Encephalopathy', (
        <select className="select wg-sel" aria-label="Encephalopathy" value={labs.he ?? ''} onChange={(e) => setTune('scores', { ...labs, he: (e.target.value || undefined) as ScoreLabs['he'] })}>
          <option value="">Not given</option>
          {HE_CHOICES.map(([v, name]) => <option key={v} value={v}>{name}</option>)}
        </select>
      ))}
    </>
  );
}

/** The What if card's back: the setting swept (the others stay as the patient has them). */
function WhatIfBack(): ReactNode {
  const [{ sweep }, setTune] = useTuneOf('whatif');
  return row('Setting to vary', <Words label="Setting to vary" items={SWEEPS} value={sweep} onPick={(v) => setTune({ sweep: v })} />);
}

/** The back of a card: its settings, laid over the picture's place (the picture keeps its size under it). */
export function CardBack({ id }: { id: CardId }): ReactNode {
  const body = id === 'doppler' ? <DopplerBack /> : id === 'fibroscan' ? <FibroBack /> : id === 'endoscopy' ? <EndoBack />
    // (the ascites card's back: serum albumin and diuretics, the Tests pane's own two rows; its face keeps the belly, the tap and the drain)
    : id === 'abdomen' ? <AbdomenPane part="back" /> : id === 'lumen' ? <LumenBack /> : id === 'stent' ? <StentBack />
    : id === 'scores' ? <ScoresBack /> : id === 'whatif' ? <WhatIfBack /> : null;
  return <div className="wg-back" role="group" aria-label={`${nameOf(id)} settings`}><p className="wg-bs">Settings for this card</p>{body}</div>;
}
