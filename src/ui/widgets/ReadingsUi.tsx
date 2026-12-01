// The gallery's Readings section and the readings pinned in the Mac's left column (owner's pick, 1 Dec 2026 3:14 PM; readings-list.ts). Each reading is the slide's own tile
// (cards/TilesCard.tsx Tile, cards/tiles-2d.ts), live for the patient on screen, three to one card's width on a Mac and two on a phone, so a row of tiles lines up with the cards.
import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { Tile, useTileFit } from '../cards/TilesCard.tsx';
import { Tabs } from '../surface/Tabs.tsx';
import { useSegGlide } from './glide.ts';
import { useUi } from '../ui-store.ts';
import { clock, type TimerId } from '../../clock/frame.ts';
import { readBox } from '../layout-snap.ts';
import { D_SURFACE, EASE_MOVE } from '../motion.ts';
import { cardTokens, cardVars } from '../layout/slide-scale.ts';
import { useLiveFp, usePatientKey } from './live.ts';
import { PartFault, RestCtx, useBoxGate } from '../cards/CardBoundary.tsx';
import { useCardsAway } from './WidgetsLayer.tsx';
import { PIC_CLASSES, widgetCardW } from './place.ts';
import { READING_GROUPS, maxReadings, tilesAcross, type ReadingKey } from './readings-list.ts';
import { readingTile } from './reading-tile.ts';
import { flyStill, reducedNow } from './column-glide.ts';
import { useReadings, type Section } from './readings-store.ts';

/** Cards or Readings, over the gallery and the phone's sheet: the app's one segmented control (surface/Tabs.tsx, as every panel's tabs), so it reads as a control (owner, 1 Dec 5:52 PM:
 *  the two plain words "don't even look like a button"). Still never a fifth group tab and never underlined. */
export function SectionWords({ value, onPick }: { value: Section; onPick(s: Section): void }) {
  const glide = useSegGlide();
  return (
    <Tabs ref={glide} variant="text" className="wg-sec" label="Cards or readings" value={value} onPick={(id) => onPick(id as Section)}
      items={[{ id: 'cards', label: 'Cards' }, { id: 'readings', label: 'Readings' }]} />
  );
}

/** A row of tiles in the slide card's own boxes (`.pz .pz-data.tiles-only .pz-tiles`), so the tile's lifted type and fit reach it; widgets.css takes away the boxes' own frame.
 *  The row has the cards' rest gate (Fable rec 61): its tiles read the model only while the cards are not away (a talk, the timeline chart) and the row is on screen. */
function TileGrid(props: { keys: readonly ReadingKey[]; across: number; children(k: ReadingKey): ReactNode }) {
  const row = useRef<HTMLDivElement>(null);
  const gate = useBoxGate(useCardsAway(), row);
  return <RestCtx.Provider value={gate}><TileRow {...props} row={row} /></RestCtx.Provider>;
}
function TileRow({ keys, across, children, row }: { keys: readonly ReadingKey[]; across: number; children(k: ReadingKey): ReactNode; row: RefObject<HTMLDivElement | null> }) {
  const w = useUi((s) => s.vp.w), h = useUi((s) => s.vp.h), cardW = useUi((s) => widgetCardW(s.vp));
  const fp = useLiveFp();
  useTileFit(row, fp ? keys.map((k) => `${k}${readingTile(k, fp).text}`).join('|') : keys.join());
  return (
    <div className={`wg-tiles ${PIC_CLASSES}`} style={{ ...cardVars(w, h, cardW), ...cardTokens(w, h, cardW) }}>
      <div className="pz-data has-tool tiles-only">
        <div className="pz-tiles" ref={row} data-n={keys.length} style={{ gridTemplateColumns: `repeat(${across}, minmax(0, 1fr))` }}>
          {keys.map((k) => children(k))}
        </div>
      </div>
    </div>
  );
}

/** The words of a reading tile that could not draw: the card's own, in the tile's place (rec 60). */
const TILE_FAULT = "This reading couldn't draw.";
/** One reading's tile, under its own boundary (rec 60): a tile that throws leaves its place in the row with the card's words, the other tiles go on, and a new patient tries it again. */
function ReadingTile({ k }: { k: ReadingKey }) {
  const who = usePatientKey();
  return (
    <PartFault tag={`the ${k} reading`} resetKey={who} fallback={() => <p className="wg-fault-words wg-tile-fault" role="alert">{TILE_FAULT}</p>}>
      <ReadingTileFace k={k} />
    </PartFault>
  );
}
function ReadingTileFace({ k }: { k: ReadingKey }) {
  const fp = useLiveFp();
  return fp ? <Tile t={readingTile(k, fp)} live /> : null;
}

/** How long a reading stays mounted to ease away (ms): the surface time, --d-surface in tokens.css, which the wg-out keyframe runs on. */
export const LEAVE_MS = 420;

