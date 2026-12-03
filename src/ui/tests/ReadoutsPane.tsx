// Tests > Readouts (2D readouts-pane.js): every readout the old bottom bar carried, live, in the one instrument layout (docs/approved/instrument-layout.md, Readouts): no head, no screen; each
// group's caption, then its readings as one column of ruled figures (name left; number, unit and the rating word in its colour right), and "Work backward from readings" (secondary) at the foot,
// which opens the From readings flow (readings/FromReadings.tsx). A list that scrolls in the card (pane-need.ts NEEDS). A row says what drives it when tapped (Why?); an HVPG not yet measured opens
// the procedure that measures it; Ascites opens its own pane. While a moment is pinned each row says its change from then in place of its word. Its look is readouts/readouts.css alone.
//
// What a row shows between the model's frames is readouts/live.ts (2D's update(): the 1.2 s running mean, the shown state's glide, the roll of a number that is not carried by the glide, the
// band that changes once its number has landed, the flash on a worse band). Here each row only draws its `Out`: the number's text (or the roll of its changed digits, a transform the compositor
// eases), the word and band under a fade. Nothing is written in a frame by React.
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { tileStatics, vitalStatics, SYSTEMIC_CAP, type Static } from './readouts-model.ts';
import { useTests } from './store.ts';
import { openWhy } from '../why/store.ts';
import { bindReadouts, liveReadouts } from './readouts/runtime.ts';
import { openFromReadings, warmFromReadings } from '../readings/FromReadings.tsx';
import type { Out } from './readouts/live.ts';
import { D_FLIP, D_SMALL, EASE_ARRIVE, EASE_IN } from './copied/motion.copied.js';

import { clock } from '../../clock/frame.ts';
import { Button, ActionRow } from '../surface/Button.tsx';
import './readouts/readouts.css';
const STATICS = tileStatics(), VITALS = vitalStatics();

/** The number: its text, or, while a roll runs, each changed digit in its own column (the lifted `.odo` rule), then the plain number again. A number that appears where "?" was fades in. */
function Num({ out, cls, nref }: { out: Out; cls?: string; nref?: RefObject<HTMLSpanElement | null> }) {
  const own = useRef<HTMLSpanElement>(null), ref = nref ?? own;
  const [done, setDone] = useState(0);
  const roll = out.roll && out.roll.n !== done ? out.roll : null;
  useEffect(() => {
    const r = out.roll; if (!r) return;
    const t = clock.after(() => setDone(r.n), r.ms + 40);
    return () => clock.cancel(t);
  }, [out.roll]);
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current) { first.current = false; return; }
    const el = ref.current;
    if (el?.animate) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: D_SMALL, easing: EASE_ARRIVE });
  }, [out.fade]);
  return (
    <span ref={ref as RefObject<HTMLSpanElement>} className={`rp-n${cls ? ` ${cls}` : ''}`} data-stale={out.stale ? '' : undefined}>
      {roll ? roll.plan.map((p, i) => ('t' in p
        ? <span key={`${roll.n}.${i}`}>{p.t}</span>
        : <span key={`${roll.n}.${i}`} className={p.up ? 'odo' : 'odo down'} data-s={p.s.join('\n')} style={{ '--odo-n': p.n, '--odo-ms': `${roll.ms}ms` } as React.CSSProperties}>{p.end}</span>))
        : out.text}
    </span>
  );
}

/** A value that changes under a fade (swapFade): the old fades out (exit curve), the new is put in, and it fades in; `instant` puts it in at once. */
function useSwapped<T>(target: T, ref: RefObject<HTMLElement | null>, instant: boolean): T {
  const [shown, setShown] = useState(target);
  const latest = useRef(target); latest.current = target;
  const pend = useRef(false);
  useLayoutEffect(() => {
    if (Object.is(shown, target) || pend.current) return;
    const el = ref.current;
    if (instant || !el || !el.animate || !el.isConnected) { setShown(target); return; }
    pend.current = true;
    const a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: D_FLIP, easing: EASE_IN, fill: 'forwards' });
    const done = () => { pend.current = false; setShown(latest.current); a.cancel(); el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: D_SMALL, easing: EASE_ARRIVE }); };
    void a.finished.then(done, done);
  }, [target, shown, instant, ref]);
  return shown;
}

