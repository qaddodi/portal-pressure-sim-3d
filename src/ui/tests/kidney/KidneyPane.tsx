// Tests > Kidney (Mohammad's pick B, 7 Dec 2026; docs/approved/kidney-card.md), built as the one instrument layout (docs/approved/instrument-layout.md): the head is the one raised control,
// Blood | Sodium | Fluid (round 14 picks 1 and 4, 7 Dec 2026; Sodium round 18 C2, 8 Dec 2026);
// the screen is the view's picture with its own reading in its top line; the figures are ruled rows; Diuretics is the one settings row; the line says what the model has not.
// Both views stand in the same cell, the one not shown faded out, so the card is the height of the taller from the first frame and never changes size when the view changes.
// Its look is its own sheet, kidney.css beside this file: a host gives the root its box and nothing else.
import { useMemo, type CSSProperties, type ReactNode } from 'react';
import { Row } from '../../surface/Row.tsx';
import { Seg } from '../../surface/Seg.tsx';
import { latest, useEngine } from '../../../engine/index.ts';
import { updateParams } from '../../action/params.ts';
import { fadeAttrs } from '../../fade.tsx';
import { metricsOf, paramsNow } from '../frame.ts';
import { kidneyView, WORDS, type KidneyTab, type KidneyView, type NaPart, type Reading } from './model.ts';
import { measure } from '../../charts/measure.ts';
import { kidneySvg, kidneyVesselsSvg, iapRingSvg } from './kidney-figure.ts';
import { placeRow } from './place-row.ts';
import './kidney.css';
import { useView } from '../views.ts';

/** The view of the newest frame. */
function viewNow(): KidneyView | null {
  const m = metricsOf(latest.frame), p = paramsNow();
  return kidneyView(m?.kidney ?? null, m?.ascites?.volume, !!p?.diuretics, m?.ascites?.iap);
}

/** One figure row: the name at the left, the number with its unit at the right. */
function Fig({ k, r }: { k: string; r: Reading }) {
  return <div className="kd-fig"><dt className="kd-k">{k}</dt><dd className="kd-v"><Read r={r} /></dd></div>;
}

/** A reading with its normal: the number (caution ink and an arrow the way it lies when outside), its unit, its normal in brackets (Mohammad, 7 Dec 2026, round 12). `size`: the view's
 *  answer ('hero', 32) or a reading ('read', 20); unset, a figure row's (round 19, 9 Dec 2026: the one type ladder). */
function Read({ r, size }: { r: Reading; size?: 'hero' | 'read' }) {
  return (
    <span className="kd-read" data-size={size} data-dir={r.dir ? (r.dir > 0 ? 'up' : 'down') : undefined}>
      <b data-tabular="">{r.n}</b>
      {/* the way it lies: an arrow in the number's own face and weight, set tight after it (Mohammad, 7 Dec 2026: the drawn chevrons "look so bad") */}
      <i className="kd-arw" aria-hidden="true">{r.dir > 0 ? '↑' : r.dir < 0 ? '↓' : ''}</i>
      {r.unit ? <small>{r.unit}</small> : null}<small className="kd-range">{r.range}</small>
    </span>
  );
}

/** The Sodium bar's labels are placed for the narrowest screen they meet, the iPhone 18 Pro's (a wider screen only spreads them): the bar's width there, px (its 386 px sheet less the pane's
 *  and the screen's sides, round 19); words measured in Inter at the card's phone sizes (charts/measure.ts): names 13, numbers 20 (18 in a narrow part), the foot's words 15. */
const NA_W = 322;
const NA = { name: 13, num: 20, narrow: 18, lab: 15 } as const;
const pct = (f: number): CSSProperties => ({ transform: `translateX(${(f * 100).toFixed(3)}%)` });
const NA_ORDER: NaPart[] = ['other', 'own', 'diu', 'kept'];
const NA_NAME: Record<NaPart, string> = { other: WORDS.nonUrinary, own: WORDS.kidney, diu: WORDS.diuretic, kept: WORDS.retained };

/** The Sodium view's screen (Mohammad's pick C2, round 18, 8 Dec 2026: "C2 do it"): the balance said first, in words; then one bar, the day's sodium intake, cut by where it goes: non-urinary,
 *  the kidney's own, the diuretic's, and what is retained (hatched, the bar's rest). A part wide enough names itself inside (name over number); a narrower one carries its number and is named
 *  under the bar. The urine sodium is bracketed under its two parts; the foot says what the balance does to the ascites. The parts glide: each fill is the bar scaled from its left end
 *  (transform only), the hatch is the bar's own ground, so what the fills leave uncovered is the retained part. */
