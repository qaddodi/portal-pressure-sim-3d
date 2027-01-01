import { useRef } from 'react';
import { UI } from '../strings.generated.ts';
import { useEngine } from '../../engine/index.ts';
import { useShell } from './store.ts';
import { Menu } from '../surface/Menu.tsx';
import { opener, OPENER_POPUP } from '../surface/kinds.ts';
import { I, SwapIcon } from './icons.tsx';
import { runFeature } from './features.ts';
import { jump, setSpeed, settle, togglePlay } from './transport.ts';
import { PLAY_TITLES, SETTLED } from './words.ts';
import { useCompare } from '../compare/store.ts';
import { useTimeline } from '../timeline/store.ts';
import { useUi } from '../ui-store.ts';
import { BT } from '../bigtime/words.ts';
import { restartPatient } from '../patients/index.ts';
import { CMP } from '../compare/words.ts';
import { ACTION_NAMES } from './action-names.ts';
import { Roll } from '../cards/Roll.tsx';
import { useSwitching } from '../patients/switching.ts';
import { roomFor, type Scale } from './lobule-strip.ts';
import * as cuts from '../../engine/hales/portal/pressure-cuts.js';
import { NOT_MEASURABLE, PSG, psgSev, psgWord } from '../../engine/hv-flag.ts';

import { clock, type TimerId } from '../../clock/frame.ts';
import { Row } from '../surface/Row.tsx';
// (press and hold Play for the speed menu: the gesture table's hold, surface/gesture.ts)
import { HOLD_MS } from '../surface/gesture.ts';
import { tenthGap } from '../text/line.ts';
import { holdArms } from './play-hold.ts';
import { Control } from '../surface/Button.tsx';
import { SrHeading } from '../a11y/headings.tsx';
const pb = UI.playbar;
const UNDO = ACTION_NAMES.undo;

function SpeedMenu() {
  const { speed, lapse } = useShell((s) => s.transport);
  const pick = (v: number, l: boolean) => { setSpeed(v, l); useShell.getState().close(); };
  // (one pick across both groups: the speed in force is told by weight and a check, surface/Row.tsx; it had no mark at all before, 2 Dec audit)
  return (
    <div role="radiogroup" aria-label={pb.menu[0]}>
      <div className="sh-title">{pb.menu[0]}</div>
      {pb.speeds.map((v) => <Row key={v} name={`${v}×`} end={{ kind: 'check', on: !lapse && speed === v }} onClick={() => pick(v, false)} />)}
      <div className="sh-title">{pb.menu[1]}</div>
      {pb.lapses.map((l) => <Row key={l.short} name={l.long} end={{ kind: 'check', on: lapse === l.days }} onClick={() => pick(l.days, true)} />)}
    </div>
  );
}

function JumpMenu({ compare }: { compare: boolean }) {
  const done = () => useShell.getState().close();
  const comparing = useCompare((c) => !!c.snap);
  return (
    <>
      <div className="sh-title">{pb.menu[3]}</div>
      {pb.jumps.map((j) => <Row key={j.short} name={`Jump ${j.long} ahead`} onClick={() => { done(); jump(j.days); }} />)}
      <Row name={pb.menu[4]} onClick={() => { done(); jump('event'); }} />
      <Row name={pb.menu[5]} onClick={() => { done(); settle(); useShell.getState().say(SETTLED); }} />
      {compare && <Row name={comparing ? CMP.stop : pb.menu[6]} onClick={() => { done(); runFeature('compare', pb.menu[6]); }} />}
    </>
  );
}

const SCALE_MAX = 25;   // (scale [0, 25] for both)
const MMHG: Scale = { lo: 0, hi: SCALE_MAX };
const posIn = (sc: Scale, v: number) => Math.min(1, Math.max(0, (v - sc.lo) / (sc.hi - sc.lo)));

