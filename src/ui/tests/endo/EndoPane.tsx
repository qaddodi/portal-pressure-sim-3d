// Tests > Endoscopy (instruments.js createEndoscopy, dock.js): the endoscopic view of the distal esophagus: the varices as the model has them (size, red wale and cherry-red marks, the bleed),
// the bands placed and the Band (EVL) button, EUS-PPG (EusPpg.tsx), and the stomach retroflexed as the second view (GastricView.tsx). The Tests pane is the approved instrument layout
// (docs/approved/instrument-layout.md, 3 Dec 2026): head (Esophagus | Stomach), screen (the grade and red signs over the disc, the position under it), figures (Diameter, Wall thickness |
// Bands placed, Cherry spots), action (Band the primary, Measure EUS-PPG a text button beside it). A slide's card is docs/approved/scope-card.md. Its one stylesheet is endo.css.
// The tab holds the scope's views only (owner, 2 Dec: Wall mechanics is gone; tests/no-wall-mechanics.test.ts).
// The picture is a frame on the charts' shared GPU drawer (frame.ts, built from the shader's own columns); it eases (motion.ts) on the one clock.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { engineFeed, shallow } from '../../live/live.ts';
import { Live, LiveRoot, useLiveSel, useLiveStore, useLiveStoreOf } from '../../live/live.tsx';
import { clock, DOM } from '../../../clock/frame.ts';
import { latest, onFrame, useEngine } from '../../../engine/index.ts';
import { Chart, useLookId, type ChartCtx } from '../../charts/Chart.tsx';
import type { ChartPainter } from '../../charts/painter.ts';
import { paletteOf } from '../../charts/palette.ts';
import { OrderIcon } from '../../action/icons.tsx';
import { appEnv } from '../../treat/env.ts';
import { procLabel } from '../../../scene/procedures/kit/procedure-names.js';
import { fieldInput, overlayInput, scopeExam } from './exam.ts';
import { scopeTear } from '../kit/endo-motion.js';
import { ENDO_WORDS as W } from '../kit/endo-words.js';
import type { PaneProps } from '../TestsLayer.tsx';
import { FieldMotion, OverlayMotion, bleedStep, scopeWantsFrames } from './motion.ts';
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
import { fadeAttrs } from '../../fade.tsx';
import { cornerWords, examReadings, type readingsOf, scopeOptions, type EndoOpt } from './readings.ts';
import { useUi } from '../../ui-store.ts';
import { scopeFit } from '../../layout/card-size.ts';
import { reduced } from '../../a11y/motion.ts';
import { ActionRow, Button } from '../../surface/Button.tsx';
import { Seg } from '../../surface/Seg.tsx';

const still = reduced;
/** own pace: the Esophagus | Stomach dive (endo.css --d-fly), longer than a word swap because two different pictures hand over. */
export const FLY_MS = 640;
/** How far a slide card's picture reaches into the word rows above and below it, px (--sp-2, endo.css). */
const BLEED = 8;

// fill: a slide's card (owner, 28 Nov): the picture fills the card, with the grade and the red wale marks as two words in its top corners and nothing else.
// bare: the lens on the figure (ui/scope/ScopeLens.tsx): the round picture alone. Otherwise the Tests pane's screen, figures and action (EndoPane lays the head over them).
interface ScopeViewProps {
  square: number; opt: EndoOpt; slide: boolean; fill?: boolean; /** the view on its way out of the Tests card's view switch: it fades over the new one */ ghost?: boolean;
  /** the picture alone (the lens); by default a slide's view that is not its card */ bare?: boolean;
  /** the view takes part in the switch's blur (EndoPane `flown`; the old view and the new): its body never plays the plain fade, for as long as it is on screen */ blur?: boolean }
/** What the scope's slots read: the readings (the dashes of an empty column when the model has no varix yet), and whether there is a varix to read. */
export type ScopeRd = NonNullable<ReturnType<typeof readingsOf>> & { has: boolean; exam: ReturnType<typeof scopeExam> };
/** What the scope view's layout is made of (tests/live-panes.test.ts): whether there is a varix to band, and the bands placed. */
export const scopeShape = (v: ScopeRd | null) => ({ has: !!v?.has, present: !!v?.present, bands: v?.has ? v.bands : 0 });
// (the readings column stands from the first render, its numbers as dashes until the model has a varix to read: a column that came in with the first frame grew the card on screen, 24 Nov)
const NO_VARIX: NonNullable<ReturnType<typeof readingsOf>> = {
  present: false, grade: '—', sev: 'ok', diam: '—', wall: '—', red: W.red.none, redOn: false, bands: 0, pressures: ['—', '—', '—'], label: '',
};
const sameRd = (a: ScopeRd, b: ScopeRd): boolean => a.has === b.has && a.present === b.present && a.grade === b.grade && a.sev === b.sev && a.diam === b.diam && a.wall === b.wall && a.red === b.red
  && a.redOn === b.redOn && a.bands === b.bands && a.label === b.label && a.pressures.every((x, i) => x === b.pressures[i]);

