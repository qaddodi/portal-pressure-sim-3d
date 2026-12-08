// Tests > Kidney (Mohammad's pick B, 7 Dec 2026; docs/approved/kidney-card.md), built as the one instrument layout (docs/approved/instrument-layout.md): the head is the one raised control,
// Sodium | Fluid (round 14 picks 3 and 4, 7 Dec 2026);
// the screen is the view's picture with its own reading in its top line; the figures are ruled rows; Diuretics is the one settings row; the line says what the model has not.
// Both views stand in the same cell, the one not shown faded out, so the card is the height of the taller from the first frame and never changes size when the view changes.
// Its look is its own sheet, kidney.css beside this file: a host gives the root its box and nothing else.
import { useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { Row } from '../../surface/Row.tsx';
import { Seg } from '../../surface/Seg.tsx';
import { latest, useEngine } from '../../../engine/index.ts';
import { updateParams } from '../../action/params.ts';
import { fadeAttrs } from '../../fade.tsx';
import { metricsOf, paramsNow } from '../frame.ts';
import { kidneyView, NA_SCALE, WORDS, type KidneyTab, type KidneyView, type Reading } from './model.ts';
import { kidneySvg, kidneyVesselsSvg, iapRingSvg } from './kidney-figure.ts';
import './kidney.css';

/** The view of the newest frame. */
function viewNow(): KidneyView | null {
  const m = metricsOf(latest.frame), p = paramsNow();
  return kidneyView(m?.kidney ?? null, m?.ascites?.volume, !!p?.diuretics, m?.ascites?.iap);
}

/** One figure row: the name at the left, the number with its unit at the right. */
function Fig({ k, r }: { k: string; r: Reading }) {
  return <div className="kd-fig"><dt className="kd-k">{k}</dt><dd className="kd-v"><Read r={r} /></dd></div>;
}

/** A reading with its normal: the number (caution ink and a chevron the way it lies when outside), its unit, its normal in brackets (Mohammad, 7 Dec 2026, round 12). */
function Read({ r, big = false }: { r: Reading; big?: boolean }) {
  return (
    <span className="kd-read" data-big={big ? '' : undefined} data-dir={r.dir ? (r.dir > 0 ? 'up' : 'down') : undefined}>
      <b data-tabular="">{r.n}</b>
      {/* the way it lies: an arrow in the number's own face and weight, set tight after it (Mohammad, 7 Dec 2026: the drawn chevrons "look so bad") */}
      <i className="kd-arw" aria-hidden="true">{r.dir > 0 ? '↑' : r.dir < 0 ? '↓' : ''}</i>
      {r.unit ? <small>{r.unit}</small> : null}<small className="kd-range">{r.range}</small>
    </span>
  );
}

/** The Sodium picture's frame (round 14 mock 3, drawn at the iPhone 18 Pro's screen width): the In jug at the left, the kidney over the Out jug at the right, both jugs on one 0 to 100
 *  mmol/day scale. The SVG keeps its proportions in a wider screen (the Mac), centred. */
const SP = (() => {
  const w = 320, h = 216, jw = 56, sc = 0.52, xi = 10, xo = w - jw - 86;
  const X = xo + jw / 2 - 22 * sc - 6, Y = 4, hx = X + 22 * sc, hy = Y + 80 * sc, jt = Y + 160 * sc + 16, jb = h - 36, kj = (jb - jt - 8) / 100;
  return { w, h, jw, sc, xi, xo, X, Y, hx, hy, jt, jb, kj, base: jb, jti: jb - 100 * kj - 8 };
})();
const KIDNEY_FIG = kidneySvg(SP.X, SP.Y, SP.sc, 'kd-kid', true);
/** A jug's glass: its rim lips, its sides and its rounded floor (open at the top). */
const rim = (x: number, top: number): string => {
  const { jb, jw } = SP;
  return `M${x - 4},${top} L${x},${top} L${x},${jb - 8} Q${x},${jb} ${x + 8},${jb} L${x + jw - 8},${jb} Q${x + jw},${jb} ${x + jw},${jb - 8} L${x + jw},${top} L${x + jw + 4},${top}`;
};
/** A fill of `v` mmol/day standing on `under`: a full-scale bar scaled down from the floor, so a change glides (transform, never geometry). */
const fillStyle = (v: number, under = 0): CSSProperties => ({ transform: `translateY(${(-under * SP.kj).toFixed(2)}px) scaleY(${Math.max(0, Math.min(1, v / NA_SCALE)).toFixed(4)})` });
/** A word's height: its baseline at `v` mmol/day on the jugs' scale, gliding there. */
const atY = (v: number): CSSProperties => ({ transform: `translateY(${(SP.base - v * SP.kj + 4).toFixed(2)}px)` });

/** The Sodium view's screen (Mohammad's pick 3, round 14, 7 Dec 2026): diet fills the In jug; the arrow carries it to the kidney (sweat and stool leave on the way); the ureter fills the
 *  Out jug with the kidney's own and the diuretic's; the dashed line is what must leave in urine; off the diuretic, what the kidney holds back is the dashed rest, Retained. */
export function SodiumScreen({ v }: { v: KidneyView }) {
  const { w, h, jw, xi, xo, hx, hy, jt, jb, jti, Y, sc } = SP, ax = xi + jw / 2, bx = ax + (hx - 14 - ax) * 0.45, ux = xo + jw / 2, rl = xo + jw + 10, full = 100 * SP.kj;
  return (
    <div className="kd-screen" data-part="screen">
      <div className="kd-top"><span className="kd-title">{WORDS.urineNa}</span><Read r={v.unaR} big /></div>
      <svg className="kd-pic" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`${WORDS.inWord} ${v.naIn}, ${WORDS.outWord} ${v.una} ${WORDS.naUnit}`}>
        <path className="kd-ureter-c" d={`M${hx + 4},${Y + 86 * sc} Q${ux},${Y + 92 * sc} ${ux},${Y + 120 * sc} L${ux},${jt + 8}`} />
        <path className="kd-ureter" d={`M${hx + 4},${Y + 86 * sc} Q${ux},${Y + 92 * sc} ${ux},${Y + 120 * sc} L${ux},${jt + 8}`} />
        <g dangerouslySetInnerHTML={{ __html: KIDNEY_FIG }} />
        <rect className="kd-glass" x={xi} y={jti} width={jw} height={jb - jti} rx={8} />
        <rect className="kd-glass" x={xo} y={jt} width={jw} height={jb - jt} rx={8} />
        <defs>
          <clipPath id="kd-jin"><rect x={xi + 1} y={jti} width={jw - 2} height={jb - jti - 1} rx={7} /></clipPath>
          <clipPath id="kd-jout"><rect x={xo + 1} y={jt} width={jw - 2} height={jb - jt - 1} rx={7} /></clipPath>
        </defs>
        <g clipPath="url(#kd-jin)"><rect className="kd-fill kd-f-diet" x={xi} y={SP.base - full} width={jw} height={full} style={fillStyle(Number(v.naIn))} /></g>
        <g clipPath="url(#kd-jout)">
          <rect className="kd-fill kd-f-own" x={xo} y={SP.base - full} width={jw} height={full} style={fillStyle(v.own)} />
          <rect className="kd-fill kd-f-diu" x={xo} y={SP.base - full} width={jw} height={full} style={fillStyle(v.diu, v.own)} />
        </g>
        <rect className="kd-fill kd-f-kept" data-on={v.retainedWord ? '' : undefined} x={xo + 4} y={SP.base - full} width={jw - 8} height={full} vectorEffect="non-scaling-stroke"
          style={fillStyle(Math.max(0, v.retained - 2), v.own + v.diu)} />
        <path className="kd-rim" d={rim(xi, jti)} /><path className="kd-rim" d={rim(xo, jt)} />
        <path className="kd-tick" d={[xi, xo].map((x) => [50, 100].map((t) => `M${x},${SP.base - t * SP.kj} L${x + (t === 100 ? 9 : 6)},${SP.base - t * SP.kj}`).join(' ')).join(' ')} />
        <line className="kd-need" x1={xi + jw + 6} x2={xo - 6} y1={0} y2={0} style={atY(v.need + 4 / SP.kj)} />
        <text className="kd-t kd-t-quiet" x={(xi + jw + xo) / 2} y={-10} textAnchor="middle" style={atY(v.need + 4 / SP.kj)}>{WORDS.mustLeave}<tspan className="kd-t-n" dx="4">{v.need}</tspan></text>
        {/* the arrow: out of the In jug, up and over into the kidney's hilum (sodium reaches the kidney in the blood) */}
        <path className="kd-arrow" d={`M${ax},${jti - 8} L${ax},${hy + 16} Q${ax},${hy} ${ax + 16},${hy} L${hx - 20},${hy}`} />
        <path className="kd-head" d={`M${hx - 22},${hy - 5} L${hx - 12},${hy} L${hx - 22},${hy + 5} Z`} />
        <path className="kd-arrow kd-arrow-thin" d={`M${bx},${hy} L${bx},${hy - 20}`} /><path className="kd-head" d={`M${bx - 4},${hy - 19} L${bx},${hy - 27} L${bx + 4},${hy - 19} Z`} />
        <text className="kd-t" x={bx} y={hy - 33} textAnchor="middle">{WORDS.sweat}<tspan className="kd-t-n" dx="4">{v.other}</tspan></text>
        {/* the jugs' names under them, the diet's amount with the In */}
        <text className="kd-t kd-t-name" x={xi} y={jb + 17}>{WORDS.inWord}<tspan dx="6">{v.naIn}</tspan></text>
        <text className="kd-t kd-t-quiet" x={xi} y={jb + 32}>{`${WORDS.diet} (${v.grams} ${WORDS.grams})`}</text>
        <text className="kd-t kd-t-name" x={ux} y={jb + 17} textAnchor="middle">{WORDS.outWord}</text>
        <text className="kd-t kd-t-quiet" x={ux} y={jb + 32} textAnchor="middle">{WORDS.urineSmall}</text>
        <text className="kd-t" x={rl} y={0} style={atY(Math.max(v.own / 2, 4))}>{WORDS.kidney}<tspan className="kd-t-n" dx="4">{v.own}</tspan></text>
        <text className="kd-t kd-fade" data-on={v.diuWord ? '' : undefined} x={rl} y={0} style={atY(v.own + v.diu / 2)}>{WORDS.diuretic}<tspan className="kd-t-n" dx="4">{v.diu}</tspan></text>
        <text className="kd-t kd-t-kept kd-fade" data-on={v.retainedWord ? '' : undefined}
          x={rl} y={0} style={atY(v.own + v.diu + v.retained / 2)}>{WORDS.retained}<tspan dx="4">{v.retained}</tspan></text>
      </svg>
    </div>
  );
}

