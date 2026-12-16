// Tests > Endoscopy (2D instruments.js createEndoscopy, dock.js): the endoscopic view of the distal esophagus: the varices as the model has them (size, red wale and cherry-red marks, the bleed),
// the bands placed and the Band (EVL) button, EUS-PPG (EusPpg.tsx), and the stomach retroflexed as the second view (GastricView.tsx). The Tests pane is the approved instrument layout
// (docs/approved/instrument-layout.md, 3 Dec 2026): head (Esophagus | Stomach), screen (the grade and red signs over the disc, the position under it), figures (Diameter, Wall thickness |
// Bands placed, Cherry spots), action (Band the primary, Measure EUS-PPG a text button beside it). A slide's card is docs/approved/scope-card.md. Its one stylesheet is endo.css.
// The tab holds the scope's views only (owner, 2 Dec: Wall mechanics is gone; tests/no-wall-mechanics.test.ts).
// The picture is a frame on the charts' shared GPU drawer (frame.ts, built from the 2D shader's own columns); it eases as the 2D scope does (motion.ts) on the one clock.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useCompare } from '../../compare/store.ts';
import { clock, DOM } from '../../../clock/frame.ts';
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
import { FieldMotion, OverlayMotion, scopeRatio, bleedStep, scopeWantsFrames, type ScopeIn } from './motion.ts';
import { scopeFrame, type OverlayState } from './frame.ts';
import { endoUnder } from './endo-under.ts';
import { EusPpg, EusButton, useEusReset } from './EusPpg.tsx';
import { Cv, useCv, usePaneHost } from '../Cv.tsx';
import { GastricView } from './GastricView.tsx';
import { Figures } from './parts.tsx';
import './endo.css';
import { useScope } from './scope-state.ts';
import { GASTRIC_WORDS as G, siteKey, siteShown, type ScopeSite } from './gastric.ts';
import { useSlidePin, pinnedVarix } from '../slide/pin.ts';
import { endoRows } from '../readings-rows.ts';
import { cornerWords, readingsOf, scopeOptions, type EndoOpt } from './readings.ts';
import { useUi } from '../../ui-store.ts';
import { scopeFit } from '../../layout/card-size.ts';
import { reduced } from '../../a11y/motion.ts';
import { ActionRow, Button } from '../../surface/Button.tsx';
import { Seg } from '../../surface/Seg.tsx';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const still = reduced;
/** own pace: the Esophagus | Stomach dive (endo.css --d-fly), longer than a word swap because two different pictures hand over. */
export const FLY_MS = 640;

// fill: a slide's card (owner, 28 Nov): the picture fills the card, with the grade and the red wale marks as two words in its top corners and nothing else.
// bare: the lens on the figure (ui/scope/ScopeLens.tsx): the round picture alone. Otherwise the Tests pane's screen, figures and action (EndoPane lays the head over them).
interface ScopeViewProps {
  square: number; opt: EndoOpt; slide: boolean; fill?: boolean; /** the view on its way out of the Tests card's view switch: it fades over the new one */ ghost?: boolean;
  /** the picture alone (the lens); by default a slide's view that is not its card */ bare?: boolean;
  /** the view takes part in the switch's blur (EndoPane `flown`; the old view and the new): its body never plays the plain fade, for as long as it is on screen */ blur?: boolean }
