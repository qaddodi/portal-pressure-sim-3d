// Tests > Doppler (2D doppler.js in the dock): pulsed-wave velocity in one vessel as the scanner draws it (a grey-scale spectrum on black, flow toward the transducer above the baseline),
// with the reading a sonographer would report beside it: the direction, the velocity against the vessel's usual range, the waveform pattern, and tiles (Speed, Max, Trough, Pulsatility,
// the portal vein's congestion index, a stent's three gates). The vessel menu, the display (Spectrum, Color, Variance), Invert and the sweep window are the 2D controls.
// The words and judgements are the 2D app's (copied: copied/doppler-*.copied.js); the spectrum is drawn on the GPU by the shared chart drawer (model.ts says how).
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useCompare } from '../../compare/store.ts';
import './doppler-card.css';
import { I } from '../../shell/icons.tsx';
import { clock, DOM } from '../../../clock/frame.ts';
import { onFrame, latest } from '../../../engine/index.ts';
import { dopplerRows } from '../readings-rows.ts';
import { Chart, type ChartCtx } from '../../charts/Chart.tsx';
import { onZoomK } from '../../cards/zoom-k.ts';
import type { ChartPainter } from '../../charts/painter.ts';
import { feed } from '../feed.ts';
import type { PaneProps } from '../TestsLayer.tsx';
import { DopplerModel, WINDOWS, dopplerChartName, usualSpeed, type DopMode, type Gauge, type Report, type Tile } from './model.ts';
import { PAD_L, PAD_R } from './copied/doppler-tables.copied.js';
import { DOPPLER_MODES } from './copied/doppler-colours.copied.js';
import { setDopplerProbe, useDopplerProbe, type Gate } from './probe-state.ts';
import { spectrumUnder } from './spectrum-gl.ts';
import type { BankSpec } from './shape-bank.ts';
import { Cv, useCv, usePaneHost } from '../Cv.tsx';
import { VesselMenu } from './VesselMenu.tsx';
import { Seg } from '../../surface/Seg.tsx';
import { useSlidePin } from '../slide/pin.ts';
import { observeThenFit } from '../../layout/fit-later.ts';
import { fadeAttrs } from '../../fade.tsx';
import { useView } from '../views.ts';

const same = (a: Report | null, b: Report) => !!a && JSON.stringify(a) === JSON.stringify(b);

/** The rows judged against a usual range (they keep a slot for the word, so the number never moves when it comes or goes). */
const judged = (t: Tile): boolean => t.k === 'Speed' || t.k === 'RI' || !!t.seg;
/** The word beside an out-of-range number; the last one is kept while it fades. */
const lastDev = new Map<string, string>();
const devWord = (t: Tile): string => { if (t.dev) lastDev.set(t.k, t.dev); return lastDev.get(t.k) ?? 'low'; };

