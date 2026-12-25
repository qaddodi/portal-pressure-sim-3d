// "What to graph" (docs/approved/timeline-chart.md): the measures grouped by unit, each a row of its name in its colour, a small history line and the reading at the crosshair. A measure that is
// off is grey. The marks are three ticked rows, Medicines, Procedures and Disease changes, each showing or hiding its whole group with the names it holds under it
// (owner's pick B, 10 Dec; docs/approved/chart-mark-groups.md); the labs only a case can give are one sentence, with no control.
import { useId, useMemo, type CSSProperties } from 'react';
import { Chart, type ChartCtx } from '../charts/Chart.tsx';
import { pen, type Frame } from '../charts/scene.ts';
import { paletteOf } from '../charts/palette.ts';
import { toCss } from '../charts/colour.ts';
import { colourOf, inkOf } from './frame.ts';
import { GROUPS, MEASURES, CASE_ONLY, nameAt, sparkPieces, type Measure } from './measures.ts';
import { baseName, type Data } from './data.ts';
import { columnMeans, pointsIn, drawsLine, maxOf, runsOf, type Series } from './record.ts';
import { useBig } from './store.ts';
import { graphedCount, groupShown } from './mark-count.ts';
import { liveReading } from './view.ts';
import { chartRecord } from '../record/index.ts';
import { BT } from './words.ts';
import { Icon } from '../shell/icons.tsx';
import { useLookId } from '../charts/Chart.tsx';
import { Control } from '../surface/Button.tsx';

function Spark({ s, m, off, stent }: { s: Series; m: Measure; off: boolean; stent: number | null }) {
  const build = (c: ChartCtx): Frame => {
    const w = Math.max(40, Math.round(c.w)), h = 28, col = colourOf(c.pal, m.tok), peak = Math.max(1e-6, maxOf(s));
    const f0 = s.x[0]!, f1 = Math.max(f0 + 1e-6, s.x[s.x.length - 1]!), X = (d: number) => 1 + (d - f0) / (f1 - f0) * (w - 2), Y = (v: number) => h - 3 - v / peak * (h - 8);
    const p = pen(off ? c.pal.alpha(c.pal.tok('text-3'), 0.7) : col, 1.6, { cap: 'round', join: 'round' });
    // (a run with one reading has no history to draw: a one-point path would be a dot)
    const paths = sparkPieces(m.id, f0, f1, stent).flatMap(([a, b]) => runsOf(s).map((r) => columnMeans(pointsIn(r, a, b, X, Y)))).filter(drawsLine);
    return { w, h, label: `${m.name} over the run`, shapes: paths.map((pts) => ({ k: 'path' as const, pts, pen: p })) };
  };
  return <Chart tag="bigtime-spark" glide={false} label={`${m.name} over the run`} deps={[s, off, m.id, stent]} build={build} className="bt-spark" />;
}

