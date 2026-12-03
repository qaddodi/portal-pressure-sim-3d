// Tests > FibroScan (2D fibroscan.js): one simulated transient-elastography panel. The median stiffness E in kPa (the model's liver stiffness, or on the spleen's 100 Hz probe its spleen stiffness),
// the shear-wave elastogram (a moving map drawn by the GPU under the words, in the chart pool's own WebGL2 context: no context of the pane's own), the fitted line, the exam's name, and under it the
// stiffness bar with Baveno VIII's cut-offs (the B10 stiff card). Liver | Spleen (the head) sits above the map. The map runs only while the Tests card is on this pane; paused or under Reduce Motion
// it is drawn once and held. The number it shows is also what the figure's FibroScan probe shows (probe-state.ts).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { clock, DOM } from '../../../clock/frame.ts';
import { latest, useEngine } from '../../../engine/index.ts';
import { fibroRows } from '../readings-rows.ts';
import { Chart, type ChartCtx } from '../../charts/Chart.tsx';
import type { ChartPainter } from '../../charts/painter.ts';
import { onZoomK } from '../../cards/zoom-k.ts';
import { StiffCard } from '../../charts/stiff/StiffCard.tsx';
import { stiffNote } from '../../charts/stiff/model.ts';
import type { PaneProps } from '../TestsLayer.tsx';
import { useTests } from '../store.ts';
import { metricsOf } from '../frame.ts';
import { ctxOf } from './ctx.ts';
import { useSlidePin, pinnedStiff, slideFp } from '../slide/pin.ts';
import { RATE } from '../../deck/from2d/table-marks.js';
import { fix1 } from '../copied/num.copied.js';
import { fibroscanLabel } from '../copied/instrument-aria.copied.js';
import { ORGAN, ORGAN_WORDS, shearSpeed, elastogramInputs } from './copied/fibro-model.copied.js';
import { elastogramUnder } from './copied/fibro-gl.copied.js';
import { createFollow } from '../readouts/copied/display-state.copied.js';
import { fibroFrame, layoutOf, driftOf, MAP_RADIUS, type OrganId, type Layout } from './model.ts';
import { setFibroProbe } from './probe-state.ts';
import { Cv, useCv, usePaneHost } from '../Cv.tsx';
import { fadeAttrs } from '../../fade.tsx';
import { reduced } from '../../a11y/motion.ts';
import { Seg } from '../../surface/Seg.tsx';
import './fibro.css';

const TAG = 'fibro';
const { F: FIELDS, NB, t0: WAVE_T0 } = elastogramInputs();
const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);
const reducedMotion = reduced;

// the simulation's clock for the picture (2D clock.js simTime): it stops while the model is paused and carries on from the same value on resume
let acc = 0, lastReal: number | null = null;
function simTime(now: number, running: boolean): number {
  if (lastReal !== null && running) acc += Math.min(Math.max(now - lastReal, 0), 200);
  lastReal = now;
  return acc / 1000;
}

interface Reading { lsm: number | null; ssm: number | null; plt: number | null; ctx: 'congested' | 'vascular' | null; word: { liver: string; spleen: string } }
function readingNow(slide = false): Reading {
  const m = metricsOf(latest.frame);
  // (a slide's card shows the slide's own settled stiffness, the tiles' and the words' number; the live value swings with each beat)
  const pl = slide ? pinnedStiff('liver') : null, ps = slide ? pinnedStiff('spleen') : null;
  const lsm = pl ?? (Number.isFinite(m?.lsm) ? (m.lsm as number) : null), ssm = ps ?? (Number.isFinite(m?.ssm) ? (m.ssm as number) : null);
  const plt = Number.isFinite(m?.spleen?.platelets) ? (m.spleen.platelets as number) : null;
  return {
    lsm, ssm, plt, ctx: ctxOf(slide ? slideFp() : null, m),
    word: { liver: lsm == null ? '' : (RATE.lsm(lsm, m) as string[])[1] ?? '', spleen: ssm == null ? '' : (RATE.ssm(ssm, m) as string[])[1] ?? '' },
  };
}

