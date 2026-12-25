// The Chart's header (WS3b): the title and the window in words, the five presets in the recessed segmented control (no pills), "Now" at the right, and under them the reading (the HVPG, or the
// PSG once a stent is in) with how it changed over the window. Undo and Redo (and on a phone the X) are the head's tools at its right (docs/approved/buttons.md). A phone puts the
// presets on a row of their own under the title, and so does a main column too narrow for one row (chart-head.css, a container query on the head).
import { useMemo, type ReactNode } from 'react';
import { latest, useEngine } from '../../engine/index.ts';
import { chartRecord } from '../record/index.ts';
import { metricsOf } from '../tests/frame.ts';
import { hiddenOf, useHidden, useMeasured } from '../tests/hidden.ts';
import { heroOf, hvpgOver, psgAt, paramsAt, readAt, NOT_SHOWN, type Hero } from './hero.ts';
import { Seg } from '../surface/Seg.tsx';
import { timeline } from '../timeline/index.ts';
import { useTimeline } from '../timeline/store.ts';
import { talkOn } from '../../state/deck.ts';
import { meanChoice } from './lod.ts';
import { SEC, presetRow, type Preset, type Win } from './presets.ts';
import { useBig } from './store.ts';
import { useLayout } from '../layout/layout-class.ts';
import { BT } from './words.ts';
import { viewVisit, viewWord } from './view.ts';
import { I } from '../shell/icons.tsx';
import { Fade } from '../fade.tsx';
import { HIST } from '../history/words.ts';
import { Control } from '../surface/Button.tsx';
import './chart-head.css';

/** The reading and its change over `win`. It reads the model's number as it is now while the window ends at now; on the past it reads the record at the window's right edge. */
export function useHero(win: Win, atNow: boolean): Hero {
  const hid = useHidden(), measured = useMeasured((s) => s.lastHVPG?.hvpg ?? null);
  // (the model's numbers to a tenth: a re-render only when a word could change)
  const live = useEngine((s) => {
    void s.frames;
    const m = metricsOf(latest.frame);
    return m ? `${Math.round(m.hvpg * 10)}|${m.ppg == null ? '' : Math.round(m.ppg * 10)}|${m.bleeding ? 1 : ''}` : '';
  });
  const q = Math.max(SEC / 2, (win[1] - win[0]) / 400), ver = chartRecord.version;
  const k0 = Math.round(win[0] / q), k1 = Math.round(win[1] / q);
  const hist = useTimeline((s) => s.rev);
  return useMemo(() => {
    const [h, p, b] = live.split('|'), hv = h ? +h / 10 : NaN, ppg = p ? +p / 10 : null, bleeding = !!b;
    const w: Win = [k0 * q, k1 * q], over = hvpgOver(chartRecord, w, atNow);
    if (atNow) return heroOf(hv, hid, measured, ppg, over.change, bleeding);
    // (a window in the past reads that moment, every branch: whether a stent was in then (the patient's settings at the window's edge, the one hidden rule), and the PSG then,
    //  from the record; it read the stent and the PSG of now: bug hunt S-7)
    const then = paramsAt(timeline.entries(), w[1]);
    // (and whether its HVPG could be taken then: the engine's verdict on that moment's record, else the one it gives now)
    const readThen = readAt(timeline.entries(), w[1]) ?? (hid?.has('hvBlocked') ? { hvpgValid: false } : null);
    const hidThen = then == null ? hid : hiddenOf({ presenting: talkOn(), measured: useMeasured.getState().hvpgMeasured, params: then, read: readThen });
    return heroOf(over.at != null ? over.at : hv, hidThen, measured, psgAt(chartRecord, w), over.change);
  }, [live, hid, measured, atNow, k0, k1, q, ver, hist]);
}