/** The pinned keys, with each one just taken off kept in its place until its fade-out is done, so a tile never leaves in one frame (Fable rec 64). */
export function useKept(keys: readonly ReadingKey[]): { k: ReadingKey; gone: boolean }[] {
  const [kept, setKept] = useState<{ k: ReadingKey; gone: boolean }[]>(() => keys.map((k) => ({ k, gone: false })));
  const timers = useRef(new Map<ReadingKey, TimerId>());
  const sig = keys.join();
  useLayoutEffect(() => {
    setKept((prev) => {
      const next = keys.map((k) => ({ k, gone: false }));
      prev.forEach((p, i) => { if (!keys.includes(p.k)) next.splice(Math.min(i, next.length), 0, { k: p.k, gone: true }); });
      return next;
    });
    for (const k of keys) { const t = timers.current.get(k); if (t != null) { clock.cancel(t); timers.current.delete(k); } }
  }, [sig]);   // eslint-disable-line react-hooks/exhaustive-deps
  const goneSig = kept.filter((x) => x.gone).map((x) => x.k).join();
  useLayoutEffect(() => {
    for (const x of kept) if (x.gone && !timers.current.has(x.k)) {
      timers.current.set(x.k, clock.after(() => { timers.current.delete(x.k); setKept((p) => p.filter((y) => !(y.k === x.k && y.gone))); }, LEAVE_MS, 'reading-leave'));
    }
  }, [goneSig]);   // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => () => { timers.current.forEach((t) => clock.cancel(t)); }, []);
  return kept;
}

/** Tiles glide to their new places when one comes or goes (as the cards do): each tile's box is read before and after the layout changes, and eased from where it stood. */
function useGlide(row: React.RefObject<HTMLDivElement | null>, sig: string) {
  const was = useRef(new Map<string, { x: number; y: number }>());
  useLayoutEffect(() => {
    const el = row.current;
    if (!el) return;
    const now = new Map<string, { x: number; y: number }>();
    for (const t of Array.from(el.querySelectorAll<HTMLElement>('[data-reading]'))) {
      const r = readBox(t), k = t.dataset.reading ?? '', old = was.current.get(k);
      now.set(k, { x: r.left, y: r.top });
      if (old && (Math.abs(old.x - r.left) > 0.5 || Math.abs(old.y - r.top) > 0.5) && typeof t.animate === 'function') {
        t.animate([{ transform: `translate(${old.x - r.left}px, ${old.y - r.top}px)` }, { transform: 'none' }], { duration: LEAVE_MS, easing: EASE_MOVE });
      }
    }
    was.current = now;
  }, [sig]);   // eslint-disable-line react-hooks/exhaustive-deps
}

/** The readings pinned at the top of the Mac's left column, three to a card's width. While the gallery is up a press takes one off (each says Remove, faded in over the tile's own word line,
 * which fades out in the same place). A tile eases in and out; saved ones the screen has no room for are counted, never hidden without a word (Fable rec 65). */
export function PinnedReadings({ open }: { open: boolean }) {
  const max = maxReadings(useUi((s) => s.vp.h));
  const all = useReadings((s) => s.readings), toggle = useReadings((s) => s.toggleReading);
  const pinned = all.slice(0, max), kept = useKept(pinned);
  const hidden = Math.max(0, all.length - max), lastHidden = useRef(0);
  if (hidden) lastHidden.current = hidden;
  const row = useRef<HTMLDivElement>(null);
  const landing = useReadings((s) => s.landing), landed = useReadings((s) => s.landed);
  useGlide(row, kept.map((x) => x.k + (x.gone ? '-' : '')).join());
  if (!kept.length && !hidden) return null;
  return (
    <div ref={row}>
      {kept.length ? (
        <TileGrid keys={kept.map((x) => x.k)} across={tilesAcross(false)}>
          {(k) => {
            const gone = kept.find((x) => x.k === k)?.gone;
            return (
              <div key={k} className={`wg-rt pinned${gone ? ' leaving' : ''}${landed === k ? ' landed' : ''}${landing === k && !gone ? ' landing' : ''}`} data-reading={k}>
                <ReadingTile k={k} />
                <button
                  type="button" className="wg-rt-act" data-on={(open && !gone) || undefined} tabIndex={open && !gone ? undefined : -1}
                  aria-hidden={!open || undefined} onClick={() => toggle(k, max)}
                >Remove</button>
              </div>
            );
          }}
        </TileGrid>
      ) : null}
      <div className="wg-more" data-on={hidden ? '' : undefined}>
        <p>{lastHidden.current === 1 ? '1 more pinned' : `${lastHidden.current} more pinned`}, no room on this screen.</p>
      </div>
    </div>
  );
}

/** A still of gallery tile `btn` (rec 82): its row's boxes copied with only this tile in them, one across at its width, worn as a pinned tile (the glass), so the slide tile's lifted
 *  type still reaches it; its canvases' pixels copied in. Fixed at 0,0, moved by its transform alone (column-glide.ts flyStill). */