export function SodiumScreen({ v }: { v: KidneyView }) {
  const n = v.na, P = n.parts;
  const ends = { other: P.other.x + P.other.w, own: P.own.x + P.own.w, diu: P.diu.x + P.diu.w };
  const fit = (id: NaPart): 'two' | 'num' | 'none' => {
    const px = P[id].w * NA_W;
    const name = measure(NA_NAME[id], NA.name, 500), num = measure(String(P[id].v), NA.num, 600), narrow = measure(String(P[id].v), NA.narrow, 600);
    return P[id].v <= 0 ? 'none' : px >= Math.max(name, num) + 18 ? 'two' : px >= narrow + 14 ? 'num' : 'none';
  };
  // the names under the bar: each narrow part's, at its left edge, kept in the bar's width (placeRow; placed in px on the Pro's bar, then as its share)
  const named = NA_ORDER.filter((id) => P[id].v > 0 && fit(id) !== 'two').map((id) => {
    const word = `${NA_NAME[id].toLowerCase()}${fit(id) === 'none' ? ` ${P[id].v}` : ''}`;
    return { id, word, x: P[id].x, w: measure(word, NA.name, 500) };
  });
  const at = placeRow(named, NA_W, 12), under = named.map((u, i) => ({ ...u, x: at[i]! }));
  const last = under.length ? under[under.length - 1]!.x * NA_W + under[under.length - 1]!.w : 0;
  // the foot at the right (round 19): on the urine sodium's line where both fit, else on the names' line, else under the urine sodium; it glides between them (kidney.css data-at)
  const uEnd = n.urine.x * NA_W + measure(WORDS.urineNa, NA.lab, 500) + 4 + measure(v.una, NA.num, 600), fW = NA_W - measure(n.foot, NA.lab, n.warm ? 600 : 500);
  const footAt = uEnd + 14 <= fW ? 'urine' : last + 16 <= fW ? 'names' : 'own';
  return (
    <div className="kd-screen kd-screen-na" data-part="screen">
      <div className="kd-na-top">
        <b className="kd-na-head" data-warm={n.warm ? '' : undefined}>{n.head}</b>
        <span className="kd-na-sub">{n.sub}</span>
      </div>
      <div className="kd-na" role="img" aria-label={`${WORDS.naIntake} ${v.naIn}: ${n.sub} ${n.foot}`}>
        <div className="kd-na-cap"><span>{WORDS.naIntake}<b data-tabular="">{v.naIn}</b></span><small>{WORDS.naDay}</small></div>
        <div className="kd-na-bar">
          {/* the fills, the widest under: each reaches from the bar's left end to its part's right end */}
          <i className="kd-na-fill" data-p="diu" style={{ transform: `scaleX(${ends.diu.toFixed(4)})` }} />
          <i className="kd-na-fill" data-p="own" style={{ transform: `scaleX(${ends.own.toFixed(4)})` }} />
          <i className="kd-na-fill" data-p="other" style={{ transform: `scaleX(${ends.other.toFixed(4)})` }} />
          {(['own', 'diu', 'kept'] as NaPart[]).map((id) => <i key={id} className="kd-na-at kd-na-cut" data-on={P[id].v > 0 ? '' : undefined} style={pct(P[id].x)} />)}
          {NA_ORDER.map((id) => {
            const f = fit(id);
            return (
              <span key={id} className="kd-na-at kd-na-in" data-p={id} data-fit={f} style={pct(P[id].x)}>
                <span className="kd-na-in-two">{NA_NAME[id]}<b data-tabular="">{P[id].v}</b></span>
                <b className="kd-na-in-num" data-tabular="">{P[id].v}</b>
              </span>
            );
          })}
        </div>
        <div className="kd-na-names">
          {NA_ORDER.map((id) => { const u = under.find((x) => x.id === id);
            return <span key={id} className="kd-na-at kd-na-name" data-p={id} data-on={u ? '' : undefined} style={pct(u ? u.x : P[id].x)}>{u ? u.word : NA_NAME[id].toLowerCase()}</span>; })}
        </div>
        <div className="kd-na-brace" aria-hidden="true">
          <i className="kd-na-at kd-na-tick" style={pct(n.urine.x)} />
          <i className="kd-na-at kd-na-tick" style={pct(Math.min(0.999, n.urine.x + n.urine.w) - 0.004)} />
          <i className="kd-na-span" style={{ transform: `translateX(${(n.urine.x * 100).toFixed(3)}%) scaleX(${Math.max(0.004, n.urine.w).toFixed(4)})` }} />
        </div>
        <div className="kd-na-foot">
          <span className="kd-na-at kd-na-urine" style={pct(n.urine.x)}>{WORDS.urineNa}<b data-tabular="">{v.una}</b></span>
        </div>
        <span className="kd-na-end" data-warm={n.warm ? '' : undefined} data-at={footAt}>{n.foot}</span>
      </div>
    </div>
  );
}