/** The scope's chart, with the label and the hidden table a screen reader gets: a slide updates at once, the live instrument at most once a second (review D-16). */
interface ScopeChartIn {
  square: number; look: unknown; readings: boolean; pinned: boolean; painter: React.MutableRefObject<ChartPainter | null>; ctx: React.MutableRefObject<ChartCtx | null>
  build: (c: ChartCtx) => ReturnType<typeof scopeFrame>
}
function ScopeChart({ square, look, readings, pinned, painter, ctx, build }: ScopeChartIn) {
  const rd = useLiveSel<ScopeRd, ScopeRd | null>((v) => v, (a, b) => (a && b ? sameRd(a, b) : a === b), pinned ? 0 : 1000);
  const rows = useMemo(() => (rd?.has ? endoRows(rd, readings ? W.pressures.map((q) => q.name) : null) : []), [rd, readings]);
  return <Chart tag="endo-scope" painter={painter} deps={[square, look]} label={rd?.has ? rd.label : W.viewAria} readings={rows} build={(c) => { ctx.current = c; return build(c); }} />;
}

export function ScopeView(props: ScopeViewProps) {
  // the readings, read once when the engine or a slide's pinned state changes (live/live.ts): the column's numbers are slots and the view re-renders for what its layout is made of
  // The figure lens follows live EVL and its live caption. Only a slide's instrument takes the pin.
  const { opt } = props, slide = props.slide && !!props.fill, inRef = useRef({ opt, slide });
  inRef.current = { opt, slide };
  const store = useLiveStore<ScopeRd>(() => {
    const { opt: o, slide: sl } = inRef.current, pin = sl ? pinnedVarix() : null;
    const exam = scopeExam(latest.frame, pin);
    return { ...(examReadings(exam, o, pin) ?? NO_VARIX), has: !!exam, exam };
  }, [engineFeed, (cb) => useSlidePin.subscribe(() => cb())]);
  useEffect(() => { store.refresh(); }, [store, opt, slide]);
  return <LiveRoot store={store}><ScopeBody {...props} /></LiveRoot>;
}

