// The heading outline of a piece of markup, as a screen reader's heading list reads it, and what is wrong with it. Pure: the tests render a surface (renderToStaticMarkup)
// and ask this; the audit's self-check reads the same rules off the live page.
export interface Heading { level: number; text: string }

const TAG = /<(h[1-6])\b[^>]*>([\s\S]*?)<\/\1>|<([a-z0-9]+)\b[^>]*\brole="heading"[^>]*>([\s\S]*?)<\/\3>/g;
const textOf = (html: string) => html.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();

/** Every heading in the markup, in order: an `h1`-`h6`, or any element with `role="heading"` and its `aria-level`. A heading in an `inert` or `aria-hidden` subtree is left out by the caller. */
export function outlineOf(html: string): Heading[] {
  const out: Heading[] = [];
  for (const m of html.matchAll(TAG)) {
    const tagOpen = m[0].slice(0, m[0].indexOf('>') + 1);
    const level = m[1] ? Number(m[1].slice(1)) : Number(/aria-level="(\d)"/.exec(tagOpen)?.[1] ?? 0);
    out.push({ level, text: textOf(m[2] ?? m[4] ?? '') });
  }
  return out;
}

/** What is wrong with the outline of what a reader can reach now, as short sentences (empty when sound): no heading at all, an empty one, a second h1, or a level skipped on the way down.
 *  The first heading may be any level: a dialog over the page makes the page inert, so its own h2 is the first a reader has. */
export function outlineProblems(outline: readonly Heading[]): string[] {
  const bad: string[] = [];
  if (!outline.length) bad.push('no heading at all');
  if (outline.filter((h) => h.level === 1).length > 1) bad.push('more than one h1');
  outline.forEach((h, i) => {
    if (!h.text) bad.push(`an empty h${h.level}`);
    const before = outline[i - 1];
    if (before && h.level > before.level + 1) bad.push(`h${h.level} "${h.text}" follows h${before.level}: a level is skipped`);
  });
  return bad;
}
