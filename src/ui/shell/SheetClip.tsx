import { createContext, useContext, useState, type ReactNode } from 'react';

/** The one box every phone sheet stands in (owner, 23 Nov: "never appear under the timeline bar"). Its outer box ends at the dock's top edge and clips what is in it by `overflow: clip` (menu-motion.css `.sh-clip`); the inner box is
 *  as big as the screen, so every sheet's own offsets are the screen's. Never `clip-path`, `mask`, `filter` or `opacity` here: each makes a backdrop root, and the glass behind every card and sheet would see nothing to blur (23 Nov: "cards don't have blur"), so a sheet at rest, coming in, leaving or pulled with a finger tucks behind the timeline bar and is never drawn below it. Each sheet kind is mounted in one: the menus and shell sheets (`data-clip="sheets"`,
 *  Sheets.tsx), the Tests card (TestsLayer.tsx) and the cards that wear the base sheets (InApp.tsx). A sheet is never given a clip of its own.
 *
 *  The sheets' clip hands its inner box to what stands in it (React context, `useSheetRoot`), and mounts that only once the box is in the page. Why (the first open, 15 Dec: "the menu glitches
 *  out and does not respond until I click again"): the menus' chunk is read in on the first tap, so the menu mounts ALREADY OPEN, in the same render that makes this box. A menu that looked
 *  the box up in the page during that render found none: it fell back to `.sh-root` (no `pointer-events: auto`, no entrance, no clip, no z-index: a menu that cannot be pressed) and moved
 *  house on its next render. A menu opened later never saw it, because the box was long in the page. Asking the box itself, not the page, is one answer for every menu, on every first open. */
const Box = createContext<Element | null>(null);

/** The clip's box, split from its state so a test can give it an inner box without a browser: `inner` is what the sheets' clip has measured in; `hold` reads it in (a ref callback). */
export function ClipBox({ id, inner, hold, children }: { id: 'sheets' | 'tests' | 'cards'; inner?: Element | null; hold?(el: HTMLDivElement | null): void; children: ReactNode }) {
  // (only the sheets' clip holds its children back: the Tests card and the cards mount as they always did)
  const body = id === 'sheets' ? (inner ? <Box.Provider value={inner}>{children}</Box.Provider> : null) : children;
  return <div className="sh-clip" data-clip={id}><div className="sh-clip-in" ref={id === 'sheets' ? hold : undefined}>{body}</div></div>;
}

export function SheetClip({ id, children }: { id: 'sheets' | 'tests' | 'cards'; children: ReactNode }) {
  const [inner, hold] = useState<HTMLDivElement | null>(null);
  return <ClipBox id={id} inner={inner} hold={hold}>{children}</ClipBox>;
}

/** Where the menus that are mounted only while open are put, by a lookup in the page: for a menu that stands outside the sheets' clip (the presenter pill's Settings),
 *  where the page is already built when it renders. A menu inside the clip uses `useSheetRoot`, never this. */
export const sheetRoot = (): Element | null => (typeof document === 'undefined' ? null : document.querySelector('.sh-clip[data-clip="sheets"] > .sh-clip-in') ?? document.querySelector('.sh-root'));

/** The box a menu or sheet is mounted in: the sheets' clip's own inner box when it stands in the clip (known from its first render, so it mounts open and works at once), else the page's lookup. */
export function useSheetRoot(): Element | null {
  const own = useContext(Box);
  return own ?? sheetRoot();
}