/** The Blood picture (Mohammad's pick B, round 19, 9 Dec 2026: "the gap is the perfusion"): px units, no viewBox, so the words keep their size on every screen. The kidney (the left one, its
 *  hilum facing the midline) hangs from the picture's right edge in a nested frame at x 100%; the renal artery and vein come in from the left edge at their pressures on one mmHg scale, the
 *  same for every patient, and bend into the hilum, so the space between them is the artery less the vein. */
const BP = (() => {
  const h = 216, sc = 1, X = -100 * sc - 10, Y = (h - 160 * sc) / 2, A = 70, V = 90;
  // the scale: 0 mmHg 46 px over the picture's foot, 1.3 px a mmHg (100 mmHg 40 px under its top; the highest artery the engine gives, 94, still clears the title line)
  const y0 = h - 46, k = 1.3, x1 = X + 22 * sc + 1, bend = 46;
  return { h, sc, X, Y, A, V, ay: Y + A * sc, vy: Y + V * sc, y0, k, x1, xb: x1 - bend, bend };
})();
const BLOOD_FIG = kidneySvg(BP.X, BP.Y, BP.sc, 'kd-kidb', true) + kidneyVesselsSvg(BP.X, BP.Y, BP.sc, BP.A, BP.V, true);
/** A pressure's height in the picture, mmHg to px (kept between 0 and 100 mmHg). */
const atMmHg = (p: number): number => BP.y0 - Math.max(0, Math.min(100, p)) * BP.k;
/** The vessels' paths in the nested frame: a straight run from far left to the bend, and the bend as a unit S (0 to 1 down) that a vertical scale stretches to the hilum, stroked at one
 *  width whatever the scale (non-scaling-stroke), so a change of pressure glides as a transform. */
const RUN = `M-2000,0 H${(BP.xb - 6 + 0.5).toFixed(2)}`;
const BEND = `M${(BP.xb - 6).toFixed(2)},0 C${(BP.xb + BP.bend * 0.15).toFixed(2)},0 ${(BP.x1 - BP.bend * 0.55).toFixed(2)},1 ${BP.x1.toFixed(2)},1`;
/** The perfusion's words fit over its number between the vessels from this many px of clear gap; under it the name stands beside the number. */
const HERO_STACK = 54;
/** A reading drawn in the picture (SVG text, so it moves with the picture's transforms on every browser): number, arrow, unit, normal, as Read prints them. */
function ReadT({ x, y, r, hero = false }: { x: number; y: number; r: Reading; hero?: boolean }) {
  const gap = hero ? 6 : 4;
  return (
    <text className="kd-rt" data-hero={hero ? '' : undefined} data-dir={r.dir ? '' : undefined} x={x} y={y}>
      <tspan className="kd-rt-n">{r.n}</tspan>{r.dir ? <tspan className="kd-rt-n kd-rt-arw" dx={1}>{r.dir > 0 ? '↑' : '↓'}</tspan> : null}
      {r.unit ? <tspan className="kd-rt-u" dx={gap}>{r.unit}</tspan> : null}{r.range ? <tspan className="kd-rt-r" dx={gap - 1}>{r.range}</tspan> : null}
    </text>
  );
}
/** The width of a picture reading's number and unit at the phone's sizes (the answer 32, units 13), for the name set beside it. */
const heroW = (r: Reading): number => measure(r.n, 32, 600) + (r.dir ? measure('↑', 32, 600) + 1 : 0) + (r.unit ? 6 + measure(r.unit, 13, 500) : 0);

