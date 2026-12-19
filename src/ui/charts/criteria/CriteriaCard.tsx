import { Fragment, useMemo } from 'react';
import { Chart } from '../Chart.tsx';
import { criteriaCaseHead, criteriaGauge, criteriaMet, criteriaReading, criteriaRows, cutParts, noteMark, keyLine, verdictParts, type Row } from './rows.ts';
import { ZONES, zonesFrame } from './zones.ts';
import type { Fingerprint } from '../fmt.ts';
import { ctxLine, ctxOfFp } from '../stiff/context.ts';
import { fadeAttrs, useLast } from '../../fade.tsx';
import { Icon } from '../../shell/icons.tsx';
import '../charts.css';

interface CriteriaTool {
  rows?: unknown; title?: string; lead?: string; rule?: string; ticks?: boolean; ordered?: boolean; against?: boolean; verdict?: string; key?: unknown[]; zones?: keyof typeof ZONES | string;
  // (false: the zones are the rule only, no dot for the model's patient: a rules slide with no case of its own, whose healthy patient stood in the corner unnamed)
  patient?: boolean;
  // (a card cut at a row onto several slides, screen-cuts.ts `tools`: the rows from, to; the lead and the rule stand on the first part, the verdict on the last)
  span?: [number, number];
}

const bold = (parts: string[]) => parts.map((t, i) => (i % 2 ? <b key={i}>{t}</b> : <Fragment key={i}>{t}</Fragment>)).filter((x) => x.key !== null);

function Cut({ r }: { r: Row }) {
  const c = cutParts(r.cut);
  if (!c) return <span className="pzc-c" aria-hidden="true" />;
  // (hidden from a screen reader when the row's words say the same; a second condition is only here, so it is read)
  return <span className="pzc-c" {...(r.and ? {} : { 'aria-hidden': true })}>{c.sign ? <span className="pzc-s">{c.sign}</span> : null}{c.num}{c.unit ? <span className="pzc-u">{c.unit}</span> : null}{r.and ? <span className="pzc-and">+ {r.and}</span> : null}</span>;
}

function End({ r, ticks, fp, against }: { r: Row; ticks: boolean; fp: Fingerprint | null | undefined; against: boolean }) {
  if (r.key) {
    const t = criteriaReading(r, fp);
    const yes = <i className="y">{r.says ? `${r.says} met` : 'meets it'}<b className="pzc-tick"><Icon n="check" className="pzc-tick-ic" /></b></i>;
    const no = <i className="n">{r.says ? `${r.says} not met` : 'not met'}</i>;
    return <span className="pzc-end"><span className="pzc-v">{t}</span>{ticks ? <span className="pzc-m" aria-hidden="true">{yes}{no}</span> : null}</span>;
  }
  if (!r.note) return <span className="pzc-end" />;
  const mark = noteMark(r, against), tick = mark?.text.endsWith(' ✓');
  // (the words in ink, the tick alone in green: owner's pick 2B, 10 Dec)
  const ic = <b className="pzc-tick"><Icon n="check" className="pzc-tick-ic" /></b>;
  const sub = mark ? <span className="pzc-m"><i className={mark.cls}>{tick ? mark.text.slice(0, -2) : mark.text}{tick ? ic : null}</i></span> : null;
  return <span className="pzc-end pzc-note"><span className="pzc-v">{r.note}</span>{sub}</span>;
}

/** A live row's gauge, on the tile bar's own marks (TilesCard Tile: .pzt-bar > .pzb-track, its band, its tick and its dot): the reading's scale, the side that does not meet the row
 *  shaded, the row's cut-off as a line across the track, and the patient's dot, which eases along the track as a slider or a compare button moves the reading (.pzc-g in the stylesheet).
 *  Hidden from a screen reader: the row's label already reads the number and whether it is met. */
function Gauge({ r, fp }: { r: Row; fp: Fingerprint | null | undefined }) {
  const g = criteriaGauge(r, fp);
  if (!g) return null;
  const state = g.met == null ? 'none' : g.met ? 'yes' : 'no';
  return (
    <span className="pzt-bar pzc-g" data-met={state} aria-hidden="true">
      <span className="pzb-track">
        <span className="pzb-zs"><i className="pzb-z" style={{ left: `${g.fail.left}%`, width: `${g.fail.width}%` }} /></span>
        <i className="pzb-t" style={{ left: `${g.cut}%` }} />
        <i className="pzb-now" {...fadeAttrs(g.now != null)} style={{ translate: `clamp(6px, ${g.now ?? g.cut}%, calc(100% - 6px)) 0` }} />
      </span>
    </span>
  );
}