export interface HeadProps {
  /** the run the Chart shows (use-data fullOf): the preset row offers the scales it holds */
  full: Win;
  win: Win;
  /** the preset the window is, or null when a hand made it */
  preset: Preset | null;
  /** the window ends at the live edge (or is the whole stay) */
  atNow: boolean;
  /** a phone: the presets take a row of their own and the reading carries Live */
  compact: boolean;
  onPreset(p: Preset): void;
  onNow(): void;
  /** the head's tools at the title row's right: Undo and Redo, and the X on a phone */
  tools?: ReactNode;
  /** a phone's Story or What to graph page (S1 option A): the title row alone; the scales and the reading ease shut, as they read the chart that is not shown */
  bare?: boolean;
  /** no line chosen: the scales and the reading ease shut, as there is nothing to scale or read (pick 6:1) */
  none?: boolean;
  /** a desktop card whose side column is folded away (B2, 11 Dec): the Story's empty sentence is said in the reading row and eases out as the column opens; left out (a phone), no such line */
  quiet?: boolean;
}

export function ChartHead({ full, win, preset, atNow, compact, onPreset, onNow, tools, bare = false, none = false, quiet }: HeadProps) {
  const side = useLayout() === 'phone-side';
  const hero = useHero(win, atNow), mean = useBig((s) => s.mean), set = useBig.getState().set;
  const running = useEngine((s) => { void s.frames; return !!latest.frame?.running; });
  const whole = useBig((s) => s.win == null);
  // (the run the Chart shows, never the bedside record alone: 3 Dec audit #5)
  const row = presetRow(full[1] - full[0], whole ? null : win, preset);
  // the scales as words, the chosen one heavier; and one plain word for where the window stands:
  // Live while it runs with the model, Now when the model stands still, "Back to now" (an action) from the past
  const words = (
    <div className="ch-words" role="group" aria-label={BT.presets}>
      {row.map((r) => (
        <Control key={r.key} type="button" data-preset={r.preset ?? undefined} aria-pressed={r.on} onClick={() => { if (r.preset) onPreset(r.preset); }}><span data-t={r.word}>{r.word}</span></Control>
      ))}
    </div>
  );
  const state = atNow
    ? (chartRecord.head() != null ? <span className="ch-state" data-live={running || undefined}>{running ? BT.live : BT.now}</span> : null)
    : <Control className="ch-state ch-back" onClick={onNow}>{BT.backToNow}<I n="chev-right" /></Control>;
  return (
    <header className="ch-head" data-compact={compact || undefined} data-none={none || undefined}>
      <div className="ch-top">
        <h2>{BT.title}</h2>
        {/* one clock per view: a window inside a visit says so ("Day 0 · at the bedside"); any other is its days */}
        {/* (a phone held sideways leaves the window's words out, so the title, the scales and the tools keep one row: S2, docs/approved/chart-home.md) */}
        {!side && <span className="ch-win">{viewVisit(win, chartRecord.visits()) ? viewWord(win, chartRecord.visits()) : BT.range(win[0], win[1])}</span>}
        {!compact && <div className="ch-controls" inert={none}>{words}{state}</div>}
        <span className="ch-tools">{tools}</span>
      </div>
      <div className="ch-more" data-shut={bare || none || undefined} inert={bare || none}><div>
      {compact && words}
      <div className="ch-hero" data-sev={hero.sev}>
        <span className="ch-k">{hero.k}</span>
        {/* (no unit after the dash: "HVPG — Not measurable", the unit fading out and back, its room kept so nothing moves; I-09 4 Dec) */}
        <b className="ch-num">{hero.num}</b><small data-off={hero.num === NOT_SHOWN || undefined} aria-hidden={hero.num === NOT_SHOWN || undefined}>mmHg</small>
        <span className="ch-word">{hero.word}</span>
        <span className="ch-delta" data-dir={hero.dir}>{hero.delta}</span>
        {compact && state}
        {quiet !== undefined && <Fade on={quiet} as="span" className="ch-nothing"><b>{HIST.nothing}</b>{HIST.nothingHint}</Fade>}
        {/* the lines as the beats they are, or their mean: a choice only for a window of 2 min or less (lod.ts meanChoice) */}
        {meanChoice(win[1] - win[0]) && (
          // (the one raised control, Seg: HUMANIZED s3, I-10 4 Dec; it was a control of its own with a raw corner)
          <Seg className="ch-beats" label={BT.beatsOrMean} value={mean ? 'mean' : 'beats'} onChange={(v) => set({ mean: v === 'mean' })}
            options={[{ value: 'beats', label: BT.beats }, { value: 'mean', label: BT.meanWord }]} />
        )}
      </div>
      </div></div>
    </header>
  );
}