/** The Blood picture's frame (round 14 mock 1, at the iPhone 18 Pro's screen width, the Sodium picture's height): the left kidney large at the right, its hilum facing the midline. */
const BP = (() => {
  const w = 320, h = 216, sc = Math.min(1.15, (h - 20) / 170), X = w - 100 * sc - 12, Y = (h - 160 * sc) / 2 - 4, A = 70, V = 90;
  return { w, h, sc, X, Y, hx: X + 22 * sc, ay: Y + A * sc, vy: Y + V * sc, A, V };
})();
const BLOOD_FIG = kidneySvg(BP.X, BP.Y, BP.sc, 'kd-kidb', true) + kidneyVesselsSvg(BP.X, BP.Y, BP.sc, BP.A, BP.V, true);

/** The Blood view's screen (Mohammad's pick 1, round 14, 7 Dec 2026: "show the renal artery and veins on the kidney picture"): the renal artery in and the renal vein out at the hilum, each
 *  fading to nothing toward the midline, branching between the pyramids; the ureter leaving below; the belly pressing on the ring. Words at the left: the artery over it, the vein under it,
 *  the perfusion step between them, the IAP at the top. Its header is the renal perfusion, its row the renal blood flow. */
export function BloodScreen({ v }: { v: KidneyView }) {
  const { w, h, sc, X, Y, hx, ay, vy } = BP, b = v.blood;
  const U = `M${X + 21 * sc},${Y + 80 * sc} C${X + 2 * sc},${Y + 82 * sc} ${X + 4 * sc},${Y + 112 * sc} ${X + 8 * sc},${h + 2}`;
  const iapN = b && Number.isFinite(Number(b.iap.n)) ? Number(b.iap.n) : 5;
  return (
    <div className="kd-screen" data-part="screen">
      <div className="kd-top"><span className="kd-title">{WORDS.perf}</span>{b ? <Read r={b.perf} big /> : null}</div>
      <svg className="kd-pic" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={b ? `${WORDS.artery} ${b.art.n}, ${WORDS.vein} ${b.vein.n} ${WORDS.mmHg}` : WORDS.perf}>
        <defs>
          <linearGradient id="kd-fade-l" gradientUnits="userSpaceOnUse" x1="44" y1="0" x2="-2" y2="0">
            <stop className="kd-mask-on" offset="0" /><stop className="kd-mask-off" offset="1" /></linearGradient>
          <mask id="kd-mask-l" maskUnits="userSpaceOnUse" x="-10" y="0" width={w + 20} height={h}><rect x="-10" y="0" width={w + 20} height={h} fill="url(#kd-fade-l)" /></mask>
          <linearGradient id="kd-fade-d" gradientUnits="userSpaceOnUse" x1="0" y1={Y + 130 * sc} x2="0" y2={h + 2}>
            <stop className="kd-mask-on" offset="0" /><stop className="kd-mask-off" offset="1" /></linearGradient>
          <mask id="kd-mask-d" maskUnits="userSpaceOnUse" x="0" y="0" width={w} height={h + 4}><rect x="0" y="0" width={w} height={h + 4} fill="url(#kd-fade-d)" /></mask>
        </defs>
        <g mask="url(#kd-mask-d)"><path className="kd-ureter-c" d={U} /><path className="kd-ureter" d={U} /></g>
        <g dangerouslySetInnerHTML={{ __html: iapRingSvg(X, Y, sc, iapN, true) + BLOOD_FIG }} />
        <g mask="url(#kd-mask-l)">
          <path className="kd-ves-c kd-ves-v" d={`M${hx + 1},${vy} L-2,${vy}`} /><path className="kd-ves kd-ves-v" d={`M${hx + 1},${vy} L-2,${vy}`} />
          <path className="kd-ves-c kd-ves-a" d={`M${hx + 1},${ay} L-2,${ay}`} /><path className="kd-ves kd-ves-a" d={`M${hx + 1},${ay} L-2,${ay}`} />
        </g>
        {b ? <>
          <text className="kd-t" x={0} y={ay - 26}>{WORDS.artery}</text><ReadSvg x={0} y={ay - 10} r={b.art} />
          <text className="kd-t" x={0} y={vy + 22}>{WORDS.vein}</text><ReadSvg x={0} y={vy + 38} r={b.vein} />
          <path className="kd-arrow kd-arrow-thin" d={`M4,${ay + 6} L4,${vy - 6} M1,${ay + 9} L4,${ay + 6} L7,${ay + 9} M1,${vy - 9} L4,${vy - 6} L7,${vy - 9}`} />
          <text className="kd-t" x={12} y={(ay + vy) / 2 + 4}>{WORDS.perfStep}</text>
          <text className="kd-t" x={0} y={14}>{WORDS.iap}</text><ReadSvg x={0} y={30} r={b.iap} />
        </> : null}
      </svg>
    </div>
  );
}
/** A reading inside a picture: the HTML reading itself (number, chevron, unit, normal), its baseline at (x, y), so the picture and the header read alike. */
function ReadSvg({ x, y, r }: { x: number; y: number; r: Reading }) {
  return <foreignObject x={x} y={y - 15} width={190} height={20}><div className="kd-fo"><Read r={r} /></div></foreignObject>;
}

