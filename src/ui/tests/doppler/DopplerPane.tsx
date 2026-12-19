// Tests > Doppler (2D doppler.js in the dock): pulsed-wave velocity in one vessel as the scanner draws it (a grey-scale spectrum on black, flow toward the transducer above the baseline),
// with the reading a sonographer would report beside it: the direction, the velocity against the vessel's usual range, the waveform pattern, and tiles (Speed, Max, Trough, Pulsatility,
// the portal vein's congestion index, a stent's three gates). The vessel menu, the display (Spectrum, Color, Variance), Invert and the sweep window are the 2D controls.
// The words and judgements are the 2D app's (copied: copied/doppler-*.copied.js); the spectrum is drawn on the GPU by the shared chart drawer (model.ts says how).
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import './doppler-card.css';
import { I } from '../../shell/icons.tsx';
import { clock, DOM } from '../../../clock/frame.ts';
import { onFrame, latest } from '../../../engine/index.ts';
import { dopplerRows } from '../readings-rows.ts';
import { Chart, type ChartCtx } from '../../charts/Chart.tsx';
import { onZoomK } from '../../cards/zoom-k.ts';
import type { ChartPainter } from '../../charts/painter.ts';
import { feed } from '../feed.ts';
import type { ReadingRows } from '../readings-rows.ts';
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
import { Control } from '../../surface/Button.tsx';
import { shallow } from '../../live/live.ts';
import { Live, LiveRoot, useLiveSel, useLiveSelOf, useLiveStore } from '../../live/live.tsx';

// Every number the report prints is a slot of the one Report (live/live.tsx): React builds the layout once and a model frame writes only what changed.
const K = Live<Report>;
/** What the pane's layout is made of (tests/live-panes.test.ts: it holds still while only numbers move):
 *  what sizes the report's strip (the speed counts only its digits, they are tabular), the vessel kind, whether there is a gauge. */