/** One reading, a ruled row: the name at the left, the number with its unit and its rating word (or, while a moment is pinned, its change) at the right. */
function Reading({ s }: { s: Static }) {
  const live = liveReadouts();
  // (the same reading for a render with no page: a card drawn in node)
  const read = () => live.get(s.id);
  const out = useSyncExternalStore((cb) => live.subscribe(s.id, cb), read, read);
  const show = useTests((x) => x.show);
  const valRef = useRef<HTMLSpanElement>(null), statusRef = useRef<HTMLSpanElement>(null);
  const sev = useSwapped(out.sev, valRef, !out.bandFade);
  const ws = useSwapped(`${out.unmeas ? '1' : ''}${out.word}`, statusRef, false);
  const interactive = !!(s.why || s.pane);
  const go = () => {
    if (s.pane) { show(s.pane as never); return; }
    if (s.id === 'hvpg' && out.hiddenVal) { show('hvpg'); return; }   // (an HVPG not yet measured opens the procedure that measures it)
    if (s.why) void openWhy(s.why);
  };
  const title = `${s.title}${s.pane ? '\nClick to open the Ascites view.' : s.why ? '\nClick for what is driving it.' : ''}`;
  const body = (
    <>
      <span className="rp-k">{s.name}</span>
      <span className="rp-v" data-tnum="">
        {s.bp ? <><span className="rp-n">{out.pre}</span><span className="rp-map"><span className="rp-n">{out.pre ? ' (' : ''}</span><Num out={out} nref={valRef} /><span className="rp-n">{out.pre ? ')' : ''}</span></span></>
          : <Num out={out} nref={valRef} />}
        <span className="rp-u">{s.u}{s.ux ? <span className="rp-ux">{s.ux}</span> : null}</span>
        {out.cmp ? <span className="rp-cmp" data-dir={out.cmp.dir}>{out.cmp.text}</span> : <span ref={statusRef} className="rp-w" data-unmeas={ws.startsWith('1') ? '' : undefined}>{ws.replace(/^1/, '')}</span>}
      </span>
    </>
  );
  const attrs = { 'data-id': s.id, 'data-sev': sev, 'data-flash': out.flash || undefined, 'data-hidden': out.hiddenVal ? '' : undefined, title };
  return interactive
    ? <button type="button" className="rp-row" {...attrs} aria-label={out.aria || undefined} onClick={go}>{body}</button>
    : <div className="rp-row" {...attrs} aria-label={out.aria || undefined}>{body}</div>;
}

export function ReadoutsPane(_: { narrow?: boolean }) {
  // (the rows are fed while the pane is on screen: every model frame, and again when the pinned moment, the hidden set or the patient changes)
  useLayoutEffect(() => bindReadouts(), []);
  useEffect(() => { void warmFromReadings().catch(() => undefined); }, []);
  return (
    <div className="rp-pane" data-pane="readouts">
      {STATICS.map((g) => (
        <section key={g.group} className="rp-group" data-group={g.group} aria-label={g.label}>
          <h3 className="rp-cap">{g.label}</h3>
          <div className="rp-rows">{g.tiles.map((t) => <Reading key={t.id} s={t} />)}</div>
        </section>
      ))}
      <section className="rp-group" data-group="systemic" aria-label={SYSTEMIC_CAP}>
        <h3 className="rp-cap">{SYSTEMIC_CAP}</h3>
        <div className="rp-rows">{VITALS.map((t) => <Reading key={t.id} s={t} />)}</div>
      </section>
      {/* (A second door to From readings, where readings live: the patient menu's top row is the first. Review U13.) */}
      <ActionRow className="rp-foot">
        <Button kind="secondary" icon="rewind" onClick={() => openFromReadings()}>Work backward from readings</Button>
      </ActionRow>
    </div>
  );
}
