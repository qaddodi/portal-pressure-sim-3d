// A slide's procedure on its teaching card: ONE row (Mohammad, 22 Nov, mock A "one-row step rail", for every procedure): a round play button, a track with one dot per step and
// the step on show by name, and, where every step has its short line (EUS glue), the current step's line under it, crossfading. It replaced 2D's paragraph of numbered words and the Play button's own row (presenter-lapse.js procEl), which took about 100 px of a 340 px card.
// The fill is the step the animation is on, the ring the step Next or Back has navigated to (his two marks, 13 Nov); both move by transform and glide, the dots change colour
// with an ease, the name fades in, so nothing pops and the row never reflows. One a patient cannot have shows dimmed with why. The procedure is guided by Next
// (ui/deck/procs-link.ts); the button is the same press for a hand on the card. What the row says is ui/cards/proc-rail.ts (tests/proc-rail.test.ts).
import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import { observeThenFit } from '../layout/fit-later.ts';
import { Icon } from '../shell/icons.tsx';
import type { Deck, Slide } from '../../decks/schema.ts';
import { copiedOf } from '../../decks/hp/copied-of.ts';
import { procPlanOf, specFor, stepsOfPlan } from '../deck/procs-plan.ts';
import { useProc, NO_PROC } from '../deck/procs-state.ts';
import { playProcedure } from '../deck/procs-link.ts';
import { fitRailName, railOf } from './proc-rail.ts';
import { Control } from '../surface/Button.tsx';

// The button draws the family's own stroke glyphs (icon fixes sheet, 3 Dec 2026, card 1): Play's outline, and Restart for Replay as the play bar does.
const ICON = { play: 'play', replay: 'restart' } as const;

export function ProcRow({ slide, deck }: { slide: Slide; deck: Deck }) {
  const i = deck.slides.findIndex((x) => x.id === slide.id), cs = i < 0 ? null : copiedOf(deck.id)?.slides[i];
  const mine = useProc((s) => s.key === `${deck.id}/${slide.id}`), live = useProc();
  // The row stands from the slide's own plan, not from the store: procs-link writes the store as the position reaches the slide, which can be after the card was measured and let in, and a row that
  // appeared then grew the card on screen (Mohammad, 24 Nov: cards never change size after landing). Before the store is the slide's, the row is the one it will be at the start: its steps, "N steps", not played.
  const plan = cs ? procPlanOf(cs) : null;
  const st = mine || !plan ? live : { ...NO_PROC, steps: stepsOfPlan(plan), phase: 'wait' as const, name: specFor(plan.kind)?.name ?? plan.kind };
  const room = useRef<HTMLSpanElement>(null);
  const r0 = railOf(st), words = `${r0.count}|${r0.name}|${r0.sub}`;
  // the words measured, not guessed: again when they change, when the row's width changes and when the fonts arrive (as the choice rows, ab-short.ts)
  useLayoutEffect(() => {
    const el = room.current;
    if (!el) return;
    let live = true;
    // the words show only once they are fitted with the real font (data-fit fades them in): a late font never resizes them on screen
    const ready = () => { fitRailName(el); el.setAttribute('data-fit', ''); };
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
    if (!fonts || fonts.status === 'loaded') ready(); else { fitRailName(el); void fonts.ready.then(() => { if (live) ready(); }); }
    const off = observeThenFit([el], () => fitRailName(el));
    return () => { live = false; off(); };
  }, [words, mine]);
  if (!cs || !plan) return null;
  const r = r0, n = st.steps.length;
  const track = { ['--n' as string]: String(Math.max(1, n - 1)) } as CSSProperties;
  return (
    <div className="pz-prail-box" role="group" aria-label={`${st.name}, step by step: Next plays each step`} {...(r.why ? { 'data-why': r.why, title: r.why } : {})}>
    <div className="pz-prail">
      <Control className="pz-prail-go" disabled={r.disabled} aria-label={r.action} title={r.why || r.action} onClick={() => playProcedure()}>
        <Icon n={ICON[r.icon]} />
      </Control>
      <span className="pz-prail-track" style={track} role="list" aria-hidden={n < 2 ? true : undefined}>
        <i className="pz-prail-line" />
        <i className="pz-prail-fill" style={{ transform: `scaleX(${r.fill.toFixed(4)})` }} />
        {st.steps.map((s, k) => (
          <i key={k} className={`pz-prail-dot ${r.dots[k]}`} role="listitem" style={{ ['--k' as string]: String(k) } as CSSProperties}
            aria-label={`Step ${k + 1}: ${s[1]}`} title={s[1]} {...(r.ringOn && k === Math.round(r.ring * Math.max(1, n - 1)) ? { 'aria-current': 'step' as const } : {})} />
        ))}
        <span className={`pz-prail-at${r.ringOn ? ' on' : ''}`} style={{ transform: `translateX(${(r.ring * 100).toFixed(3)}%)` }} aria-hidden="true"><i /></span>
      </span>
      <span ref={room} className="pz-prail-t" aria-live="polite">
        <span key={`${r.count}|${r.name}`} className="pz-prail-tx">
          {r.count ? <span className="pz-prail-n">{r.count}</span> : null}
          <b>{r.name}</b>
          {r.sub ? <span className="pz-prail-sub"> · {r.sub}</span> : null}
        </span>
      </span>
    </div>
    {r.lines ? (
      <p className="pz-prail-cap" aria-live="polite">
        {r.lines.map((l, k) => <span key={k} className={k === r.line ? 'on' : undefined} aria-hidden={k === r.line ? undefined : true}>{l}</span>)}
      </p>
    ) : null}
    </div>
  );
}
