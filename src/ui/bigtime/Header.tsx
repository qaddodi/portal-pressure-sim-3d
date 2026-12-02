// The Chart's header (WS3b): the title and the window in words, the five presets in the recessed segmented control (no pills), "Now" at the right, and under them the reading (the HVPG, or the
// PSG once a stent is in) with how it changed over the window. A phone puts the presets on a row of their own under the title, with Done beside it.
import { useMemo, type ReactNode } from 'react';
import { latest, useEngine } from '../../engine/index.ts';
import { chartRecord } from '../record/index.ts';
import { metricsOf } from '../tests/frame.ts';
import { useHidden, useMeasured } from '../tests/hidden.ts';
import { heroOf, hvpgOver, type Hero } from './hero.ts';
import { meanChoice } from './lod.ts';
import { PRESETS, SEC, type Preset, type Win } from './presets.ts';
import { useBig } from './store.ts';
import { BT } from './words.ts';
import './chart-head.css';

/** The reading and its change over `win`. It reads the model's number as it is now while the window ends at now; on the past it reads the record at the window's right edge. */
export function useHero(win: Win, atNow: boolean): Hero {
  const hid = useHidden(), measured = useMeasured((s) => s.lastHVPG?.hvpg ?? null);
  // (the model's numbers to a tenth: a re-render only when a word could change)
  const live = useEngine((s) => { void s.frames; const m = metricsOf(latest.frame); return m ? `${Math.round(m.hvpg * 10)}|${m.ppg == null ? '' : Math.round(m.ppg * 10)}` : ''; });
  const q = Math.max(SEC / 2, (win[1] - win[0]) / 400), ver = chartRecord.version;
  const k0 = Math.round(win[0] / q), k1 = Math.round(win[1] / q);
  return useMemo(() => {
    const [h, p] = live.split('|'), hv = h ? +h / 10 : NaN, ppg = p ? +p / 10 : null;
    const over = hvpgOver(chartRecord, [k0 * q, k1 * q], atNow);
    return heroOf(!atNow && over.at != null ? over.at : hv, hid, measured, ppg, over.change);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, hid, measured, atNow, k0, k1, q, ver]);
}

export interface HeadProps {
  win: Win;
  /** the preset the window is, or null when a hand made it */
  preset: Preset | null;
  /** the window ends at the live edge (or is the whole stay) */
  atNow: boolean;
  /** a phone: the presets take a row of their own and Done sits beside the title */
  compact: boolean;
  onPreset(p: Preset): void;
  onNow(): void;
  /** Done (or Back to ...), shown on the title row of a phone */
  done?: ReactNode;
}

export function ChartHead({ win, preset, atNow, compact, onPreset, onNow, done }: HeadProps) {
  const hero = useHero(win, atNow), mean = useBig((s) => s.mean), set = useBig.getState().set;
  const controls = (
    <div className="ch-controls">
      <div className="ch-seg" role="group" aria-label={BT.presets}>
        {PRESETS.map((p) => <button key={p.id} type="button" data-preset={p.id} aria-pressed={preset === p.id} onClick={() => onPreset(p.id)}>{p.word}</button>)}
      </div>
      <button type="button" className="ch-now" data-idle={atNow || undefined} aria-label={BT.now} onClick={onNow}>{BT.now}<i className="ic ic-chev-right" aria-hidden="true" /></button>
    </div>
  );
  return (
    <header className="ch-head" data-compact={compact || undefined}>
      <div className="ch-top">
        <h2>{BT.title}</h2>
        <span className="ch-win">{BT.range(win[0], win[1])}</span>
        {compact ? <span className="ch-done">{done}</span> : controls}
      </div>
      {compact && controls}
      <p className="ch-hero" data-sev={hero.sev}>
        <span className="ch-k">{hero.k}</span>
        <b className="ch-num">{hero.num}</b><small>mmHg</small>
        <span className="ch-word">{hero.word}</span>
        <span className="ch-delta" data-dir={hero.dir}>{hero.delta}</span>
        {/* the lines as the beats they are, or their mean: a choice only for a window of 2 min or less (lod.ts meanChoice) */}
        {meanChoice(win[1] - win[0]) && (
          <span className="ch-seg ch-beats" role="group" aria-label={BT.beatsOrMean}>
            <button type="button" aria-pressed={!mean} onClick={() => set({ mean: false })}>{BT.beats}</button>
            <button type="button" aria-pressed={mean} onClick={() => set({ mean: true })}>{BT.meanWord}</button>
          </span>
        )}
      </p>
    </header>
  );
}
