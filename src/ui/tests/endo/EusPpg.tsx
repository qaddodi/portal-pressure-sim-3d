// EUS-PPG on the Endoscopy tab (2D eus-ppg.js): the endoscopic ultrasound-guided portal pressure gradient, played step by step on the anatomy as the HVPG is (the figure's own procedure, proc-anim.js
// MEASURES.eus: the echoendoscope, its ultrasound sector and the 25-gauge needle, scene/procedures). Two parts: the "Measure EUS-PPG" text button beside Band in the pane's action row
// (EusButton; docs/approved/instrument-layout.md, 3 Dec 2026: it left its own row for a text button beside Band) and the panel over the scope's screen: the one pressure monitor on the
// needle's clock, the two readings and their difference as the needle takes them, the numbered steps and the step's words.
// The monitor takes the screen while the needle plays, holds the result a few seconds, then fades away and the scope fades back (monitor-takeover.js); a tap on the held result takes it away sooner.
// It changes nothing in the model: a measurement. The run is eus-run.ts, the monitor's source eus-source.ts. Its look is endo.css (.eus-*).
import { useEffect } from 'react';
import { Toned } from '../../text/Toned.tsx';
import { hvpgSev } from '../../../engine/hales/portal/pressure-cuts.js';
import { Monitor } from '../ir/Monitor.tsx';
import { useBlocker } from '../OwnerNote.tsx';
import { Button } from '../../surface/Button.tsx';
import { Icon } from '../../shell/icons.tsx';
import { useScope } from './scope-state.ts';
import { ENDO_WORDS as W } from '../copied/endo-words.copied.js';
import { E, tk, reads, playEus, resetEus, useEus } from './eus-run.ts';
import { EUS, TECHNIQUE, word, monitorHeight, captionSegs, type Reads } from './eus-words.ts';
import { eusSource, eusWords, M } from './eus-source.ts';

/** The Endoscopy tab leaving (or a new patient): the needle stops, the scope comes back. */
export function useEusReset(preset: unknown): void {
  useEffect(() => () => resetEus(), []);
  useEffect(() => { resetEus(); }, [preset]);
}

/** "Measure EUS-PPG": a text button beside the pane's primary. It waits while the needle plays or another measurement holds the figure; its title says the last result or the technique. */
export function EusButton() {
  const phase = useScope((s) => s.eus);
  useEus((s) => s.n);
  const other = useBlocker('eus'), rd = reads(), run = phase === 'run';
  const tip = other ? '' : !tk.shown() && E.done && Number.isFinite(rd.ppg) ? `Last EUS-PPG ${word(rd.ppg)}${W.eusLast[0]}${word(rd.pv)}${W.eusLast[1]}${word(rd.hv)}${W.eusLast[2]}` : TECHNIQUE;
  return <Button kind="text" aria-label={W.eusAria} aria-pressed={run} title={tip} disabled={run || !!other} onClick={playEus}>{W.eusButton}</Button>;
}

/** `.eus-ppg[data-state]` (the takeover's phase: idle, run, hold) holding the panel; endo.css lays the panel over the scope's screen while the needle plays and its result is held. */
export function EusPpg({ width }: { width: number }) {
  const phase = useScope((s) => s.eus), step = useScope((s) => s.step);
  useEus((s) => s.n);
  const rd = reads(), sev = Number.isFinite(rd.ppg) ? hvpgSev(rd.ppg) : '';
  const h = monitorHeight(width);
  const state = (i: number) => (phase === 'run' ? (i < step ? 'done' : i === step ? 'now' : undefined) : phase === 'hold' ? 'done' : undefined);
  return (
    <div className="eus-ppg" data-eus="" data-state={phase}>
      <div className="eus-panel" aria-hidden={phase === 'idle' ? true : undefined} onClick={() => tk.close()}
        onKeyDown={(e) => { if (phase === 'hold' && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tk.close(); } }}
        tabIndex={phase === 'hold' ? 0 : -1} role={phase === 'hold' ? 'button' : undefined} aria-label={phase === 'hold' ? 'EUS-PPG result: close' : undefined}>
        <Monitor src={eusSource} h={h} deps={[phase, M.take]} className="eus-mon" />
        <div className="sr-only" role="group" aria-label="Pressure readings"><p>{eusWords()}</p></div>
        <dl className="eus-kv">
          {(W.eusKeys as [keyof Reads, string][]).map(([k, t]) => (
            <div key={k}><dt>{t}</dt><dd data-sev={k === 'ppg' ? sev : undefined}>{word(rd[k])}</dd></div>
          ))}
        </dl>
        <ol className="eus-steps">
          {EUS.steps.map(([id, title, , short], i) => (
            <li key={id} data-step={id} title={title} data-state={state(i)}>{state(i) === 'done' ? <Icon n="check" className="eus-ic" /> : null}<span>{short}</span></li>
          ))}
        </ol>
        <p className="eus-cap eq-line" aria-live="polite"><Toned segs={captionSegs(phase, step, rd)} /></p>
      </div>
    </div>
  );
}
