// The stop's card and the card on the way (docs/approved/play-the-case.md, "The three states"). At a stop: the kicker, the title, what followed and the numbers before and after (History's
// own moment words, bigtime/Story.tsx MomentWords), "Look closer here", Continue to the next stop, and a line on what the figure shows, with Back to this view once it is moved.
// Exploring (a Tests card open at the stop): the card folds to its title and Continue. On the way: the next stop and the days to it, and the smaller events passing as quiet notes.
// Mac: a card at the left. An upright iPad and an iPhone: a sheet over the foot of the figure; on the iPhone it shows the title, the numbers and Continue (Half), pulled up for the rest
// (Full) and down to its title (Peek).
import { useEffect, useMemo, useRef, useState } from 'react';
import { Fade } from '../fade.tsx';
import { MomentWords } from '../bigtime/Story.tsx';
import { Icon } from '../shell/icons.tsx';
import { Button } from '../surface/Button.tsx';
import { useShell } from '../shell/store.ts';
import { useCase } from './store.ts';
import { continueCase, endCase } from './run.ts';
import { showShot } from './shot.ts';
import { openLook } from './look-pane.ts';
import { useFigureMoved } from './moved.ts';
import { CASE, chapterAt, continueWords, goRoomAt, type GoCard, kickerWords, lookSide, passedNotes, shotWords, travelWords, type PassNote } from './words.ts';
import type { CaseView } from './view.ts';
import type { CaseLook, Stop } from './types.ts';
import { useUi } from '../ui-store.ts';
import { useCaseBarUp } from './room.ts';
import { usePanelSheet } from '../surface/use-sheet.ts';
import { stopsFor, stopCardStops, type Detent } from '../surface/sheet-stops.ts';
import { readPlace } from '../layout-snap.ts';

const LOOK_ICON: Record<string, string> = { circuit: 'circuit-map', lobule: 'lobule-hex', sinusoid: 'sinusoid', anatomic: 'body-fig', endoscopy: 'endoscope' };

/** The shot the figure takes at a stop, as shot.ts takes it: a view the figure cannot draw yet stands on the whole body. */
export function shotNow(stop: Stop, ready: Readonly<Record<string, boolean>>): Stop['shot'] {
  return ready[stop.shot.view] ? stop.shot : { view: 'anatomic', cam: 'fit' };
}

