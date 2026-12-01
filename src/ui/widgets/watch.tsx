// Watch a procedure (docs/approved/card-controls.md, owner's pick B1, 1 Dec 2026): the Tests card's IR Watch row and its PPG by IR as a card of their own, a ruled list you see whole. A press
// on a row plays it on the figure through the IR runs the Tests card plays (tests/ir/run.ts: one run, one owner), with the app's one-row step rail (`pz-prail`) and the step's line over the
// list. The card never changes size: the top's room is the longest thing it can ever say (laid under it, unseen), the idle words and the playing rail are stacked in that one room and fade
// between them, and every row is there from the first frame whatever the patient allows: a procedure this patient is not offered stays in its place, quieter, and a press says why.
import type { CSSProperties, ReactNode } from 'react';
import { useParamsTick } from '../action/params.ts';
import { P, WATCH_IDLE, WATCH_LINE, WATCH_LONGEST } from './watch-words.ts';
import { R, busy, playProc, ppgCaption, startPpg, useRun, watchButtons } from '../tests/ir/run.ts';

const PLAY = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" /></svg>;

interface Playing { n: number; at: number; name: string; sub: string; line: string; again(): void }

/** The rail: the steps as dots on one line, the one playing ringed, its count and name beside it (the deck's ProcRow look). */
function Rail({ p, off }: { p: Playing; off: boolean }): ReactNode {
  const fill = p.n > 1 ? p.at / (p.n - 1) : 0;
  return (
    <div className="pz-prail">
      <button type="button" className="pz-prail-go" disabled={off} aria-label={`Play ${p.name} again`} onClick={p.again}>{PLAY}</button>
      <span className="pz-prail-track" style={{ ['--n' as string]: String(p.n - 1) } as CSSProperties} aria-hidden="true">
        <i className="pz-prail-line" />
        <i className="pz-prail-fill" style={{ transform: `scaleX(${fill.toFixed(4)})` }} />
        {Array.from({ length: p.n }, (_, k) => (
          <i key={k} className={`pz-prail-dot ${k < p.at ? 'done' : k === p.at ? 'on' : ''}`} style={{ ['--k' as string]: String(k) } as CSSProperties} />
        ))}
      </span>
      <span className="pz-prail-t" data-fit="">
        <span className="pz-prail-tx"><span className="pz-prail-n">{p.at + 1} / {p.n}</span> <b>{p.name}</b>{p.sub ? <span> · {p.sub}</span> : null}</span>
      </span>
    </div>
  );
}

/** What plays now (a treatment, or the PPG by IR playing or holding its result), or null. */
function playing(): Playing | null {
  const kind = R.procKind;
  if (kind) {
    const st = P[kind]!.steps, at = Math.min(st.length - 1, Math.max(0, R.procStep));
    return { n: st.length, at, name: P[kind]!.name, sub: String(st[at]![1]), line: String(st[at]![2]), again: () => playProc(kind) };
  }
  if (R.ppg.run || R.ppg.take !== 'idle') {
    const at = R.ppg.kind === 'irpv' || (!R.ppg.run && R.ppg.done) ? 1 : 0;
    return { n: 2, at, name: 'PPG by IR', sub: at ? 'Portal vein' : 'IVC', line: ppgCaption(), again: startPpg };
  }
  return null;
}

export function WatchPicture(): ReactNode {
  useRun((s) => s.n);
  useParamsTick((s) => s.tick);
  const rows = watchButtons(), off = busy(), now = playing();
  const last = R.procKind || (now ? 'ppg' : '');
  const row = (id: string, name: string, quiet: boolean, go: () => void) => (
    <li key={id} className="wg-wr" data-on={last === id || undefined} data-quiet={quiet || undefined}>
      <button type="button" className="wg-wp" disabled={off} aria-label={`Play ${name} on the figure`} onClick={go}>{PLAY}</button>
      <span className="wg-wn"><b>{name}</b><span>{WATCH_LINE[id] ?? ''}</span></span>
    </li>
  );
  return (
    <div className="wg-watch">
      <div className="wg-wtop" aria-live="polite">
        <div className="wg-wlayer" data-on={now ? undefined : ''}><p className="wg-wt-idle">{WATCH_IDLE}</p></div>
        <div className="wg-wlayer" data-on={now ? '' : undefined} inert={!now || undefined}>
          {now ? <Rail p={now} off={off} /> : <div className="pz-prail" aria-hidden="true" />}
          <p className="wg-wt-line"><span aria-hidden="true">{WATCH_LONGEST}</span><span>{now?.line ?? ''}</span></p>
        </div>
      </div>
      <ul className="wg-wl">
        {rows.map((b) => row(b.kind, b.name, b.hidden || b.off, () => playProc(b.kind)))}
        {row('ppg', 'PPG by IR', false, startPpg)}
      </ul>
    </div>
  );
}
