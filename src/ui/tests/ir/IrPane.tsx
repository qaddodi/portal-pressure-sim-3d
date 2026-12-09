// Tests > IR (2D hvpg-proc.js, ir-ppg.js, ir-tips.js): the interventional-radiology instrument, in the six parts of the one instrument layout (docs/approved/instrument-layout.md): the head
// (Measure | TIPS), and on Measure the screen (the one pressure monitor, whose place the PPG by IR's monitor takes while it plays and for six seconds after), the figures (FHVP, WHVP | HVPG,
// Usual HVPG; measure-view.ts), the settings row (Watch on the figure: the treatments played on the anatomy and the PPG by IR, as text buttons), the line (the step as one quiet sentence) and the
// action (Measure HVPG, Measure again: the ink primary). TIPS: the stent's own test ("Test TIPS in IR" on a stent card opens it): TipsView.tsx. The measurements run on `run.ts`; the moment's
// words are `side.ts`. Its look is ir.css alone.
import { ViewSwap } from '../../surface/ViewSwap.tsx';
import { useEffect } from 'react';
import './ir.css';
import { latest, useEngine } from '../../../engine/index.ts';
import { registerFeature } from '../../shell/features.ts';
import { useShell } from '../../shell/store.ts';
import { Toned } from '../../text/Toned.tsx';
import { useSelection } from '../../action/selection.ts';
import { useParamsTick } from '../../action/params.ts';
import { useTests } from '../store.ts';
import { takeStent } from '../from-orders.ts';
import type { PaneProps } from '../TestsLayer.tsx';
import { Monitor } from './Monitor.tsx';
import { HandOver } from './HandOver.tsx';
import { hvpgSource, ppgSource } from './sources.ts';
import { R, useRun, phase, values, busy, startHvpg, playProc, startPpg, closePpg, resetAll, watchButtons, procSay, ppgCaptionSegs, ppgShown, hvpgRunning } from './run.ts';
import { sideOf } from './side.ts';
import { measureLabel, hvBlocked } from './hvpg.ts';
import { useIr, stentsNow } from './store.ts';
import { NO_STENT_WHY } from './copied/tips-parts.copied.js';
import { TipsView } from './TipsView.tsx';
import { withStopReads } from '../../case/stop-read.ts';
import { usePaneHost } from '../Cv.tsx';
import { OwnerNote, useBlocker } from '../OwnerNote.tsx';
import { fadeAttrs } from '../../fade.tsx';
import { PSG } from '../../../engine/hv-flag.ts';
import { irFigures, irLine, type Fig } from './measure-view.ts';
import { Button, ActionRow } from '../../surface/Button.tsx';
import { Seg } from '../../surface/Seg.tsx';

const touch = (e: React.PointerEvent, go: () => void, disabled: boolean) => { if (e.pointerType !== 'mouse' && !disabled) go(); };

/** One column of ruled figures (docs/approved/instrument-layout.md, part 3). */
const Figs = ({ rows }: { rows: Fig[] }) => (
  <dl className="ir-col">
    {rows.map((r) => (
      <div key={r.k} className="ir-fig" data-k={r.k} title={r.title}>
        <dt className="ir-k">{r.name}</dt>
        <dd className={r.quiet ? 'ir-v ir-q' : 'ir-v'} data-nm={r.nm ? '1' : undefined} data-tnum="">
          <b className="ir-n">{r.v}</b>{r.u ? <small className="ir-u">{r.u}</small> : null}{r.word ? <em className="ir-w" data-sev={r.sev}>{r.word}</em> : null}
        </dd>
      </div>
    ))}
  </dl>
);

