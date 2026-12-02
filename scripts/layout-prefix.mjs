// The prefix a stylesheet puts on a rule for some screen classes (W2: it replaced the `@media` on the width, the height and the orientation): `:where(:root[data-layout="phone"], :root[data-layout="tablet-tall"]) .a`
// for a descendant, `html:where([data-layout="wide"]).thumb-ui .b` where the selector starts at the root. `:where` adds no specificity, so the rule weighs what it weighed inside its media query.
// The node readers of stylesheets (tests/css-parse.ts, scripts/css-cascade.mjs) take the prefix off and keep the classes, which is what they did with the media block.

/**
 * A selector list split at its top-level commas (not those inside :is(), :not(), [attr] or quotes).
 * @param {string} sel
 * @returns {string[]}
 */
export function splitSel(sel) {
  /** @type {string[]} */
  const out = []; let depth = 0, q = '', cur = '';
  for (const ch of sel) {
    if (q) { if (ch === q) q = ''; cur += ch; continue; }
    if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
    if (ch === '(' || ch === '[') depth++; else if (ch === ')' || ch === ']') depth--;
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out.filter(Boolean);
}

const NAME = '\\[data-layout="[\\w-]+"\\]';
const DESCENDANT = new RegExp(`^:where\\(((?::root)?${NAME}(?:\\s*,\\s*(?::root)?${NAME})*)\\)\\s*([\\s\\S]*)$`);
const AT_ROOT = new RegExp(`^(html|:root):where\\((${NAME}(?:\\s*,\\s*${NAME})*)\\)([\\s\\S]*)$`);

/**
 * The screen classes a selector list is for, and the list with that prefix taken off. A list with no prefix (or with different ones) is for every screen and comes back as it was.
 * @param {string} sel
 * @returns {{ layouts?: string[]; sel: string }}
 */
export function layoutsOf(sel) {
  /** @type {string[][]} */
  const found = [];
  /** @type {string[]} */
  const rest = [];
  for (const p of splitSel(sel)) {
    const d = DESCENDANT.exec(p), r = d ? null : AT_ROOT.exec(p);
    if (!d && !r) { found.push([]); rest.push(p); continue; }
    found.push([...String(d ? d[1] : r?.[2]).matchAll(/data-layout="([\w-]+)"/g)].map((x) => String(x[1])));
    rest.push(d ? String(d[2]).trim() : `${r?.[1]}${r?.[3]}`);
  }
  const first = found[0] ?? [];
  if (!first.length || found.some((f) => f.join() !== first.join())) return { sel };
  return { layouts: first, sel: rest.join(', ') };
}
