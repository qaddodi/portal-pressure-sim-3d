// The flip button and the back of a widget card (docs/approved/card-edit.md, owner's pick D1, 1 Dec 2026): the card stays the plain card it is, a small button in its head turns it over
// (on its vertical axis, out then in) to the card's own settings, in the same box, and the same button turns it back. The back replaces the picture's place only: the picture stays
// mounted and keeps its size under it, so the card never changes size. Only a card with a choice has the button (HAS_BACK).
import { useState, type AnimationEvent, type ReactNode } from 'react';
import { useDopplerProbe, setDopplerProbe } from '../tests/doppler/probe-state.ts';
import { PROBES, EI } from '../tests/doppler/copied/doppler-tables.copied.js';
import { EDGES } from '../../engine/hales/portal/topology.js';
import { DOPPLER_MODES } from '../tests/doppler/copied/doppler-colours.copied.js';
import { Tabs } from '../surface/Tabs.tsx';
import { hasBack, type CardId } from './catalogue-list.ts';
import { DEFAULT_TUNE, useWidgets } from './store.ts';
import type { DopMode } from '../tests/doppler/model.ts';
import { AbdomenPane } from '../tests/abdomen/AbdomenPane.tsx';
import { StentBack } from './stent.tsx';
import { HE_CHOICES, LAB_CHOICES, type ScoreLabs } from './scores-live.ts';
import './flip.css';
import './controls.css';

/** The two-halves turn: out (the face turns edge-on), the face changes, in. `end` is the animation's end on the body. */
export function useFlip(id: CardId) {
  const [face, setFace] = useState<'front' | 'back'>('front');
  const [turn, setTurn] = useState<'out' | 'in' | null>(null);
  const can = hasBack(id);
  return {
    can, face, turn,
    flip: () => { if (can && !turn) setTurn('out'); },
    end: (e: AnimationEvent<HTMLElement>) => {
      if (e.target !== e.currentTarget) return;
      if (turn === 'out') { setFace((f) => (f === 'front' ? 'back' : 'front')); setTurn('in'); } else if (turn === 'in') setTurn(null);
    },
  };
}

const GLYPH = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0 1 13.5-5.8L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.5 5.8L4 15.5M4 20v-4.5h4.5" /></svg>;
export function FlipButton({ face, onFlip }: { face: 'front' | 'back'; onFlip(): void }): ReactNode {
  return (
    <button
      type="button" className="wg-flip" aria-label={face === 'front' ? 'Flip the card to its settings' : 'Flip the card back'}
      onClick={onFlip} onPointerDown={(e) => e.stopPropagation()}
    >{GLYPH}</button>
  );
}

const WINDOWS = [3, 6, 12] as const;
const row = (name: string, ctl: ReactNode) => <div className="wg-row"><span className="wg-rn">{name}</span><span className="wg-rc">{ctl}</span></div>;

/** The Doppler card's settings: the vessel (the model's one probe, as the card's own menu sets it), the display, the sweep window and the flow direction. */
function DopplerBack(): ReactNode {
  const probe = useDopplerProbe((s) => s.probe);
  const tune = useWidgets((s) => s.tune.doppler) ?? DEFAULT_TUNE.doppler, setTune = useWidgets((s) => s.setTune);
  const modes = DOPPLER_MODES as { id: DopMode; label: string }[];
  return (
    <>
      {row('Vessel', (
        <select className="select wg-sel" aria-label="Vessel" value={probe} onChange={(e) => setDopplerProbe(e.target.value)}>
          {(PROBES as { id: string; short: string }[]).map((x) => <option key={x.id} value={x.id} title={EDGES[EI[x.id]!].label}>{x.short}</option>)}
        </select>
      ))}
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

/** Two or more words, the chosen one told by weight (HUMANIZED-DESIGN.md section 3). */
function Words<T extends string>({ label, items, value, onPick }: { label: string; items: readonly (readonly [T, string])[]; value: T; onPick(v: T): void }): ReactNode {
  return (
    <span className="wg-words" role="group" aria-label={label}>
      {items.map(([v, name]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onPick(v)}>{name}</button>)}
    </span>
  );
}

const ORGANS = [['liver', 'Liver'], ['spleen', 'Spleen']] as const;
const VIEWS = [['scope', 'Scope'], ['wall', 'Wall']] as const;
/** FibroScan's back (docs/approved/card-controls.md, A1): the organ the exam reads. */
function FibroBack(): ReactNode {
  const organ = useWidgets((s) => s.tune.fibroscan?.organ) ?? DEFAULT_TUNE.fibroscan.organ, setTune = useWidgets((s) => s.setTune);
  return row('Organ', <Words label="Organ" items={ORGANS} value={organ} onPick={(o) => setTune('fibroscan', { organ: o })} />);
}
/** Endoscopy's back (A1): the scope's view or the varix wall. */
function EndoBack(): ReactNode {
  const view = useWidgets((s) => s.tune.endoscopy?.view) ?? DEFAULT_TUNE.endoscopy.view, setTune = useWidgets((s) => s.setTune);
  return row('View', <Words label="View" items={VIEWS} value={view} onPick={(v) => setTune('endoscopy', { view: v })} />);
}

/** The cross-section's back: the vessel the picture shows, from the vessels the Doppler probe can sample (each has its own lumen, a stent's included). */
function LumenBack(): ReactNode {
  const vessel = useWidgets((s) => s.tune.lumen?.vessel) ?? DEFAULT_TUNE.lumen.vessel, setTune = useWidgets((s) => s.setTune);
  return row('Vessel', (
    <select className="select wg-sel" aria-label="Vessel" value={vessel} onChange={(e) => setTune('lumen', { vessel: e.target.value })}>
      {(PROBES as { id: string }[]).map((x) => <option key={x.id} value={x.id}>{EDGES[EI[x.id]!].label}</option>)}
    </select>
  ));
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

/** The back of a card: its settings, laid over the picture's place (the picture keeps its size under it). */
export function CardBack({ id }: { id: CardId }): ReactNode {
  const body = id === 'doppler' ? <DopplerBack /> : id === 'fibroscan' ? <FibroBack /> : id === 'endoscopy' ? <EndoBack />
    // (the ascites card's back: serum albumin and diuretics, the Tests pane's own two rows; its face keeps the belly, the tap and the drain)
    : id === 'abdomen' ? <AbdomenPane part="back" /> : id === 'lumen' ? <LumenBack /> : id === 'stent' ? <StentBack />
    : id === 'scores' ? <ScoresBack /> : null;
  return <div className="wg-back" role="group" aria-label={`${id} settings`}>{body}</div>;
}
