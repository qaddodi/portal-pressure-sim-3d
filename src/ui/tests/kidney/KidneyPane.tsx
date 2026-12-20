// Tests > Kidney (Mohammad's pick B, 7 Dec 2026; docs/approved/kidney-card.md), built as the one instrument layout (docs/approved/instrument-layout.md): the head is the one raised control,
// Blood | Sodium | Fluid (round 14 picks 1 and 4, 7 Dec 2026; Sodium round 18 C2, 8 Dec 2026);
// the screen is the view's picture with its own reading in its top line; the figures are ruled rows; Diuretics is the one settings row; the line says what the model has not.
// Both views stand in the same cell, the one not shown faded out, so the card is the height of the taller from the first frame and never changes size when the view changes.
// Its look is its own sheet, kidney.css beside this file: a host gives the root its box and nothing else.
import { type ReactNode } from 'react';
import { Row } from '../../surface/Row.tsx';
import { Seg } from '../../surface/Seg.tsx';
import { latest } from '../../../engine/index.ts';
import { updateParams } from '../../action/params.ts';
import { fadeAttrs } from '../../fade.tsx';
import { metricsOf, paramsNow } from '../frame.ts';
import { kidneyView, WORDS, type KidneyTab, type KidneyView, type NaPart, type Reading } from './model.ts';
import { iapRingSvg } from './kidney-figure.ts';
import { BP, BLOOD_FIG, MAP_FLOOR, MAP_LABEL_Y, MAP_LEADER, READING_X, NA_NAME, NA_ORDER, NO_READING, bloodOf, heroW, naOf, splitOf } from './derive.ts';
import './kidney.css';
import { useView } from '../views.ts';
import { shallow } from '../../live/live.ts';
import { Live, LiveRoot, useLiveSel, useLiveStore } from '../../live/live.tsx';

/** The view of the newest frame. */
function viewNow(): KidneyView | null {
  const m = metricsOf(latest.frame), p = paramsNow();
  return kidneyView(m?.kidney ?? null, m?.ascites?.volume, !!p?.diuretics, m?.ascites?.iap);
}

// Every number the screens print is a slot of the one view (live/live.tsx): React builds the layout once and a model frame writes only what changed.
const K = Live<KidneyView>;
const sel = <T,>(f: (v: KidneyView) => T, fallback: T) => (v: KidneyView | null): T => (v ? f(v) : fallback);
type At = (v: KidneyView) => Reading;
const blood = (k: 'art' | 'vein' | 'perf' | 'iap' | 'rbf'): At => (v) => v.blood?.[k] ?? NO_READING;

/** One figure row: the name at the left, the number with its unit at the right. */
function Fig({ k, at }: { k: string; at: At }) {
  return <div className="kd-fig"><dt className="kd-k">{k}</dt><dd className="kd-v"><Read at={at} /></dd></div>;
}

/** A reading with its normal: the number (caution ink and an arrow the way it lies when outside), its unit, its normal in brackets (Mohammad, 7 Dec 2026, round 12). `size`: the view's
 *  answer ('hero', 32) or a reading ('read', 20); unset, a figure row's (round 19, 9 Dec 2026: the one type ladder). */
function Read({ at, size }: { at: At; size?: 'hero' | 'read' }) {
  const unit = useLiveSel<KidneyView, string>(sel((v) => at(v).unit, ''));
  return (
    <K className="kd-read" data-size={size} attrs={(v) => ({ 'data-dir': at(v).dir ? (at(v).dir > 0 ? 'up' : 'down') : undefined })}>
      <K as="b" data-tabular="" text={(v) => at(v).n} />
      {/* the way it lies: an arrow in the number's own face and weight, set tight after it (Mohammad, 7 Dec 2026: the drawn chevrons "look so bad") */}
      <K as="i" className="kd-arw" aria-hidden="true" text={(v) => (at(v).dir > 0 ? '↑' : at(v).dir < 0 ? '↓' : '')} />
      {unit ? <small>{unit}</small> : null}<K as="small" className="kd-range" text={(v) => at(v).range} />
    </K>
  );
}

