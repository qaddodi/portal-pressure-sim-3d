// The beat-by-beat card of a slide (2D tool { kind: 'trace', range: 'beats', ekg?, hvpgLane?, deltaLabel? }, pressure-time.js on a slide): the header (HVPG, its word) over the EKG-paper card (beat-frame.ts),
// drawn on the shared chart GL from the kept record (feed.ts). The numbers are the slide's own settled state (its pinned fingerprint `fp`), so they match its tiles to the digit; `before` is the
// state the slide's event started from (its delta), drawn as two dotted lines and the old gap. The record keeps recording as the slide stays, the strip sweeping on while the model's own clock stands still.
import { useEffect, useMemo, useRef } from 'react';
import { clock, DOM } from '../../../clock/frame.ts';
import { latest, onFrame } from '../../../engine/index.ts';
import { Chart, type ChartCtx } from '../../charts/Chart.tsx';
import type { ChartPainter } from '../../charts/painter.ts';
import { SampleFeed, feed, record, recordOf, startFeed } from '../feed.ts';
import { samplesOf, type RecPack } from '../../charts/baked/notes.ts';
import { metricsOf } from '../frame.ts';
import { hiddenNow, useMeasured } from '../hidden.ts';
import { beatHero } from './beat-hero.ts';
import { Live, LiveRoot, useLiveSelOf, useLiveStore } from '../../live/live.tsx';
import { beatFrame, beatReadings, BEAT_CARD_S, type BeatReadings } from './beat-frame.ts';
import { setBeatCard } from './beat-agree.ts';
import { slideLive, useSlidePin } from './pin.ts';
import { useRoomFit } from '../../talk/room-fit.ts';
import { useToolRoomValue } from '../../talk/tool-room.ts';

type Fp = Record<string, unknown> | null;
type Hero = ReturnType<typeof beatHero>;
const K = Live<Hero>;

export interface BeatCardProps {
  /** the slide's settled state (its fingerprint): the numbers on the card */
  fp: Fp;
  /** the state before the slide's event (the slide's delta), or null */
  before?: Fp;
  /** the old gap's name (tool.deltaLabel, default "before") */
  deltaLabel?: string;
  /** tool.ekg === false leaves the strip off */
  ekg?: boolean;
  /** tool.bp: the blood pressure beside the heart rate */
  bp?: boolean;
  /** the plot's height asked for (px) */
  h?: number;
  /** the printed notes: the recording the build made of the slide's own state, drawn in place of the live record (nothing live is read or kept) */
  recorded?: RecPack | null;
}

/** A recording as the card reads a record: its samples in a feed of their own, and the head at the newest. */
export function recordedOf(p: RecPack): { rec: ReturnType<typeof recordOf>; head: number } {
  const f = new SampleFeed();
  f.adopt({ jump: false, samples: samplesOf(p) });
  return { rec: recordOf(f), head: f.last };
}