export const dopplerShape = (r: Report | null) => ({ stripKey: `${r?.dir}|${r?.vel.length}|${r?.pattern}|${r?.none}|${r?.acquiring}`, kind: r?.kind ?? 'portal', hasGauge: !!r?.gauge });
const NO_TILE: Tile = { k: '', label: '', v: '—', unit: '', show: false };
const tileOf = (v: Report, k: string): Tile => v.tiles.find((t) => t.k === k) ?? NO_TILE;
/** What a tile is made of (its place in the row, its name, whether it samples a stent gate, whether it is the one sampled): a change of these is a layout change, a change of its number is not. */
interface TileDef { k: string; label: string; seg: string; here: boolean }
const sameDefs = (a: TileDef[], b: TileDef[]): boolean => a.length === b.length && a.every((t, i) => t.k === b[i]!.k && t.label === b[i]!.label && t.seg === b[i]!.seg && t.here === b[i]!.here);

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
  // (the report is the pane's first render, not an effect's: tiles, note and gauge empty on the first paint made the card grow when they came, 24 Nov)
  const repNow = useRef<Report | null>(null);
  if (!repNow.current) { if (latest.frame) m.ingest(latest.frame); repNow.current = m.report(); }
  // the report, held in one store the slots read (live/live.ts); `refresh` below reads it again and tells them, with no render
  const store = useLiveStore<Report>(() => repNow.current, []);
  const probe = useDopplerProbe((s) => s.probe);
  const setGate = useDopplerProbe((s) => s.setGate);
  const gate = useDopplerProbe((s) => s.gate);
  const dirty = useRef(true);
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
    repNow.current = r;
    store.refresh();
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
  }, []);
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
  }, []);
  useEffect(() => { dirty.current = true; clock.invalidate('doppler', DOM); }, [mode, invert, sweepIndex, h, probe, gate]);
  // a card zoom opened or went home: the canvas has a new pixel ratio, so the spectrum's grid is built again at it (the trace is rebuilt from time each frame, model.ts)
  useEffect(() => onZoomK(() => { dirty.current = true; clock.invalidate('doppler', DOM); }), []);
  // the slide's state changed (a what-if, a time-lapse day): the reading follows it at once, not at the next frame
  useEffect(() => { refresh(); dirty.current = true; clock.invalidate('doppler', DOM); }, [pinN]);
  // a slide's options change in place (the next slide, a compare button): the display goes back to Spectrum unless the slide names one
  // (the six options the model reads, as one word: a slide's options change with the slide and never with a frame)
  const o = p.options, optKey = o ? [o.mode, o.calipers, o.pair, o.scale, o.baseline, o.waves].join('|') : '';
  const firstOpt = useRef(true);
  useEffect(() => {
    if (firstOpt.current) { firstOpt.current = false; return; }
    m.configure(p.options); setMode(m.mode); refresh(); dirty.current = true; clock.invalidate('doppler', DOM);
  }, [optKey]);

  // (what the report's strip is made of: the digits of the speed are tabular, so only how many there are can change its size)
  const { stripKey, kind, hasGauge } = useLiveSelOf(store, dopplerShape, shallow);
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
  }, [p.slide, stripKey, h]);
  useEffect(() => { dirty.current = true; clock.invalidate('doppler', DOM); }, [ovTop]);

  const modes = DOPPLER_MODES as { id: DopMode; label: string; short: string }[];
  // (the gauge's middle runs between its two round ends' centres, 4 px in from each: its share of the track less the two half ends; the track's width is read when the browser reports a new one, 2D gaugeWrite)
  const trackRef = useRef<HTMLDivElement>(null);
  const [trackW, setTrackW] = useState(0);
  useEffect(() => {
    const el = trackRef.current;
    if (!el || typeof ResizeObserver !== 'function') return;
    return observeThenFit([el], () => { const w = el.getBoundingClientRect().width || 0; if (w && Math.abs(w - trackW) > 0.5) setTrackW(w); });   // (after the observer's delivery: what it sets changes the size of a box above it)
  }, [hasGauge, trackW]);
  // the Tests card says the speed's usual range in words, a ruled row of the figures ("Usual speed 15 to 40", "≥30"); a slide's card keeps the gauge. (Mohammad, 25 Nov, mock Q: no bar.) The row fades with the range, and holds the last words while it does.
  const usualG = useRef<Gauge | null>(null);
  const usualOf = (r: Report): Gauge | null => { if (r.gauge) usualG.current = r.gauge; return usualG.current; };
  const kMidOf = (g: Gauge): number => { const sw = Math.max(0.001, (g.p1 - g.p0) / 100); return trackW > 8 ? Math.max(0, (sw * trackW - 8) / (trackW - 8)) : sw; };
  const gaugeEl = hasGauge && (
    <K as="div" className="dop-range" attrs={(r) => ({ 'data-out': String(!!r.gauge?.out), title: r.gauge?.title })}>
      <div className="dop-track" ref={trackRef}>
        <i className="dop-band dop-band-caps">
          <K as="i" className="dop-bm" style={(r) => (r.gauge ? { translate: `${r.gauge.p0}cqw 0`, scale: `${kMidOf(r.gauge).toFixed(4)} 1` } : {})} />
          <K as="i" className="dop-bc" style={(r) => ({ translate: `${r.gauge?.p0 ?? 0}cqw 0` })} />
          <K as="i" className="dop-bc" style={(r) => ({ translate: `calc(${r.gauge?.p1 ?? 0}cqw - 8px) 0` })} />
        </i>
        <K as="i" className="dop-mark" style={(r) => ({ translate: `${r.gauge?.pm ?? 0}cqw 0` })} />
      </div>
      <div className="dop-ticks tnum">
        <K className="dop-g-zero" data-u="" style={(r) => ({ translate: `${r.gauge?.pz ?? 0}cqw 0` })} text={() => '0'} />
        <K className="dop-g-lo" attrs={(r) => ({ 'data-u': r.gauge?.open ? 'cm/s' : '' })} style={(r) => ({ translate: `${r.gauge?.p0 ?? 0}cqw 0` })} text={(r) => r.gauge?.n0 ?? ''} />
        <K className="dop-g-hi" data-u="cm/s" attrs={(r) => ({ ...fadeAttrs(!r.gauge?.open) })} style={(r) => ({ translate: `${r.gauge?.p1 ?? 0}cqw 0` })}
          text={(r) => (r.gauge?.open ? '' : r.gauge?.n1 ?? '')} />
      </div>
    </K>
  );
  const view = (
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
            <Control className="dop-tint dop-inv" aria-pressed={invert}
              title="Invert the display: show flow away from the probe above the baseline; swaps the toward/away colors"
              onClick={() => { m.invert = !m.invert; setInvert(m.invert); }}>
              <I n="invert" /><span className="dop-lbl">Invert</span>
            </Control>
            <Control className="dop-tint dop-sweep" title={`Sweep window: ${WINDOWS[sweepIndex]} seconds. Click to change.`}
              aria-label={`Doppler sweep duration: ${WINDOWS[sweepIndex]} seconds. Activate to cycle.`} onClick={() => { m.cycleSweep(); setSweepIndex(m.sweepIndex); }}>
              <I n="timer" /><span className="dop-sweep-label">{WINDOWS[sweepIndex]} s</span></Control>
          </div>
        </div>
      )}
      <div className="dop-main">
        <div className="chart-box dark dop-box" style={host.box(h0)}>
          <Cv at={cv.ref}>
            <DopChart mode={mode} slide={!!p.slide} usualOf={usualOf} painter={painter} deps={[mode, invert, sweepIndex, h, probe, gate, optKey, ovTop]}
              build={(c) => {
                ctxRef.current = c;
                m.dpr = painter.current?.ratio ?? 1;   // (the canvas's own pixel ratio, a card zoom's included (charts/gl.ts chartRatio): a spectral line is one of its pixels wide)
                m.pickWindow(c.w - (PAD_L as number) - (PAD_R as number));
                if (m.sweepIndex !== sweepIndex) queueMicrotask(() => setSweepIndex(m.sweepIndex));
                return m.frameFor(c.w, h, clock.now(), aria.current, c.pal.tok('doppler'));
              }} />
          </Cv>
        </div>
        <div className="dop-report" ref={reportRef}>
          <K as="b" className="dop-dir" attrs={(r) => ({ 'data-sev': r.sev || undefined })} text={(r) => r.dir} />
          <div className="dop-velrow">
            <K className="dop-vel tnum" attrs={(r) => ({ ...fadeAttrs(!r.none), 'data-out': String(!!r.gauge?.out) })}>
              <K as="b" text={(r) => (r.acquiring ? '—' : r.vel)} /><small className="dop-unit">cm/s<span className="dop-mean" /></small>
            </K>
            <K as="div" className="dop-pattern" text={(r) => r.pattern || ''} />
          </div>
          <dl className="dop-stats">
            <TileRows slide={!!p.slide} gaugeEl={gaugeEl} setGate={setGate} />
            {!p.slide && (
              <K as="div" className="dop-usual" attrs={(r) => ({ title: usualOf(r)?.title, ...fadeAttrs(!!r.gauge) })}>
                <dt>Usual speed</dt><K as="dd" className="tnum" text={(r) => usualSpeed(usualOf(r))} />
              </K>
            )}
          </dl>
          <K as="p" className="dop-note" text={(r) => r.note || ''} />
        </div>
      </div>
    </div>
  );
  return <LiveRoot store={store}>{view}</LiveRoot>;
}