/** The Fluid view's screen (Mohammad's pick 4, round 14, 7 Dec 2026: "ins and outs on EMR looks better"): the last 24 hours' intake and output in mL as the EMR's flowsheet prints them,
 *  totals and the net, then where the volume above dry weight sits. */
export function FluidScreen({ v }: { v: KidneyView }) {
  const max = Math.max(1, ...v.dryParts.map((p) => p.v));
  const row = (k: string, n: string, strong = false): ReactNode => <div className="kd-fs-row" data-strong={strong ? '' : undefined}><span>{k}</span><b data-tabular="">{n}</b></div>;
  return (
    <div className="kd-screen" data-part="screen">
      <div className="kd-top"><span className="kd-title">{WORDS.dry}</span><Read r={v.dryR} big /></div>
      {/* two halves, one under the other; side by side on a phone held sideways (kidney.css data-side): the day's books, then the net and where the extra sits */}
      <div className="kd-fs">
        <div className="kd-fs-half">
          <div className="kd-fs-band"><span>{WORDS.intakeBand}</span><small>{WORDS.ml}</small></div>
          {row(WORDS.dietIso, v.inML)}
          <div className="kd-fs-band"><span>{WORDS.outputBand}</span><small>{WORDS.ml}</small></div>
          {row(WORDS.urineRow, v.urineML)}{row(WORDS.sweat, v.otherML)}{row(WORDS.totalOut, v.outML, true)}
        </div>
        <div className="kd-fs-half">
          <div className="kd-fs-row kd-fs-net" data-strong=""><span>{WORDS.net}</span><Read r={v.netR} /></div>
          <div className="kd-fs-band"><span>{WORDS.whereBand}</span><small>{WORDS.litres}</small></div>
          {v.dryParts.map((p) => (
            <div key={p.name} className="kd-fs-row"><span>{p.name}</span><i className="kd-fs-bar" style={{ transform: `scaleX(${(p.v / max).toFixed(4)})` }} /><b data-tabular="">{p.n}</b></div>
          ))}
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
  const [tab, setTab] = useState<KidneyTab>('blood');
  if (!v) return <p className="ctl-sub">{WORDS.waiting}</p>;
  const views: { id: KidneyTab; screen: ReactNode; figs: [string, Reading][] }[] = [
    // (Blood stands once the engine gives the kidney's perfusion: kidneyRead perf, null before the disease clock has run a day or on an engine without it)
    ...(v.blood ? [{ id: 'blood' as const, screen: <BloodScreen v={v} />, figs: [[WORDS.rbf, v.blood.rbf]] as [string, Reading][] }] : []),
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