export function BeatCard({ fp, before = null, deltaLabel, ekg = true, bp = false, h: asked = 250, recorded = null }: BeatCardProps) {
  // (on a slide the plot gives up height to stand in the room the data card leaves it, never the words: talk/tool-room.ts; Mohammad 16 Dec, text never shrinks)
  const root = useRef<HTMLDivElement>(null), room = useToolRoomValue(), h = useRoomFit(root, recorded ? 0 : room, asked);
  const rec0 = useMemo(() => (recorded ? recordedOf(recorded) : null), [recorded]);
  useEffect(() => { startFeed(); }, []);
  const hid = hiddenNow();
  const painter = useRef<ChartPainter | null>(null), ctx = useRef<ChartCtx | null>(null);
  const wall = useRef(0), dirty = useRef(true);
  const inp = useRef({ fp, before, deltaLabel, ekg, bp });
  inp.current = { fp, before, deltaLabel, ekg, bp };
  const hold = useRef<{ release(): void } | null>(null);

  const frame = (c: ChartCtx) => {
    const f = rec0 ? null : latest.frame, s = inp.current, live = beatReadings(metricsOf(f));
    // (while the live model is played away from the slide's state, a held strain, the card reads the live model: pin.ts setSlideLive)
    const pin = s.fp && !slideLive() ? beatReadings(s.fp) : null;
    // (A slide's numbers are its settled state's; a number it does not give is the live one's.)
    const now: BeatReadings = pin ? { whvp: Number.isFinite(pin.whvp) ? pin.whvp : live.whvp, fhvp: Number.isFinite(pin.fhvp) ? pin.fhvp : live.fhvp, pv: Number.isFinite(pin.pv) ? pin.pv : live.pv, hr: Number.isFinite(pin.hr) ? pin.hr : live.hr, hvpg: Number.isFinite(pin.hvpg) ? pin.hvpg : live.hvpg, sbp: Number.isFinite(pin.sbp) ? pin.sbp : live.sbp, dbp: Number.isFinite(pin.dbp) ? pin.dbp : live.dbp } : live;
    const head = rec0 ? rec0.head : feed.headNow(f, wall.current, clock.now());   // (the trace's own clock, forward only: never the model's, which runs backwards while a slide eases in)
    const noPv = !!hid?.has('pv'), noHvpg = !!hiddenNow()?.has('trueHVPG');
    const before = s.before ? { r: beatReadings(s.before), label: s.deltaLabel || 'before' } : null, bleeding = !!metricsOf(latest.frame)?.bleeding;
    // (on paper, the recording: the card unheaded, its header being the screen's, and its key the slide's settled readings, ruling A7)
    // lint-ok unsafe-cast: the kept record as beatFrame reads it, the cast this line has always made
    const rec = (rec0 ? rec0.rec : record) as never;
    return beatFrame({ rec, head, now, noHvpg, before, ekg: s.ekg, noPv, headed: !rec0, paper: !!rec0, bp: s.bp, bleeding }, { w: Math.round(c.w), h, pal: c.pal }).frame;
  };
  const draw = () => { const c = ctx.current, p = painter.current; if (c && p) p.show(frame(c), false); };
  const sync = () => {
    const run = !!latest.frame?.running;
    if (run && !hold.current) hold.current = clock.hold('beat-card', { steady: true, draws: 'dom' }); else if (!run && hold.current) { hold.current.release(); hold.current = null; }
  };
  useEffect(() => {
    if (!feed.n || feed.last - feed.t[0]! < BEAT_CARD_S + 1) void feed.backfill(BEAT_CARD_S + 2).then(() => { dirty.current = true; clock.invalidate('beat-card', DOM); });
    const want = feed.want('beat-card', BEAT_CARD_S + 2, () => { dirty.current = true; clock.invalidate('beat-card', DOM); });
    const off = onFrame(() => { wall.current = clock.now(); sync(); dirty.current = true; clock.invalidate('beat-card', DOM); });
    const tick = clock.on('tween', () => { if (dirty.current || hold.current) { dirty.current = false; draw(); } }, 0, { name: 'BeatCard' });
    wall.current = clock.now(); sync();
    const me = { pin: () => (inp.current.fp ? beatReadings(inp.current.fp) : null), noPv: () => !!hiddenNow()?.has('pv'), rec: record, span: BEAT_CARD_S, facts: () => feed.pastFacts() };
    setBeatCard(me);   // (a capture waits until the strip agrees with the numbers: beat-agree.ts)
    return () => { off(); tick(); want(); hold.current?.release(); hold.current = null; setBeatCard(me, true); };
  }, [h]);
  // the header, as strings: a re-render only when a word changes
  const strained = useSlidePin((p) => p.live !== null);
  const pinned = useMemo(() => (fp && !strained ? beatReadings(fp) : null), [fp, strained]);
  // (withheld, the header says what stands in the HVPG's place, beat-hero.ts, and the plot leaves the wedged and free pressures out)
  const heroIn = useRef({ pinned, fp, strained });
  heroIn.current = { pinned, fp, strained };
  const store = useLiveStore<Hero>(() => {
    const { pinned: pn, fp: f, strained: st } = heroIn.current;
    const m = metricsOf(latest.frame), v = pn && Number.isFinite(pn.hvpg) ? pn.hvpg : (m?.hvpg as number), ppg = ((st ? null : f?.ppg) ?? m?.ppg ?? null) as number | null;
    return beatHero(v, ppg, hiddenNow(), useMeasured.getState().lastHVPG?.hvpg ?? null, !!m?.bleeding);
  });
  useEffect(() => { store.refresh(); }, [store, pinned, fp, strained]);
  const withheld = useLiveSelOf<Hero, boolean>(store, (v) => !!v?.withheld);
  useEffect(() => { dirty.current = true; clock.invalidate('beat-card', DOM); }, [fp, before, deltaLabel, ekg, bp, h, withheld, strained]);

  return (
    <div className="pt" data-slide="beats" ref={root}>
      <div className="pt-head">
        <LiveRoot store={store}>
          <div className="pt-hero">
            <K className="pt-k" text={(v) => v.hero.k} />
            <span className="pt-v"><K as="b" className="pt-num" text={(v) => v.hero.num} /><small>mmHg</small></span>
            <span className="pt-st"><K className="pt-sev" attrs={(v) => ({ 'data-sev': v.hero.sev })} text={(v) => v.hero.word} /></span>
          </div>
        </LiveRoot>
      </div>
      <div className="pt-box" style={{ height: h }}>
        <Chart tag="beat-card" painter={painter} deps={[h, fp, before, deltaLabel, ekg, bp, withheld]} label="Pressure beat by beat" build={(c) => { ctx.current = c; return frame(c); }} />
      </div>
    </div>
  );
}