export function FibroPane({ plot, noteAside = false, slide = false, bar = true, platelets = false, organ: organAs }: PaneProps & { /** a slide card's own organ (its back's choice, docs/approved/card-edit.md); unset: the Tests card's */ organ?: OrganId; /** a slide's data card: the slide's own numbers (slide/pin.ts), no Liver/Spleen switch (2D createFibroScan switcher: false) */ slide?: boolean; /** a slide's tool.bar === false leaves the stiffness bar out; platelets: the slide's tiles name `plt` (the bar then says the platelets too) */ bar?: boolean; platelets?: boolean }) {
  useSlidePin((s) => s.n);
  const testsOrgan = useTests((s) => s.fibro), setFibro = useTests((s) => s.setFibro), organ = organAs ?? testsOrgan;
  // the reading, as text: the pane re-renders only when a number or a word changes
  const json = useEngine((s) => { void s.frames; return JSON.stringify(readingNow(slide)); });
  const r = useMemo(() => JSON.parse(json) as Reading, [json]);
  const model = organ === 'liver' ? r.lsm : r.ssm;
  // the map is drawn at the size the 2D stylesheet gives its box (.chart-box.fibroscan-box: 1.25 to 1 beside the tiles, the height left on a sheet), read by an observer
  const h0 = Math.max(200, Math.round(plot)), cv = useCv(h0), h = cv.h, host = usePaneHost(), isSlide = slide || host.slide;
  const [shownTxt, setShownTxt] = useState(model == null ? '–' : fix1(model));

  const painter = useRef<ChartPainter | null>(null), ctxRef = useRef<ChartCtx | null>(null);
  const live = useRef({ organ: organ as OrganId, model, last: model ?? 10, h, txt: shownTxt });
  live.current.organ = organ; live.current.h = h; if (model != null) live.current.last = model; live.current.model = model;
  const follow = useRef(createFollow({ small: 0.05, eps: 0.01 }));
  const lay = useRef<{ key: string; L: Layout } | null>(null);
  const dirty = useRef(true), lastSt = useRef(0), snap = useRef(true);
  const under = useMemo(() => {
    const u = elastogramUnder(FIELDS) as ReturnType<typeof elastogramUnder> & { onReady?: () => void };
    u.onReady = () => { dirty.current = true; clock.invalidate(TAG, DOM); };
    return u;
  }, []);

  // one picture of the map's words at the moment `t`, and the map's inputs for the GPU under them
  const paint = useCallback((c: ChartCtx, now: number, running: boolean): { frame: ReturnType<typeof fibroFrame>; txt: string } => {
    const { organ: og, model: mdl, last, h: hh } = live.current;
    const reduce = reducedMotion();
    const st = simTime(now, running), t = reduce ? 3 : st, dt = clamp(st - lastSt.current, 0, 0.2);
    lastSt.current = st;
    const f = follow.current;
    const shown = f.step(mdl ?? last, dt, reduce || !running || snap.current);
    snap.current = false;
    const txt = mdl == null ? '–' : fix1(shown);
    const key = `${c.w}|${hh}|${og}`;
    if (lay.current?.key !== key) lay.current = { key, L: layoutOf(c.w, hh, ORGAN[og].widest) };
    const kpa = mdl == null ? last : shown;
    const dpr = painter.current?.ratio ?? 1;   // (the canvas's own pixel ratio, a card zoom's included)
    under.set({ NB, t0: WAVE_T0, N: clamp(Math.round(Math.max(c.w, hh) * 0.75), 140, 300), c: shearSpeed(driftOf(kpa, t)), t, rad: MAP_RADIUS * dpr, lo: ORGAN[og].lo, hi: ORGAN[og].hi });
    return { frame: fibroFrame({ organ: og, txt, kpa, t }, c.w, hh, c.pal, lay.current.L), txt };
  }, [under]);

  const draw = useCallback((now: number) => {
    const c = ctxRef.current, p = painter.current;
    if (!c || !p) return;
    const running = !!latest.frame?.running;
    const { frame, txt } = paint(c, now, running);
    p.show(frame, false);
    setFibroProbe({ txt, organ: live.current.organ, kpa: live.current.model });
    if (txt !== live.current.txt) { live.current.txt = txt; setShownTxt(txt); }
  }, [paint]);

  // the GPU map under the chart's shapes
  useEffect(() => {
    const p = painter.current;
    p?.setUnder(under);
    return () => { painter.current?.setUnder(null); };
  }, [under]);
  // the loop: every frame while the model runs, otherwise a frame when something changed
  useEffect(() => {
    let hold: { release(): void } | null = null;
    const sync = () => {
      const run = !!latest.frame?.running && !reducedMotion() && !document.hidden;
      if (run && !hold) hold = clock.hold(TAG, { steady: true, draws: 'dom' }); else if (!run && hold) { hold.release(); hold = null; }
    };
    sync();
    const tick = clock.on('tween', (f) => { sync(); if (dirty.current || hold) { dirty.current = false; draw(f.time); } }, 0, { name: 'FibroPane' });
    return () => { tick(); hold?.release(); };
  }, [draw]);
  // a change of exam shows its own number at once, never eased across from the other organ's; any change of what is shown draws again
  useEffect(() => { snap.current = true; dirty.current = true; clock.invalidate(TAG, DOM); }, [organ]);
  useEffect(() => { dirty.current = true; clock.invalidate(TAG, DOM); }, [model, h, json]);
  // a card zoom opened or went home: the canvas has a new pixel ratio, so the map's radius (in canvas pixels) is worked out again
  useEffect(() => onZoomK(() => { dirty.current = true; clock.invalidate(TAG, DOM); }), []);
  // the probe on the figure stops reading when the pane goes
  useEffect(() => () => setFibroProbe({ txt: null, kpa: null }), []);

  const none = model == null;
  const label = fibroscanLabel(organ, none ? null : model, none ? '' : r.word[organ]);
  // The approved layout (docs/approved/instrument-layout.md, FibroScan): the head (Liver | Spleen, the one raised control), the screen (the elastogram, its kPa in its own top line), the
  // approved stiffness bar under it and the line under the bar: the bar's note (the rule of five, the 15 to 25 kPa note, the 100 Hz probe's, or the congested or vascular note; Mohammad,
  // 3 Dec 2026), which steps aside where the sheet has no room for it (pane-need.ts resolveNeed). A slide's card has no head and no line (2D createFibroScan switcher: false; it never drew the
  // note). Its look is fibro.css, the one sheet that names .fibroscan-*; a host sizes the box by [data-box="fibroscan"] and nothing inside it.
  const lsm = none ? null : Math.round(parseFloat(shownTxt) * 10) / 10;
  const rows = ((ORGAN as Record<string, { rows?: [string, string][] }>)[organ]?.rows ?? []);
  const readingRows = fibroRows(organ === 'liver' ? 'Liver' : 'Spleen', none ? null : fix1(model), isSlide ? [] : rows);
  return (
    <>
      {!isSlide && (
        <Seg className="inst-seg fibroscan-organ" label="Organ" value={organ} onChange={(id) => { if (id !== organ) setFibro(id); }}
          options={(ORGAN_WORDS as [OrganId, string][]).map(([id, name]) => ({ value: id, label: name }))} />
      )}
      <div className={`${host.view} fibroscan-view`} data-pane="fibroscan">
        <div className="chart-box fibroscan-box" data-box="fibroscan" data-organ={organ} style={host.box(h0)}>
          <Cv at={cv.ref}>
            <Chart tag={TAG} deps={[organ, h]} label={label} readings={readingRows} painter={painter}
              build={(c) => { ctxRef.current = c; painter.current?.setUnder(under); return paint(c, clock.now(), !!latest.frame?.running).frame; }} />
          </Cv>
        </div>
        {bar ? (
          <div className="fibroscan-bar">
            <StiffCard lsm={lsm} plt={organ === 'liver' && (!isSlide || platelets) ? r.plt : null} organ={organ} ctx={r.ctx} />
          </div>
        ) : null}
        {bar && !isSlide ? (
          <p className="fibroscan-line" {...fadeAttrs(!noteAside, 'y')}><span className="fade-in">{stiffNote(lsm, organ, r.ctx)}</span></p>
        ) : null}
      </div>
    </>
  );
}