const pct = (f: number): Record<string, string> => ({ transform: `translateX(${(f * 100).toFixed(3)}%)` });

/** The Sodium view's screen (Mohammad's pick C2, round 18, 8 Dec 2026: "C2 do it"): the balance said first, in words; then one bar, the day's sodium intake, cut by where it goes: non-urinary,
 *  the kidney's own, the diuretic's, and what is retained (hatched, the bar's rest). A part wide enough names itself inside (name over number); a narrower one carries its number and is named
 *  under the bar. The urine sodium is bracketed under its two parts; the foot says what the balance does to the ascites. The parts glide: each fill is the bar scaled from its left end
 *  (transform only), the hatch is the bar's own ground, so what the fills leave uncovered is the retained part. */
export function SodiumScreen() {
  return (
    <div className="kd-screen kd-screen-na" data-part="screen">
      <div className="kd-na-top">
        <K as="b" className="kd-na-head" attrs={(v) => ({ 'data-warm': v.na.warm ? '' : undefined })} text={(v) => v.na.head} />
        <K className="kd-na-sub" text={(v) => v.na.sub} />
      </div>
      <K as="div" className="kd-na" role="img" attrs={(v) => ({ 'aria-label': `${WORDS.naIntake} ${v.naIn}: ${v.na.sub} ${v.na.foot}` })}>
        <div className="kd-na-cap"><span>{WORDS.naIntake}<K as="b" data-tabular="" text={(v) => v.naIn} /></span><small>{WORDS.naDay}</small></div>
        <div className="kd-na-bar">
          {/* the fills, the widest under: each reaches from the bar's left end to its part's right end */}
          {(['diu', 'own', 'other'] as const).map((id) => <K as="i" key={id} className="kd-na-fill" data-p={id} style={(v) => ({ transform: `scaleX(${naOf(v).ends[id].toFixed(4)})` })} />)}
          {(['own', 'diu', 'kept'] as NaPart[]).map((id) => (
            <K as="i" key={id} className="kd-na-at kd-na-cut" attrs={(v) => ({ 'data-on': v.na.parts[id].v > 0 ? '' : undefined })} style={(v) => pct(v.na.parts[id].x)} />
          ))}
          {NA_ORDER.map((id) => (
            <K as="span" key={id} className="kd-na-at kd-na-in" data-p={id} attrs={(v) => ({ 'data-fit': naOf(v).fit[id] })} style={(v) => pct(v.na.parts[id].x)}>
              <span className="kd-na-in-two">{NA_NAME[id]}<K as="b" data-tabular="" text={(v) => v.na.parts[id].v} /></span>
              <K as="b" className="kd-na-in-num" data-tabular="" text={(v) => v.na.parts[id].v} />
            </K>
          ))}
        </div>
        <div className="kd-na-names">
          {NA_ORDER.map((id) => (
            <K as="span" key={id} className="kd-na-at kd-na-name" data-p={id} attrs={(v) => ({ 'data-on': naOf(v).under[id] ? '' : undefined })}
              style={(v) => pct(naOf(v).under[id]?.x ?? v.na.parts[id].x)} text={(v) => naOf(v).under[id]?.word ?? NA_NAME[id].toLowerCase()} />
          ))}
        </div>
        <div className="kd-na-brace" aria-hidden="true">
          <K as="i" className="kd-na-at kd-na-tick" style={(v) => pct(v.na.urine.x)} />
          <K as="i" className="kd-na-at kd-na-tick" style={(v) => pct(Math.min(0.999, v.na.urine.x + v.na.urine.w) - 0.004)} />
          <K as="i" className="kd-na-span" style={(v) => ({ transform: `translateX(${(v.na.urine.x * 100).toFixed(3)}%) scaleX(${Math.max(0.004, v.na.urine.w).toFixed(4)})` })} />
        </div>
        <div className="kd-na-foot">
          <K className="kd-na-at kd-na-urine" style={(v) => pct(v.na.urine.x)}>{WORDS.urineNa}<K as="b" data-tabular="" text={(v) => v.una} /></K>
        </div>
        <K className="kd-na-end" attrs={(v) => ({ 'data-warm': v.na.warm ? '' : undefined, 'data-at': naOf(v).footAt })} text={(v) => v.na.foot} />
      </K>
    </div>
  );
}

