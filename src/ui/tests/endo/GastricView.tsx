// Tests › Endoscopy, the stomach (owner, 2 Dec 2026: "Stomach · retroflexed", the approved mocks): the scope turned back in the stomach looks up at the cardia with its own shaft coming down
// through it, the fundal varices as the model has them (their Sarin type from the model's two varices: gastric.ts), the red spots, a bleed's jet from the varix, the glue's cast once it is
// closed. Under it the figures (diameter, wall thickness, the Sarin type, the red spots) and the Glue (cyanoacrylate) button,
// the esophagus's Band (EVL) in this place, with Measure EUS-PPG beside it. The same chart, frame and bezel as the
// esophagus's view (EndoPane.tsx ScopeView): only the picture under the shapes (gastric-under.ts) and its motion (gastric-motion.ts) are the stomach's.
import { useEffect, useMemo, useRef } from 'react';
import { clock, DOM } from '../../../clock/frame.ts';
import { latest, onFrame, perShownFrame, useEngine } from '../../../engine/index.ts';
import { Chart, useLookId, type ChartCtx } from '../../charts/Chart.tsx';
import type { ChartPainter } from '../../charts/painter.ts';
import { OrderIcon } from '../../action/icons.tsx';
import { gastricUp } from '../../../engine/hales/portal/scenario.js';
import { ENDO_WORDS as W } from '../copied/endo-words.copied.js';
import { metricsOf } from '../frame.ts';
import { Cv, useCv } from '../Cv.tsx';
import { EusPpg, EusButton } from './EusPpg.tsx';
import { Figures } from './parts.tsx';
import { cornerWords } from './readings.ts';
import { OverlayMotion, bleedStep, scopeWantsFrames } from './motion.ts';
import { scopeFrame, type OverlayState } from './frame.ts';
import { GastricMotion } from './gastric-motion.ts';
import { gastricUnder } from './gastric-under.ts';
import { glueNow } from './glue.ts';
import { procLabel } from '../../../scene/procedures/copied/procedure-names.js';
import { GASTRIC_WORDS as G, gastricReadings, gastricType, glueWhy } from './gastric.ts';
import { varixGlued } from '../../../scene/procedures/copied/procedure-names.js';
import { reduced } from '../../a11y/motion.ts';
import { ActionRow, Button } from '../../surface/Button.tsx';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const still = reduced;
const EMPTY = { present: false, closed: false, glued: false, type: '—', typeOn: false, grade: '—', sev: 'ok', diam: '—', wall: '—', red: W.red.none, redOn: false, label: G.viewAria };

// (the Glue press, glue.ts: the one place this pane reaches the figure, kept out of the file that asks for page-only frames)
export { glueNow } from './glue.ts';

