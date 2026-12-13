// The Chart's Story (docs/approved/chart-home.md, from mock 2): History's story as the Chart's list, oldest first, chapter by chapter, one card a day for a day that matters and the days
// between folded. It replaces both History's own panel and the chart's "What happened": one list of the patient's course, in the one sheet. The chart is the strip: scrolling the story
// moves the chart's playhead (`pin`), and a tap on the chart (a pin it did not set here) scrolls the story to the moment at that day. The figure moves only when a card's
// "Show on the figure" is pressed (a restore, through the switch), and the sheet goes then, since it covers the figure. Each moment keeps its ways back and to Compare; Undo and Redo
// are the chart head's tools (`UndoRedo`) and Play the case is the sheet's foot (`PlayCase`), by the placement rules (docs/approved/buttons.md).
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useShell } from '../shell/store.ts';
import { runFeature } from '../shell/features.ts';
import { timeline, getInterventionLabels, type Entry } from '../timeline/index.ts';
import { useTimeline } from '../timeline/store.ts';
import { pinEntry } from '../compare/bind.ts';
import { restOpenHistory } from '../history/open-scroll.ts';
import { HIST } from '../history/words.ts';
import { record } from '../tests/feed.ts';
import { useHidden } from '../tests/hidden.ts';
import { useEngine } from '../../engine/store.ts';
import { clock } from '../../clock/frame.ts';
import { viewDayReadings, type Chapter, type Item, type Moment, type Numbers } from '../timeline/story.ts';
import { viewOf, momentKey, type View } from '../timeline/story-view.ts';
import { STORY } from '../timeline/story-words.ts';
import { chaptersOf, isHistory } from '../histories/meta.ts';
import { chapterLimits, limitLines, type LimitId } from '../../clinical/model-limits.ts';
import { fmt, unitAfter } from '../charts/fmt.ts';
import { PANEL_TICK_MS } from '../surface/motion.ts';
import { useCase } from '../case/store.ts';
import { playCase, showInCase } from '../case/doors.ts';
import { ActionRow, Button } from '../surface/Button.tsx';
import { Fade, useLast } from '../fade.tsx';
import { useBig } from './store.ts';
import { leaveChart, momentFor } from './story-pins.ts';
import { BT } from './words.ts';
import { chartRecord } from '../record/index.ts';
import { bedsideOf, bedsideWord } from './view.ts';
import { DAY_S } from './lod.ts';
import '../history/history.css';

/** The story as the page has it now: History's entries and the day record (its future too). Made again when History or the days change, or today's point moved. */
function useView(on: boolean): View {
  const rev = useTimeline((s) => s.rev), hidden = useHidden(), preset = useEngine((s) => s.presetId);
  const [tick, setTick] = useState(0);
  useEffect(() => { if (!on) return; const id = clock.every(() => setTick((n) => n + 1), PANEL_TICK_MS, 'history-story'); return () => clock.cancel(id); }, [on]);
  void tick;
  const last = record.days[record.days.length - 1];
  const nv = chartRecord.visits().length;
  const sig = `${rev}|${record.daysVer}|${record.future.length}|${preset}|${nv}|${last ? `${last.day}:${Math.round((last.v.hvpg ?? 0) * 10)}:${Math.round((last.v.asc ?? 0) * 10)}` : ''}`;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => viewOf({
    tl: timeline, days: record.days, future: record.future, calm: record.calm, hidden, labelsOf: getInterventionLabels(), chapters: chaptersOf(preset), bedside: bedsideOf(chartRecord),
  }), [sig, hidden]);
}

const ROWS_TONE = (r: { k: string; up?: boolean; a?: number }): string => (r.a == null || r.k === 'shunt' ? '' : r.up ? 'up' : 'down');
/** The readings before and after a change, or on the day (the moment card's; the case's stop card shows the same). */
export function Nums({ n }: { n: Numbers }) {
  if (!n.rows.length) return null;
  return (
    <div className="hs-nums">
      <span className="hs-nums-w">{n.mode === 'change' ? STORY.before(n.when) : STORY.thatDay}</span>
      <span className="hs-nums-r">
        {n.rows.map((r) => {
          const v = (x: number) => fmt(x, r.unit === '%' ? 0 : 1), u = unitAfter(r.unit);
          return (
            <span key={r.k} className={ROWS_TONE(r)}>
              {r.name} {r.a != null && <><span className="hs-a">{v(r.a)}</span>{' → '}</>}<b>{v(r.b)}</b>{u}
            </span>
          );
        })}
      </span>
    </div>
  );
}

