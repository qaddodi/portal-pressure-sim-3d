// The page's heading outline (docs/accessibility.md, "Headings"): h1 the app, h2 each region, panel, menu, dialog and slide, h3 their sections, h4 inside those.
// `heading(level)` turns a title the stylesheet already draws on a div or span into a heading (no new element, nothing moves); `SrHeading` names what is not drawn.
import type { ReactNode } from 'react';

export type Level = 1 | 2 | 3 | 4;
/** What each kind of title is: tests/headings-outline.test.ts reads the markup of each surface against these. */
export const LEVEL = { app: 1, region: 2, panel: 2, menu: 2, dialog: 2, slide: 2, section: 3, sub: 4 } as const satisfies Record<string, Level>;

/** Props that make an element the stylesheet already draws a heading, with no change to how it looks. */
export const heading = (level: Level) => ({ role: 'heading', 'aria-level': level }) as const;

const TAGS = { 1: 'h1', 2: 'h2', 3: 'h3', 4: 'h4' } as const;

/** A heading only a screen reader meets (`.sr-only`, a11y.css). */
export function SrHeading({ level, children }: { level: Level; children: ReactNode }) {
  const Tag = TAGS[level];
  return <Tag className="sr-only">{children}</Tag>;
}
