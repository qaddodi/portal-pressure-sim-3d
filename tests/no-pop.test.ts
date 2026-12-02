// G5 (Plan 39, Audit 5 finding 4 and 7): nothing the app owns comes or goes in one frame. (a) `hidden={…}`, `.hidden =`, `style.display =`, `style.visibility =` and `.remove()` /
// `removeChild` are a display swap or a node that vanishes: they belong only in src/ui/fade.tsx (the one fade) or a file listed in tests/pop-allow.json, whose per-file counts only go down.
// (b) A 3D-owned CSS rule that sets `display: none` under a state selector needs a transition partner (an opacity ease on that class) or a listed reason. (c) A 3D-owned rule that changes
// colour, background, opacity, shadow, fill or stroke on a state selector (:hover, aria-pressed, .on…) needs a transition on that element, its own or ease.css's list.
// The two lists are the starting allowance (22 Nov 2026) and only go down. Source-reading, node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseCss, splitSel, stylesheets } from './css-parse.ts';

const allow = JSON.parse(readFileSync(new URL('./pop-allow.json', import.meta.url), 'utf8')) as { code: Record<string, number>; display: string[]; state: string[] };
const walk = (d: string, out: string[] = []): string[] => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) { if (e.name !== 'engine' && e.name !== 'decks') walk(p, out); } else if (/\.(tsx?|js)$/.test(e.name) && !e.name.includes('.copied.')) out.push(p); } return out; };