/** `at` is no longer read here: the readings are the record's own now (liveReading), whatever the crosshair is on */
export function Chooser({ data }: { data: Data }) {
  const on = useBig((s) => s.on), hidden = useBig((s) => s.hidden), cleared = useBig((s) => s.cleared), shownMarks = useBig((s) => s.shown);
  const toggle = useBig.getState().toggle, setMany = useBig.getState().setMany, setMarks = useBig.getState().setMarks;
  const uid = useId(), look = useLookId(), pal = paletteOf(look);
  const css = (m: Measure) => toCss(inkOf(pal, m.tok));
  const groups = useMemo(() => markGroups({ meds: data.meds, lines: data.lines }), [data.meds, data.lines]);
  // (how many rows and groups the list holds, so the row height shares the room the card gives it: nothing scrolls, nothing is cut off at the foot)
  const shown = GROUPS.map((g) => MEASURES.filter((m) => m.group === g.id && data.series[m.id])).filter((ms) => ms.length), nRows = shown.reduce((a, ms) => a + ms.length, 0);
  // (the top row counts as a group head in the room the rows share)
  // (the marks card counts its head and each of its rows, a name over a line of names, as a group head's room)
  const sized = { '--bt-n': Math.max(1, nRows), '--bt-g': shown.length + (groups.length ? 1 + groups.length : 0) + 2 } as CSSProperties;
  // the whole list at once (owner, 2 Dec: "hide all so nothing to be graphed so I start fresh"): Clear all leaves the chart empty, lines and bars;
  // with nothing drawn the same place puts the usual set back
  const marks = groups.flatMap((g) => g.keys);
  // (a group is drawn while any of it is; the count is the rows the person sees ticked, a group one row however many medicines it holds)
  const markState = { hidden, cleared, shown: shownMarks };
  const nOn = graphedCount(shown.flat().map((m) => m.id), on, groups, markState);
  return (
    <div className="bt-choose" style={sized}>
      <div className="bt-clear">
        <span>{BT.graphed(nOn)}</span>
        <Control className="bt-all" onClick={() => { if (nOn) useBig.getState().clearAll(marks); else useBig.getState().usual(); }}>{nOn ? BT.clearAll : BT.usual}</Control>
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
                <Control className="bt-all" aria-label={`${g.name}: ${n === ms.length ? 'hide all' : 'graph all'}`}
                  onClick={() => setMany(ms.map((m) => m.id), n !== ms.length)}>{n === ms.length ? BT.none : BT.all}</Control>
                <span className="bt-unit">{g.unit}</span>
              </span>
            </header>
            {ms.map((m) => {
              // the reading now, the end of the line's own record (owner, 2 Dec: "the numbers on the right should be live"), never the crosshair's moment
              const v = liveReading(chartRecord, chartRecord.visits(), m.id, data.series[m.id], data.full[1], { hvpgTo: data.stentAt ?? data.stentDay }, data.now), off = !on[m.id];
              return (
                <Control key={m.id} type="button" className="bt-row" aria-pressed={!off} data-off={off || undefined} style={off ? undefined : { color: css(m) }} onClick={() => toggle(m.id)}>
                  <span className="bt-tick" aria-hidden="true"><Icon n="check" className="bt-tick-ic" /></span>
                  <span className="bt-name">{nameAt(m, data.full[1], data.stentAt ?? data.stentDay, false)}</span>
                  <Spark s={data.series[m.id]!} m={m} off={off} stent={data.stentAt ?? data.stentDay ?? null} />
                  <span className="bt-val">{v == null ? '—' : (m.row ?? m.words)(v)}</span>
                </Control>
              );
            })}
          </section>
        );
      })}
      {groups.length > 0 && (
        <section className="bt-grp bt-marks">
          <header><b>{BT.marksTitle}</b><span className="bt-meta"><span className="bt-unit">{BT.barsAndLines}</span></span></header>
          {groups.map((g) => {
            // (a group is drawn while any of it is: one tap hides it all, the next shows it all)
            const shownNow = groupShown(g, markState);
            return (
              // (the button's name says what a tap does; the names line under it is its description, so a screen reader hears the medicines too)
              <Control key={g.id} type="button" className="bt-row bt-mrow" aria-pressed={shownNow} data-off={!shownNow || undefined}
                aria-label={BT.markRow(g.name, shownNow)} aria-describedby={`${uid}-${g.id}`} onClick={() => setMarks(g.keys, !shownNow)}>
                <span className="bt-tick" aria-hidden="true"><Icon n="check" className="bt-tick-ic" /></span>
                <span className="bt-name">{g.name}</span>
                <span className="bt-mark" data-mark={g.mark} aria-hidden="true" />
                <span className="bt-mlist" id={`${uid}-${g.id}`}>{g.names.join(', ')}</span>
              </Control>
            );
          })}
        </section>
      )}
      <section className="bt-grp bt-case">
        <header><b>{BT.caseTitle}</b></header>
        <p className="bt-note">{BT.caseNote(CASE_ONLY)}</p>
      </section>
    </div>
  );
}

export interface MarkGroupRow { id: 'med' | 'proc' | 'disease'; name: string; mark: 'bar' | 'line'; keys: string[]; names: string[] }
/** What to graph's mark groups, in order, the empty ones left out: Medicines (bars, by key), Procedures and Disease changes (lines, by base name, the key the chart hides a line by) */
export function markGroups(data: Pick<Data, 'meds' | 'lines'>): MarkGroupRow[] {
  const names = (g: 'proc' | 'disease') => [...new Set(data.lines.filter((l) => l.kind === 'change' && (l.group ?? 'disease') === g).map((l) => baseName(l.label)))];
  const proc = names('proc'), disease = names('disease');
  const out: MarkGroupRow[] = [
    { id: 'med', name: BT.medsGroup, mark: 'bar', keys: data.meds.map((m) => m.key), names: data.meds.map((m) => m.name) },
    { id: 'proc', name: BT.procGroup, mark: 'line', keys: proc, names: proc },
    { id: 'disease', name: BT.diseaseGroup, mark: 'line', keys: disease, names: disease },
  ];
  return out.filter((g) => g.keys.length > 0);
}