/** The vessels' paths in the nested frame: a straight run from far left to the bend, and the bend as a unit S (0 to 1 down) that a vertical scale stretches to the hilum, stroked at one
 *  width whatever the scale (non-scaling-stroke), so a change of pressure glides as a transform. */
const RUN = `M-2000,0 H${(BP.xb - 6 + 0.5).toFixed(2)}`;
const BEND = `M${(BP.xb - 6).toFixed(2)},0 C${(BP.xb + BP.bend * 0.15).toFixed(2)},0 ${(BP.x1 - BP.bend * 0.55).toFixed(2)},1 ${BP.x1.toFixed(2)},1`;
const perfWords = WORDS.perf.split(' ');
const besidePerf = (v: KidneyView) => ({ x: 22 + heroW(blood('perf')(v)) });
const ty = (y: number): Record<string, string> => ({ transform: `translateY(${y.toFixed(2)}px)` });

/** A reading drawn in the picture (SVG text, so it moves with the picture's transforms on every browser): number, arrow, unit, normal, as Read prints them. */
function ReadT({ x, y, at, hero = false }: { x: number; y: number; at: At; hero?: boolean }) {
  const gap = hero ? 6 : 4;
  // (which of its parts stand: the number always; the arrow, the unit and the normal when the reading has them)
  const has = useLiveSel<KidneyView, string>(sel((v) => `${at(v).dir ? 1 : 0}${at(v).unit ? 1 : 0}${at(v).range ? 1 : 0}`, '000'));
  return (
    <K as="text" className="kd-rt" data-hero={hero ? '' : undefined} x={x} y={y} attrs={(v) => ({ 'data-dir': at(v).dir ? '' : undefined })}>
      <K as="tspan" className="kd-rt-n" text={(v) => at(v).n} />{has[0] === '1' ? <K as="tspan" className="kd-rt-n kd-rt-arw" dx={1} text={(v) => (at(v).dir > 0 ? '↑' : '↓')} /> : null}
      {has[1] === '1' ? <K as="tspan" className="kd-rt-u" dx={gap} text={(v) => at(v).unit} /> : null}
      {has[2] === '1' ? <K as="tspan" className="kd-rt-r" dx={gap - 1} text={(v) => at(v).range} /> : null}
    </K>
  );
}

/** The kidney's picture and the IAP ring about it: redrawn as a string when the whole-mmHg pressure changes, which is not a frame's business. */
function IapRing() {
  const n = useLiveSel<KidneyView, number>(sel((v) => bloodOf(v).iapN, 5));
  return <g dangerouslySetInnerHTML={{ __html: iapRingSvg(BP.X, BP.Y, BP.sc, n, true) + BLOOD_FIG }} />;
}