export function ScopeView({ square, opt, slide, fill = false, ghost = false, bare = slide && !fill, blur = false }: ScopeViewProps) {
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
    const ov: OverlayState = { balloon: o.bal, jet: o.jet, pool: o.pool, rate: m?.bleeding?.rate, hr: m?.vitals?.hr ?? m?.hr, seconds: still() ? 0.3 : o.seconds, tearGrow: fm.g };
    return scopeFrame({ field: fm, over: ov }, Math.round(c.w), c.pal);
  };
  // one tick of the clock: take the model's newest state in, ease, and draw the frame when it differs from the one shown
  const tick = (now: number, dt = 0) => {
    const f = latest.frame as Any, m = metricsOf(f), c = ctx.current, p = painter.current;
    if (!f || !m?.varix || !c || !p) return;
    const vx = m.varix;
    const inp: ScopeIn = { d: pinRef.current && Number.isFinite(pinRef.current.d) ? pinRef.current.d : vx.d, ratio: scopeRatio(vx), air: vx.air, bands: f.bands || 0, snap: f.running === false || !!f.jump, airOpt: optRef.current.air, redOpt: optRef.current.red };
    const busy = field.current.step(inp, now);
    const bleedNow = !!(f.bleed?.active && f.bleed.site === 'VAR');
    const moving = over.current.step(now, { balloon: !!f.params?.balloonEso, shut: gastricUp(f.params || {}), bleedNow, total: f.bleed?.total ?? 0, still: still(), dt });
    const bleeding = bleedNow || over.current.jet > 0;
    const s = field.current.state, o = over.current;
    const k = [Math.round(c.w), c.look, s.bands, Math.round(s.grow * 64), Math.round(s.vis * 64), Math.round(s.red * 64), ...s.def.map((x) => Math.round(x * 64)), ...s.kn.map((x) => Math.round(x * 64)), Math.round(o.bal * 64), Math.round(o.jet * 64), Math.round(o.pool * 64), bleedStep(bleeding, now, still())].join('|');
    if (k !== key.current || dirty.current) { key.current = k; dirty.current = false; p.show(build(c), false); }
    const want = scopeWantsFrames(busy, moving, bleeding, still());
    if (want && !hold.current) hold.current = clock.hold('endo-scope', DOM); else if (!want && hold.current) { hold.current.release(); hold.current = null; }
  };
  useEffect(() => {
    const off = onFrame(() => { dirty.current = false; clock.invalidate('endo-scope', DOM); });
    const t = clock.on('tween', (fr) => tick(fr.time, fr.motionDt), 0, { name: 'EndoPane' });
    clock.invalidate('endo-scope', DOM);
    return () => { off(); t(); hold.current?.release(); hold.current = null; };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  // a new patient lands where the model is (nothing eases across a jump)
  useEffect(() => { field.current.reset(); dirty.current = true; key.current = ''; clock.invalidate('endo-scope', DOM); }, [preset]);
  useEffect(() => { dirty.current = true; clock.invalidate('endo-scope', DOM); }, [look, square, opt.air, opt.red]);   // a slide's air or red: the field eases to it as it does to any change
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
  const [gradeWord, redWord] = cornerWords(rd);
  const chart = <Chart tag="endo-scope" painter={painter} deps={[square, look]} label={r?.label ?? W.viewAria} readings={readingRows} build={(c) => { ctx.current = c; return build(c); }} />;
  if (fill) {
    // a slide's card (owner, 28 Nov): a head line of two words, the whole round picture, a foot line.
    // The same three rows on every scope slide, so the card is one size, and no word lies on the picture.
    // Where the card is wide enough (layout/card-size.ts scopeBeside, a function of the screen), the two words stand beside the disc instead and the head line goes (owner, 1 Dec: "Words beside
    // the picture"); the slide's card is this markup. The host's box is .pz-inst; everything inside is endo.css.
    const left = <span className="endo-corner endo-corner-l" data-sev={rd.sev}>{gradeWord}</span>;
    const right = <span className="endo-corner endo-corner-r" data-sev={rd.redOn ? 'danger' : 'ok'}>{redWord}</span>;
    return (
      <div className={host.view} data-pane="endoscopy" data-fill="">
        <div className={'endo' + (ghost ? ' endo-ghost' : '')} data-fill="" data-beside={beside || undefined}>
          {beside ? null : <div className="endo-fhead">{left}{right}</div>}
          <div className="endo-stage">
            {beside ? left : null}
            <div className="endo-disc" style={{ width: square, height: square }}><Cv at={cv.ref}>{chart}</Cv></div>
            {beside ? right : null}
          </div>
          <div className="endo-ffoot">
            {opt.readings
              ? <dl className="endo-fill-read">{W.pressures.map((p, i) => <div key={p.name} className="endo-pr" title={p.title}><dt>{p.name}</dt><dd>{rd.pressures[i]}</dd></div>)}</dl>
              : <span className="endo-pos">{W.position}</span>}
          </div>
        </div>
      </div>
    );
  }
  if (bare) {
    // the lens on the figure: the round picture alone, filling it
    return (
      <div className={host.view} data-pane="endoscopy">
        <div className="endo" data-bare=""><div className="endo-disc" style={{ width: square, height: square }}><Cv at={cv.ref}>{chart}</Cv></div></div>
      </div>
    );
  }
  // the Tests pane under its head (EndoPane): 2 screen, 3 figures, 6 action (docs/approved/instrument-layout.md)
  return (
    <div className={'endo-body' + (ghost ? ' endo-ghost' : '')} data-blur={blur || undefined} aria-hidden={ghost || undefined}>
      <div className="endo-screen">
        <div className="endo-top"><span className="endo-grade" data-sev={rd.sev} title={W.gradeTip}>{gradeWord}</span><span className="endo-red" data-sev={rd.redOn ? 'danger' : 'ok'} title={W.redTip}>{redWord}</span></div>
        <div className="endo-disc" data-figure="" data-soften={ghost ? '' : undefined}><Cv at={cv.ref}>{chart}</Cv></div>
        <span className="endo-pos">{W.position}</span>
        {ghost ? null : <EusPpg width={cv.w || square} />}
      </div>
      <Figures cols={[
        [{ k: W.tiles.diameter, v: rd.diam }, { k: W.tiles.wall + W.tiles.wallX, v: rd.wall }],
        [{ k: W.tiles.bands + W.tiles.bandsX, v: r ? String(rd.bands) : '—' }, { k: W.figs.cherry, v: r ? (rd.redOn ? W.figs.yes : W.figs.no) : '—' }],
      ]} />
      {!ghost && <EndoCompare nowD={parseFloat(rd.diam)} />}
      <ActionRow className="endo-act">
        <EusButton />
        <Button kind="primary" disabled={!present} title={present ? '' : W.noBand} onClick={() => { appEnv.action({ kind: 'band' }); }}>
          <OrderIcon n="band" className="ac-ic" />{procLabel('band')}
        </Button>
      </ActionRow>
    </div>
  );
}

function EndoCompare({ nowD }: { nowD: number }) {
  const snap = useCompare((s) => s.snap);
  if (!snap?.metrics || !Number.isFinite(nowD)) return null;
  const m = snap.metrics as Record<string, unknown>;
  const was = Number((m.varix as { d?: number } | undefined)?.d ?? m.varixD);
  if (!Number.isFinite(was)) return null;
  const d = Math.round((nowD - was) * 10) / 10;
  const arrow = Math.abs(d) < 0.1 ? '·' : d > 0 ? `▲ ${d.toFixed(1)} mm` : `▼ ${Math.abs(d).toFixed(1)} mm`;
  return (
    <div className="rp-cmp tnum" style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 6, marginTop: 4, borderTop: '1px solid var(--border)' }}>
      <span>vs {snap.label}</span>
      <strong>{was.toFixed(1)} → {nowD.toFixed(1)} mm · {arrow}</strong>
    </div>
  );
}
void scopeTear;