export function DopplerPane(p: PaneProps & { /** a slide's what-if slider, whose beats the trace reshapes with (shape-bank.ts) */ bank?: BankSpec | null; /** a slide's own options (2D tool: mode, calipers, pair, scale, baseline, waves); the next slide returns to the defaults unless it names them */ options?: Record<string, unknown>; /** a slide's data card: the slide's own steady reading (slide/pin.ts), the stent's three places named but not picked (2D createDoppler pickGate: false) */ slide?: boolean }) {
  const model = useRef<DopplerModel | null>(null);
  if (!model.current) { model.current = new DopplerModel(); model.current.gpu = typeof WebGL2RenderingContext !== 'undefined'; model.current.slide = !!p.slide; if (p.options) model.current.configure(p.options); }
  const m = model.current;
  m.slide = !!p.slide;
  m.setBank(p.bank ?? null);
  const pinN = useSlidePin((s) => s.n);
  const painter = useRef<ChartPainter | null>(null);
  // the display is held while the tab is away (views.ts: the pane, and its model, are made again when the tab comes back); a slide's card keeps its own, set by the slide
  const [mode, setMode] = useView<DopMode>('doppler', m.mode, ['spectrum', 'velocity', 'variance'], !!p.slide);
  m.mode = mode;
  const [invert, setInvert] = useState(m.invert);
  const [sweepIndex, setSweepIndex] = useState(m.sweepIndex);
  // (the report is the pane's first render, not an effect's: tiles, note and gauge empty on the first paint made the card grow when they came, 24 Nov)
  const [rep, setRep] = useState<Report | null>(() => { if (latest.frame) m.ingest(latest.frame); return m.report(); });
  const probe = useDopplerProbe((s) => s.probe);
  const setGate = useDopplerProbe((s) => s.setGate);
  const gate = useDopplerProbe((s) => s.gate);
  const dirty = useRef(true);
  const lastRep = useRef<Report | null>(null);
  // the spectrum is drawn at the size the 2D stylesheet gives its box (.dop-box: 1.6 to 1 beside the report, the height left on a sheet), read by an observer (Cv.tsx)
  const h0 = Math.max(150, Math.round(p.plot)), cv = useCv(h0), h = cv.h, host = usePaneHost();
  const ctxRef = useRef<ChartCtx | null>(null);
  const aria = useRef(dopplerChartName(m.mode));
  // (the box's height as the layout gives it now: the clock's draw is registered once, so it must read it here and not from the render it was made in; a draw at the first render's height drew a
  //  trace 150 px tall in a panel laid out 226 px, Mohammad's phone, 20 Nov)
  const hRef = useRef(h);
  hRef.current = h;
  // a slide's data card: the report sits over the monitor's top strip (2D --dop-ov), the trace begins under the strip's words (2D stripLayout: their bottom less the box's top, plus 4 px)
  const reportRef = useRef<HTMLDivElement>(null);
  const [ovTop, setOvTop] = useState<number | null>(null);
  // (2D doppler.js reads `--dop-ov` from the box's style, which its stylesheet sets on a slide's data card, on the Tests card beside the figure and on a phone's sheet: the report sits over the monitor's top strip
  //  and the label and settings go along the foot. It was read from `p.slide` only, so the Tests card drew them along the top, under the report's words, 20 Nov 2026.)
  m.ovTop = ovTop;

  const refresh = () => {
    const r = m.report();
    aria.current = r.aria || dopplerChartName(m.mode);
    if (!same(lastRep.current, r)) { lastRep.current = r; setRep(r); }
  };
  const draw = () => {
    const c = ctxRef.current, pt = painter.current;
    if (!c || !pt) return;
    m.dpr = painter.current?.ratio ?? 1;   // (the canvas's own pixel ratio, a card zoom's included (charts/gl.ts chartRatio): a spectral line is one of its pixels wide)
    pt.show(m.frameFor(c.w, hRef.current, clock.now(), aria.current, c.pal.tok('doppler')), false);
    if (m.busy) clock.invalidate('doppler', DOM);   // (a mark or a letter is easing: frames until it is still, with the model paused too)
  };
  // the spectrum's pixels are 2D's own shaders, drawn under the chart's shapes on the shared context (spectrum-gl.ts); where that cannot be built the shapes lay the spectrum instead
  useEffect(() => {
    const pt = painter.current;
    if (!pt || !m.gpu) return;
    pt.setUnder(spectrumUnder(() => (m.gpu ? m.spec : null), () => { m.gpu = false; dirty.current = true; clock.invalidate('doppler', DOM); }));
    return () => { painter.current?.setUnder(null); };
  }, []);  // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    // the record opens full: the model reads the page's kept record, and the model's own past when that is short
    if (latest.frame) { m.ingest(latest.frame); refresh(); }
    // (the past filled in in front of the record: the trace reads the record afresh. Asked again while the engine refuses it, and by the feed itself whenever a new state's record is still short:
    //  a Doppler that opens on a model at rest, or whose state is put back, gets no live samples to fill it, and stood at "Acquiring…" for good)
    const refill = () => { m.reset(); if (latest.frame) m.ingest(latest.frame); dirty.current = true; refresh(); clock.invalidate('doppler', DOM); };
    const release = feed.want('doppler', 14, refill);
    if (!feed.n || feed.last - feed.t[0]! < 14) void feed.backfillRetry(14).then((ok) => { if (ok) refill(); });
    let hold: { release(): void } | null = null;
    const sync = () => {
      const live = m.live;
      if (live && !hold) hold = clock.hold('doppler', { steady: true, draws: 'dom' }); else if (!live && hold) { hold.release(); hold = null; }
    };
    const off = onFrame((f) => {
      m.ingest(f);
      refresh(); dirty.current = true;
      sync();
      clock.invalidate('doppler', DOM);
    });
    const tick = clock.on('tween', () => { if (dirty.current || hold) { dirty.current = false; draw(); } }, 0, { name: 'DopplerPane' });
    sync();
    return () => { off(); tick(); hold?.release(); release(); };
  }, []);  // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { dirty.current = true; clock.invalidate('doppler', DOM); }, [mode, invert, sweepIndex, h, probe, gate]);
  // a card zoom opened or went home: the canvas has a new pixel ratio, so the spectrum's grid is built again at it (the trace is rebuilt from time each frame, model.ts)
  useEffect(() => onZoomK(() => { dirty.current = true; clock.invalidate('doppler', DOM); }), []);
  // the slide's state changed (a what-if, a time-lapse day): the reading follows it at once, not at the next frame
  useEffect(() => { refresh(); dirty.current = true; clock.invalidate('doppler', DOM); }, [pinN]);  // eslint-disable-line react-hooks/exhaustive-deps
  // a slide's options change in place (the next slide, a compare button): the display goes back to Spectrum unless the slide names one
  const optKey = JSON.stringify(p.options ?? null);
  const firstOpt = useRef(true);
  useEffect(() => {
    if (firstOpt.current) { firstOpt.current = false; return; }
    m.configure(p.options); setMode(m.mode); refresh(); dirty.current = true; clock.invalidate('doppler', DOM);
  }, [optKey]);  // eslint-disable-line react-hooks/exhaustive-deps

  const stripKey = `${rep?.dir}|${rep?.vel}|${rep?.pattern}|${rep?.none}|${rep?.acquiring}`;
  useLayoutEffect(() => {
    const rp = reportRef.current, box = cv.ref.current;
    if (!rp || !box) return;
    const put = () => {
      if (!p.slide && getComputedStyle(box).getPropertyValue('--dop-ov').trim() !== '1') { setOvTop((o) => (o == null ? o : null)); return; }
      let b = -Infinity;
      for (const e of Array.from(rp.querySelectorAll<HTMLElement>('.dop-dir, .dop-vel, .dop-pattern'))) { const r = e.getBoundingClientRect(); if (r.width > 0 && r.height > 0) b = Math.max(b, r.bottom); }
      if (!Number.isFinite(b)) return;
      const t = Math.ceil(b - box.getBoundingClientRect().top) + 4;
      setOvTop((o) => (o != null && Math.abs(o - t) <= 4 && t <= o ? o : t));
    };
    put();
    if (typeof ResizeObserver !== 'function') return;
    return observeThenFit([rp, box], put);   // (after the observer's delivery: what it sets changes the size of a box above it)
  }, [p.slide, stripKey, h]);  // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { dirty.current = true; clock.invalidate('doppler', DOM); }, [ovTop]);

  const modes = DOPPLER_MODES as { id: DopMode; label: string; short: string }[];
  const kind = rep?.kind ?? 'portal';
  const g = rep?.gauge ?? null;
  // (the gauge's middle runs between its two round ends' centres, 4 px in from each: its share of the track less the two half ends; the track's width is read when the browser reports a new one, 2D gaugeWrite)
  const trackRef = useRef<HTMLDivElement>(null);
  const [trackW, setTrackW] = useState(0);
  useEffect(() => {
    const el = trackRef.current;
    if (!el || typeof ResizeObserver !== 'function') return;
    return observeThenFit([el], () => { const w = el.getBoundingClientRect().width || 0; if (w && Math.abs(w - trackW) > 0.5) setTrackW(w); });   // (after the observer's delivery: what it sets changes the size of a box above it)
  }, [!!g, trackW]);  // eslint-disable-line react-hooks/exhaustive-deps
  // the Tests card says the speed's usual range in words, a ruled row of the figures ("Usual speed 15 to 40", "≥30"); a slide's card keeps the gauge. (Mohammad, 25 Nov, mock Q: no bar.) The row fades with the range, and holds the last words while it does.
  const usualG = useRef<Gauge | null>(null);
  if (g) usualG.current = g;
  const usualWords = usualSpeed(usualG.current);
  const readingRows = useMemo(() => dopplerRows(rep, p.slide ? '' : usualWords), [rep, p.slide, usualWords]);
  const sw = g ? Math.max(0.001, (g.p1 - g.p0) / 100) : 1;
  const kMid = trackW > 8 ? Math.max(0, (sw * trackW - 8) / (trackW - 8)) : sw;
  const gaugeEl = g && (
    <div className="dop-range" data-out={String(!!g.out)} title={g.title}>
      <div className="dop-track" ref={trackRef}>
        <i className="dop-band dop-band-caps">
          <i className="dop-bm" style={{ translate: `${g.p0}cqw 0`, scale: `${kMid.toFixed(4)} 1` }} />
          <i className="dop-bc" style={{ translate: `${g.p0}cqw 0` }} />
          <i className="dop-bc" style={{ translate: `calc(${g.p1}cqw - 8px) 0` }} />
        </i>
        <i className="dop-mark" style={{ translate: `${g.pm}cqw 0` }} />
      </div>
      <div className="dop-ticks tnum">
        <span className="dop-g-zero" data-u="" style={{ translate: `${g.pz}cqw 0` }}>0</span>
        <span className="dop-g-lo" data-u={g.open ? 'cm/s' : ''} style={{ translate: `${g.p0}cqw 0` }}>{g.n0}</span>
        <span className="dop-g-hi" data-u="cm/s" {...fadeAttrs(!g.open)} style={{ translate: `${g.p1}cqw 0` }}>{g.open ? '' : g.n1}</span>
      </div>
    </div>
  );
  return (
    <div className={`dop instrument-view ${p.slide ? 'dop-slide' : 'dop-tests'}`} data-pane="doppler" data-kind={kind}>
      {/* A slide's data card has no head: no title, no vessel row, no controls, so the monitor takes the room (Mohammad, 28 Nov: "doesn't need a title tbh just maximize the monitor area";
          4 Dec: "too much space above it AND control panel"). The slide sets its vessel and display (docs/approved/doppler-card.md, card-headers.md). */}
      {!p.slide && (
        <div className="dop-head">
          {/* the vessel is its full name and a chevron with no box, and its list is grouped (VesselMenu.tsx beside this file:, the chosen one told by weight): one menu on every screen, never the browser's native one (tests/vessel-menu-everywhere.test.ts) */}
          <VesselMenu className="dop-vessel" side="start" value={probe} onPick={setDopplerProbe} />
          <div className="dop-btns">
            {/* the display is the one raised control (surface/Seg.tsx; review R6), at today's width (doppler-card.css) */}
            <Seg className="dop-modes" label="Doppler display" value={mode} options={modes.map((x) => ({ value: x.id, label: x.short, title: `Doppler display: ${x.label}` }))}
              onChange={(v) => { m.mode = v; setMode(v); }} />
            {/* lint-ok raw-button: existing dop-tint toolbar toggle */}
            <button type="button" className="dop-tint dop-inv" aria-pressed={invert}
              title="Invert the display: show flow away from the probe above the baseline; swaps the toward/away colors"
              onClick={() => { m.invert = !m.invert; setInvert(m.invert); }}>
              <I n="invert" /><span className="dop-lbl">Invert</span>
            </button>
            <button type="button" className="dop-tint dop-sweep" title={`Sweep window: ${WINDOWS[sweepIndex]} seconds. Click to change.`} aria-label={`Doppler sweep duration: ${WINDOWS[sweepIndex]} seconds. Activate to cycle.`} onClick={() => { m.cycleSweep(); setSweepIndex(m.sweepIndex); }}><I n="timer" /><span className="dop-sweep-label">{WINDOWS[sweepIndex]} s</span></button>
          </div>
        </div>
      )}
      <div className="dop-main">
        <div className="chart-box dark dop-box" style={host.box(h0)}>
          <Cv at={cv.ref}><Chart tag="doppler" painter={painter} glide={false} deps={[mode, invert, sweepIndex, h, probe, gate, optKey, ovTop]} label={rep?.aria || dopplerChartName(mode)}
            readings={readingRows}
            build={(c) => {
              ctxRef.current = c;
              m.dpr = painter.current?.ratio ?? 1;   // (the canvas's own pixel ratio, a card zoom's included (charts/gl.ts chartRatio): a spectral line is one of its pixels wide)
              m.pickWindow(c.w - (PAD_L as number) - (PAD_R as number));
              if (m.sweepIndex !== sweepIndex) queueMicrotask(() => setSweepIndex(m.sweepIndex));
              return m.frameFor(c.w, h, clock.now(), aria.current, c.pal.tok('doppler'));
            }} /></Cv>
        </div>
        <div className="dop-report" ref={reportRef}>
          <b className="dop-dir" data-sev={rep?.sev || undefined}>{rep ? rep.dir : '—'}</b>
          <div className="dop-velrow">
            <span className="dop-vel tnum" {...fadeAttrs(!rep?.none)} data-out={String(!!g?.out)}>
              <b>{rep && !rep.acquiring ? rep.vel : '—'}</b><small className="dop-unit">cm/s<span className="dop-mean" /></small>
            </span>
            <div className="dop-pattern">{rep?.pattern || ''}</div>
          </div>
          <dl className="dop-stats">
            {(rep?.tiles ?? []).map((t) => (
              <div key={t.k} className={[t.k === 'Speed' ? 'dop-speed' : '', t.here ? 'on' : ''].filter(Boolean).join(' ') || undefined} {...fadeAttrs(t.show)} data-out={judged(t) ? String(!!t.out) : undefined} title={t.title}>
                <dt className="dop-k" aria-label={t.k === 'CI' ? 'Congestion index' : t.k === 'RI' ? 'Resistive index' : undefined}>
                  {t.seg && !p.slide
                    ? <button type="button" className="dop-seg" aria-pressed={!!t.here} title={`Sample the stent at its ${t.label.toLowerCase()} end`} aria-label={`${t.label}, ${t.v} centimeters per second${t.here ? ', sampling here' : ''}. Activate to sample here.`} onClick={() => setGate(t.seg as Gate)}>{t.label}</button>
                    : t.label}
                </dt>
                <dd className="dop-v tnum">{t.v}{t.unit && t.v !== '—' ? <small>{t.unit}</small> : null}{judged(t) ? <i className="dop-dev" aria-hidden={!t.out}>{devWord(t)}</i> : null}</dd>
                {t.k === 'Speed' && p.slide && gaugeEl}
              </div>
            ))}
            {!p.slide && <div className="dop-usual" title={usualG.current?.title} {...fadeAttrs(!!g)}><dt>Usual speed</dt><dd className="tnum">{usualWords}</dd></div>}
          </dl>
          <p className="dop-note">{rep?.note || ''}</p>
          {!p.slide && <DopplerCompare nowVel={rep && !rep.acquiring ? parseFloat(String(rep.vel)) : NaN} />}
        </div>
      </div>
    </div>
  );
}

function DopplerCompare({ nowVel }: { nowVel: number }) {
  const snap = useCompare((s) => s.snap);
  if (!snap?.metrics || !Number.isFinite(nowVel)) return null;
  const m = snap.metrics as Record<string, unknown>;
  const was = Number(m.pvVel ?? (m.pv as { vel?: number } | undefined)?.vel);
  if (!Number.isFinite(was)) return null;
  const d = Math.round((nowVel - was) * 10) / 10;
  const arrow = Math.abs(d) < 0.5 ? '·' : d > 0 ? `▲ ${d.toFixed(0)} cm/s` : `▼ ${Math.abs(d).toFixed(0)} cm/s`;
  return (
    <div className="rp-cmp tnum" style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 6, marginTop: 6, borderTop: '1px solid var(--border)' }}>
      <span>vs {snap.label}</span>
      <strong>{Math.round(was)} → {Math.round(nowVel)} cm/s · {arrow}</strong>
    </div>
  );
}
