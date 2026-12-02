// Tests > Endoscopy (2D instruments.js createEndoscopy, dock.js): the endoscopic view of the distal esophagus: the varices as the model has them (size, red wale and cherry-red marks, the bleed),
// the bands placed and the Band (EVL) button, five readings (bands placed, grade, diameter, wall thickness, stigmata), EUS-PPG (EusPpg.tsx), and Wall mechanics as the second view (WallView.tsx).
// The picture is a frame on the charts' shared GPU drawer (frame.ts, built from the 2D shader's own columns); it eases as the 2D scope does (motion.ts) on the one clock.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { D_SMALL } from '../../motion.ts';
import { clock } from '../../../clock/frame.ts';
import { latest, onFrame, useEngine } from '../../../engine/index.ts';
import { Chart, useLookId, type ChartCtx } from '../../charts/Chart.tsx';
import type { ChartPainter } from '../../charts/painter.ts';
import { paletteOf } from '../../charts/palette.ts';
import { OrderIcon } from '../../action/icons.tsx';
import { appEnv } from '../../treat/env.ts';
import { procLabel } from '../../../scene/procedures/copied/procedure-names.js';
import { gastricUp } from '../../../engine/hales/portal/scenario.js';
import { scopeTear } from '../copied/endo-motion.copied.js';
import { ENDO_WORDS as W } from '../copied/endo-words.copied.js';
import { metricsOf } from '../frame.ts';
import type { PaneProps } from '../TestsLayer.tsx';
import { FieldMotion, OverlayMotion, scopeRatio, type ScopeIn } from './motion.ts';
import { scopeFrame, type OverlayState } from './frame.ts';
import { endoUnder } from './endo-under.ts';
import { EusPpg, useEusReset } from './EusPpg.tsx';
import { Cv, useCv, usePaneHost } from '../Cv.tsx';
import { WallView } from './WallView.tsx';
import { GastricView } from './GastricView.tsx';
import { EndoWait } from './EndoWait.tsx';
import { useScope } from './scope-state.ts';
import { GASTRIC_WORDS as G, siteKey, siteShown, type ScopeSite } from './gastric.ts';
import { useSlidePin, pinnedVarix } from '../slide/pin.ts';
import { endoRows } from '../readings-rows.ts';
import { cornerWords, readingsOf, scopeOptions, type EndoOpt } from './readings.ts';
import { useUi } from '../../ui-store.ts';
import { scopeFit } from '../../layout/card-size.ts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// fill: a slide's card (owner, 28 Nov): the picture fills the card, with the grade and the red signs as two words in its top corners and nothing else
interface ScopeViewProps {
  square: number; opt: EndoOpt; slide: boolean; fill?: boolean; /** the view on its way out of the Tests card's view switch: it fades over the new one */ ghost?: boolean }