/** The Blood view's screen (round 19 pick B): the IAP on the top line; the picture, the perfusion standing between the vessels; Renal blood flow at the foot. */
export function BloodScreen() {
  const has = useLiveSel<KidneyView, boolean>(sel((v) => !!v.blood, false));
  const { h, X, Y, sc, ay, vy } = BP;
  const U = `M${X + 21 * sc},${Y + 80 * sc} C${X + 2 * sc},${Y + 82 * sc} ${X + 4 * sc},${Y + 112 * sc} ${X + 8 * sc},${h + 2}`;
  const vessel = (at: 'yA' | 'yV', hy: number, cls: string): ReactNode => (
    <K as="g" className="kd-ves-g" style={(v) => ty(bloodOf(v)[at])}>
      <path className={`kd-ves-c ${cls}`} d={RUN} /><path className={`kd-ves ${cls}`} d={RUN} />
      <K as="g" className="kd-ves-g" style={(v) => ({ transform: `scaleY(${(hy - bloodOf(v)[at]).toFixed(3)})` })}>
        <path className={`kd-ves-c ${cls}`} d={BEND} vectorEffect="non-scaling-stroke" /><path className={`kd-ves ${cls}`} d={BEND} vectorEffect="non-scaling-stroke" />
      </K>
    </K>
  );
  return (
    <div className="kd-screen kd-screen-blood" data-part="screen">
      <div className="kd-top"><span className="kd-title">{WORDS.iap}</span>{has ? <Read at={blood('iap')} size="read" /> : null}</div>
      <K as="svg" className="kd-pic" width="100%" height={h} role="img"
        attrs={(v) => ({ 'aria-label': v.blood ? `${WORDS.artery} ${v.blood.art.n}, ${WORDS.vein} ${v.blood.vein.n}, ${WORDS.perf} ${v.blood.perf.n} ${WORDS.mmHg}` : WORDS.perf })}>
        <defs>
          <linearGradient id="kd-fade-l" gradientUnits="userSpaceOnUse" x1="44" y1="0" x2="-2" y2="0">
            <stop className="kd-mask-on" offset="0" /><stop className="kd-mask-off" offset="1" /></linearGradient>
          <mask id="kd-mask-l" maskUnits="userSpaceOnUse" x="-10" y="-20" width="4000" height={h + 40}><rect x="-10" y="-20" width="4000" height={h + 40} fill="url(#kd-fade-l)" /></mask>
          <linearGradient id="kd-fade-d" gradientUnits="userSpaceOnUse" x1="0" y1={Y + 130 * sc} x2="0" y2={h + 2}>
            <stop className="kd-mask-on" offset="0" /><stop className="kd-mask-off" offset="1" /></linearGradient>
          <mask id="kd-mask-d" maskUnits="userSpaceOnUse" x="-400" y="0" width="420" height={h + 4}><rect x="-400" y="0" width="420" height={h + 4} fill="url(#kd-fade-d)" /></mask>
        </defs>
        {has ? <g transform={`translate(-${MAP_LEADER},0)`} stroke="var(--caution)" strokeWidth="1" strokeDasharray="3 3" opacity="0.55">
          <line x1={12 + MAP_LEADER} x2="100%" y1={MAP_FLOOR} y2={MAP_FLOOR} />
          <svg x="100%" width="1" height={h} overflow="visible"><path fill="none" d={`M0,${MAP_FLOOR} V${MAP_LABEL_Y - 4} h5`} /></svg>
        </g> : null}
        <g mask="url(#kd-mask-l)">
          <svg x="100%" y="0" width="1" height={h} overflow="visible">
            <g mask="url(#kd-mask-d)"><path className="kd-ureter-c" d={U} /><path className="kd-ureter" d={U} /></g>
            <IapRing />
            {vessel('yV', vy, 'kd-ves-v')}{vessel('yA', ay, 'kd-ves-a')}
          </svg>
        </g>
        {has ? <>
          {/* Baveno VIII 4.6 MAP 65 floor reference line on the shared mmHg axis. 16 Dec: it said "hold", which read as advice to hold the beta-blocker; */}
          {/* the line is the lower limit the MAP stays above. */}
          <text x="100%" dx={-6} y={MAP_LABEL_Y} textAnchor="end" className="kd-t" fill="var(--text-3)" opacity="0.75">MAP 65 floor</text>
          {/* the gap: a double arrow from vessel to vessel, its shaft a unit line stretched by a scale, its heads carried by translation */}
          <K as="path" className="kd-arrow kd-gap" d="M4,0 V1" vectorEffect="non-scaling-stroke"
            style={(v) => ({ transform: `translateY(${(bloodOf(v).yA + 7).toFixed(2)}px) scaleY(${(bloodOf(v).yV - bloodOf(v).yA - 15).toFixed(3)})` })} />
          <K as="path" className="kd-arrow kd-gap" d="M1,3 L4,0 L7,3" style={(v) => ty(bloodOf(v).yA + 7)} />
          <K as="path" className="kd-arrow kd-gap" d="M1,-3 L4,0 L7,-3" style={(v) => ty(bloodOf(v).yV - 8)} />
          <K as="g" className="kd-wd" style={(v) => ty(bloodOf(v).artAt)}>
            <K as="text" className="kd-t" x={READING_X} y={-30} attrs={(v) => ({ 'data-off': v.blood?.art.dir ? '' : undefined })}>{WORDS.artery}</K>
            <ReadT x={READING_X} y={-9} at={blood('art')} /></K>
          <K as="g" className="kd-wd" style={(v) => ty(bloodOf(v).veinAt)}>
            <K as="text" className="kd-t" x={READING_X} y={25} attrs={(v) => ({ 'data-off': v.blood?.vein.dir ? '' : undefined })}>{WORDS.vein}</K>
            <ReadT x={READING_X} y={47} at={blood('vein')} /></K>
          <K as="g" className="kd-wd" style={(v) => ty(bloodOf(v).mid)}>
            {/* over the number where the gap holds both, beside it where it does not; the two crossfade */}
            <K as="g" className="kd-hero" attrs={(v) => ({ 'data-on': bloodOf(v).stacked ? '' : undefined })}>
              <text className="kd-t" x={16} y={-9}>{WORDS.perf}</text><ReadT x={16} y={21} at={blood('perf')} hero />
            </K>
            <K as="g" className="kd-hero" paintOrder="stroke" stroke="var(--surface-2)" strokeWidth={4} strokeLinejoin="round"
              attrs={(v) => ({ 'data-on': bloodOf(v).stacked ? undefined : '' })}>
              <ReadT x={16} y={11} at={blood('perf')} hero />
              <K as="text" className="kd-t" y={-3} attrs={besidePerf}>{perfWords[0]}<K as="tspan" y={12} attrs={besidePerf}>{perfWords[1]}</K></K>
            </K>
          </K>
        </> : null}
      </K>
      {has ? <div className="kd-foot"><span className="kd-k-foot">{WORDS.rbf}</span><Read at={blood('rbf')} size="read" /></div> : null}
    </div>
  );
}