// (`hidden={…}` the attribute or a component's prop: not `aria-hidden={…}`, which only tells a screen reader, and not `data-hidden={…}`, a state a rule eases)
const SWAP = /(?<![\w-])hidden=\{|\.hidden\s*=[^=]|\.style\.display\s*=[^=]|\.style\.visibility\s*=[^=]|\.remove\(\)|\.removeChild\(/g;
test('(a) hidden, style.display, style.visibility and .remove() only in fade.tsx or the listed files, and the counts only go down', () => {
  const counts: Record<string, number> = {};
  for (const f of walk('src')) {
    if (f.endsWith('src/ui/fade.tsx') || f.includes('/debug/') || f.includes('/perf/')) continue;
    const n = (readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').match(SWAP) ?? []).length;
    if (n) counts[f.replace('src/', '')] = n;
  }
  const over = Object.entries(counts).filter(([f, n]) => n > (allow.code[f] ?? 0)).map(([f, n]) => `${f}: ${n} (allowed ${allow.code[f] ?? 0})`);
  assert.deepEqual(over, [], 'use <Fade> / fadeAttrs from src/ui/fade.tsx, or (a node that must go) ease it first; never raise tests/pop-allow.json');
  const down = Object.entries(allow.code).filter(([f, n]) => (counts[f] ?? 0) < n).map(([f, n]) => `${f}: now ${counts[f] ?? 0}, allowed ${n}`);
  assert.deepEqual(down, [], 'lower these counts in tests/pop-allow.json (the allowance only goes down)');
});

const own = () => stylesheets().flatMap(([p, css]) => parseCss(p, css));
const STATE = /\[data-[\w-]+|\[aria-|\[hidden|\.on\b|\.open\b|:not\(|:hover|:active|:focus|\.is-|\.shown/;
// `:not(:where(.x *))` is a place in the markup ("not inside .x"), not a state of the element: nothing switches while the page is open, the markup decides. A slide's tool hides its own controls everywhere
// except inside a card's settings back that way (app-05-presenter-cards.css). Only that exact form is a place; `:not(.on)` and every other negation is still a state.
const PLACE = /:not\(:where\(\s*[.#]?[\w-]+\s+\*\s*\)\)/g;
export const isState = (selector: string): boolean => STATE.test(selector.replace(PLACE, ''));
const subjectOf = (one: string): string => one.trim().replace(/::?[\w-]+(\([^()]*\))?$/g, '').split(/[\s>+~]+/).pop() ?? '';
const classesOf = (s: string): string[] => [...s.matchAll(/\.([\w-]+)/g)].map((m) => m[1]!);
// Whose transition a rule gives: the classes of its subject; a subject that is only a :where()/:is() list (the shared hover layer, `:where(.a, .b)::before`) gives each listed class; a subject with no class of its own
// (`:is(.ib, .tab) > :not(.hc)`, the ink a control's child eases) gives its parent compound's.
const givenBy = (one: string): string[] => {
  const bare = one.trim().replace(/::?[\w-]+$/, '');
  const grp = /:(?:where|is)\(([^()]*(?:\([^()]*\)[^()]*)*)\)$/.exec(bare);
  if (grp && !/\.[\w-]+[^\s>+~]*:(?:where|is)\($/.test(bare.slice(0, grp.index))) return splitSel(grp[1]!).flatMap((x) => classesOf(subjectOf(x)));
  const own = classesOf(subjectOf(one));
  if (own.length) return own;
  const parts = one.trim().split(/\s*>\s*/); if (parts.length < 2) return [];
  const par = parts[parts.length - 2]!.trim(); const g2 = /:(?:where|is)\(([^()]*(?:\([^()]*\)[^()]*)*)\)/.exec(par);
  return g2 ? splitSel(g2[1]!).flatMap((x) => classesOf(subjectOf(x))) : classesOf(subjectOf(par));
};

test('(b) a 3D-owned `display: none` under a state selector has an opacity ease on that class, or is listed', () => {
  const rules = own();
  const eased = new Set<string>(); for (const r of rules) if (r.decls.some((d) => d.prop === 'transition' && /opacity|all/.test(d.value))) for (const one of splitSel(r.sel)) for (const c of givenBy(one)) eased.add(c);
  // (a hidden list that leaves as a held ghost, fading out where it stood: `.um-col.um-ghost`, the menu's crossfade, ui/menu/UMenu.tsx ghostCol)
  for (const r of rules) if (r.decls.some((d) => d.prop === 'animation' && /opacity|ghost-out/.test(d.value)) && /-ghost\b/.test(r.sel)) for (const one of splitSel(r.sel)) for (const c of classesOf(subjectOf(one))) eased.add(c);
  const hits = new Set<string>();
  for (const r of rules) {
    if (!r.decls.some((d) => (d.prop === 'display' && d.value === 'none') || (d.prop === 'visibility' && d.value === 'hidden'))) continue;
    if (r.decls.some((d) => d.prop === 'transition' && /opacity|visibility|all/.test(d.value) && !/^none\b/.test(d.value))) continue;   // (it eases itself: an opacity fade with `visibility` stepped after it)
    for (const one of splitSel(r.sel)) {
      if (!isState(one)) continue;
      const cls = classesOf(subjectOf(one));
      if (cls.some((c) => eased.has(c))) continue;
      hits.add(`${r.file} | ${one.replace(/\s+/g, ' ').slice(0, 110)}`);
    }
  }
  const fresh = [...hits].filter((h) => !allow.display.includes(h)).sort();
  assert.deepEqual(fresh, [], 'a state that is display: none is a pop: give the class an opacity ease (and let the state set opacity: 0), or list it with a reason');
  const stale = allow.display.filter((h) => !hits.has(h));
  assert.deepEqual(stale, [], 'no longer hits: delete from tests/pop-allow.json');
});

test('(c) a 3D-owned state rule that changes colour, fill, opacity or shadow is covered by a transition', () => {
  const rules = own();
  const ease = readFileSync('src/ui/shell/ease.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const listed = new Set<string>(); for (const m of ease.matchAll(/:where\(([^{]*?)\)\s*\{/g)) for (const one of splitSel(m[1]!)) for (const c of classesOf(one)) listed.add(c);
  // (ease.css's list has zero weight, so a class with a transition of its own that leaves colour out, or `transition: none`, is not covered by it; Reduce Motion's own rules do not count)
  const COLOUR = /color|background|opacity|shadow|fill|stroke|all/;
  const bare = (one: string): string => one.replace(/:hover|\.on\b|\.open\b|\[(aria|data)-[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();   // (a rule's own element, its state left out: `.cap > span.on` is `.cap > span`, which eases)
  const transitioned = new Set<string>(), blocked = new Set<string>(), eased = new Set<string>();
  for (const r of rules) for (const d of r.decls) {
    if (d.prop !== 'transition' || r.ctx.includes('prefers-reduced-motion')) continue;
    const ok = !/^none\b/.test(d.value) && COLOUR.test(d.value);
    for (const one of splitSel(r.sel)) { if (ok) eased.add(bare(one)); for (const c of givenBy(one)) (ok ? transitioned : blocked).add(c); }
  }
  for (const c of listed) if (!blocked.has(c)) transitioned.add(c);
  const hits = new Set<string>();
  for (const r of rules) {
    const changes = r.decls.filter((d) => /^(color|background(-color)?|opacity|box-shadow|fill|stroke|border-color)$/.test(d.prop));
    if (!changes.length) continue;
    for (const one of splitSel(r.sel)) {
      if (!/:hover|\[aria-(pressed|expanded|selected|checked)|\.on\b|\.open\b|\[data-(on|open|state|active)/.test(one)) continue;
      const cls = classesOf(subjectOf(one));
      if (!cls.length || cls.some((c) => transitioned.has(c)) || eased.has(bare(one))) continue;
      hits.add(`${r.file} | ${one.replace(/\s+/g, ' ').slice(0, 110)}`);
    }
  }
  const fresh = [...hits].filter((h) => !allow.state.includes(h)).sort();
  assert.deepEqual(fresh, [], 'a control that changes colour on a state needs a transition: add its class to ui/shell/ease.css or give it one');
  const stale = allow.state.filter((h) => !hits.has(h));
  assert.deepEqual(stale, [], 'no longer hits: delete from tests/pop-allow.json');
});

test('a place in the markup is not a state: `:not(:where(.x *))` is exempt, every other negation, attribute and pseudo-class still counts', () => {
  assert.equal(isState('.pz-tool select:not(:where(.wg-back *))'), false);
  assert.equal(isState('.pz-tool .btn:not(:where(.wg-back *)):not(.on)'), true, 'a state beside the place still counts');
  assert.equal(isState('.a:not(.on)'), true);
  assert.equal(isState('.a:not(:where(.x, .y))'), true, 'a list is not "inside one thing"');
  assert.equal(isState('.a[data-face="back"]'), true);
  assert.equal(isState('.a:hover'), true);
});