/** One headline reading, as the tile-el.js builds it: .metric.primary.inert > .k, .v (.val, .unit), .rb (.rb-fill, .rb-tick), .s (.status). */
function Tile({ id, k, value, from, sev, word, ticks, scale = MMHG, unit = 'mmHg', unitWords = '', fixed = 1, whole = 2, unitRoom }: { id: string; k: string; value: number | null; from: number; sev: string; word: string; ticks: number[]; scale?: Scale; unit?: string; unitWords?: string; fixed?: number; whole?: number; unitRoom?: string }) {
  const shown = value == null ? null : value.toFixed(fixed);
  const switching = useSwitching((s) => s.on);   // (a new patient: the number rolls to the new one; live ticks stay plain)
  const pos = (v: number) => posIn(scale, v);
  return (
    <div className={`metric inert primary${value == null ? ' hidden-val' : ''}`} data-id={id} data-sev={value == null ? 'none' : sev} role="group"
      aria-label={value == null ? k : `${k}: ${shown} ${unit}${unitWords}, ${word}`} title={k}>
      <span className="k">{k}</span>
      <span className="v"><span className="val" style={{ ['--vr' as string]: roomFor(fixed, whole) }}>{switching && shown != null ? <Roll text={shown} /> : (shown ?? '—')}</span><span className={unit === '%' ? 'unit pct' : 'unit'}>{unit}{unitWords ? <span className="u-x" data-room={unitRoom}><span>{unitWords}</span></span> : null}</span><span className="tr" aria-hidden="true" /></span>
      <span className="rb" aria-hidden="true"><i className="rb-fill" style={{ ['--fl' as string]: pos(from), ['--fw' as string]: value == null ? 0 : pos(value) - pos(from) }} />{ticks.map((t) => <i key={t} className="rb-tick" style={{ left: `${pos(t) * 100}%` }} />)}</span>
      <span className="s"><span className="status">{word}</span><span className="cmp" /></span>
    </div>
  );
}

/** The timeline chart's button on a phone held upright (owner picked option 1 of timeline-bar-mocks-24nov, 24 Nov): the plain word with its icon, at the foot of the readout row where the second reading was. */
function ChartWord() {
  const charting = useShell((s) => s.sheet === 'timeline');
  return <Control className="rd-chart" aria-pressed={charting} aria-haspopup={OPENER_POPUP} aria-label={BT.title}
    title={PLAY_TITLES.chart} onClick={() => runFeature('chart', BT.title)}><I n="chart" className="mi-ic" /><span>Chart</span></Control>;
}

/** The dock's readout strip: HVPG and PPG, in every view. Mohammad, 5 Dec 2026: the Lobule and Sinusoid views keep HVPG and PPG too (no % sinusoidal / % portal tiles). */
export function Readouts() {
  const upright = useUi((s) => s.device) === 'phone-portrait';
  const hvpg = useEngine((s) => s.hvpg), pv = useEngine((s) => s.pv), ivc = useEngine((s) => s.ivc), nm = useEngine((s) => s.hvBlocked), stented = useEngine((s) => s.stented);
  const pos = (v: number) => posIn(MMHG, v);
  // (the gradient as the screen shows it, the difference of the two readings at a tenth each: the model's own PPG and the Chart's header say the same; text/line.ts tenthGap)
  const ppg = pv != null && ivc != null ? tenthGap(pv, ivc) : null;
  return (
    <section className="readouts" id="strip" aria-label="Clinical readouts">
      <SrHeading level={2}>Clinical readouts</SrHeading>
      <div className="ro-row">
        <div className="ro-group" data-group="pressure" role="group" aria-label="Pressure">
          <span className="ro-cap" aria-hidden="true">Pressure</span>
          <div className="ro-tiles">
            {stented ? <Tile id="ppg" k={PSG.short} value={ppg} from={ivc != null ? pos(ivc) * SCALE_MAX : 0} sev={ppg == null ? 'ok' : psgSev(ppg)} word={ppg == null ? '' : psgWord(ppg)} ticks={[PSG.target]} /> : <Tile id="hvpg" k="HVPG" value={nm ? null : hvpg} from={0} sev={hvpg == null ? 'ok' : (cuts.hvpgSev(hvpg) as string)} word={nm ? NOT_MEASURABLE : hvpg == null ? '' : (cuts.hvpgWord(hvpg) as string)} ticks={[cuts.HVPG_CUTS.amber, cuts.HVPG_CUTS.red]} />}
            {upright ? <ChartWord /> : stented ? null : <Tile id="ppg" k="PPG" value={ppg} from={ivc != null ? pos(ivc) * SCALE_MAX : 0} sev={ppg == null ? 'ok' : (cuts.ppgSev(ppg) as string)} word={ppg == null ? '' : (cuts.ppgWord(ppg) as string)} ticks={[cuts.PPG_CUTS.amber, cuts.PPG_CUTS.red]} />}
          </div>
        </div>
      </div>
    </section>
  );
}