export function EndoPane({ square, options, side = false }: PaneProps & {
  /** a slide's own options (2D tool: air, red, readings); given, the pane is a slide's data card and reads the slide's own numbers (slide/pin.ts) */
  options?: Record<string, unknown> | null }) {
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
  const [out, setOut] = useState<ScopeSite | null>(null), was = useRef<ScopeSite>(site);
  // flown: the site whose view came in by the blur. Each view of the blur (the old and the new) wears its own mark, data-blur, from the frame it lands until it leaves, never the switch's:
  // a mark taken off when the old view went (data-swap) put the new body's plain fade back on, and a CSS animation put back plays again, so the whole pane went to nothing and back
  // 680 ms after the switch (Mohammad, 4 Dec).
  const [flown, setFlown] = useState<ScopeSite | null>(null);
  useLayoutEffect(() => {
    if (was.current === site) return;
    setOut(was.current); was.current = site; setFlown(still() ? null : site);
    const t = clock.after(() => setOut(null), still() ? 0 : FLY_MS + 40);
    return () => clock.cancel(t);
  }, [site]);
  const pick = (id: ScopeSite) => useScope.getState().askSite(id, siteKey(latest.frame, preset));
  // a slide's data card: the esophagus alone, no head (docs/approved/scope-card.md)
  if (slide) return <ScopeView key="scope" square={sq} opt={opt} slide={!!options} fill />;
  return (
    <div className={host.view} data-pane="endoscopy">
      <div className="endo" data-site={site} data-side={side ? '' : undefined}>
        {/* 1 Head: one switch for the two places the scope looks, the esophagus and the stomach retroflexed */}
        <div className="endo-head">
          <Seg className="inst-seg" label={W.switchAria} value={site} onChange={pick} options={G.choices.map(([id, label]) => ({ value: id, label }))} />
        </div>
        <div className="endo-views" data-swap={out && !still() ? '' : undefined} style={{ '--d-fly': `${FLY_MS}ms` } as CSSProperties}>
          {/* (the view that was open stays for one fade over the new one, then goes: the swap never pops) */}
          {out === 'eso' && <ScopeView key="scope-out" ghost square={sq} opt={opt} slide={false} blur={flown !== null} />}
          {out === 'gas' && <GastricView key="gas-out" ghost square={sq} blur={flown !== null} />}
          {site === 'eso' ? <ScopeView key="scope" square={sq} opt={opt} slide={false} blur={flown === 'eso'} /> : <GastricView key="gas" square={sq} blur={flown === 'gas'} />}
        </div>
      </div>
    </div>
  );
}
