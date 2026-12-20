// The copied original pages (about.ts) as React elements, node for node, with the original's class names and data attributes untouched.
import { createElement, type ReactNode } from 'react';
import type { Node } from './about.ts';
import { feedbackEmail } from './feedback.ts';

const ATTR: Record<string, string> = { class: 'className' };

/** The nodes the app draws itself: the clear button ({t: 'clear-row'}) and the line that says whether anything is stored ({t: 'stored-line'}, read when the page opens). */
export type OwnNode = 'clear-row' | 'stored-line';
const OWN: ReadonlySet<string> = new Set<OwnNode>(['clear-row', 'stored-line']);

/** `own` draws the nodes the app owns; a paragraph that names the feedback email is left out while no email is configured (the build keeps it out of the public repo). */
export function draw(n: Node | string, key: number | string = 0, own?: (t: OwnNode) => ReactNode): ReactNode {
  if (typeof n === 'string') return n;
  if (OWN.has(n.t)) return createElement('span', { key }, own?.(n.t as OwnNode));
  if (n.p?.needsEmail && !feedbackEmail()) return null;
  const props: Record<string, unknown> = { key };
  for (const [k, v] of Object.entries(n.p ?? {})) if (k !== 'needsEmail') props[ATTR[k] ?? k] = v;
  return createElement(n.t, props, ...(n.k ?? []).map((c, j) => draw(c, j, own)));
}
