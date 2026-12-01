// EUS-PPG on the Endoscopy tab (2D eus-ppg.js): the endoscopic ultrasound-guided portal pressure gradient, played step by step on the anatomy as the HVPG is (the figure's own procedure, proc-anim.js
// MEASURES.eus: the echoendoscope, its ultrasound sector and the 25-gauge needle, scene/procedures). Two parts in one element, as in 2D: the "Measure · EUS-PPG" row (beside Band) and
// the panel (over the scope's picture): the one pressure monitor on the needle's clock, the two readings and their difference as the needle takes them, the numbered steps and the step's words.
// The monitor takes the scope's place while the needle plays, holds the result a few seconds, then fades away and the scope fades back (monitor-takeover.js); a tap on the held result takes it away sooner.
// (The "Measure · EUS-PPG" button was taken off the card, 1 Dec 2026, Mohammad: the panel stays, for the slides that play the run.)
// It changes nothing in the model: a measurement. The run is eus-run.ts, the monitor's source eus-source.ts.
import { useEffect } from 'react';
import { Toned } from '../../text/Toned.tsx';
import { hvpgSev } from '../../../engine/hales/portal/pressure-cuts.js';
import { Monitor } from '../ir/Monitor.tsx';
import { useScope } from './scope-state.ts';
import { ENDO_WORDS as W } from '../copied/endo-words.copied.js';
import { tk, reads, resetEus, useEus } from './eus-run.ts';
import { EUS, word, monitorHeight, captionSegs, type Reads } from './eus-words.ts';
import { eusSource, eusWords, M } from './eus-source.ts';

/** The Endoscopy tab leaving (or a new patient): the needle stops, the scope comes back. */
export function useEusReset(preset: unknown): void {
  useEffect(() => () => resetEus(), []);
  useEffect(() => { resetEus(); }, [preset]);
}

/** 2D's own element (eus-ppg.js): `.eus-ppg[data-eus][data-state]` holding the "Measure · EUS-PPG" row and the panel (the monitor, the readings, the steps, the step's words). The 2D stylesheet lays
 *  the row beside Band and the panel over the scope's picture while the needle plays and its result is held (scope-card.css: data-state run or hold), and fades the picture out under it. */
export function EusPpg({ width }: { width: number }) {
  const phase = useScope((s) => s.eus), step = useScope((s) => s.step);
  useEus((s) => s.n);
  const rd = reads(), sev = Number.isFinite(rd.ppg) ? hvpgSev(rd.ppg) : '';
  const h = monitorHeight(width);
  return (
    <div className="eus-ppg" data-eus="" data-state={phase}>
      <div className="eus-panel" aria-hidden={phase === 'idle' ? true : undefined} onClick={() => tk.close()}
        onKeyDown={(e) => { if (phase === 'hold' && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tk.close(); } }}
        tabIndex={phase === 'hold' ? 0 : -1} role={phase === 'hold' ? 'button' : undefined} aria-label={phase === 'hold' ? 'EUS-PPG result: close' : undefined}>
        <div className="pz-mon pz-reading">
          <Monitor src={eusSource} h={h} deps={[phase, M.take]} />
          <div className="sr-only" role="group" aria-label="Pressure readings"><p>{eusWords()}</p></div>
        </div>
        <dl className="hvpg-kv">
          {(W.eusKeys as [keyof Reads, string][]).map(([k, t]) => (
            <div key={k}><dt>{t}</dt><dd data-sev={k === 'ppg' ? sev : undefined}>{word(rd[k])}</dd></div>
          ))}
        </dl>
        <ol className="hvpg-steps">
          {EUS.steps.map(([id, title, , short], i) => <li key={id} data-step={id} title={title} data-state={phase === 'run' ? (i < step ? 'done' : i === step ? 'now' : undefined) : phase === 'hold' ? 'done' : undefined}><span>{short}</span></li>)}
        </ol>
        <p className="ctl-sub hvpg-caption eq-line" aria-live="polite"><Toned segs={captionSegs(phase, step, rd)} /></p>
      </div>
    </div>
  );
}