/** The timeline row of the dock, as the timeline.js builds it: .tl-left > .tl-split (.tl-speed, .ib.play) and .tl-restart, .tl-time, .tl-jumps > .tl-ff, .tl-pin. */
export function Timeline({ phone }: { phone: boolean }) {
  const { running, speed, lapse, time } = useShell((s) => s.transport);
  const hold = useRef<{ t: TimerId | undefined; held: boolean }>({ t: undefined, held: false });
  const comparing = useCompare((c) => !!c.snap), canUndo = useTimeline((t) => t.canUndo);
  const sheet = useShell((s) => s.sheet);
  const charting = sheet === 'timeline';
  // (an upright phone's row has no room for both Undo and jump ahead: there the day itself opens the jump menu)
  const upright = useUi((s) => s.device) === 'phone-portrait';
  const lap = pb.lapses.find((l) => l.days === lapse);
  const speedText = lapse ? (lap ? lap.short : `${lapse} d/s`) : `${speed}×`;
  return (
    <div className="timeline" id="timeline" role="group" aria-label="Timeline">
      <div className="tl-left">
        <div className="tl-split">
          <Control className={`tl-speed${lapse ? ' lapse' : ''}`} {...opener('speed', sheet === 'speed')} title={PLAY_TITLES.speed}
            aria-label={`${pb.controls[2]}, ${speedText}`} onClick={() => useShell.getState().toggle('speed')}>{speedText}</Control>
          <Menu id="speed" side="above" align="start" width="s" label={PLAY_TITLES.speed} title={pb.controls[2]}>
            <SpeedMenu />
          </Menu>
          <Control className={`ib play${lapse && !running ? ' lapse' : ''}`} aria-label={running ? 'Pause' : 'Play'} title={PLAY_TITLES.playPause}
            onPointerDown={(e) => { hold.current.held = false; clock.cancel(hold.current.t); if (!holdArms(e)) return; hold.current.t = clock.after(() => { hold.current.held = true; useShell.getState().open('speed'); }, HOLD_MS); }}
            onPointerUp={() => clock.cancel(hold.current.t)} onPointerLeave={() => clock.cancel(hold.current.t)} onPointerCancel={() => clock.cancel(hold.current.t)} onContextMenu={(e) => e.preventDefault()}
            onClick={() => { if (hold.current.held) { hold.current.held = false; return; } togglePlay(); }}>
            <SwapIcon n={running ? 'pause' : lapse ? 'playlapse' : 'play'} of={['play', 'pause', 'playlapse']} />
          </Control>
        </div>
        <Control className="ib tl-restart" aria-label={pb.controls[1]} title={PLAY_TITLES.restart} onClick={() => { void restartPatient(); }}><I n="restart" /></Control>
      </div>
      {upright
        ? <Control className="tl-when" {...opener('jump', sheet === 'jump')} aria-label={`${pb.controls[4]}, ${time}`} title={PLAY_TITLES.ffwd}
          onClick={() => useShell.getState().toggle('jump')}><span className="tl-time"><span className="tl-t-short">{time}</span></span></Control>
        : <span className="tl-time" aria-live="off"><span className="tl-t-long">{time}</span><span className="tl-t-short" aria-hidden="true">{time}</span></span>}
      <Control className="ib tl-undo" aria-label={UNDO.long} title={UNDO.long} disabled={!canUndo} onClick={() => runFeature('undo', UNDO.long)}><I n="undo" /></Control>
      <div className="tl-jumps">
        <Control className="ib tl-ff" data-upright={upright ? '' : undefined} {...opener('jump', sheet === 'jump')} aria-label={pb.controls[4]} title={PLAY_TITLES.ffwd}
          onClick={() => useShell.getState().toggle('jump')}><I n="jump" /></Control>
        <Menu id="jump" side="above" align="end" width="s" label={pb.controls[4]} title={pb.controls[4]}>
          <JumpMenu compare={phone} />
        </Menu>
      </div>
      <Control className="tl-pin tl-chart" aria-pressed={charting} aria-haspopup={OPENER_POPUP} aria-label={BT.title}
        title={PLAY_TITLES.chart} onClick={() => runFeature('chart', BT.title)}><I n="chart" className="mi-ic" /><span>Chart</span></Control>
      <Control className="tl-pin" aria-pressed={comparing} aria-label={comparing ? CMP.stop : pb.controls[5]} title={comparing ? PLAY_TITLES.stopCompare : PLAY_TITLES.compare}
        onClick={() => runFeature('compare', pb.controls[5])}><I n="compare" className="mi-ic" /><span>{comparing ? 'Stop' : 'Compare'}</span></Control>
    </div>
  );
}