function Look({ items }: { items: readonly CaseLook[] }) {
  if (!items.length) return null;
  return (
    <div className="cs-look">
      <span className="cs-lh">{CASE.look}</span>
      <ul>
        {items.map((l) => (
          <li key={`${l.tool}:${l.label}`}>
            <button type="button" onClick={() => openLook(l)}>
              <Icon n={LOOK_ICON[l.tool] ?? 'view'} /><span className="cs-lt">{l.label}</span><span className="cs-lw">{lookSide(l.tool)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface StopShown { at: number; stop: Stop; stops: readonly Stop[]; kicker: string; tone: string }
const toneOf = (t: string): string => (t === 'danger' ? 'danger' : t === 'change' ? 'change' : t === 'ok' ? 'ok' : '');

/** What the stop's card shows, for the stop the case is at. */
export function stopShown(cv: CaseView, stops: readonly Stop[], at: number): StopShown | null {
  const stop = stops[at];
  if (!stop) return null;
  const kicker = kickerWords(stops, at, chapterAt(cv.v.chapters, stop.day));
  return { at, stop, stops, kicker, tone: toneOf(cv.tones[at] ?? 'info') };
}

function Go({ s, card, children }: { s: StopShown; card: GoCard; children?: React.ReactNode }) {
  const vp = useUi((x) => x.vp);
  // (as much of the next stop as fits the button's one line at this card on this screen: never cut, never scrolled; words.ts continueWords)
  const words = useMemo(() => continueWords(s.stops, s.at, card === 'fold' || card === 'phone', goRoomAt(card, vp)), [s, card, vp]);
  return (
    <div className="cs-go">
      {/* (the card's one primary: Continue to the next stop, or Leave the case at the last) */}
      <Button kind="primary" wide {...(words ? { iconEnd: 'chev-right' } : {})} onClick={() => { if (words) continueCase(); else endCase(); }}>{words || CASE.leave}</Button>
      {children}
    </div>
  );
}

function ShotLine({ s, moved, back }: { s: StopShown; moved: boolean; back(): void }) {
  const ready = useShell((x) => x.ready);
  return (
    <p className="cs-shot">
      <Icon n="view" />
      {/* (the words cross in by a fade, the Back link fades in and out: no swap in one frame, review A8-05) */}
      <span key={moved ? 'moved' : 'shot'} data-fade="on">{moved ? CASE.moved : shotWords(shotNow(s.stop, ready))}</span>
      <Fade on={moved} axis="x"><Button kind="text" className="cs-link" onClick={back}>{CASE.back}</Button></Fade>
    </p>
  );
}

/** An element's height as the browser lays it out (a resize observer: no layout read), told to `cb` when it changes. */
function useHeight(ref: React.RefObject<HTMLElement | null>, cb: (h: number) => void): void {
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver !== 'function') return;
    const ro = new ResizeObserver((es) => { const b = es[0]?.borderBoxSize?.[0]; cb(Math.round(b ? b.blockSize : es[0]?.contentRect.height ?? 0)); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, cb]);
}

/** The stop's full card (a Mac's at the left, an upright iPad's sheet), and its folded one while a Tests card is open. */
interface CardsIn { cv: CaseView; s: StopShown | null; on: boolean; fold: boolean; moved: boolean; back(): void; sheet: boolean; onHeight(h: number): void }
export function StopCards({ cv, s, on, fold, moved, back, sheet, onHeight }: CardsIn) {
  const m = s ? cv.moments[s.at] : null;
  const full = useRef<HTMLElement>(null);
  useHeight(full, onHeight);
  const words = m && m.type !== 'quiet' && m.type !== 'trimmed' ? <MomentWords m={m} v={cv.v} say={s?.stop.say ?? null} /> : null;
  return (
    <>
      <section ref={full} data-glass className={`cs-card cs-full${sheet ? ' cs-sheet' : ''} stage-blocker`} data-on={on && !fold} data-tone={s?.tone || undefined}
        aria-hidden={!(on && !fold)} inert={!(on && !fold)}>
        {s && <>
          <span className="cs-kick">{s.kicker}</span>
          <h2 className="cs-title">{s.stop.title}</h2>
          <div className="cs-words">{words}</div>
          <Look items={s.stop.look} />
          <Go s={s} card={sheet ? 'pad' : 'card'} />
          <ShotLine s={s} moved={moved} back={back} />
        </>}
      </section>
      {!sheet && (
        <section data-glass className="cs-card cs-fold stage-blocker" data-on={on && fold} data-tone={s?.tone || undefined} aria-hidden={!(on && fold)} inert={!(on && fold)}>
          {s && <>
            <span className="cs-kick">{s.kicker}</span>
            <h2 className="cs-title">{s.stop.title}</h2>
            <Go s={s} card="fold"><Fade on={moved} axis="x"><Button kind="text" icon="chev-left" onClick={back}>{CASE.back}</Button></Fade></Go>
          </>}
        </section>
      )}
    </>
  );
}

/** The iPhone's stop sheet: the title, the numbers and Continue at Half; pulled up (the one pull, the grab bar or a tap on its foot line) to Full, Look closer here and the figure's line;
 *  pulled down to Peek, its kicker and title, to see the figure over it (surface/use-sheet.ts: Peek, Half and Full for every phone panel; a pull never closes it, the case does).
 *  The sheet is laid out at its full height once: the part not shown is clipped and the sheet moved down by as much, by a transform together, so its foot stands still while it
 *  grows (nothing is laid out again; the sheet eases its own height, and the pull eases only the finger's offset). */
export function PhoneStopSheet({ cv, s, on, moved, back, onHeight }: { cv: CaseView; s: StopShown | null; on: boolean; moved: boolean; back(): void; onHeight(h: number): void }) {
  const more = useRef<HTMLDivElement>(null), card = useRef<HTMLElement>(null), title = useRef<HTMLHeadingElement>(null);
  const [moreH, setMoreH] = useState(0);
  const [cardH, setCardH] = useState(0);
  const [headH, setHeadH] = useState(0);
  const vp = useUi((x) => x.vp), device = useUi((x) => x.device), caseUp = useCaseBarUp();
  useEffect(() => {
    if (typeof ResizeObserver !== 'function') return;
    const size = (e: ResizeObserverEntry) => { const b = e.borderBoxSize?.[0]; return b ? b.blockSize : e.contentRect.height; };
    // (Peek keeps the kicker and the title: where the title's foot stands, read in the observer, never in a frame)
    const head = () => { const t = title.current; if (t) { const p = readPlace(t); setHeadH(Math.ceil(p.top + p.height + 10)); } };
    const ro = new ResizeObserver((es) => { for (const e of es) { if (e.target === more.current) setMoreH(size(e)); else setCardH(size(e)); } head(); });
    if (more.current) ro.observe(more.current);
    if (card.current) ro.observe(card.current);
    return () => ro.disconnect();
  }, []);
  // (its three stops from the one function: Half as tall as the words above Look closer, Full the whole card, Peek its head)
  const stops = useMemo(() => {
    const whole = stopsFor(vp, device, { kind: 'words', h: cardH || Infinity });
    const main = stopsFor(vp, device, { kind: 'words', h: Math.max(0, cardH - moreH) || Infinity });
    // (Half stops at least WANT_CLEAR under Full, as every sheet does: where Look closer is shorter than that, the card is one stop, its whole words at Half; 4 Dec bug hunt S1)
    return stopCardStops(whole, main, headH);
  }, [vp, device, caseUp, cardH, moreH, headH]);  // eslint-disable-line react-hooks/exhaustive-deps
  const shownH = (at: Detent) => (at === 'full' ? stops.full : at === 'peek' ? stops.peek : stops.half);
  const live = useRef({ stops, at: 'half' as Detent });
  const shown = () => { const g = live.current; return g.at === 'full' ? g.stops.full : g.at === 'peek' ? g.stops.peek : g.stops.half; };
  const sheet = usePanelSheet({ ref: card, on, stops, ownEase: true, tag: 'stop-sheet', shown });
  live.current = { stops, at: sheet.at };
  const setAt = sheet.set;
  useEffect(() => { setAt('half'); }, [s?.at, setAt]);
  const up = sheet.at === 'full';
  const hide = cardH ? Math.max(0, cardH - Math.min(cardH, shownH(sheet.at))) : 0;
  useEffect(() => { onHeight(Math.max(0, cardH - hide)); }, [cardH, hide, onHeight]);
  const m = s ? cv.moments[s.at] : null;
  const n = s?.stop.look.length ?? 0;
  return (
    <section ref={card} data-glass className="cs-card cs-sheet cs-phone stage-blocker" data-on={on} data-up={up || undefined} data-sheet={sheet.at} data-tone={s?.tone || undefined}
        aria-hidden={!on} inert={!on}
      style={{ ['--cs-hide' as string]: `${Math.round(hide)}px` }}>
      <button type="button" className="cs-grab" aria-label={up ? CASE.pullDown : CASE.pullUp(n)} aria-expanded={up} onClick={sheet.grab} disabled={sheet.one}><i /></button>
      {s && <>
        <span className="cs-kick">{s.kicker}</span>
        <h2 ref={title} className="cs-title">{s.stop.title}</h2>
        <div className="cs-words">{m && m.type !== 'quiet' && m.type !== 'trimmed' ? <MomentWords m={m} v={cv.v} say={s.stop.say} /> : null}</div>
        <Go s={s} card="phone" />
        {n > 0 ? <button type="button" className="cs-pull" onClick={() => setAt(up ? 'half' : 'full')}>
          <Icon n={up ? 'chev-down' : 'chev-up'} /><span>{up ? CASE.pullDown : CASE.pullUp(n)}</span></button>
          : <ShotLine s={s} moved={moved} back={back} />}
      </>}
      <div ref={more} className="cs-more" data-up={up || undefined}>
        {s && n > 0 && <><Look items={s.stop.look} /><ShotLine s={s} moved={moved} back={back} /></>}
      </div>
    </section>
  );
}

/** The card on the way and the smaller events passing under it (the newest at the foot, the one before it fainter, the one before that gone). */
export function TravelCard({ cv, on, sheet, phone }: { cv: CaseView; on: boolean; sheet: boolean; phone: boolean }) {
  const { stops, at, to, day } = useCase();
  const from = stops[at]?.day ?? 0;
  const t = to != null ? travelWords(stops, to, day, cv.v.chapters) : null;
  const notes = passedNotes(cv.notes, from, day, 3);
  const newest: PassNote | undefined = notes[notes.length - 1];
  return (
    <>
      <section data-glass className={`cs-card cs-travel${sheet ? ' cs-sheet' : ''} stage-blocker`} data-on={on && !!t} aria-hidden={!on} inert={!on} aria-live="polite">
        {t && <>
          <span className="cs-kick">{t.kicker}</span>
          {phone ? <h2 className="cs-title cs-small">{t.line}</h2> : <><h2 className="cs-title cs-small">{t.head}</h2><p className="cs-sub">{t.sub}</p></>}
          {sheet && <p className="cs-sub cs-note1" key={newest ? newest.day : 'none'}>{newest ? <><b>{`Day ${newest.day}`}</b>{` ${newest.title}`}</> : phone ? t.sub : ''}</p>}
        </>}
      </section>
      {/* (on a sheet, an iPad's or an iPhone's, the newest of them is a line in the card itself: the sheet is at the foot, far from where a note would pass) */}
      {!sheet && (
        <div className="cs-passing" data-on={on} aria-hidden="true">
          {notes.map((x, i) => <div key={`${x.day}:${x.title}`} className="cs-pass" data-glass data-age={notes.length - 1 - i}><b>{`Day ${x.day}`}</b>{x.title}</div>)}
        </div>
      )}
    </>
  );
}

export function useStopMoved(s: StopShown | null, on: boolean): [boolean, () => void] {
  const ready = useShell((x) => x.ready);
  const shot = s ? shotNow(s.stop, ready) : null;
  const [moved, reset] = useFigureMoved(s ? `${s.at}` : '', shot?.view ?? null, on);
  return [moved, () => { if (s) showShot(s.stop.shot); reset(); }];
}