export function GastricView({ square, ghost = false, blur = false }: { square: number; /** on its way out of the card's switch: it fades over the new view */ ghost?: boolean;
  /** takes part in the switch's blur (EndoPane `flown`): its body never plays the plain fade while it is on screen */ blur?: boolean }) {
  // (the readings are of the shown frame alone: their JSON is made once a frame, engine/store.ts perShownFrame)
  const memo = useRef(perShownFrame<string>()).current;
  const json = useEngine((s) => { void s.frames; return memo(() => JSON.stringify(gastricReadings(latest.frame))); });
  const r = useMemo(() => (json && json !== 'null' ? JSON.parse(json) as NonNullable<ReturnType<typeof gastricReadings>> : null), [json]);
  const rd = r ?? EMPTY;
  const why = useEngine((s) => { void s.frames; return glueWhy(latest.frame); });
  const painter = useRef<ChartPainter | null>(null), ctx = useRef<ChartCtx | null>(null);
  const field = useRef(new GastricMotion()), over = useRef(new OverlayMotion());
  const look = useLookId();
  const dirty = useRef(true), hold = useRef<{ release(): void } | null>(null), key = useRef('');
  const preset = useEngine((s) => s.presetId);
  const cv = useCv(square);

  const build = (c: ChartCtx) => {
    const f = latest.frame as Any, o = over.current, m = metricsOf(f);
    const ov: OverlayState = {
      balloon: 0, jet: o.jet, pool: o.pool, rate: m?.bleeding?.rate, hr: m?.vitals?.hr ?? m?.hr, seconds: still() ? 0.3 : o.seconds, tearGrow: 0, tear: field.current.state.tear,
    };
    return scopeFrame({ over: ov }, Math.round(c.w), c.pal, G.viewAria);
  };
  // one tick of the clock: take the model's newest state in, ease, and draw the frame when it differs from the one shown
  const tick = (now: number, dt = 0) => {
    const f = latest.frame as Any, m = metricsOf(f), c = ctx.current, p = painter.current;
    if (!f || !m || !c || !p) return;
    const gx = (m as Any).gastricVarix ?? {}, bleedNow = !!(f.bleed?.active && f.bleed.site === 'GV');
    const snap = f.running === false || !!f.jump || still();
    const busy = field.current.step({ type: gastricType(m as Any), d: gx.d ?? 0, closed: !!gx.closed, glued: varixGlued(f.params), red: !!gx.redWale, bleeding: bleedNow, snap }, now);
    const moving = over.current.step(now, { balloon: false, shut: gastricUp(f.params || {}), bleedNow, total: f.bleed?.total ?? 0, still: still(), dt });
    const bleeding = bleedNow || over.current.jet > 0;
    const s = field.current.state, o = over.current, q = (x: number) => Math.round(x * 64);
    const k = [Math.round(c.w), c.look, q(s.grow), q(s.lay.GOV2), q(s.lay.IGV1), q(s.red), q(s.glue), q(s.blood), q(o.jet), q(o.pool), bleedStep(bleeding, now, still())].join('|');
    if (k !== key.current || dirty.current) { key.current = k; dirty.current = false; p.show(build(c), false); }
    const want = scopeWantsFrames(busy, moving, bleeding, still());
    if (want && !hold.current) hold.current = clock.hold('endo-scope', DOM); else if (!want && hold.current) { hold.current.release(); hold.current = null; }
  };
  useEffect(() => {
    const off = onFrame(() => { dirty.current = false; clock.invalidate('endo-scope', DOM); });
    const t = clock.on('tween', (fr) => tick(fr.time, fr.motionDt), 0, { name: 'GastricView' });
    clock.invalidate('endo-scope', DOM);
    return () => { off(); t(); hold.current?.release(); hold.current = null; };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  // a new patient lands where the model is (nothing eases across a jump)
  useEffect(() => { field.current.reset(); dirty.current = true; key.current = ''; clock.invalidate('endo-scope', DOM); }, [preset]);
  useEffect(() => { dirty.current = true; clock.invalidate('endo-scope', DOM); }, [look, square]);
  useEffect(() => {
    const p = painter.current;
    p?.setUnder(gastricUnder(() => (ctx.current ? { st: field.current.state, size: Math.round(ctx.current.w) } : null)));
    return () => { painter.current?.setUnder(null); };
  }, [square, look]);

  // the Tests pane under its head (EndoPane), as the esophagus's (docs/approved/instrument-layout.md): 2 screen, 3 figures, 6 action (Glue the primary, Measure EUS-PPG beside it)
  const [gradeWord, redWord] = cornerWords(rd);
  return (
    <div className={'endo-body' + (ghost ? ' endo-ghost' : '')} data-site="gas" data-blur={blur || undefined} aria-hidden={ghost || undefined}>
      <div className="endo-screen">
        <div className="endo-top">
          <span className="endo-grade" data-sev={rd.sev} title={W.gradeTip}>{gradeWord}</span>
          <span className="endo-red" data-sev={rd.redOn ? 'danger' : 'ok'} title={W.redTip}>{redWord}</span>
        </div>
        <div className="endo-disc" data-figure="" data-soften={ghost ? '' : undefined}>
          <Cv at={cv.ref}>
            <Chart tag="endo-scope" painter={painter} deps={[square, look]} label={rd.label} build={(c) => { ctx.current = c; return build(c); }} />
          </Cv>
        </div>
        <span className="endo-pos">{G.position}</span>
        {ghost ? null : <EusPpg width={cv.w || square} />}
      </div>
      <Figures cols={[
        [{ k: W.tiles.diameter, v: rd.diam }, { k: W.tiles.wall + W.tiles.wallX, v: rd.wall }],
        [{ k: G.type, v: rd.type }, { k: W.figs.redSpots, v: r ? (rd.redOn ? W.figs.yes : W.figs.no) : '—' }],
      ]} />
      <ActionRow className="endo-act">
        <EusButton />
        <Button kind="primary" disabled={!!why} title={why} onClick={glueNow}>
          <OrderIcon n="needle" className="ac-ic" />{procLabel('glue')}
        </Button>
      </ActionRow>
    </div>
  );
}
