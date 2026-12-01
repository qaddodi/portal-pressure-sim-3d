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
import { useSegGlide } from './glide.ts';
import { D_SURFACE, EASE_ARRIVE, EASE_IN } from '../motion.ts';
import { hasBack, nameOf, type CardId } from './catalogue-list.ts';
import { DEFAULT_TUNE, useWidgets, type Tunes } from './store.ts';
import type { DopMode } from '../tests/doppler/model.ts';
import { AbdomenPane } from '../tests/abdomen/AbdomenPane.tsx';
import { StentBack } from './stent.tsx';
import { HE_CHOICES, LAB_BANDS, LAB_CHOICES, type ScoreLabs } from './scores-live.ts';
import { SWEEPS } from './decide-tools.ts';
import { CardFault } from '../cards/CardBoundary.tsx';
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
    // (on the phone a card taller than the stage scrolls in it: the other face starts at the stage's top, where its back's rows stand, card review #2 and #3; the turn is edge-on then)
    const el = target(), swap = () => { setFace((f) => (f === 'front' ? 'back' : 'front')); const st = el?.closest<HTMLElement>('.wg-stage.scrolls'); if (st) st.scrollTop = 0; };
    if (!el || typeof el.animate !== 'function') { swap(); busy.current = false; return; }
    const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches, ms = Math.round(D_SURFACE * 0.62);
    const away = calm ? [{ opacity: 1 }, { opacity: 0 }] : [{ rotate: 'y 0deg', opacity: 1 }, { rotate: 'y 90deg', opacity: 0.4 }];
    const out = el.animate(away, { duration: ms, easing: EASE_IN, fill: 'forwards' });
    // (a turn that is cancelled from outside never finishes: the clock lets the button go after the turn's own time and a margin)
    const guard = clock.after(() => { busy.current = false; }, ms * 2 + 300, 'card-flip');
    void out.finished.then(() => {
      swap();
      const round = calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ rotate: 'y -90deg', opacity: 0.4 }, { rotate: 'y 0deg', opacity: 1 }];
      const back = el.animate(round, { duration: ms, easing: EASE_ARRIVE });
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
  const glideMode = useSegGlide(), glideSweep = useSegGlide();
  return (
    <>
      {row('Vessel', <VesselMenu value={probe} onPick={setDopplerProbe} />)}
      {row('Display', (
        <Tabs ref={glideMode} variant="text" className="wg-tabs" label="Doppler display" value={tune.mode} items={modes.map((x) => ({ id: x.id, label: x.label }))}
          onPick={(id) => setTune('doppler', { ...tune, mode: id as DopMode })} />
      ))}
      {row('Window', (
        <Tabs ref={glideSweep} variant="text" className="wg-tabs" label="Sweep window" value={String(tune.sweep)} items={WINDOWS.map((w) => ({ id: String(w), label: `${w} s` }))}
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

// Child–Pugh and MELD's back: the labs the model does not hold (the albumin and the ascites are the model's). "Not given" leaves it out, and the card names it. Each is the words control of the other
// backs (the chosen one told by weight, never the browser's own select) and writes through the one path every back does (`useTuneOf`).
function ScoresBack(): ReactNode {
  const [labs, setLabs] = useTuneOf('scores');
  // (the bands in words, as the card's own rows say them; the unit is told once, on the row's name)
  const lab = (k: 'bili' | 'inr', name: string, unit: string) => row(`${name}${unit}`, (
    <Words label={name} value={labs[k] == null ? '' : String(labs[k])}
      items={[['', 'Not given'], ...LAB_CHOICES[k].map((v, i) => [String(v), LAB_BANDS[k][i]!.replace(' mg/dL', '')] as const)] as readonly (readonly [string, string])[]}
      onPick={(v) => setLabs({ ...labs, [k]: v === '' ? undefined : Number(v) })} />
  ), true);
  return (
    <>
      {lab('bili', 'Bilirubin', ', mg/dL')}
      {lab('inr', 'INR', '')}
      {row('Encephalopathy, grade', (
        <Words label="Encephalopathy" value={labs.he ?? ''}
          items={[['', 'Not given'], ...HE_CHOICES.map(([v, name]) => [v, name.replace('Grade ', '')] as const)] as readonly (readonly [string, string])[]}
          onPick={(v) => setLabs({ ...labs, he: (v || undefined) as ScoreLabs['he'] })} />
      ), true)}
    </>
  );
}

/** The What if card's back: the setting swept (the others stay as the patient has them). */
function WhatIfBack(): ReactNode {
  const [{ sweep }, setTune] = useTuneOf('whatif');
  return row('Setting to vary', <Words label="Setting to vary" items={SWEEPS} value={sweep} onPick={(v) => setTune({ sweep: v })} />);
}

const SHOWS = [['goes', 'Where it goes'], ['comes', 'Where it comes from']] as const;
/** The blood card's back (rec 80b): where the portal blood goes, or where the liver's blood comes from (FlowsCard's two views). */
function FlowsBack(): ReactNode {
  const [{ show }, setTune] = useTuneOf('flows');
  return row('Show', <Words label="Show" items={SHOWS} value={show} onPick={(v) => setTune({ show: v })} />, true);
}

/** The path card's back (rec 80d): the patient's own path (its face follows the patient), or any one of the five. */
export const PATH_CHOICES = [
  ['auto', "This patient's"], ['first-visit', 'First visit'], ['ascites', 'Ascites'], ['pvtocc', 'Portal vein clot'], ['stopcarv', 'Stopping carvedilol'], ['holdcarv', 'Holding carvedilol'],
] as const;
function PathBack(): ReactNode {
  const [{ of }, setTune] = useTuneOf('path');
  return row('Path', <Words label="Path" items={PATH_CHOICES} value={of} onPick={(v) => setTune({ of: v })} />, true);
}

/** The back of a card: its settings, laid over the picture's place (the picture keeps its size under it). The settings stand under the card's own boundary (Fable rec 60): a back that
 *  throws says so in the card's words and leaves the flip button, so the card can be turned back, here and on a slide card (talk/SlideFlip.tsx). */
export function CardBack({ id }: { id: CardId }): ReactNode {
  const body = id === 'doppler' ? <DopplerBack /> : id === 'fibroscan' ? <FibroBack /> : id === 'endoscopy' ? <EndoBack />
    // (the ascites card's back: serum albumin and diuretics, the Tests pane's own two rows; its face keeps the belly, the tap and the drain)
    : id === 'abdomen' ? <AbdomenPane part="back" /> : id === 'lumen' ? <LumenBack /> : id === 'stent' ? <StentBack />
    : id === 'scores' ? <ScoresBack /> : id === 'whatif' ? <WhatIfBack /> : id === 'flows' ? <FlowsBack /> : id === 'path' ? <PathBack /> : null;
  return <div className="wg-back" role="group" aria-label={`${nameOf(id)} settings`}><p className="wg-bs">Settings for this card</p><CardFault id={id}>{body}</CardFault></div>;
}
