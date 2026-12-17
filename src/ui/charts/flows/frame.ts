// The flows bar as a frame. Every part the bar can ever show has its own slot (a segment, its words, its pill), a part that is not on this slide sits at width
// 0 and alpha 0, so two frames always pair up and a share, a name or a place glides instead of popping.
import type { ChartCtx } from '../Chart.tsx';
import { measure } from '../measure.ts';
import { contrast, withAlpha, type Rgba } from '../colour.ts';
import { look } from '../looks.ts';
import { paperAsk, type Frame, type Shape } from '../scene.ts';
import { flowsLink } from '../link.ts';
import { LIVER, OTHER, ROUTES, INFLOW, barOrder, flowsSummary, type Part } from './parts.ts';
import { inflowGeo, inflowLabels, inflowMarker, inflowSpans, routeGeo, routeLayout, routeHeight, INFLOW_SHORT, VAL_W, BAR_EXTRA_MAX, type Tiers } from './layout.ts';

const PORTAL_IDS = [LIVER, ...ROUTES.map(([id, name, tone]) => [id, name, tone] as const), OTHER];
const NAME = new Map<string, string>([...PORTAL_IDS, ...INFLOW].map(([id, name]) => [id, name]));
const TONE = new Map<string, string>([...PORTAL_IDS, ...INFLOW].map(([id, , tone]) => [id, tone]));
/** Pill rows the card allows (a card is never taller than the screen): the smallest routes join Other past this. */
export const MAX_PILL_ROWS = 2;

export interface FlowsArgs {
  of: 'portal' | 'inflow'; parts: readonly Part[]; healthy: readonly Part[] | null; tiers: Tiers | null;
}
export interface FlowsOut { frame: Frame; tiers: Tiers; parts: Part[] }

export function flowsFrame(a: FlowsArgs, c: ChartCtx): FlowsOut {
  return a.of === 'inflow' ? inflowFrame(a, c) : routesFrame(a, c);
}

const WHITE: Rgba = [1, 1, 1, 1], NEAR_BLACK: Rgba = [0.05, 0.05, 0.06, 1];
const over = (a: Rgba, b: Rgba): Rgba => [a[0] * a[3] + b[0] * (1 - a[3]), a[1] * a[3] + b[1] * (1 - a[3]), a[2] * a[3] + b[2] * (1 - a[3]), 1];
/** The ink for words on a segment: white or near-black, whichever reads better on that segment over the card, solid, never a halo (a halo on a flat bar only smears). One rule for every
 *  segment of every bar, so the same part is the same ink in every slide. */
const barInk = (seg: Rgba, surface: Rgba): Rgba => { const bg = over(seg, surface); return contrast(WHITE, bg) > contrast(NEAR_BLACK, bg) ? WHITE : NEAR_BLACK; };

/** A dash pattern [on, off] scaled so a run of length len holds whole dashes and ends on a dash (both ends drawn). */
export function fitDash(dash: readonly number[] | undefined, len: number): number[] | undefined {
  if (!dash || dash.length < 2 || !(len > 0)) return dash ? [...dash] : undefined;
  const [d, g] = [dash[0]!, dash[1]!], n = Math.max(1, Math.round((len + g) / (d + g))), k = len / (n * d + (n - 1) * g);
  return [d * k, g * k];
}

