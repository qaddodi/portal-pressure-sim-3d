// Takes the rules of the dead classes (scripts/dead-css.mjs) out of the stylesheets. A selector goes when it names a dead class outside a `:not(...)`, `:is(...)` or `:where(...)` (inside `:not` the class makes the selector
// true, and inside `:is` another member may be live, so removing it would change what matches); a rule goes when none of its selectors is left; an `@media` or `@supports` left empty goes with them. `--dry` only counts.
import { readFileSync, writeFileSync } from 'node:fs';
import postcss from 'postcss';
import { deadClasses } from './dead-css.mjs';

/** The top-level comma parts of a selector list. */
export function splitSelectors(sel) {
  const out = []; let depth = 0, buf = '', quote = '';
  for (const ch of sel) {
    if (quote) { buf += ch; if (ch === quote) quote = ''; continue; }
    if (ch === '"' || ch === "'") { quote = ch; buf += ch; continue; }
    if (ch === '(' || ch === '[') depth++;
    if (ch === ')' || ch === ']') depth--;
    if (ch === ',' && depth === 0) { out.push(buf.trim()); buf = ''; } else buf += ch;
  }
  if (buf.trim()) out.push(buf.trim());
  return out;
}

/** Does this selector name a dead class anywhere outside a `:not(...)`, `:is(...)` and `:where(...)`? (Inside `:not` the class makes it true; inside `:is` another member may be live, so those selectors stay.) */
export function namesOutsideNot(sel, dead) {
  let stripped = '', i = 0;
  while (i < sel.length) {
    const grp = /^:(not|is|where|matches)\(/.exec(sel.slice(i));
    if (grp) { let d = 0, j = i + grp[0].length - 1; for (; j < sel.length; j++) { if (sel[j] === '(') d++; else if (sel[j] === ')' && --d === 0) break; } i = j + 1; continue; }
    stripped += sel[i++];
  }
  for (const m of stripped.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) if (dead.has(m[1])) return true;
  return false;
}

const cmp = (x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
/** A selector's specificity [ids, classes, types] (enough for the app's sheets: :is/:not/:has/:matches take their heaviest member, :where none, a pseudo-element counts as a type). */
export function specificity(sel) {
  const out = [0, 0, 0];
  let i = 0;
  while (i < sel.length) {
    const rest = sel.slice(i);
    const grp = /^:(not|is|where|matches|has)\(/.exec(rest);
    if (grp) {
      let d = 0, j = i + grp[0].length - 1;
      for (; j < sel.length; j++) { if (sel[j] === '(') d++; else if (sel[j] === ')' && --d === 0) break; }
      if (grp[1] !== 'where') { const best = splitSelectors(sel.slice(i + grp[0].length, j)).map(specificity).sort(cmp).pop() ?? [0, 0, 0]; for (let k = 0; k < 3; k++) out[k] += best[k]; }
      i = j + 1; continue;
    }
    let m;
    if ((m = /^#[\w-]+/.exec(rest))) { out[0]++; i += m[0].length; continue; }
    if ((m = /^(\.-?[_a-zA-Z][\w-]*|\[[^\]]*\]|:(?!:)[\w-]+(\([^)]*\))?)/.exec(rest))) { out[1]++; i += m[0].length; continue; }
    if ((m = /^(::[\w-]+(\([^)]*\))?|[a-zA-Z][\w-]*)/.exec(rest))) { out[2]++; i += m[0].length; continue; }
    i++;
  }
  return out;
}

/** The members naming a dead class taken out of every `:is(...)`, `:where(...)`, `:matches(...)` and `:not(...)` LIST, where the list keeps a member and its specificity stays the same (a dead member never
 *  matches: out of an :is it changes nothing, out of a :not it changes nothing, so only the weight could move, and that is checked). A one-member list naming a dead class stays as it is. */
export function pruneLists(sel, dead) {
  let out = '', i = 0;
  while (i < sel.length) {
    const grp = /^:(not|is|where|matches)\(/.exec(sel.slice(i));
    if (!grp) { out += sel[i++]; continue; }
    let d = 0, j = i + grp[0].length - 1;
    for (; j < sel.length; j++) { if (sel[j] === '(') d++; else if (sel[j] === ')' && --d === 0) break; }
    const members = splitSelectors(sel.slice(i + grp[0].length, j)).map((m) => pruneLists(m, dead));
    const keep = members.filter((m) => !namesOutsideNot(m, dead));
    const weigh = (list) => (grp[1] === 'where' ? [0, 0, 0] : list.map(specificity).sort(cmp).pop());
    const use = keep.length && keep.length < members.length && cmp(weigh(keep), weigh(members)) === 0 ? keep : members;
    out += `${grp[0]}${use.join(', ')})`;
    i = j + 1;
  }
  return out;
}

export function prune(css, dead) {
  const root = postcss.parse(css);
  let rules = 0, selectors = 0;
  root.walkRules((r) => {
    if (r.parent?.type === 'atrule' && /keyframes$/i.test(r.parent.name)) return;
    const raw = splitSelectors(r.selector), parts = raw.map((p) => pruneLists(p, dead)), keep = parts.filter((p) => !namesOutsideNot(p, dead));
    const inner = parts.filter((p, k) => p !== raw[k]).length;
    if (keep.length === parts.length && !inner) return;
    selectors += parts.length - keep.length + inner;
    if (!keep.length) { r.remove(); rules++; } else r.selector = keep.join(/,\s*\n/.test(r.selector) ? ',\n' : ', ');   // (a list written one selector a line stays so)
  });
  root.walkAtRules((a) => { if (/^(media|supports|container|layer)$/i.test(a.name) && a.nodes && !a.nodes.length) a.remove(); });
  return { css: root.toString(), rules, selectors };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  // (`--keep a,b`: names left as they are this pass, e.g. one a frozen baseline keys a selector by)
  const keepAt = process.argv.indexOf('--keep'), kept = new Set(keepAt > 0 ? process.argv[keepAt + 1].split(',') : []);
  const { dead: all, where } = deadClasses(), dead = all.filter((d) => !kept.has(d)), set = new Set(dead), files = new Set(dead.flatMap((d) => [...where.get(d)]));
  let rules = 0, selectors = 0;
  for (const f of files) {
    const src = readFileSync(f, 'utf8'), r = prune(src, set);
    rules += r.rules; selectors += r.selectors;
    if (!process.argv.includes('--dry') && r.css !== src) writeFileSync(f, r.css);
  }
  console.log(`${rules} rules and ${selectors} selectors of ${dead.length} dead classes in ${files.size} files${process.argv.includes('--dry') ? ' (dry)' : ' removed'}`);
}