/** The split of the volume above dry weight: each part's name over its number, under its own part (derive.ts splitOf). */
function FluidSplit() {
  return (
    <K as="div" className="kd-split" role="img" attrs={(v) => ({ 'aria-label': `${WORDS.dry}: ${splitOf(v).map((p) => `${p.name} ${p.n}`).join(', ')} ${WORDS.litres}` })}>
      <div className="kd-split-bar">
        {[2, 1, 0].map((i) => <K as="i" key={i} className="kd-split-fill" data-i={i} style={(v) => ({ transform: `scaleX(${splitOf(v)[i]!.end.toFixed(4)})` })} />)}
        {[1, 2].map((i) => <K as="i" key={i} className="kd-na-at kd-split-cut" attrs={(v) => ({ 'data-on': splitOf(v)[i]!.end > 0 ? '' : undefined })} style={(v) => pct(splitOf(v)[i]!.x)} />)}
      </div>
      <div className="kd-split-names">
        {[0, 1, 2].map((i) => (
          <K as="span" key={i} className="kd-na-at kd-split-name" style={(v) => pct(splitOf(v)[i]!.nx)}>
            <K text={(v) => splitOf(v)[i]!.name} /><K as="b" data-tabular="" text={(v) => splitOf(v)[i]!.n} />
          </K>
        ))}
      </div>
    </K>
  );
}

/** The Fluid view's screen (round 19 pick B, "answer, then where, then the sheet"): the volume above dry weight as the view's answer; straight under it what it is made of; then the last
 *  24 hours' intake and output in mL as the EMR's flowsheet prints them (round 14 pick 4), ending on the net. */