/** the entry a moment goes back to (the last of its day that kept the model), and the one it compares with */
const goOf = (es: readonly Entry[], ids: readonly number[]): number => { for (let k = ids.length - 1; k >= 0; k--) if (es[ids[k]!]?.snap) return ids[k]!; return -1; };
const frameOf = (es: readonly Entry[], ids: readonly number[]): Entry | null => { for (let k = ids.length - 1; k >= 0; k--) { const e = es[ids[k]!]; if (e?.frame) return e; } return null; };

function Acts({ m, here }: { m: Moment; here: boolean }) {
  const es = timeline.entries(), go = goOf(es, m.ids), pin = frameOf(es, m.ids);
  const pinShown = useLast(pin);   // (the comparison fading out keeps its words)
  if (here) return <div className="hs-acts"><span className="hs-here">{STORY.onFigure}</span>{pin && <Compare e={pin} />}</div>;
  if (go < 0 && !pin) return null;
  return (
    <div className="hs-acts">
      {/* (while a case plays, the figure goes to that moment's stop and the case waits there: case/doors.ts) */}
      {/* (both come and go by the one fade, never mounted in one frame: review A8-05) */}
      <Fade on={go >= 0} axis="x"><button type="button" className="hs-go" onClick={() => { leaveChart(); if (!showInCase(go, m.day)) timeline.goTo(go); }}>{STORY.show}</button></Fade>
      <Fade on={!!pin} as="div" axis="y">{pinShown && <Compare e={pinShown} />}</Fade>
    </div>
  );
}
function Compare({ e }: { e: Entry }) {
  return <button type="button" className="hs-go plain" onClick={() => { leaveChart(); pinEntry(e); }}>{HIST.compare}</button>;
}

/** what followed a cause, each with its seconds after it ("+5 s") when both are on the bedside clock (one clock with the Chart) */
const Then = ({ t, from }: { t: Item; from?: number }) => {
  const sec = from != null && t.at != null ? Math.round((t.at - from) * DAY_S) : null;
  const after = sec != null && sec > 0 && sec < 3600 ? <span className="hs-after">{STORY.after(sec)}</span> : null;
  return <li data-tone={t.tone}>{after}<b>{t.title}</b>{t.detail ? ` · ${t.detail}` : ''}{t.also.length ? ` · ${t.also.join(' · ')}` : ''}</li>;
};

/** What a moment says under its title: its detail (or a course's own line, `say`), what else that day, what followed, the smaller changes and the numbers.
 *  History's card and the case's stop card both. */
/** A moment's readings: a key moment's before and after, else the readings of its day (one source for History's card and the case's stop card). */
export const momentNums = (m: Extract<Moment, { type: 'start' | 'key' | 'today' }>, v: View): Numbers => (m.type === 'key' ? m.nums : viewDayReadings(v, m.day));
/** `nums` false: the words only (the case's stop card rules its readings itself, case/StopCard.tsx). */
export function MomentWords({ m, v, say = null, nums: withNums = true }: { m: Extract<Moment, { type: 'start' | 'key' | 'today' }>; v: View; say?: string | null; nums?: boolean }) {
  const head = m.head, nums = momentNums(m, v);
  return (
    <>
      {say ? <p>{say}</p> : head?.detail ? <p>{head.detail}</p> : null}
      {head && head.also.length > 0 && <p className="hs-also">{head.also.join(' · ')}</p>}
      {m.type === 'key' && m.then.length > 0 && <ol className="hs-then">{m.then.map((t) => <Then key={t.i} t={t} {...(m.at != null ? { from: m.at } : {})} />)}</ol>}
      {m.type === 'key' && m.minor > 0 && <p className="hs-minor">{STORY.smaller(m.minor)}</p>}
      {withNums && <Nums n={nums} />}
    </>
  );
}

/** a card's moment on the stay clock, as the Chart's crosshair says it: "Day 0 · 2:30" inside a bedside visit (its own time from its start), else the day */
const whenOf = (m: Moment): string => {
  const at = m.type === 'key' ? m.at : undefined;
  return (at != null ? bedsideWord(at, chartRecord.visits()) : null) ?? STORY.day(m.day);
};

