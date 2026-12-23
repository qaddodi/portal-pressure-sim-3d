// The copied pages (about.ts) as React elements, node for node, with their class names and data attributes untouched.
import { createElement, type ReactNode } from 'react';
import type { Node } from './about.ts';

const ATTR: Record<string, string> = { class: 'className' };

/** The nodes the app draws itself: the clear button ({t: 'clear-row'}), the line that says whether anything is stored ({t: 'stored-line'}) and About's way to the study comparison. */
export type OwnNode = 'clear-row' | 'stored-line' | 'studies-row';
const OWN: ReadonlySet<string> = new Set<OwnNode>(['clear-row', 'stored-line', 'studies-row']);

/** `own` draws the nodes the app owns. */
export function draw(n: Node | string, key: number | string = 0, own?: (t: OwnNode) => ReactNode): ReactNode {
  if (typeof n === 'string') return n;
  if (OWN.has(n.t)) return createElement('span', { key }, own?.(n.t as OwnNode));
  const props: Record<string, unknown> = { key };
  for (const [k, v] of Object.entries(n.p ?? {})) props[ATTR[k] ?? k] = v;
  return createElement(n.t, props, ...(n.k ?? []).map((c, j) => draw(c, j, own)));
}