export function tileStill(btn: HTMLElement): HTMLElement | null {
  const grid = btn.closest<HTMLElement>('.wg-tiles'), row = btn.parentElement;
  if (!grid || !row) return null;
  const i = [...row.children].indexOf(btn), g = grid.cloneNode(true) as HTMLElement;
  const tiles = g.querySelector<HTMLElement>('.pz-tiles');
  if (!tiles) return null;
  [...tiles.children].forEach((c, j) => { if (j !== i) c.remove(); });
  const t = tiles.firstElementChild as HTMLElement | null;
  if (!t) return null;
  t.className = 'wg-rt pinned landed';
  t.querySelector('.wg-rt-word')?.remove();
  tiles.style.gridTemplateColumns = '1fr';
  const from = btn.querySelectorAll('canvas'), to = t.querySelectorAll('canvas');
  from.forEach((c, j) => { try { to[j]?.getContext('2d')?.drawImage(c, 0, 0); } catch { /* a canvas it cannot read stays blank in the still */ } });
  for (const n of g.querySelectorAll('[id]')) n.removeAttribute('id');
  const fly = btn.ownerDocument.createElement('div');
  fly.className = 'wg-fly';
  fly.setAttribute('aria-hidden', 'true');
  fly.inert = true;
  fly.style.width = `${readBox(btn).width}px`;
  fly.append(g);
  return fly;
}
/** Pin reading `k` from its gallery tile `btn` and fly a still of the tile to its place in the column (rec 82: as a card's Pin does). The tile there stands unseen until the still lands
 *  on it, then shows where the still stood, with no rise of its own. Reduce Motion: pinned at once, it fades in. */
function flyReading(k: ReadingKey, btn: HTMLElement, max: number) {
  const { toggleReading } = useReadings.getState();
  const host = btn.ownerDocument.querySelector<HTMLElement>('.wg-ghosts'), s = host && !reducedNow() ? tileStill(btn) : null;
  if (!host || !s) { toggleReading(k, max); return; }
  flushSync(() => { useReadings.setState({ landing: k, landed: k }); toggleReading(k, max); });
  const target = btn.ownerDocument.querySelector<HTMLElement>(`.wg-col .wg-rt.pinned[data-reading="${k}"]`);
  if (!target) { useReadings.setState({ landing: null }); return; }
  host.append(s);
  // (the tile is shown in the same frame the still goes: its class is flushed before the still is taken away, so no frame has neither, rec 82)
  flyStill(s, readBox(btn), readBox(target), D_SURFACE, EASE_MOVE, () => {
    if (useReadings.getState().landing === k) flushSync(() => useReadings.setState({ landing: null }));
    s.remove();
  });
}

/** The Mac's "full" note for the readings, in the gallery's foot as the cards' own note is (widgets.css `.wg-gallery > .wg-full`): always in the page, faded in only while the column is full.
 *  (It was drawn only when full, at the top of the list, and as a bare `.wg-full`, which is clear until `data-on`: it never showed, and its room would have shoved the list.) */
export function ReadingsFull() {
  const max = maxReadings(useUi((s) => s.vp.h));
  const full = useReadings((s) => s.readings.length) >= max;
  return (
    <p className="wg-full" data-on={full || undefined} aria-live="polite">
      {max === 3 ? 'Three pinned, the most this screen holds.' : 'Six pinned, the most there can be.'} Press Remove on one to take it off.
    </p>
  );
}

/** The Readings section: every reading by group, as the tile it pins as. On a Mac a press pins it, or takes it off (a pinned one says Remove, Fable rec 17);
 * on a phone it is browse only (no pins there, owner's ruling). */
export function ReadingsList({ phone }: { phone: boolean }) {
  const max = maxReadings(useUi((s) => s.vp.h));
  const pinned = useReadings((s) => s.readings).slice(0, max), toggle = useReadings((s) => s.toggleReading);
  const full = pinned.length >= max;
  return (
    <div className="wg-readings">
      {READING_GROUPS.map(([g, keys]) => (
        <section key={g} className="wg-rg" aria-label={g}>
          <h4 className="wg-rgh">{g}</h4>
          <TileGrid keys={keys} across={tilesAcross(phone)}>
            {(k) => {
              const on = pinned.includes(k);
              if (phone) return <div key={k} className="wg-rt"><ReadingTile k={k} /></div>;
              return (
                <button key={k} type="button" className={`wg-rt${on ? ' is-pinned' : ''}`} aria-pressed={on} disabled={!on && full}
                  onClick={(e) => (on ? toggle(k, max) : flyReading(k, e.currentTarget, max))}>
                  <ReadingTile k={k} />
                  <span className="wg-rt-word" data-on={on || undefined} aria-hidden={!on || undefined}>Remove</span>
                </button>
              );
            }}
          </TileGrid>
        </section>
      ))}
    </div>
  );
}