function MomentCard({ m, v, n, here }: { m: Moment; v: View; n: number; here: boolean }) {
  const common = { 'data-moment': momentKey(m), 'data-day': m.day, 'data-n': n, 'data-future': m.future || undefined, 'data-here': here || undefined };
  if (m.type === 'trimmed') return <div className="hs-mo hs-trim" {...common}><p>{STORY.trimmed}</p></div>;
  if (m.type === 'quiet') {
    const one = m.items.length === 1 ? m.items[0]! : null;
    const words = (t: Item) => (t.times > 1 ? `${t.title} (${STORY.times(t.times)})` : t.title);
    return (
      <div className="hs-mo quiet" {...common}>
        <div className="hs-when">{STORY.days(m.day, m.to)}</div><i className="hs-node" />
        <div className="hs-body">
          <h4>{one ? words(one) : STORY.quiet(m.items.reduce((s, t) => s + t.times, 0))}</h4>
          {!one && <p>{m.items.map(words).join(' · ')}</p>}
          {one?.detail && <p>{one.detail}</p>}
        </div>
      </div>
    );
  }
  const kind = m.type === 'start' ? STORY.start : m.type === 'today' ? STORY.today : m.kind;
  const title = m.type === 'start' ? HIST.patient(m.head.title) : m.type === 'today' ? (m.head?.title ?? STORY.now) : m.head.title;
  const tone = m.type === 'key' ? m.head.tone : 'info';
  return (
    <article className="hs-mo key" data-tone={tone} {...common}>
      <div className="hs-when">{whenOf(m)}</div><i className="hs-node" />
      <div className="hs-body">
        <span className="hs-kick">{kind}</span>
        <h4>{title}</h4>
        <MomentWords m={m} v={v} />
        <Acts m={m} here={here} />
      </div>
    </article>
  );
}

export function ChapterBlock({ c, v, first, n0, aheadAt, limits }: { c: Chapter; v: View; first: boolean; n0: number; aheadAt: string | null; limits: LimitId[] }) {
  const named = !!c.label;
  return (
    <section className="hs-ch" data-from={c.from}>
      {/* Play the case is the case's own: it sits on its first chapter's head, never as a button of its own over the chart (the Chart rethink, 2 Dec) */}
      {named && <header className="hs-ch-h"><h3>{c.label}</h3><p>{`${STORY.days(c.from, c.to)} · ${STORY.span(c.from, c.to)}`}</p></header>}
      {limits.length > 0 && <p className="hs-ch-lim">{limitLines(limits)}</p>}
      {c.moments.map((m, k) => {
        const key = momentKey(m);
        return (
          <div key={key} className="hs-slot" data-first={first && k === 0 || undefined}>
            <Fade on={aheadAt === key} as="div" axis="y" className="hs-ahead">{STORY.ahead}</Fade>
            <MomentCard m={m} v={v} n={n0 + k} here={key === v.here} />
          </div>
        );
      })}
    </section>
  );
}

/** "Play the case" for a model patient on the page, the Chart's one primary at its foot: the side column's foot beside the chart, the card's on a phone, across its width
 *  (not while its case is already playing: the case bar holds it then; it eases out and gives its room back). The sheet goes once the case starts, so the figure is seen. */
export function PlayCase() {
  const preset = useEngine((s) => s.presetId), playing = useCase((s) => s.phase === 'stop' || s.phase === 'travel');
  const id = preset && isHistory(preset) ? preset : null;
  const play = () => { if (id) void playCase(id).then((ok) => { if (ok) leaveChart(); }); };
  return (
    <Fade as="div" axis="y" className="bt-play" on={!!id && !playing}>
      <ActionRow><Button kind="primary" wide icon="play" onClick={play}>{STORY.play}</Button></ActionRow>
    </Fade>
  );
}


/** Undo and Redo, History's two ways along the course, as two icon buttons among the chart head's tools (the play bar's Undo is under the sheet while it is up).
 *  Each is the play bar's own feature, so a case asks first. */
export function UndoRedo() {
  const undo = useTimeline((s) => s.canUndo), redo = useTimeline((s) => s.canRedo);
  return (
    <span className="bt-undo" role="group" aria-label={`${BT.undo} · ${BT.redo}`}>
      <Button kind="icon" icon="undo" aria-label={BT.undo} title={BT.undo} disabled={!undo} onClick={() => { runFeature('undo', BT.undo); }} />
      <Button kind="icon" icon="redo" aria-label={BT.redo} title={BT.redo} disabled={!redo} onClick={() => { runFeature('redo', BT.redo); }} />
    </span>
  );
}

/** Nothing has happened yet: the course holds only its start. The one predicate for the Story's empty sentence and for the side column folding away (TimelineCard.tsx). */
export const storyEmpty = (): boolean => timeline.entries().length <= 1;