/** The Doppler chart, with the label and the hidden table a screen reader gets: they follow the reading at most once a second (review D-16: they were rewritten with every velocity change). */
interface DopChartIn {
  mode: DopMode; slide: boolean; usualOf: (r: Report) => Gauge | null; painter: React.MutableRefObject<ChartPainter | null>; deps: readonly unknown[]
  build: (c: ChartCtx) => ReturnType<DopplerModel['frameFor']>
}
function DopChart({ mode, slide, usualOf, painter, deps, build }: DopChartIn) {
  const said = useLiveSel<Report, Said>((r) => ({
    label: r?.aria || dopplerChartName(mode), rows: r ? dopplerRows(r, slide ? '' : usualSpeed(usualOf(r))) : [],
  }), sameSaid, 1000);
  return <Chart tag="doppler" painter={painter} glide={false} deps={deps} label={said.label} readings={said.rows} build={build} />;
}
interface Said { label: string; rows: ReadingRows }
const sameSaid = (a: Said, b: Said): boolean =>
  a.label === b.label && a.rows.length === b.rows.length && a.rows.every((x, i) => x[0] === b.rows[i]![0] && x[1] === b.rows[i]![1]);

/** The report's figures, one ruled row a tile. Which tiles stand, their names and whether one is the stent's gate being read are the layout; each number, word and mark is a slot. */
function TileRows({ slide, gaugeEl, setGate }: { slide: boolean; gaugeEl: ReactNode; setGate: (g: Gate) => void }) {
  const defs = useLiveSel<Report, TileDef[]>((r) => (r ? r.tiles.map((t) => ({ k: t.k, label: t.label, seg: t.seg ?? '', here: !!t.here })) : []), sameDefs);
  return (
    <>
      {defs.map((d) => {
        const T = (r: Report): Tile => tileOf(r, d.k);
        return (
          <K as="div" key={d.k} className={[d.k === 'Speed' ? 'dop-speed' : '', d.here ? 'on' : ''].filter(Boolean).join(' ') || undefined}
            attrs={(r) => ({ ...fadeAttrs(T(r).show), 'data-out': judged(T(r)) ? String(!!T(r).out) : undefined, title: T(r).title })}>
            <dt className="dop-k" aria-label={d.k === 'CI' ? 'Congestion index' : d.k === 'RI' ? 'Resistive index' : undefined}>
              {d.seg && !slide
                ? <K as={Control} className="dop-seg"
                    attrs={(r) => ({
                      'aria-pressed': String(!!T(r).here),
                      'aria-label': `${d.label}, ${T(r).v} centimeters per second${T(r).here ? ', sampling here' : ''}. Activate to sample here.`,
                    })}
                    title={`Sample the stent at its ${d.label.toLowerCase()} end`} onClick={() => setGate(d.seg as Gate)}>{d.label}</K>
                : d.label}
            </dt>
            <TileValue d={d} T={T} />
            {d.k === 'Speed' && slide && gaugeEl}
          </K>
        );
      })}
    </>
  );
}

/** One tile's number, its unit (a small word that stands only beside a reading) and, for the judged rows, the slot for the word beside an out-of-range number. */
function TileValue({ d, T }: { d: TileDef; T: (r: Report) => Tile }) {
  const unit = useLiveSel<Report, string>((r) => (r && T(r).unit && T(r).v !== '—' ? T(r).unit : ''));
  const judge = useLiveSel<Report, boolean>((r) => !!r && judged(T(r)));
  return (
    <dd className="dop-v tnum">
      <K text={(r) => T(r).v} />{unit ? <small>{unit}</small> : null}
      {judge ? <K as="i" className="dop-dev" attrs={(r) => ({ 'aria-hidden': String(!T(r).out) })}
        text={(r) => devWord(T(r))} /> : null}
    </dd>
  );
}