export function ScopeView({ square, opt, slide, fill = false, ghost = false }: ScopeViewProps) {
  // (the words beside the disc by the slide card's width on this screen; layout/card-size.ts scopeFit)
  const beside = useUi((s) => scopeFit(s.vp.w, s.vp.h).beside);
  useSlidePin((s) => s.n);   // (a slide's own numbers: the readings follow the state it pins)
  const pin = slide ? pinnedVarix() : null, pinRef = useRef(pin); pinRef.current = pin;
  const json = useEngine((s) => { void s.frames; return JSON.stringify(readingsOf(latest.frame, opt, slide ? pinnedVarix() : null)); });
  const r = useMemo(() => (json && json !== 'null' ? JSON.parse(json) as NonNullable<ReturnType<typeof readingsOf>> : null), [json]);
  // (the readings column stands from the first render, its numbers as dashes until the model has a varix to read: a column that came in with the first frame grew the card on screen, 24 Nov)
  const rd: NonNullable<ReturnType<typeof readingsOf>> = r ?? { present: false, grade: '—', sev: 'ok', diam: '—', wall: '—', red: W.red.none, redOn: false, bands: 0, pressures: ['—', '—', '—'], label: '' };
  const readingRows = useMemo(() => (r ? endoRows(rd, opt.readings ? W.pressures.map((q) => q.name) : null) : []), [r, rd, opt.readings]);
  const optRef = useRef(opt); optRef.current = opt;
  const painter = useRef<ChartPainter | null>(null), ctx = useRef<ChartCtx | null>(null);
  const field = useRef(new FieldMotion()), over = useRef(new OverlayMotion());
  const look = useLookId();
  const dirty = useRef(true), hold = useRef<{ release(): void } | null>(null), key = useRef('');
  const preset = useEngine((s) => s.presetId);
  const cv = useCv(square), host = usePaneHost();
  useEusReset(preset);

  const build = (c: ChartCtx) => {
    const f = latest.frame as Any, o = over.current, fm = field.current.state, m = metricsOf(f);
    const ov: OverlayState = { balloon: o.bal, jet: o.jet, pool: o.pool, rate: m?.bleeding?.rate, hr: m?.vitals?.hr ?? m?.hr, seconds: still() ? 0.3 : (f?.t ?? 0), tearGrow: fm.g };
    return scopeFrame({ field: fm, over: ov }, Math.round(c.w), c.pal);
  };
  // one tick of the clock: take the model's newest state in, ease, and draw the frame when it differs from the one shown
  const tick = (now: number) => {
    const f = latest.frame as Any, m = metricsOf(f), c = ctx.current, p = painter.current;
    if (!f || !m?.varix || !c || !p) return;
    const vx = m.varix;
    const inp: ScopeIn = { d: pinRef.current && Number.isFinite(pinRef.current.d) ? pinRef.current.d : vx.d, ratio: scopeRatio(vx), air: vx.air, bands: f.bands || 0, snap: f.running === false || !!f.jump, airOpt: optRef.current.air, redOpt: optRef.current.red };
    const busy = field.current.step(inp, now);
    const bleedNow = !!(f.bleed?.active && f.bleed.site === 'VAR');
    const moving = over.current.step(now, { balloon: !!f.params?.balloonEso, shut: gastricUp(f.params || {}), bleedNow, total: f.bleed?.total ?? 0, still: still() });
    const bleeding = bleedNow || over.current.jet > 0;
    const s = field.current.state, o = over.current;
    const k = [Math.round(c.w), c.look, s.bands, Math.round(s.grow * 64), Math.round(s.vis * 64), Math.round(s.red * 64), ...s.def.map((x) => Math.round(x * 64)), ...s.kn.map((x) => Math.round(x * 64)), Math.round(o.bal * 64), Math.round(o.jet * 64), Math.round(o.pool * 64), bleeding ? Math.round(now / 33) : 0].join('|');
    if (k !== key.current || dirty.current) { key.current = k; dirty.current = false; p.show(build(c), false); }
    const want = busy || moving || bleeding;
    if (want && !hold.current) hold.current = clock.hold('endo-scope'); else if (!want && hold.current) { hold.current.release(); hold.current = null; }
  };
  useEffect(() => {
    const off = onFrame(() => { dirty.current = false; clock.invalidate('endo-scope'); });
    const t = clock.on('tween', (fr) => tick(fr.time));
    clock.invalidate('endo-scope');
    return () => { off(); t(); hold.current?.release(); hold.current = null; };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  // a new patient lands where the model is (nothing eases across a jump)
  useEffect(() => { field.current.reset(); dirty.current = true; key.current = ''; clock.invalidate('endo-scope'); }, [preset]);
  useEffect(() => { dirty.current = true; clock.invalidate('endo-scope'); }, [look, square, opt.air, opt.red]);   // a slide's air or red: the field eases to it as it does to any change
  useEffect(() => { useScope.getState().setBands(r?.bands ?? 0); }, [r?.bands]);
  // the field itself is the 2D shader's, shaded under the frame's shapes on the shared drawer's context (endo-under.ts): it reads the state of the frame it is drawn with
  useEffect(() => {
    const p = painter.current;
    p?.setUnder(endoUnder(() => (ctx.current ? { st: field.current.state, size: Math.round(ctx.current.w) } : null)));
    return () => { painter.current?.setUnder(null); };
  }, [square, look]);

  const present = r?.present ?? false;
  const pal = paletteOf(look);
  void pal;
  if (fill) {
    // a slide's card (owner, 28 Nov): a head line of two words, the whole round picture, a foot line.
    // The same three rows on every scope slide, so the card is one size, and no word lies on the picture.
    // Where the card is wide enough (layout/card-size.ts scopeBeside, a function of the screen), the two words stand beside the disc instead and the head line goes (owner, 1 Dec: "Words beside
    // the picture"); the slide's card is this markup.
    const [gradeWord, redWord] = cornerWords(rd);
    const left = <span className="endo-corner endo-corner-l" data-sev={rd.sev}>{gradeWord}</span>, right = <span className="endo-corner endo-corner-r" data-on={rd.redOn}>{redWord}</span>;
    return (
      <div className={host.view + (ghost ? ' endo-ghost' : '')} data-pane="endoscopy" data-fill="" data-beside={beside || undefined}>
        {beside ? null : <div className="endo-fhead">{left}{right}</div>}
        <div className="endo-stage" data-fill="">
          {beside ? left : null}
          <div className="chart-box square" style={{ width: square, height: square }}>
            <Cv at={cv.ref}>
              <Chart tag="endo-scope" painter={painter} deps={[square, look]} label={r?.label ?? W.viewAria} readings={readingRows} build={(c) => { ctx.current = c; return build(c); }} />
            </Cv>
          </div>
          {beside ? right : null}
        </div>
        <div className="endo-ffoot">
          {opt.readings
            ? <dl className="endo-fill-read">{W.pressures.map((p, i) => <div key={p.name} className="endo-pr" title={p.title}><dt>{p.name}</dt><dd>{rd.pressures[i]}</dd></div>)}</dl>
            : <span className="endo-pos">{W.position}</span>}
        </div>
      </div>
    );
  }
  return (
    <div className={host.view + (ghost ? ' endo-ghost' : '')} data-pane="endoscopy">
      <div className="endo-stage">
        <div className="chart-box square" style={host.slide ? { width: square, height: square } : undefined}>
          <Cv at={cv.ref}>
            <Chart tag="endo-scope" painter={painter} deps={[square, look]} label={r?.label ?? W.viewAria} readings={readingRows} build={(c) => { ctx.current = c; return build(c); }} />
          </Cv>
          <EndoWait site="eso" off={ghost || host.slide} />
        </div>
        <span className="endo-pos">{W.position}</span>
      </div>
      <div className="chart-side">
        {(
          <dl className="endo-read">
            <div className="endo-chip" data-on={rd.bands !== 0}><dt>{W.tiles.bands}<span className="endo-dt-x">{W.tiles.bandsX}</span></dt><dd className="endo-chip-v">{rd.bands}</dd></div>
            <div className="endo-g" title={W.gradeTip}><dt>{W.tiles.grade}</dt><dd className="endo-grade" data-sev={rd.sev}><b /><span>{rd.grade}</span></dd></div>
            <div className="endo-tile"><dt>{W.tiles.diameter}</dt><dd className="endo-num">{rd.diam}</dd></div>
            <div className="endo-tile"><dt>{W.tiles.wall}<span className="endo-dt-x">{W.tiles.wallX}</span></dt><dd className="endo-num">{rd.wall}</dd></div>
            {opt.readings && W.pressures.map((p, i) => <div key={p.name} className="endo-tile endo-pr" title={p.title}><dt>{p.name}</dt><dd className="endo-num">{rd.pressures[i]}</dd></div>)}
            <div className="endo-chip endo-red" data-on={rd.redOn} title={W.redTip}><dt>{W.tiles.stigmata}</dt><dd className="endo-chip-v" data-long={rd.redOn ? '' : undefined}><span>{rd.redOn ? W.red.word : W.red.none}</span><span className="endo-more">{rd.redOn ? W.red.more : ''}</span></dd></div>
          </dl>
        )}
        <button type="button" className="btn primary" disabled={!present} title={present ? '' : W.noBand} onClick={() => { appEnv.action({ kind: 'band' }); }}>
          <OrderIcon n="band" className="ac-ic" />{procLabel('band')}
        </button>
        <EusPpg width={square} />
      </div>
    </div>
  );
}
void scopeTear;

export function EndoPane({ square, options, view: viewAs }: PaneProps & {
  /** the view a slide's back chose */
  view?: 'scope' | 'wall'; /** a slide's own options (2D tool: air, red, readings); given, the pane is a slide's data card and reads the slide's own numbers (slide/pin.ts) */ options?: Record<string, unknown> | null }) {
  const scopeView = useScope((s) => s.view), view = viewAs ?? scopeView;
  const air = scopeOptions(options).air, red = scopeOptions(options).red, readings = scopeOptions(options).readings;
  const opt = useMemo(() => ({ air, red, readings }), [air, red, readings]);
  useEffect(() => { useScope.getState().setActive(true); return () => useScope.getState().setActive(false); }, []);
  const sq = Math.max(150, Math.round(square));
  const host = usePaneHost(), slide = host.slide;
  // where the scope looks (gastric.ts): the learner's tap while the model's state it was made under holds, else the model's own choice (the bleeding varix, or the only one).
  // A slide's card is the esophagus's (its numbers are pinned to the esophageal varix: slide/pin.ts).
  const tap = useScope((s) => s.tap), preset = useEngine((s) => s.presetId);
  const site: ScopeSite = useEngine((s) => { void s.frames; return slide ? 'eso' : siteShown(latest.frame, s.presetId, tap); });
  useEffect(() => { if (tap && tap.key === null) useScope.getState().askSite(tap.site, siteKey(latest.frame, preset)); }, [tap, preset]);
  useEffect(() => { useScope.getState().setSite(site); }, [site]);
  const shown: 'scope' | 'wall' | 'gas' = view === 'wall' ? 'wall' : site === 'gas' ? 'gas' : 'scope';
  const [out, setOut] = useState<'scope' | 'wall' | 'gas' | null>(null), was = useRef<'scope' | 'wall' | 'gas'>(shown);
  useLayoutEffect(() => {
    if (was.current === shown) return;
    setOut(was.current); was.current = shown;
    const t = clock.after(() => setOut(null), still() ? 0 : D_SMALL + 40);
    return () => clock.cancel(t);
  }, [shown]);
  // 2D's own markup (instruments.js createEndoscopy, createVarixWall; dock.js puts the view switch, the pane's own row, above the views and writes the open view on the pane as data-sub, which the 2D
  // stylesheet shows one view by). The pane is the Tests card's own element, so its data-sub is written on it here, before the paint, and taken off when the tab is left.
  useLayoutEffect(() => {
    const pane = slide ? null : document.getElementById('pane-endoscopy');   // (the tab's panel: the id is 2D's own, dock.js `'pane-' + id`)
    if (!pane) return;
    pane.dataset.sub = view;
    return () => { delete pane.dataset.sub; };
  }, [view, slide]);
  // (choosing a site shows the endoscopic view: the wall's mechanics are the esophageal varix's)
  const pick = (id: ScopeSite) => { useScope.getState().askSite(id, siteKey(latest.frame, preset)); useScope.getState().setView('scope'); };
  return (
    <>
      {!host.slide && (
        // one switch for the three things the tab shows: the esophagus, the stomach retroflexed, the varix wall's mechanics (one row, so the card is no taller than it was: tests/sheet-content-fits)
        <div className="pressure-switch" role="group" aria-label={W.switchAria}>
          {G.choices.map(([id, label]) => (
            <button key={id} type="button" className="ps-btn" data-view={id === 'wall' ? 'wall' : 'scope'} data-site={id === 'wall' ? undefined : id}
              aria-pressed={id === 'wall' ? view === 'wall' : view === 'scope' && site === id} onClick={() => (id === 'wall' ? useScope.getState().setView('wall') : pick(id))}>{label}</button>
          ))}
        </div>
      )}
      {/* (the view that was open stays for one fade over the new one, then goes: the swap never pops) */}
      {out === 'scope' && <ScopeView key="scope-out" ghost square={sq} opt={opt} slide={!!options} fill={!!options} />}
      {out === 'gas' && <GastricView key="gas-out" ghost square={sq} />}
      {out === 'wall' && <WallView key="wall-out" ghost square={sq} slide={!!options} />}
      {shown === 'scope' ? <ScopeView key="scope" square={sq} opt={opt} slide={!!options} fill={!!options} />
        : shown === 'gas' ? <GastricView key="gas" square={sq} /> : <WallView key="wall" square={sq} slide={!!options} />}
    </>
  );
}
