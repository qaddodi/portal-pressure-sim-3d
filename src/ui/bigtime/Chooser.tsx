// "What to graph" (docs/approved/timeline-chart.md): the measures grouped by unit, each a row of its name in its colour, a small history line and the reading at the crosshair. A measure that is
// off is grey. Medicines and procedures are words in the same list; the labs only a case can give are grey words with their reason.
import { useMemo, type CSSProperties } from 'react';
import { Chart, type ChartCtx } from '../charts/Chart.tsx';
import { pen, type Frame } from '../charts/scene.ts';
import { paletteOf } from '../charts/palette.ts';
import { toCss } from '../charts/colour.ts';
import { colourOf, inkOf } from './frame.ts';
import { GROUPS, MEASURES, CASE_ONLY, nameAt, sparkPieces, type Measure } from './measures.ts';
import { baseName, type Data } from './data.ts';
import { columnMeans, pointsIn, drawsLine, maxOf, type Series } from './record.ts';
import { useBig } from './store.ts';
import { liveReading } from './view.ts';
import { chartRecord } from '../record/index.ts';
import { BT } from './words.ts';
import { Icon } from '../shell/icons.tsx';
import { useLookId } from '../charts/Chart.tsx';

function Spark({ s, m, off, stent }: { s: Series; m: Measure; off: boolean; stent: number | null }) {
  const build = (c: ChartCtx): Frame => {
    const w = Math.max(40, Math.round(c.w)), h = 28, col = colourOf(c.pal, m.tok), peak = Math.max(1e-6, maxOf(s));
    const f0 = s.x[0]!, f1 = Math.max(f0 + 1e-6, s.x[s.x.length - 1]!), X = (d: number) => 1 + (d - f0) / (f1 - f0) * (w - 2), Y = (v: number) => h - 3 - v / peak * (h - 8);
    const p = pen(off ? c.pal.alpha(c.pal.tok('text-3'), 0.7) : col, 1.6, { cap: 'round', join: 'round' });
    // (a run with one reading has no history to draw: a one-point path would be a dot)
    const paths = sparkPieces(m.id, f0, f1, stent).map(([a, b]) => columnMeans(pointsIn(s, a, b, X, Y))).filter(drawsLine);
    return { w, h, label: `${m.name} over the run`, shapes: paths.map((pts) => ({ k: 'path' as const, pts, pen: p })) };
  };
  return <Chart tag="bigtime-spark" glide={false} label={`${m.name} over the run`} deps={[s, off, m.id, stent]} build={build} className="bt-spark" />;
}

/** `at` is no longer read here: the readings are the record's own now (liveReading), whatever the crosshair is on */
export function Chooser({ data }: { data: Data }) {
  const on = useBig((s) => s.on), hidden = useBig((s) => s.hidden), toggle = useBig.getState().toggle, setMany = useBig.getState().setMany, mark = useBig.getState().toggleMark;
  const look = useLookId(), pal = paletteOf(look);
  const css = (m: Measure) => toCss(inkOf(pal, m.tok));
  const meds = data.meds, procs = useMemo(() => [...new Set(data.lines.filter((l) => l.kind === 'change').map((l) => baseName(l.label)))], [data.lines]);
  // (how many rows and groups the list holds, so the row height shares the room the card gives it: nothing scrolls, nothing is cut off at the foot)
  const shown = GROUPS.map((g) => MEASURES.filter((m) => m.group === g.id && data.series[m.id])).filter((ms) => ms.length), nRows = shown.reduce((a, ms) => a + ms.length, 0);
  // (the top row counts as a group head in the room the rows share)
  const sized = { '--bt-n': Math.max(1, nRows), '--bt-g': shown.length + (meds.length || procs.length ? 1 : 0) + 2 } as CSSProperties;
  // the whole list at once (owner, 2 Dec: "hide all so nothing to be graphed so I start fresh"): Clear all leaves the chart empty, lines and bars;
  // with nothing drawn the same place puts the usual set back
  const marks = [...meds.map((m) => m.key), ...procs];
  const nOn = shown.flat().filter((m) => on[m.id]).length + marks.filter((k) => !hidden.has(k)).length;
  return (
    <div className="bt-choose" style={sized}>
      <div className="bt-clear">
        <span>{BT.graphed(nOn)}</span>
        <button type="button" className="bt-all" onClick={() => { if (nOn) useBig.getState().clearAll(marks); else useBig.getState().usual(); }}>{nOn ? BT.clearAll : BT.usual}</button>
      </div>
      {GROUPS.map((g) => {
        const ms = MEASURES.filter((m) => m.group === g.id && data.series[m.id]);
        if (!ms.length) return null;
        const n = ms.filter((m) => on[m.id]).length;
        return (
          <section key={g.id} className="bt-grp">
            <header>
              <b>{g.name}</b>
              <span className="bt-meta">
                {/* the group's own control is a word, never a circle (owner, 2 Dec, option B): "All" draws the whole group, "None" clears it when all of it is drawn; only a row has a tick */}
                <button type="button" className="bt-all" aria-label={`${g.name}: ${n === ms.length ? 'hide all' : 'graph all'}`} onClick={() => setMany(ms.map((m) => m.id), n !== ms.length)}>{n === ms.length ? BT.none : BT.all}</button>
                <span className="bt-unit">{g.unit}</span>
              </span>
            </header>
            {ms.map((m) => {
              // the reading now, the end of the line's own record (owner, 2 Dec: "the numbers on the right should be live"), never the crosshair's moment
              const v = liveReading(chartRecord, chartRecord.visits(), m.id, data.series[m.id], data.full[1], { hvpgTo: data.stentAt ?? data.stentDay }, data.now), off = !on[m.id];
              return (
                <button key={m.id} type="button" className="bt-row" aria-pressed={!off} data-off={off || undefined} style={off ? undefined : { color: css(m) }} onClick={() => toggle(m.id)}>
                  <span className="bt-tick" aria-hidden="true"><Icon n="check" className="bt-tick-ic" /></span>
                  <span className="bt-name">{nameAt(m, data.full[1], data.stentAt ?? data.stentDay, false)}</span>
                  <Spark s={data.series[m.id]!} m={m} off={off} stent={data.stentAt ?? data.stentDay ?? null} />
                  <span className="bt-val">{v == null ? '—' : (m.row ?? m.words)(v)}</span>
                </button>
              );
            })}
          </section>
        );
      })}
      {(meds.length > 0 || procs.length > 0) && (
        <section className="bt-grp">
          <header><b>{BT.medsTitle}</b><span className="bt-meta"><span className="bt-unit">{BT.barsOnChart}</span></span></header>
          <p className="bt-words bt-marks">
            {meds.map((m) => <button key={m.key} type="button" data-kind="med" data-off={hidden.has(m.key) || undefined} aria-pressed={!hidden.has(m.key)} onClick={() => mark(m.key)}>{m.name}</button>)}
            {procs.map((p) => <button key={p} type="button" data-kind="proc" data-off={hidden.has(p) || undefined} aria-pressed={!hidden.has(p)} onClick={() => mark(p)}>{p}</button>)}
          </p>
        </section>
      )}
      <section className="bt-grp bt-case">
        <header><b>{BT.caseTitle}</b></header>
        <p className="bt-note">{BT.caseNote}</p>
        <p className="bt-words bt-inert">{CASE_ONLY.map((w) => <span key={w}>{w}</span>)}</p>
      </section>
    </div>
  );
}
