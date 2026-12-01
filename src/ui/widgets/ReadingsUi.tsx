// The gallery's Readings section and the readings pinned in the Mac's left column (owner's pick, 1 Dec 2026 3:14 PM; readings-list.ts). Each reading is the slide's own tile
// (cards/TilesCard.tsx Tile, cards/tiles-2d.ts), live for the patient on screen, three to one card's width on a Mac and two on a phone, so a row of tiles lines up with the cards.
import { useRef, type ReactNode } from 'react';
import { Tile, useTileFit } from '../cards/TilesCard.tsx';
import { useUi } from '../ui-store.ts';
import { slideVars } from '../layout/slide-scale.ts';
import { useLiveFp } from './live.ts';
import { PIC_CLASSES } from './place.ts';
import { READING_GROUPS, maxReadings, tilesAcross, type ReadingKey } from './readings-list.ts';
import { readingTile } from './reading-tile.ts';
import { useReadings, type Section } from './readings-store.ts';

/** The gallery head's two words, Cards and Readings: the chosen one darker (no fifth tab, no underline). */
export function SectionWords({ value, onPick }: { value: Section; onPick(s: Section): void }) {
  return (
    <div className="wg-sw" role="group" aria-label="Cards or readings">
      <button type="button" aria-pressed={value === 'cards'} onClick={() => onPick('cards')}>Cards</button>
      <button type="button" aria-pressed={value === 'readings'} onClick={() => onPick('readings')}>Readings</button>
    </div>
  );
}

/** A row of tiles in the slide card's own boxes (`.pz .pz-data.tiles-only .pz-tiles`), so the tile's lifted type and fit reach it; widgets.css takes away the boxes' own frame. */
function TileGrid({ keys, across, children }: { keys: readonly ReadingKey[]; across: number; children(k: ReadingKey): ReactNode }) {
  const w = useUi((s) => s.vp.w), h = useUi((s) => s.vp.h);
  const fp = useLiveFp();
  const row = useRef<HTMLDivElement>(null);
  useTileFit(row, fp ? keys.map((k) => `${k}${readingTile(k, fp).text}`).join('|') : keys.join());
  return (
    <div className={`wg-tiles ${PIC_CLASSES}`} style={slideVars(w, h)}>
      <div className="pz-data has-tool tiles-only">
        <div className="pz-tiles" ref={row} data-n={keys.length} style={{ gridTemplateColumns: `repeat(${across}, minmax(0, 1fr))` }}>
          {keys.map((k) => children(k))}
        </div>
      </div>
    </div>
  );
}

function ReadingTile({ k }: { k: ReadingKey }) {
  const fp = useLiveFp();
  return fp ? <Tile t={readingTile(k, fp)} live /> : null;
}

/** The readings pinned at the top of the Mac's left column, three to a card's width. While the gallery is up a press takes one off (each says Remove). */
export function PinnedReadings({ open }: { open: boolean }) {
  const max = maxReadings(useUi((s) => s.vp.h));
  const pinned = useReadings((s) => s.readings).slice(0, max), toggle = useReadings((s) => s.toggleReading);
  if (!pinned.length) return null;
  return (
    <TileGrid keys={pinned} across={tilesAcross(false)}>
      {(k) => (
        <div key={k} className="wg-rt pinned" data-reading={k}>
          <ReadingTile k={k} />
          {open ? <button type="button" className="wg-rt-act" onClick={() => toggle(k, max)}>Remove</button> : null}
        </div>
      )}
    </TileGrid>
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
      {!phone && full ? <p className="wg-full">{max === 3 ? 'Three pinned, the most this screen holds.' : 'Six pinned, the most there can be.'} Press Remove on one to take it off.</p> : null}
      {READING_GROUPS.map(([g, keys]) => (
        <section key={g} className="wg-rg" aria-label={g}>
          <h4 className="wg-rgh">{g}</h4>
          <TileGrid keys={keys} across={tilesAcross(phone)}>
            {(k) => {
              const on = pinned.includes(k);
              if (phone) return <div key={k} className="wg-rt"><ReadingTile k={k} /></div>;
              return (
                <button key={k} type="button" className={`wg-rt${on ? ' is-pinned' : ''}`} aria-pressed={on} disabled={!on && full} onClick={() => toggle(k, max)}>
                  <ReadingTile k={k} />
                  {on ? <span className="wg-rt-word">Remove</span> : null}
                </button>
              );
            }}
          </TileGrid>
        </section>
      ))}
    </div>
  );
}