/** The Blood view's screen (round 19 pick B): the IAP on the top line; the picture, the perfusion standing between the vessels; Renal blood flow at the foot. */
export function BloodScreen({ v }: { v: KidneyView }) {
  const b = v.blood, { h, X, Y, sc, ay, vy } = BP;
  const U = `M${X + 21 * sc},${Y + 80 * sc} C${X + 2 * sc},${Y + 82 * sc} ${X + 4 * sc},${Y + 112 * sc} ${X + 8 * sc},${h + 2}`;
  const iapN = b && Number.isFinite(Number(b.iap.n)) ? Number(b.iap.n) : 5;
  const yA = atMmHg(b ? Number(b.art.n) : 90), yV = atMmHg(b ? Number(b.vein.n) : 8), mid = (yA + yV) / 2, clear = yV - yA - 9;
  const ty = (y: number): CSSProperties => ({ transform: `translateY(${y.toFixed(2)}px)` });
  const vessel = (y: number, hy: number, cls: string): ReactNode => (
    <g className="kd-ves-g" style={ty(y)}>
      <path className={`kd-ves-c ${cls}`} d={RUN} /><path className={`kd-ves ${cls}`} d={RUN} />
      <g className="kd-ves-g" style={{ transform: `scaleY(${(hy - y).toFixed(3)})` }}>
        <path className={`kd-ves-c ${cls}`} d={BEND} vectorEffect="non-scaling-stroke" /><path className={`kd-ves ${cls}`} d={BEND} vectorEffect="non-scaling-stroke" />
      </g>
    </g>
  );
  return (
    <div className="kd-screen kd-screen-blood" data-part="screen">
      <div className="kd-top"><span className="kd-title">{WORDS.iap}</span>{b ? <Read r={b.iap} size="read" /> : null}</div>
      <svg className="kd-pic" width="100%" height={h} role="img"
        aria-label={b ? `${WORDS.artery} ${b.art.n}, ${WORDS.vein} ${b.vein.n}, ${WORDS.perf} ${b.perf.n} ${WORDS.mmHg}` : WORDS.perf}>
        <defs>
          <linearGradient id="kd-fade-l" gradientUnits="userSpaceOnUse" x1="44" y1="0" x2="-2" y2="0">
            <stop className="kd-mask-on" offset="0" /><stop className="kd-mask-off" offset="1" /></linearGradient>
          <mask id="kd-mask-l" maskUnits="userSpaceOnUse" x="-10" y="-20" width="4000" height={h + 40}><rect x="-10" y="-20" width="4000" height={h + 40} fill="url(#kd-fade-l)" /></mask>
          <linearGradient id="kd-fade-d" gradientUnits="userSpaceOnUse" x1="0" y1={Y + 130 * sc} x2="0" y2={h + 2}>
            <stop className="kd-mask-on" offset="0" /><stop className="kd-mask-off" offset="1" /></linearGradient>
          <mask id="kd-mask-d" maskUnits="userSpaceOnUse" x="-400" y="0" width="420" height={h + 4}><rect x="-400" y="0" width="420" height={h + 4} fill="url(#kd-fade-d)" /></mask>
        </defs>
        <g mask="url(#kd-mask-l)">
          <svg x="100%" y="0" width="1" height={h} overflow="visible">
            <g mask="url(#kd-mask-d)"><path className="kd-ureter-c" d={U} /><path className="kd-ureter" d={U} /></g>
            <g dangerouslySetInnerHTML={{ __html: iapRingSvg(X, Y, sc, iapN, true) + BLOOD_FIG }} />
            {vessel(yV, vy, 'kd-ves-v')}{vessel(yA, ay, 'kd-ves-a')}
          </svg>
        </g>
        {b ? <>
          {/* Baveno VIII 4.6 MAP 65 floor reference line on the shared mmHg axis. 16 Dec: it said "hold", which read as advice to hold the beta-blocker; */}
          {/* the line is the lower limit the MAP stays above. */}
          <line x1={12} x2="96%" y1={atMmHg(65)} y2={atMmHg(65)} stroke="var(--caution)" strokeWidth="1" strokeDasharray="3 3" opacity="0.55" />
          <text x={50} y={atMmHg(65) - 4} className="kd-t" fill="var(--text-3)" opacity="0.75">MAP 65 floor</text>
          {/* the gap: a double arrow from vessel to vessel, its shaft a unit line stretched by a scale, its heads carried by translation */}
          <path className="kd-arrow kd-gap" d="M4,0 V1" vectorEffect="non-scaling-stroke" style={{ transform: `translateY(${(yA + 7).toFixed(2)}px) scaleY(${(yV - yA - 15).toFixed(3)})` }} />
          <path className="kd-arrow kd-gap" d="M1,3 L4,0 L7,3" style={ty(yA + 7)} /><path className="kd-arrow kd-gap" d="M1,-3 L4,0 L7,-3" style={ty(yV - 8)} />
          <g className="kd-wd" style={ty(yA)}>
            <text className="kd-t" data-off={b.art.dir ? '' : undefined} x={50} y={-30}>{WORDS.artery}</text><ReadT x={50} y={-9} r={b.art} /></g>
          <g className="kd-wd" style={ty(yV)}>
            <text className="kd-t" data-off={b.vein.dir ? '' : undefined} x={50} y={25}>{WORDS.vein}</text><ReadT x={50} y={47} r={b.vein} /></g>
          <g className="kd-wd" style={ty(mid)}>
            {/* over the number where the gap holds both, beside it where it does not; the two crossfade */}
            <g className="kd-hero" data-on={clear >= HERO_STACK ? '' : undefined}><text className="kd-t" x={16} y={-9}>{WORDS.perf}</text><ReadT x={16} y={21} r={b.perf} hero /></g>
            <g className="kd-hero" data-on={clear >= HERO_STACK ? undefined : ''}>
              <ReadT x={16} y={11} r={b.perf} hero /><text className="kd-t" x={24 + heroW(b.perf)} y={11}>{WORDS.perf}</text></g>
          </g>
        </> : null}
      </svg>
      {b ? <div className="kd-foot"><span className="kd-k-foot">{WORDS.rbf}</span><Read r={b.rbf} size="read" /></div> : null}
    </div>
  );
}