function ScopeBody({ square, opt, slide, fill = false, ghost = false, bare = slide && !fill, blur = false }: ScopeViewProps) {
  // (the words beside the disc by the slide card's width on this screen; layout/card-size.ts scopeFit)
  const beside = useUi((s) => scopeFit(s.vp.w, s.vp.h).beside);
  const pinned = slide && fill;
  const store = useLiveStoreOf<ScopeRd>();
  const { has, present, bands } = useLiveSel(scopeShape, shallow);
  const optRef = useRef(opt); optRef.current = opt;
  const painter = useRef<ChartPainter | null>(null), ctx = useRef<ChartCtx | null>(null);
  const field = useRef(new FieldMotion()), over = useRef(new OverlayMotion());
  const look = useLookId();
  const dirty = useRef(true), hold = useRef<{ release(): void } | null>(null), key = useRef('');
  const preset = useEngine((s) => s.presetId);
  const cv = useCv(square), host = usePaneHost();
  useEusReset(preset);

  const build = (c: ChartCtx) => {
    const o = over.current, fm = field.current.state, exam = store.get()?.exam;
    const ov: OverlayState = { balloon: o.bal, jet: o.jet, pool: o.pool, rate: exam?.rate, hr: exam?.hr, seconds: still() ? 0.3 : o.seconds, tearGrow: fm.g };
    return scopeFrame({ field: fm, over: ov }, Math.round(c.w), c.pal);
  };
  // one tick of the clock: take the model's newest state in, ease, and draw the frame when it differs from the one shown
  const tick = (now: number, dt = 0) => {
    const f = latest.frame, exam = store.get()?.exam, c = ctx.current, p = painter.current;
    if (!c || !p) return;
    if (!exam) { hold.current?.release(); hold.current = null; return; }
    const inp = fieldInput(exam, optRef.current, f?.running === false || !!f?.jump);
    const busy = field.current.step(inp, now);
    const overlay = overlayInput(exam, still(), dt);
    const moving = over.current.step(now, overlay);
    const bleeding = overlay.bleedNow || over.current.jet > 0;
    const s = field.current.state, o = over.current;
    const k = [Math.round(c.w), c.look, s.bands, Math.round(s.grow * 64), Math.round(s.vis * 64), Math.round(s.red * 64), ...s.def.map((x) => Math.round(x * 64)), ...s.kn.map((x) => Math.round(x * 64)), Math.round(o.bal * 64), Math.round(o.jet * 64), Math.round(o.pool * 64), bleedStep(bleeding, now, still())].join('|');
    if (k !== key.current || dirty.current) { key.current = k; dirty.current = false; p.show(build(c), false); }
    const want = scopeWantsFrames(busy, moving, bleeding, still());
    if (want && !hold.current) hold.current = clock.hold('endo-scope', { ...DOM, maxMs: Infinity }); else if (!want && hold.current) { hold.current.release(); hold.current = null; }
  };
  useEffect(() => {
    const off = onFrame(() => clock.invalidate('endo-scope', DOM));
    const unpin = pinned ? useSlidePin.subscribe(() => { dirty.current = true; clock.invalidate('endo-scope', DOM); }) : null;
    const t = clock.on('tween', (fr) => tick(fr.time, fr.motionDt), 0, { name: 'EndoPane' });
    clock.invalidate('endo-scope', DOM);
    return () => { off(); unpin?.(); t(); hold.current?.release(); hold.current = null; };
  }, [pinned, store]);
  // a new patient lands where the model is (nothing eases across a jump)
  useEffect(() => { field.current.reset(); dirty.current = true; key.current = ''; clock.invalidate('endo-scope', DOM); }, [preset]);
  useEffect(() => { dirty.current = true; clock.invalidate('endo-scope', DOM); }, [look, square, opt.air, opt.red]);   // a slide's air or red: the field eases to it as it does to any change
  useEffect(() => { useScope.getState().setBands(bands); }, [bands]);
  // the field itself is the shader's, shaded under the frame's shapes on the shared drawer's context (endo-under.ts): it reads the state of the frame it is drawn with
  useEffect(() => {
    const p = painter.current;
    p?.setUnder(endoUnder(() => (ctx.current ? { st: field.current.state, size: Math.round(ctx.current.w) } : null)));
    return () => { painter.current?.setUnder(null); };
  }, [square, look]);

  const pal = paletteOf(look);
  void pal;
  const chart = <ScopeChart square={square} pinned={pinned} look={look} readings={opt.readings} painter={painter} ctx={ctx} build={build} />;
  // the grade and the red wale words at the picture's corners (a slide's card) or over it (the Tests pane): slots, written in place
  const grade = (cls: string, title?: string) => <Live<ScopeRd> className={cls} attrs={(v) => ({ 'data-sev': v.sev, title })} text={(v) => cornerWords(v)[0]} />;
  const red = (cls: string, title?: string) => <Live<ScopeRd> className={cls} attrs={(v) => ({ 'data-sev': v.redOn ? 'danger' : 'ok', title })} text={(v) => cornerWords(v)[1]} />;
  if (fill) {
    // a slide's card (owner, 28 Nov): a head line of two words, the whole round picture, a foot line.
    // The same three rows on every scope slide, so the card is one size, and no word lies on the picture.
    // Where the card is wide enough (layout/card-size.ts scopeBeside, a function of the screen), the two words stand beside the disc instead and the head line goes (owner, 1 Dec: "Words beside
    // the picture"); the slide's card is this markup. The host's box is .pz-inst; everything inside is endo.css.
    const left = grade('endo-corner endo-corner-l');
    const right = red('endo-corner endo-corner-r');
    // (no head line's room to reach into when the words stand beside; endo.css takes the extra back as margin)
    const disc = beside ? square : square + 2 * BLEED;
    return (
      <div className={host.view} data-pane="endoscopy" data-fill="">
        <div className={'endo' + (ghost ? ' endo-ghost' : '')} data-fill="" data-beside={beside || undefined}>
          {beside ? null : <div className="endo-fhead">{left}{right}</div>}
          <div className="endo-stage" {...fadeAttrs(has)}>
            {beside ? left : null}
            <div className="endo-disc" style={{ width: disc, height: disc }}><Cv at={cv.ref}>{chart}</Cv></div>
            {beside ? right : null}
          </div>
          <div className="endo-ffoot">
            {opt.readings
              ? (
                <dl className="endo-fill-read">
                  {W.pressures.map((p, i) => <div key={p.name} className="endo-pr" title={p.title}><dt>{p.name}</dt><Live<ScopeRd> as="dd" text={(v) => v.pressures[i]!} /></div>)}
                </dl>
              )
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
        <div className="endo-top">{grade('endo-grade', W.gradeTip)}{red('endo-red', W.redTip)}</div>
        <div className="endo-disc" data-figure="" data-soften={ghost ? '' : undefined}><Cv at={cv.ref}>{chart}</Cv></div>
        <span className="endo-pos">{W.position}</span>
        {ghost ? null : <EusPpg width={cv.w || square} />}
      </div>
      <Figures<ScopeRd> cols={[
        [{ k: W.tiles.diameter, v: (v) => v.diam }, { k: W.tiles.wall + W.tiles.wallX, v: (v) => v.wall }],
        [{ k: W.tiles.bands + W.tiles.bandsX, v: (v) => (v.has ? String(v.bands) : '—') }, { k: W.figs.cherry, v: (v) => (v.has ? (v.redOn ? W.figs.yes : W.figs.no) : '—') }],
      ]} />
      <ActionRow className="endo-act">
        <EusButton />
        <Button kind="primary" disabled={!present} title={present ? '' : W.noBand} onClick={() => { appEnv.action({ kind: 'band' }); }}>
          <OrderIcon n="band" className="ac-ic" />{procLabel('band')}
        </Button>
      </ActionRow>
    </div>
  );
}
void scopeTear;

export function EndoPane({ square, options, side = false }: PaneProps & {
  /** a slide's own options (tool: air, red, readings); given, the pane is a slide's data card and reads the slide's own numbers (slide/pin.ts) */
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
