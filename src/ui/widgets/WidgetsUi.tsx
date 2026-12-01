// The widget cards (docs/approved/widget-cards.md, owner's picks M3 and P1, 1 Dec 2026).
//   Mac (and an iPad on its side): Cards in the top bar opens the gallery in the right column (the four groups in the one raised control, the group's cards in a column, each
//   live for the patient on screen, Pin in its head); Pin, or drag a card across the figure into the left column. Two at most, stacked; while the gallery is up each says Remove.
//   Phone and upright iPad: the Cards tab opens one card at the foot, the groups and "3 of 9" under it; swipe sideways or press the arrows to go card to card.
// Nothing here publishes a box to the figure's room (surface/room.ts): the figure never pans or zooms for a widget card (place.ts).
import { useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { useUi } from '../ui-store.ts';
import { usePanelRoom } from '../surface/room.ts';
import { Tabs } from '../surface/Tabs.tsx';
import { I } from '../shell/icons.tsx';
import { D_SURFACE, LEAVE_SLACK_MS } from '../motion.ts';
import { usePresence, usePresentList } from '../surface/presence.ts';
import { GROUPS, SLIDE_KIND, cardsOf, groupOf, nameOf, type CardId, type Group } from './catalogue-list.ts';
import { CardPicture } from './catalogue.tsx';
import { MAX_PINNED, placeInGroup, useWidgets } from './store.ts';
import { columnRect, footPlace, galleryRect, pinsHere } from './place.ts';
import { readBox } from '../layout-snap.ts';
import './widgets.css';

/** One card: the group over its name, an action in the head, the picture for the patient on screen. The same box in the gallery, the column and the phone's foot, so a pinned card
 *  is the card you picked, at the size it had. */
interface CardProps {
  id: CardId; square: number; act?: string | null; onAct?(): void; cls?: string; style?: CSSProperties;
  onPointerDown?(e: RPointerEvent<HTMLElement>): void;
}
function WidgetCard({ id, act, onAct, cls = '', style, square, onPointerDown }: CardProps) {
  return (
    <article className={`wg-card ${cls}`.trim()} data-card={id} style={style} onPointerDown={onPointerDown} aria-label={nameOf(id)}>
      <div className="wg-head">
        <span className="wg-kick">{groupOf(id)}</span>
        {act ? <button type="button" className={`wg-act${act === 'Pinned' ? ' off' : ''}`} disabled={act === 'Pinned'} onClick={onAct} onPointerDown={(e) => e.stopPropagation()}>{act}</button> : null}
      </div>
      <h3 className="wg-name">{nameOf(id)}</h3>
      {/* the picture in a stacked data card's own boxes (.pz.stack > .pz-data.has-tool > .pz-tool[data-kind], ToolCard.tsx), so the lifted rules that size each picture on a slide size it here;
          widgets.css takes away those boxes' own frame (the card is the widget's) */}
      <div className="wg-pic pz stack"><div className="pz-data has-tool"><div className="pz-tool" data-kind={SLIDE_KIND[id]}><CardPicture id={id} square={square} /></div></div></div>
    </article>
  );
}

const groupTabs = (value: Group, onPick: (g: Group) => void) => (
  <Tabs variant="text" className="wg-tabs" label="Card groups" value={value} onPick={(id) => onPick(id as Group)} items={GROUPS.map((g) => ({ id: g, label: g }))} />
);

/** A card being dragged out of the gallery: where the pointer is, and where in the column it would land (null: outside the column). */
interface Drag { id: CardId; x: number; y: number; dx: number; dy: number; at: number | null }

function MacWidgets({ away }: { away: boolean }) {
  const vp = useUi((s) => s.vp), device = useUi((s) => s.device);
  const open = useWidgets((s) => s.open) && !away, pinned = useWidgets((s) => s.pinned), group = useWidgets((s) => s.group);
  const { pin, unpin, pickGroup, close, toggle } = useWidgets.getState();
  // (a card in the left column of its own, the liver or vessel card or a case's stop card, has the column: the pinned cards ease out under it and come back after)
  const leftTaken = usePanelRoom((s) => Object.values(s.boxes).some((b) => b?.side === 'left'));
  const col = columnRect(vp, device), gal = galleryRect(vp, device);
  const shown = usePresentList(pinned, D_SURFACE + LEAVE_SLACK_MS);
  const panel = usePresence(open, D_SURFACE + LEAVE_SLACK_MS);
  const [drag, setDrag] = useState<Drag | null>(null);
  const colRef = useRef<HTMLDivElement>(null);
  const square = Math.min(220, col.w - 32);

  // where a drop at height y lands: before the first pinned card whose middle is below it; with the column full, onto the card under the pointer (a swap)
  const atOf = (x: number, y: number): number | null => {
    if (x > col.x + col.w + 24) return null;
    const cards = [...(colRef.current?.querySelectorAll<HTMLElement>(':scope > .wg-card:not(.leaving)') ?? [])];
    if (pinned.length >= MAX_PINNED) { const i = cards.findIndex((c) => { const r = readBox(c); return y >= r.top && y <= r.bottom; }); return i >= 0 ? i : MAX_PINNED - 1; }
    const i = cards.findIndex((c) => { const r = readBox(c); return y < r.top + r.height / 2; });
    return i < 0 ? cards.length : i;
  };
  const startDrag = (id: CardId) => (e: RPointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    const box = readBox(e.currentTarget), x0 = e.clientX, y0 = e.clientY;
    let moved = false;
    const move = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
      moved = true;
      setDrag({ id, x: ev.clientX, y: ev.clientY, dx: x0 - box.left, dy: y0 - box.top, at: atOf(ev.clientX, ev.clientY) });
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      if (moved) { const at = ev.type === 'pointerup' ? atOf(ev.clientX, ev.clientY) : null; if (at != null) pin(id, at); setDrag(null); }
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  };

  const hideCol = away || leftTaken;
  return (
    <>
      <div className="wg-col" ref={colRef} data-away={hideCol || undefined} data-drop={drag?.at != null || undefined}
        style={{ left: col.x, top: col.y, width: col.w, maxHeight: col.h }} aria-label="Pinned cards">
        {shown.map(({ id, leaving }) => {
          const swap = !!drag && drag.at === pinned.indexOf(id) && pinned.length >= MAX_PINNED;
          return <WidgetCard key={id} id={id} square={square} cls={`${leaving ? 'leaving' : ''}${swap ? ' swap' : ''}`} act={open && !leaving ? 'Remove' : null} onAct={() => unpin(id)} />;
        })}
        {pinned.length && !open ? <button type="button" className="wg-edit" onClick={toggle}>Edit</button> : null}
      </div>
      {panel.shown ? (
        <section key="gallery" className={`wg-gallery${panel.leaving ? ' leaving' : ''}`} style={{ left: gal.x, top: gal.y, width: gal.w, height: gal.h }} aria-label="Add a card">
          <div className="wg-gh"><h2 className="wg-gt">Add a card</h2><button type="button" className="wg-done" onClick={close}>Done</button></div>
          {pinned.length >= MAX_PINNED ? <p className="wg-full">Two pinned, the most there can be. Pin swaps the lower one; drop a card onto either to swap it.</p> : null}
          {groupTabs(group, pickGroup)}
          <div className="wg-list">
            {cardsOf(group).map((id) => (
              <WidgetCard key={id} id={id} square={square} act={pinned.includes(id) ? 'Pinned' : 'Pin'} onAct={() => pin(id)}
                onPointerDown={pinned.includes(id) ? undefined : startDrag(id)} cls="in-gallery" />
            ))}
          </div>
        </section>
      ) : null}
      {drag ? <WidgetCard id={drag.id} square={square} cls="dragging" style={{ transform: `translate(${Math.round(drag.x - drag.dx)}px, ${Math.round(drag.y - drag.dy)}px)` }} /> : null}
    </>
  );
}

function FootWidgets({ thumb, away }: { thumb: boolean; away: boolean }) {
  const vp = useUi((s) => s.vp);
  const open = useWidgets((s) => s.open) && !away, card = useWidgets((s) => s.card), dir = useWidgets((s) => s.dir), group = useWidgets((s) => s.group);
  const { step, pickGroup } = useWidgets.getState();
  const p = footPlace(vp, thumb);
  const sheet = usePresence(open, D_SURFACE + LEAVE_SLACK_MS);
  const cards = usePresentList([card], D_SURFACE + LEAVE_SLACK_MS);
  const at = placeInGroup(card);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  // (a press on an instrument's own control, a slider, a switch or its plot, is the instrument's: it never turns the card)
  const onDown = (e: RPointerEvent<HTMLElement>) => {
    const t = e.target instanceof Element ? e.target : null;
    swipe.current = t?.closest('button, input, select, [role="slider"], canvas, .cv') ? null : { x: e.clientX, y: e.clientY };
  };
  const onUp = (e: RPointerEvent<HTMLElement>) => {
    const s = swipe.current; swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1);
  };
  const square = Math.min(240, p.w - 32);
  return (
    <>
      {sheet.shown ? (
        <section key="foot" className={`wg-foot${sheet.leaving ? ' leaving' : ''}`} style={{ left: p.x, width: p.w, bottom: p.bottom }} aria-label="Cards">
          <div className="wg-stage" style={{ maxHeight: p.maxH }} onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => { swipe.current = null; }}>
            {cards.map(({ id, leaving: out }) => (
              <WidgetCard key={id} id={id as CardId} square={square} cls={out ? `leaving to-${dir > 0 ? 'left' : 'right'}` : `from-${dir > 0 ? 'right' : 'left'}`} />
            ))}
          </div>
          {groupTabs(group, pickGroup)}
          <div className="wg-pager">
            <button type="button" className="wg-arrow" aria-label="Previous card" onClick={() => step(-1)}><I n="chev-left" /></button>
            <span className="wg-count" aria-live="polite">{`${at.at} of ${at.of}`}</span>
            <button type="button" className="wg-arrow" aria-label="Next card" onClick={() => step(1)}><I n="chev-right" /></button>
          </div>
        </section>
      ) : null}
    </>
  );
}

/** The widget cards' screen part (read in once the gallery is first opened or a card is pinned: WidgetsLayer.tsx). `away`: a talk is on. */
export function WidgetsUi({ thumb, away }: { thumb: boolean; away: boolean }): ReactNode {
  const device = useUi((s) => s.device);
  return pinsHere(device) && !thumb ? <MacWidgets away={away} /> : <FootWidgets thumb={thumb} away={away} />;
}