/** The story. `onPick(day)` puts the chart's playhead on a day (and brings the day into the window). */
export function Story({ onPick }: { onPick(day: number): void }) {
  const v = useView(true), entries = timeline.entries();
  const pin = useBig((s) => s.pin), preset = useEngine((s) => s.presetId);
  const list = useRef<HTMLDivElement>(null);
  // `user`: the hand is on the story (a scroll is the learner's, and moves the playhead); `own`: the day the story itself last put the playhead on, so its own pin does not scroll it back
  const user = useRef(false), own = useRef<number | null>(null);
  const ask = useRef(onPick);
  ask.current = onPick;
  const put = (day: number) => { own.current = day; ask.current(day); };
  // On opening (or when the figure moves to another moment): the story starts at the moment the figure is at and the playhead on its day. Once, no glide, after the fonts are in.
  useLayoutEffect(() => {
    user.current = false;
    own.current = v.hereDay;
    useBig.getState().set({ pin: v.hereDay });
    let live = true;
    const go = () => {
      if (!live) return;
      const el = list.current?.querySelector<HTMLElement>(`[data-moment="${CSS.escape(v.here)}"]`);
      if (list.current) list.current.style.paddingBottom = '';   // (the room an earlier opening gave the list's foot)
      el?.scrollIntoView({ block: 'start', inline: 'nearest' });
      // (a moment near the end cannot reach the top: the list rests on a moment's top, not part-way through one: history/open-scroll.ts)
      if (el && list.current) restOpenHistory(list.current, list.current, el);
    };
    if (typeof document !== 'undefined' && document.fonts && document.fonts.status !== 'loaded') void document.fonts.ready.then(go); else go();
    return () => { live = false; };
  }, [v.here, v.hereDay]);
  // Scrolling by hand moves the playhead to the topmost moment under the chapter heading (no restore, no layout read: the browser says what crosses the line).
  useEffect(() => {
    const root = list.current;
    if (!root || typeof IntersectionObserver !== 'function') return;
    const seen = new Map<Element, number>();
    const io = new IntersectionObserver((rs) => {
      for (const r of rs) { if (r.isIntersecting) seen.set(r.target, +((r.target as HTMLElement).dataset.n ?? 0)); else seen.delete(r.target); }
      if (!user.current || !seen.size) return;
      let top: Element | null = null, n = Infinity;
      for (const [el, k] of seen) if (k < n) { n = k; top = el; }
      const d = Number((top as HTMLElement | null)?.dataset.day);
      if (Number.isFinite(d) && d !== own.current) put(d);
    }, { root, rootMargin: '-56px 0px -62% 0px' });
    for (const el of root.querySelectorAll('.hs-mo')) io.observe(el);
    const mine = () => { user.current = true; };
    root.addEventListener('pointerdown', mine, { passive: true }); root.addEventListener('wheel', mine, { passive: true }); root.addEventListener('keydown', mine);
    return () => { io.disconnect(); root.removeEventListener('pointerdown', mine); root.removeEventListener('wheel', mine); root.removeEventListener('keydown', mine); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v]);
  // A pin the chart made (a tap on a mark or the plot, an arrow key) scrolls the story to the moment at that day; the story's own pin does not
  useEffect(() => {
    const root = list.current;
    if (!root || pin == null || pin === own.current) return;
    const cards = Array.from(root.querySelectorAll<HTMLElement>('.hs-mo'));
    const at = cards[momentFor(cards.map((c) => Number(c.dataset.day)), pin)];
    user.current = false;
    at?.scrollIntoView({ block: 'start', inline: 'nearest', behavior: 'smooth' });
  }, [pin]);
  if (storyEmpty()) return <div className="hs-story"><p className="hist-empty"><b>{HIST.nothing}</b>{HIST.nothingHint}</p></div>;
  // (a tap on a card moves the playhead to its day; the figure moves only on its button)
  const tap = (e: React.MouseEvent) => {
    const t = e.target as Element, el = t.closest<HTMLElement>('.hs-mo');
    if (el && !t.closest('button')) { user.current = true; put(+el.dataset.day!); }
  };
  const aheadAt = (() => { const m = v.chapters.flatMap((c) => c.moments).find((x) => x.future); return m ? momentKey(m) : null; })();
  let n = 0;
  return (
    <div className="hs-story">
      <div ref={list} className="hs-list" onClick={tap}>
        {v.chapters.map((c, k) => {
          const b = <ChapterBlock key={`${c.from}:${c.label}`} c={c} v={v} first={k === 0} n0={n} aheadAt={aheadAt} limits={chapterLimits(preset, c.label)} />;
          n += c.moments.length;
          return b;
        })}
      </div>
    </div>
  );
}