export function FluidScreen() {
  const row = (k: string, n: (v: KidneyView) => string, strong = false): ReactNode => (
    <div className="kd-fs-row" data-strong={strong ? '' : undefined}><span>{k}</span><K as="b" data-tabular="" text={n} /></div>
  );
  return (
    <div className="kd-screen kd-screen-fluid" data-part="screen">
      <div className="kd-top kd-top-hero"><span className="kd-title">{WORDS.dry}</span><Read at={(v) => v.dryR} size="hero" /></div>
      {/* two halves, one under the other; side by side on a phone held sideways (kidney.css data-side): where the extra sits, then the day's books ending on the net */}
      <div className="kd-fs">
        <div className="kd-fs-half"><FluidSplit /></div>
        <div className="kd-fs-half">
          <div className="kd-fs-band"><span>{WORDS.intakeBand}</span><small>{WORDS.ml}</small></div>
          {row(WORDS.dietIso, (v) => v.inML)}
          <div className="kd-fs-band"><span>{WORDS.outputBand}</span><small>{WORDS.ml}</small></div>
          {row(WORDS.urineRow, (v) => v.urineML)}{row(WORDS.sweat, (v) => v.otherML)}{row(WORDS.totalOut, (v) => v.outML, true)}
          <div className="kd-fs-row kd-fs-net" data-strong=""><span>{WORDS.net}</span><Read at={(v) => v.netR} size="read" /></div>
        </div>
      </div>
    </div>
  );
}

interface PaneIn { side?: boolean; tight?: boolean; noteAside?: boolean }
/** What the pane's layout is made of (tests/live-panes.test.ts: it holds still while only numbers move): a view, whether Blood stands, the diuretics switch. */
export const kidneyShape = (v: KidneyView | null) => ({ has: !!v, hasBlood: !!v?.blood, diuretics: !!v?.diuretics });

/** `side`: a phone on its side, where the pane stands in two columns (pane-need.ts NEEDS.kidney.side; kidney.css data-side). `tight` and `noteAside`: the Tests sheet's steps where it is short
 *  (pane-need.ts resolveNeed): the parts a step closer, then the line and the Diuretics row's doses step aside, easing their room back. */
export function KidneyPane(props: PaneIn) {
  const store = useLiveStore<KidneyView>(viewNow);
  return <LiveRoot store={store}><KidneyBody {...props} /></LiveRoot>;
}

function KidneyBody({ side = false, tight = false, noteAside = false }: PaneIn) {
  // (React builds what the layout is made of; every number is a slot)
  const { has, hasBlood, diuretics } = useLiveSel(kidneyShape, shallow);
  // (the view is held while the tab is away, views.ts: the pane unmounts when another tab is picked)
  const [tab, setTab] = useView<KidneyTab>('kidney', 'blood', ['blood', 'sodium', 'fluid']);
  if (!has) return <p className="ctl-sub">{WORDS.waiting}</p>;
  const views: { id: KidneyTab; screen: ReactNode; figs: [string, At][] }[] = [
    // (Blood stands when the engine gives the kidney's perfusion: kidneyRead perf, from the first frame since engine 0377808 (it waited for the clock's first day, so a new patient had no Blood tab))
    // (round 19 pick B: Renal blood flow is the Blood screen's foot, so Blood has no figure rows)
    ...(hasBlood ? [{ id: 'blood' as const, screen: <BloodScreen />, figs: [] as [string, At][] }] : []),
    { id: 'sodium', screen: <SodiumScreen />, figs: [[WORDS.renin, (v) => v.reninR]] },
    { id: 'fluid', screen: <FluidScreen />, figs: [] },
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
            {x.figs.length ? <dl className="kd-figs" data-part="figures">{x.figs.map(([k, at]) => <Fig key={k} k={k} at={at} />)}</dl> : null}
          </div>
        ))}
      </div>
      <div className="kd-sets" data-part="settings">
        {/* the surface's one row (surface/Row.tsx: the name, its quiet line, the switch at the end), ruled as the figures above it */}
        <Row className="kd-row rw-line-beside" name={WORDS.diuretics} title={WORDS.diureticsTip} end={{ kind: 'switch', on: diuretics }}
          line={<span className="kd-line" {...fadeAttrs(!noteAside, 'y')}><span className="fade-in">{WORDS.diureticsSub}</span></span>}
          onClick={() => updateParams((p) => { p.diuretics = !p.diuretics; return p; }, { label: WORDS.diuretics })} />
      </div>
      <div className="kd-note" data-part="line" {...fadeAttrs(!noteAside, 'y')}><p className="fade-in kd-note-p">{WORDS.line}</p></div>
    </div>
  );
}