function routesFrame(a: FlowsArgs, c: ChartCtx): FlowsOut {
  const f = c.type.sm, w = Math.max(160, c.w);
  const lk = (key: string, tone?: string) => look(c, { host: 'flows' }, key, {}, tone ? { tone } : {});
  const geo0 = routeGeo(f), hh = geo0.pillsT + MAX_PILL_ROWS * geo0.ph + (MAX_PILL_ROWS - 1) * geo0.pg;
  const own = routeLayout(a.parts, w, hh, f, measure, a.healthy, a.tiers), own0 = Math.ceil(routeHeight(own.rows, own.geo)) + 2;
  // (on paper a page that asks the chart taller gets a thicker bar, its words kept: decisions.md, figures take the blank)
  const extra = Math.min(Math.max(0, paperAsk(own0, c) - own0), BAR_EXTRA_MAX * f);
  const lay = extra > 0 ? routeLayout(a.parts, w, hh + extra, f, measure, a.healthy, a.tiers, extra) : own;
  const { geo, spans, tiers, pills, mark } = lay;
  const h = Math.ceil(routeHeight(lay.rows, geo)) + 2, yT = geo.barT;
  const nameL = lk('flows.lab.n'), valL = lk('flows.lab.v'), mkLine = lk('flows.mk.line'), mkText = lk('flows.mk.text'), pillText = lk('flows.pill.text'), lead = lk('flows.lead');
  const surface = c.pal.tok('surface');
  const by = new Map(spans.map((s, i) => [s.id, { s, tier: tiers[i]!, pill: pills.find((p) => p.id === s.id) }]));
  const shapes: Shape[] = [{ k: 'clip', x: 0, y: yT, w, h: geo.barH, r: Math.min(6, geo.barH / 2) }];
  for (const [id] of PORTAL_IDS) {
    const e = by.get(id);
    const seg = lk('flows.seg', TONE.get(id)!).fill!;
    if (!e) { shapes.push({ k: 'rect', x: id === 'liver' ? 0 : w, y: yT, w: 0, h: geo.barH, fill: withAlpha(seg, 0) }); continue; }
    const inner = e.s.a > 0.5, last = e.s.b < w - 0.5;
    shapes.push({ k: 'rect', x: e.s.a + (inner ? 0.75 : 0), y: yT, w: Math.max(0.5, e.s.b - e.s.a - (inner ? 0.75 : 0) - (last ? 0.75 : 0)), h: geo.barH, fill: seg });
  }
  shapes.push({ k: 'unclip' });
  // the Healthy bracket over the bar and its words
  const x0 = (mark?.x0 ?? 0) + 1, x1 = (mark?.x1 ?? w) - 1, yb = geo.brY;
  // Two solid end ticks and a dashed bar fitted so it starts and ends on a dash. One dashed path through the ticks let the dash phase (which moves with the width) hide the right tick (3 Dec).
  const mkPen = (dash?: number[]) => ({ color: withAlpha(mkLine.stroke!, mark ? 1 : 0), w: mkLine.width!, ...(dash ? { dash } : {}), cap: mkLine.cap, join: mkLine.join });
  shapes.push({ k: 'line', x1: x0, y1: yb + geo.brTick, x2: x0, y2: yb, pen: mkPen() });
  shapes.push({ k: 'line', x1: x1, y1: yb + geo.brTick, x2: x1, y2: yb, pen: mkPen() });
  shapes.push({ k: 'path', pts: [x0, yb, x1, yb], pen: mkPen(fitDash(mkLine.dash, x1 - x0)) });
  shapes.push({ k: 'text', x: mark ? (mark.L + mark.R) / 2 : w / 2, y: geo.base, s: mark?.text ?? '', size: mkText.size!, weight: mkText.weight, color: withAlpha(mkText.fill!, mark ? 1 : 0), anchor: 'middle', halo: mkText.halo });
  for (const [id] of PORTAL_IDS) {
    const e = by.get(id);
    const cx = e ? (e.s.a + e.s.b) / 2 : w / 2, ink = barInk(lk('flows.seg', TONE.get(id)!).fill!, surface);
    const full = !!e && e.tier === 0;
    // on the segment: its name and percent, solid ink, no halo; the same weights for every part (name 500, percent 600)
    const link = flowsLink(id), on = link ? { link, linkQuiet: true } : {}, under = link ? { link } : {};   // (rec 84: a part's name lights its vessels; on the bar it is never retinted)
    shapes.push({ k: 'text', x: cx, y: yT + geo.n1, s: full ? NAME.get(id)! : '', size: nameL.size!, weight: nameL.weight, color: ink, alpha: full ? 1 : 0, anchor: 'middle', ...on });
    shapes.push({ k: 'text', x: cx, y: full ? yT + geo.n2 : yT + geo.mid, s: full && e ? `${e.s.pct}%` : '', size: valL.size!, weight: VAL_W, color: ink, alpha: full ? 1 : 0, anchor: 'middle' });
    // a part too narrow for its name: name and percent under the bar in the card's text colour, on a thin leader from the part (docs/HUMANIZED-DESIGN.md: plain words, no capsule).
    // (the slot's leader stays, clear, so two frames still pair up and the words glide)
    const pill = e?.pill, py = pill ? geo.pillsT + pill.row * (geo.ph + geo.pg) : geo.pillsT, lx = pill ? pill.lx : cx;
    shapes.push({
      k: 'line', x1: lx, y1: geo.barB + 0.15 * f, x2: lx, y2: pill ? Math.max(geo.barB + 0.15 * f, pillTop(py, geo.ph, f, pillText.size!)) : geo.barB + 0.15 * f,
      pen: { color: withAlpha(lead.stroke!, pill ? 1 : 0), w: lead.width!, cap: 'round' },
    });
    shapes.push({
      k: 'text', x: pill ? pill.cx : cx, y: py + geo.ph / 2 + 0.36 * f, s: pill && e ? `${NAME.get(id)} ${e.s.pct}%` : '',
      size: pillText.size!, weight: VAL_W, color: pillText.fill!, alpha: pill ? 1 : 0, anchor: 'middle', ...under,
    });
  }
  const frame: Frame = { w, h, shapes, label: flowsSummary(lay.parts, a.healthy, 'portal') };
  return { frame, tiers: Object.fromEntries(spans.map((s, i) => [s.id, tiers[i]!])), parts: lay.parts };
}