/** The Measure view, in the six parts' order (the head is the pane's): the screen (the one monitor, the PPG by IR's while it plays), the figures, the Watch row, the line, the action. */
function Measure({ h, noteAside }: { h: number; noteAside: boolean }) {
  useRun((s) => s.n);
  // the readings follow the model while idle: a re-render only when a printed tenth changes
  useEngine((s) => {
    void s.frames;
    const m = withStopReads(latest.frame?.metrics);
    return `${Math.round(((m?.fhvp as number) ?? 0) * 10)}|${Math.round(((m?.whvp as number) ?? 0) * 10)}|${m?.pv ? 1 : 0}`;
  });
  useParamsTick((s) => s.tick);
  const ph = phase(), running = hvpgRunning(), other = useBlocker('ir'), isBusy = busy() || !!other;
  const side = sideOf({ ph, t: R.t, started: R.t0 != null, blocked: R.blocked, blockedNow: hvBlocked(latest.frame?.metrics), v: values(), hasFrame: !!latest.frame });
  // (a stent is in: no HVPG is read or written, the gradient across the stent is, against its target: hv-flag.ts PSG, F-17)
  const stented = useEngine((s) => s.stented), pvNow = useEngine((s) => s.pv), ivcNow = useEngine((s) => s.ivc);
  const psg = stented && pvNow != null && ivcNow != null ? Math.round((pvNow - ivcNow) * 10) / 10 : null;
  const ppg = ppgShown(), watch = watchButtons();
  const say = procSay() || '', ppgSegs = say ? [] : ppgCaptionSegs();
  const line = stented && (ph === 'idle' || ph === 'result') ? PSG.why : irLine(side, ph, say);
  const [left = [], right = []] = irFigures(side, !!stented, psg);
  return (
    <>
      <div className="ir-screen">
        <HandOver over={ppg}
          base={(at) => <Monitor boxRef={at} src={hvpgSource} h={h} deps={[ph, R.result, R.blocked, side.open]} />}
          top={(at) => <Monitor boxRef={at} src={ppgSource} h={h} deps={[R.ppg.take]} onClick={closePpg} />} />
      </div>
      <div className="ir-figs" data-worded={[...left, ...right].some((r) => r.word) ? '' : undefined}><Figs rows={left} /><Figs rows={right} /></div>
      <div className="ir-sets">
        <div className="ir-row" role="group" aria-label="Play a procedure on the anatomy">
          <span className="ir-rn">Watch on the figure</span>
          <span className="ir-tb">
            {watch.map((b) => (
              <Button key={b.kind} kind="text" className={b.off ? 'ir-watch ir-off' : 'ir-watch'} {...fadeAttrs(!b.hidden)} disabled={isBusy} aria-pressed={b.on}
                aria-label={`Play ${b.name} on the anatomy`} onClick={() => playProc(b.kind)} onPointerUp={(e) => touch(e, () => playProc(b.kind), isBusy)}>{b.name}</Button>
            ))}
            <Button kind="text" className="ir-watch" disabled={isBusy} aria-label="Play the PPG by interventional radiology on the anatomy"
              title="PPG by interventional radiology: the IVC pressure through the neck, then the portal vein pressure through the skin and the liver." onClick={startPpg} onPointerUp={(e) => touch(e, startPpg, isBusy)}>PPG by IR</Button>
          </span>
        </div>
      </div>
      <OwnerNote me="ir" />
      <p className="ir-line eq-line" aria-live="polite" {...fadeAttrs(!noteAside, 'y')}><span className="fade-in">{ppgSegs.length ? <Toned segs={ppgSegs} /> : line}</span></p>
      <ActionRow className="ir-foot">
        <Button kind="primary" disabled={isBusy} onClick={startHvpg} onPointerUp={(e) => touch(e, startHvpg, isBusy)}>{measureLabel(running, !!R.result)}</Button>
      </ActionRow>
    </>
  );
}

export function IrPane(p: PaneProps) {
  const view = useIr((s) => s.view), setView = useIr((s) => s.setView), openStent = useIr((s) => s.openStent);
  useParamsTick((s) => s.tick);
  const ids = stentsNow(), has = ids.length > 0, host = usePaneHost();
  const h = Math.max(190, Math.round(p.narrow ? Math.min(p.plot, 220) : p.plot));

  // a new patient starts with no measurement (the pane going away stops nothing: what plays goes on, the figure shows it, and the owner's claim says so: owner.ts)
  const presetId = useEngine((s) => s.presetId);
  useEffect(() => { resetAll(); }, [presetId]);
  // the case's Look closer on an HVPG card asks for the measurement: it runs once the pane is up (declared after the reset above, so a mount's reset does not stop it)
  const measureAsk = useIr((s) => s.measureAsk);
  useEffect(() => { if (useIr.getState().takeMeasure()) startHvpg(); }, [measureAsk]);
  // "Test TIPS in IR" on a stent card: this pane on the TIPS view, on that stent. The card closes with the tap, so the stent is the one the Tests card handed over (from-orders.ts), or, while the
  // card is still up (this pane's own handler runs before it closes, and a tap on the IR tab leaves it up), the selected one.
  useEffect(() => {
    const open = () => { const sel = useSelection.getState().sel, id = takeStent() ?? (sel?.type === 'edge' ? sel.id : null); if (id) openStent(id); };
    open();
    const off = registerFeature('ir', () => { useShell.getState().close(); useTests.getState().show('hvpg'); open(); });
    // (the Tests card's own handler is put back when this pane is left)
    return () => { off(); registerFeature('ir', () => { useShell.getState().close(); useTests.getState().show('hvpg'); }); };
  }, [openStent]);
  // a stent taken away with the TIPS view open sends it back to Measure
  useEffect(() => { if (!has && view === 'tips') setView('measure'); }, [has, view, setView]);

  // the host's box (the dock's .instrument-view), and in it the instrument's root: its head (the views as the one raised control), then the view; its look is ir.css alone, sized from the root's own
  // width (docs/approved/instruments-own-look.md, docs/approved/instrument-layout.md)
  return (
    <div className={host.view} data-pane="hvpg">
      <div className="ir-pane" data-view={view} data-side={p.side ? '' : undefined} data-fill={p.fill && !p.side ? '' : undefined}>
        <div className="ir-head" data-stent={has ? '1' : '0'}>
          <Seg label="IR view" value={view} className="ir-views"
            options={[{ value: 'measure', label: 'Measure' }, { value: 'tips', label: ids.includes('TIPS') || !ids.length ? 'TIPS' : ids[0]!, disabled: !has }]}
            onChange={(v) => { if (v === 'tips' && !has) { useShell.getState().say(NO_STENT_WHY); return; } setView(v); }} />
        </div>
        {/* (the two views cross by a fade, never swapped in one frame: surface/ViewSwap.tsx, review A8-04) */}
        <ViewSwap view={view} faceClass="ir-face">{view === 'tips' ? <TipsView h={h} room={p.room} /> : <Measure h={h} noteAside={!!p.noteAside} />}</ViewSwap>
      </div>
    </div>
  );
}