/** The split of the volume above dry weight (round 19 pick B), placed for the iPhone 18 Pro's screen as the Sodium bar is: each part's name over its number, under its own part, left to
 *  right, never over the one before nor past the bar's end (placeRow). Under 0.05 L above dry weight there is nothing to split: the bar stands empty and the names stand at its thirds. */
function FluidSplit({ v }: { v: KidneyView }) {
  const tot = v.dryParts.reduce((a, p) => a + p.v, 0), some = tot > 0.05;
  let at = 0;
  const shares = v.dryParts.map((p, i) => { if (!some) return { x: i / 3, w: 0 }; const x = at; at += p.v / tot; return { x, w: p.v / tot }; });
  const lefts = placeRow(v.dryParts.map((p, i) => ({ x: shares[i]!.x, w: Math.max(measure(p.name, NA.name, 500), measure(p.n, NA.num, 600)) })), NA_W, 14);
  const parts = v.dryParts.map((p, i) => ({ ...p, i, x: shares[i]!.x, nx: lefts[i]!, end: some ? Math.min(1, shares[i]!.x + shares[i]!.w) : 0 }));
  return (
    <div className="kd-split" role="img" aria-label={`${WORDS.dry}: ${parts.map((p) => `${p.name} ${p.n}`).join(', ')} ${WORDS.litres}`}>
      <div className="kd-split-bar">
        {[...parts].reverse().map((p) => <i key={p.name} className="kd-split-fill" data-i={p.i} style={{ transform: `scaleX(${p.end.toFixed(4)})` }} />)}
        {parts.slice(1).map((p) => <i key={p.name} className="kd-na-at kd-split-cut" data-on={some ? '' : undefined} style={pct(p.x)} />)}
      </div>
      <div className="kd-split-names">
        {parts.map((p) => <span key={p.name} className="kd-na-at kd-split-name" style={pct(p.nx)}><span>{p.name}</span><b data-tabular="">{p.n}</b></span>)}
      </div>
    </div>
  );
}

/** The Fluid view's screen (round 19 pick B, "answer, then where, then the sheet"): the volume above dry weight as the view's answer; straight under it what it is made of; then the last
 *  24 hours' intake and output in mL as the EMR's flowsheet prints them (round 14 pick 4), ending on the net. */