/** The criteria card: a guideline's rule list (up to four rows, live rows read from the model) or its zones graph, a lead, the rule's source and a verdict. */
export function CriteriaCard({ tool, fp }: { tool: CriteriaTool; fp?: Fingerprint | null }) {
  const all = useMemo(() => criteriaRows(tool), [tool]);
  const span = Array.isArray(tool.span) ? tool.span : null;
  const rows = useMemo(() => (span ? all.slice(span[0], span[1]) : all), [all, span?.[0], span?.[1]]);
  const first = !span || span[0] <= 0, last = !span || span[1] >= all.length;
  const ticks = tool.ticks !== false;
  const hasCase = rows.some((r) => r.note || r.key), hasCut = rows.some((r) => r.cut), hasLit = rows.some((r) => r.lit);
  const fig = tool.zones ? ZONES[tool.zones] ?? null : null;
  const keys = (Array.isArray(tool.key) ? tool.key : []).map(keyLine).filter((x): x is NonNullable<typeof x> => !!x);
  const v = last ? verdictParts(tool.verdict) : null, vShown = useLast(v);
  // (the zones read the case against Baveno VIII's stiffness rules: where they do not apply to it, a congested or a vascular liver, the figure says so, charts/stiff/context.ts)
  const ctx = fig ? ctxOfFp(fp) : null;
  const lead = first ? tool.lead?.trim() : undefined, rule = first ? tool.rule?.trim() : undefined;
  const cls = ['pz-crit', !ticks && 'no-ticks', hasCase && 'has-case', hasCut && 'has-cut', hasLit && 'has-lit', tool.ordered && 'ordered', fig && 'has-zones'].filter(Boolean).join(' ');
  return (
    <div className={cls}>
      {(lead || rule) && <div className="pzc-top">{lead && <p className="pzc-lead">{lead}</p>}{rule && <span className="pzc-rule">{rule}</span>}</div>}
      {rows.length > 0 && (
        <ul className="pzc-list" role="list">
          {hasCase && <li className="pzc-row pzc-hrow" aria-hidden="true"><span className="pzc-c" /><span className="pzc-t" /><span className="pzc-end">{criteriaCaseHead(rows)}</span></li>}
          {rows.map((r, i) => {
            const met = r.key ? criteriaMet(r, fp) : r.met;
            const state = r.key ? (met == null ? 'none' : met ? 'yes' : 'no') : met === true ? 'yes' : met === false ? 'no' : undefined;
            return (
              <li key={i} className={r.key ? 'pzc-row pzc-live' : 'pzc-row'} {...(r.lit ? { 'data-lit': '' } : {})} {...(r.note && !r.lit && r.met == null ? { 'data-quiet': '' } : {})}
                {...(state ? { 'data-met': state } : {})}
                {...(r.key ? { 'aria-label': `${r.text}: ${criteriaReading(r, fp)}, ${met == null ? 'no reading' : met ? 'met' : 'not met'}` } : {})}>
                <Cut r={r} />
                <span className="pzc-t">{r.bold ? bold(r.bold) : r.text}</span>
                <End r={r} ticks={ticks} fp={fp} against={!!tool.against} />
                <Gauge r={r} fp={fp} />
              </li>
            );
          })}
        </ul>
      )}
      {fig && (
        <div className="pzc-zones">
          <Chart tag="chart:criteria" label={tool.title ?? 'Stiffness and platelets zones'} deps={[fig, tool.title, fp?.lsm, fp?.plt, ctx]}
            build={(c) => zonesFrame(fig, c, `${tool.title ?? 'Stiffness and platelets zones'}${ctx ? `. ${ctxLine(ctx)}` : ''}`,
              tool.patient === false ? null : { lsm: fp?.lsm, plt: fp?.plt }, ctx)} />
        </div>
      )}
      {keys.length > 0 && <div className="pzc-key">{keys.map((k, i) => <p key={i} className="pzc-kl">{k.swatch ? <span className="pzc-sw" aria-hidden="true" /> : null}<span>{bold(k.parts)}</span></p>)}</div>}
      {/* (the verdict comes in by the one fade and gives its room back as it goes: review A8-05) */}
      <p className="pzc-verdict" {...fadeAttrs(!!v, 'y')}><span className="fade-in">{vShown?.bold ? <b>{vShown.bold}</b> : null}{vShown?.bold ? ' ' : null}{vShown?.rest}</span></p>
    </div>
  );
}