/** Where a pill's leader ends: 2 px above its words' capitals, so the hairline reaches the name it belongs to and does not stop short in the air (circuit Fig 10, 15 Dec K2). */
export const pillTop = (py: number, ph: number, f: number, size: number): number => py + ph / 2 + 0.36 * f - 0.72 * size - 2;

function inflowFrame(a: FlowsArgs, c: ChartCtx): FlowsOut {
  const f = c.type.sm, w = Math.max(160, c.w), own = inflowGeo(f);
  const geo = inflowGeo(f, Math.min(Math.max(0, paperAsk(Math.ceil(own.h) + 2, c) - Math.ceil(own.h) - 2), BAR_EXTRA_MAX * f));
  const lk = (key: string, tone?: string) => look(c, { host: 'flows' }, key, {}, tone ? { tone } : {});
  const nameL = lk('flows.lab.n'), valL = lk('flows.lab.v'), mkLine = lk('flows.mk.line'), mkText = lk('flows.mk.text'), lead = lk('flows.lead');
  const now = a.parts.find((p) => p.id === 'portal')?.pct;
  const mark = inflowMarker(a.healthy, w, f, measure, now), spans = inflowSpans(barOrder(a.parts, 'inflow'), w);
  const labs = inflowLabels(spans, w, geo, measure, mark, a.tiers);
  const at = new Map(spans.map((s, i) => [s.id, { s, l: labs[i]! }]));
  const yT = geo.top, yB = geo.bottom, text = nameL.fill!, halo = nameL.halo, surface = c.pal.tok('surface');
  const valW = VAL_W;
  const shapes: Shape[] = [{ k: 'clip', x: 0, y: yT, w, h: geo.barH, r: Math.min(6, geo.barH / 2) }];
  for (const [id] of INFLOW) {
    const e = at.get(id), seg = lk('flows.seg', TONE.get(id)!).fill!;
    if (!e) { shapes.push({ k: 'rect', x: id === 'portal' ? 0 : w, y: yT, w: 0, h: geo.barH, fill: withAlpha(seg, 0) }); continue; }
    const inner = e.s.a > 0.5, last = e.s.b < w - 0.5;
    shapes.push({ k: 'rect', x: e.s.a + (inner ? 0.75 : 0), y: yT, w: Math.max(0.5, e.s.b - e.s.a - (inner ? 0.75 : 0) - (last ? 0.75 : 0)), h: geo.barH, fill: seg });
  }
  shapes.push({ k: 'unclip' });
  shapes.push({ k: 'line', x1: mark?.x ?? w / 2, y1: geo.base + 0.4 * f, x2: mark?.x ?? w / 2, y2: yB + 0.5 * f, pen: { color: withAlpha(mkLine.stroke!, mark ? 1 : 0), w: mkLine.width!, dash: mkLine.dash, cap: mkLine.cap } });
  shapes.push({ k: 'text', x: mark ? (mark.L + mark.R) / 2 : w / 2, y: geo.base, s: mark?.text ?? '', size: mkText.size!, weight: mkText.weight, color: withAlpha(mkText.fill!, mark ? 1 : 0), anchor: 'middle', halo: mkText.halo });
  for (const [id] of INFLOW) {
    const e = at.get(id);
    if (!e) {
      shapes.push({ k: 'text', x: w / 2, y: yT + geo.n1, s: '', size: nameL.size!, weight: nameL.weight, color: text, alpha: 0, anchor: 'middle', halo }, { k: 'text', x: w / 2, y: yT + geo.n2, s: '', size: valL.size!, weight: valW, color: text, alpha: 0, anchor: 'middle', halo },
        { k: 'line', x1: w / 2, y1: 0, x2: w / 2, y2: 0, pen: { color: withAlpha(text, 0), w: 1 } });
      continue;
    }
    const { s, l } = e, d = l.tier, ink = barInk(lk('flows.seg', TONE.get(id)!).fill!, surface);
    const link = flowsLink(id), on = link ? { link, linkQuiet: true } : {}, under = link ? { link } : {};   // (rec 84: a part's name lights its vessels; on the bar it is never retinted)
    if (d <= 1) {
      shapes.push({ k: 'text', x: l.cx, y: yT + geo.n1, s: d ? INFLOW_SHORT[id]! : NAME.get(id)!, size: nameL.size!, weight: nameL.weight, color: ink, anchor: 'middle', ...on },
        { k: 'text', x: l.cx, y: yT + geo.n2, s: `${s.pct}%`, size: valL.size!, weight: valW, color: ink, anchor: 'middle' },
        { k: 'line', x1: l.cx, y1: yT, x2: l.cx, y2: yT, pen: { color: withAlpha(text, 0), w: 1 } });
    } else if (d === 2) {
      shapes.push({ k: 'text', x: l.cx, y: yT + geo.n1, s: '', size: nameL.size!, weight: nameL.weight, color: text, alpha: 0, anchor: 'middle', halo },
        { k: 'text', x: l.cx, y: yT + geo.mid, s: `${s.pct}%`, size: valL.size!, weight: valW, color: ink, anchor: 'middle' },
        { k: 'line', x1: l.cx, y1: yT, x2: l.cx, y2: yT, pen: { color: withAlpha(text, 0), w: 1 } });
    } else if (d === 3) {
      const half = (l.tw ?? 0) / 2, cx = Math.min(Math.max((s.a + s.b) / 2, l.cx - half), l.cx + half);
      shapes.push({ k: 'text', x: l.cx, y: geo.base, s: l.text ?? '', size: nameL.size!, weight: lk('flows.pill.k').weight, color: text, anchor: 'middle', halo, ...under },
        { k: 'text', x: l.cx, y: yT + geo.n2, s: '', size: valL.size!, weight: valW, color: text, alpha: 0, anchor: 'middle', halo },
        { k: 'line', x1: cx, y1: yT, x2: cx, y2: geo.base + 0.3 * f, pen: { color: lead.stroke!, w: lead.width! } });
    } else {
      shapes.push({ k: 'text', x: l.cx, y: yT + geo.n1, s: '', size: nameL.size!, weight: nameL.weight, color: text, alpha: 0, anchor: 'middle', halo }, { k: 'text', x: l.cx, y: yT + geo.n2, s: '', size: valL.size!, weight: valW, color: text, alpha: 0, anchor: 'middle', halo },
        { k: 'line', x1: l.cx, y1: yT, x2: l.cx, y2: yT, pen: { color: withAlpha(text, 0), w: 1 } });
    }
  }
  const frame: Frame = { w, h: Math.ceil(geo.h) + 2, shapes, label: flowsSummary(a.parts, a.healthy, 'inflow') };
  return { frame, tiers: Object.fromEntries(spans.map((s, i) => [s.id, labs[i]!.tier])), parts: [...a.parts] };
}