export function FluidScreen({ v }: { v: KidneyView }) {
  const row = (k: string, n: string, strong = false): ReactNode => <div className="kd-fs-row" data-strong={strong ? '' : undefined}><span>{k}</span><b data-tabular="">{n}</b></div>;
  return (
    <div className="kd-screen kd-screen-fluid" data-part="screen">
      <div className="kd-top kd-top-hero"><span className="kd-title">{WORDS.dry}</span><Read r={v.dryR} size="hero" /></div>
      {/* two halves, one under the other; side by side on a phone held sideways (kidney.css data-side): where the extra sits, then the day's books ending on the net */}
      <div className="kd-fs">
        <div className="kd-fs-half"><FluidSplit v={v} /></div>
        <div className="kd-fs-half">
          <div className="kd-fs-band"><span>{WORDS.intakeBand}</span><small>{WORDS.ml}</small></div>
          {row(WORDS.dietIso, v.inML)}
          <div className="kd-fs-band"><span>{WORDS.outputBand}</span><small>{WORDS.ml}</small></div>
          {row(WORDS.urineRow, v.urineML)}{row(WORDS.sweat, v.otherML)}{row(WORDS.totalOut, v.outML, true)}
          <div className="kd-fs-row kd-fs-net" data-strong=""><span>{WORDS.net}</span><Read r={v.netR} size="read" /></div>
        </div>
      </div>
    </div>
  );
}

/** `side`: a phone on its side, where the pane stands in two columns (pane-need.ts NEEDS.kidney.side; kidney.css data-side). `tight` and `noteAside`: the Tests sheet's steps where it is short
 *  (pane-need.ts resolveNeed): the parts a step closer, then the line and the Diuretics row's doses step aside, easing their room back. */
export function KidneyPane({ side = false, tight = false, noteAside = false }: { side?: boolean; tight?: boolean; noteAside?: boolean }) {
  const json = useEngine((s) => { void s.frames; return JSON.stringify(viewNow()); });
  const v = useMemo(() => (json ? JSON.parse(json) as KidneyView | null : null), [json]);
  // (the view is held while the tab is away, views.ts: the pane unmounts when another tab is picked)
  const [tab, setTab] = useView<KidneyTab>('kidney', 'blood', ['blood', 'sodium', 'fluid']);
  if (!v) return <p className="ctl-sub">{WORDS.waiting}</p>;
  const views: { id: KidneyTab; screen: ReactNode; figs: [string, Reading][] }[] = [
    // (Blood stands when the engine gives the kidney's perfusion: kidneyRead perf, from the first frame since engine 0377808 (it waited for the clock's first day, so a new patient had no Blood tab))
    // (round 19 pick B: Renal blood flow is the Blood screen's foot, so Blood has no figure rows)
    ...(v.blood ? [{ id: 'blood' as const, screen: <BloodScreen v={v} />, figs: [] as [string, Reading][] }] : []),
    { id: 'sodium', screen: <SodiumScreen v={v} />,
      figs: [[WORDS.renin, v.reninR]] },
    { id: 'fluid', screen: <FluidScreen v={v} />, figs: [] },
  ];
  // (the view asked for, or the first that stands: Blood waits for the engine's kidney perfusion)
  const shown: KidneyTab = views.some((x) => x.id === tab) ? tab : views[0]!.id;
  return (
    <div className="kd" data-pane="kidney" data-side={side ? '' : undefined} data-fit={noteAside ? 'aside' : tight ? 'tight' : undefined}>
      <div className="kd-head" data-part="head">
        <Seg<KidneyTab> className="inst-seg" label={WORDS.tabsAria} value={shown} onChange={setTab}
          options={WORDS.tabs.filter(([id]) => views.some((x) => x.id === id)).map(([value, label]) => ({ value, label }))} />
      </div>
      <div className="kd-views">
        {views.map((x) => (
          <div key={x.id} className="kd-view" data-on={x.id === shown ? '' : undefined} aria-hidden={x.id === shown ? undefined : true}>
            {x.screen}
            {x.figs.length ? <dl className="kd-figs" data-part="figures">{x.figs.map(([k, r]) => <Fig key={k} k={k} r={r} />)}</dl> : null}
          </div>
        ))}
      </div>
      <div className="kd-sets" data-part="settings">
        {/* the surface's one row (surface/Row.tsx: the name, its quiet line, the switch at the end), ruled as the figures above it */}
        <Row className="kd-row rw-line-beside" name={WORDS.diuretics} title={WORDS.diureticsTip} end={{ kind: 'switch', on: v.diuretics }}
          line={<span className="kd-line" {...fadeAttrs(!noteAside, 'y')}><span className="fade-in">{WORDS.diureticsSub}</span></span>}
          onClick={() => updateParams((p) => { p.diuretics = !p.diuretics; return p; }, { label: WORDS.diuretics })} />
      </div>
      <div className="kd-note" data-part="line" {...fadeAttrs(!noteAside, 'y')}><p className="fade-in kd-note-p">{WORDS.line}</p></div>
    </div>
  );
}
