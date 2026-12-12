// Nothing from a closed card stays on screen (4 Dec 2026, iPhone, Lobule lens: after a vessel card closed, its slider's track and dot stayed above the bar).
// A card hides by its own `visibility: hidden` (the action card, a sheet, a menu) and every part of it inherits that. A part whose transition lists `visibility` eases even an
// inherited change, so it alone stays `visible` for its duration inside a card that is already hidden and see-through. The slider's `.range-wrap` (SliderRow's track, a
// shown fade element) was the one part of the vessel card that did: fade.css gave every `[data-fade]` a `visibility var(--d-small)` transition, on or off.
// The rule held here, across every stylesheet and every element that fades (fadeAttrs / <Fade> / useFadePresence): a SHOWN faded element never transitions its visibility;
// only the off state (its own fade-out) does. Node only, source-reading.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseCss, splitSel, spec, cmpSpec, type Rule } from './css-parse.ts';

function walk(d: string, ext: RegExp, out: string[] = []): string[] {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) { if (e.name !== 'engine') walk(p, ext, out); } else if (ext.test(e.name)) out.push(p);
  }
  return out;
}
const rules: Rule[] = walk('src', /\.css$/).sort().flatMap((f) => parseCss(f, readFileSync(f, 'utf8')));

/** The classes of the elements that fade (the className within a few lines before a fadeAttrs / useFadePresence / <Fade>). */
function fadeClasses(): Set<string> {
  const out = new Set<string>();
  for (const f of walk('src', /\.tsx$/)) {
    const lines = readFileSync(f, 'utf8').split('\n');
    lines.forEach((l, i) => {
      if (!/fadeAttrs\(|useFadePresence\(|<Fade\b/.test(l)) return;
      for (const m of lines.slice(Math.max(0, i - 3), i + 1).join(' ').matchAll(/className="([^"]+)"/g)) for (const c of m[1]!.split(/\s+/)) if (c) out.add(c);
    });
  }
  return out;
}

/** Does this transition (shorthand) or transition-property list visibility with a duration above 0? */
function easesVisibility(r: Rule): boolean {
  const t = r.decls.filter((d) => d.prop === 'transition' || d.prop === 'transition-property' || d.prop === 'transition-duration');
  const short = t.filter((d) => d.prop === 'transition').at(-1);
  if (short) {
    for (const item of short.value.split(/,(?![^()]*\))/)) {
      const w = item.trim().split(/\s+(?![^()]*\))/);
      if (!w.includes('visibility') && !w.includes('all')) continue;
      const dur = w.find((x) => /^(\d|\.|var\(--d-)/.test(x));
      if (dur && !/^0m?s$/.test(dur)) return true;
    }
  }
  const prop = t.filter((d) => d.prop === 'transition-property').at(-1);
  return !!prop && /(^|,\s*)(visibility|all)(\s*,|$)/.test(prop.value);
}

/** The selector's last compound (the element the rule styles). */
const subject = (one: string): string => one.replace(/::?[\w-]+(\([^)]*\))?$/, '').split(/\s*[\s>+~]\s*(?![^()[\]]*[)\]])/).at(-1) ?? one;

test('a SHOWN faded element never eases its visibility, in any stylesheet, so it takes a closing card\'s hidden at once', () => {
  const classes = [...fadeClasses()];
  assert.ok(classes.length >= 20, `${classes.length} faded classes found`);
  const bad: string[] = [];
  // the shown state's own rules in fade.css, which every other rule here must not undo (their specificity is what the generic rules have)
  const onRule = rules.find((r) => r.file.endsWith('fade.css') && r.sel === 'html [data-fade="on"]' && !r.ctx);
  const onAxis = rules.find((r) => r.file.endsWith('fade.css') && r.sel === 'html [data-fade-axis][data-fade="on"]' && !r.ctx);
  assert.ok(onRule && !easesVisibility(onRule), 'fade.css: html [data-fade="on"] gives a shown element a transition without visibility');
  assert.ok(onAxis && !easesVisibility(onAxis), 'fade.css: the grid-collapsing fade has the same shown rule');
  for (const r of rules) {
    if (!easesVisibility(r)) continue;
    for (const one of splitSel(r.sel)) {
      const s = subject(one);
      if (/\[data-fade="off"\]/.test(s)) continue;   // (its own fade-out: visible while its opacity eases)
      const fades = /\[data-fade(-axis)?(="on"|="[xy]")?\]/.test(s) || classes.some((c) => new RegExp(`\\.${c}(?![\\w-])`).test(s));
      if (!fades) continue;
      // (fade.css's generic rules are the off state's and the cascade's base; the shown rules above, later and at least as specific, take visibility out)
      if (r.file.endsWith('fade.css') && (one === 'html [data-fade]' || one === 'html [data-fade-axis]')) {
        const over: Rule = one === 'html [data-fade]' ? onRule! : onAxis!;
        assert.ok(over.order > r.order && cmpSpec(spec(over.sel), spec(one)) >= 0, `${over.sel} comes after and outranks ${one}`);
        continue;
      }
      if (r.ctx.includes('prefers-reduced-motion') && /^\*|\.pz \*|\.pz$|#stageView/.test(one)) continue;   // (the blanket: held by the next test)
      bad.push(`${r.file}: ${one}${r.ctx ? ` (${r.ctx})` : ''}`);
    }
  }
  assert.deepEqual(bad, [], 'a shown faded element would outlive its card\'s hide by its visibility transition');
});

test('Reduce Motion: each rule\'s transition is mirrored at build with its motion dropped and only its own visibility kept; no blanket times what an element never timed', async () => {
  const { reducedList, reduceMirror, splitTop, stillAt, MIRROR_LAYER, KEEP } = await import('../scripts/reduce-mirror.mjs');
  const postcss = (await import('postcss')).default;
  // the build runs it, last (after the .dk-in twins, so they are mirrored too)
  assert.match(readFileSync('vite.config.ts', 'utf8'), /plugins: \[viewportUnits\(\), fadeHidden\(\), dkInTwins\(\), reduceMirror\(\)\]/);
  assert.match(readFileSync('src/ui/styles/tokens.css', 'utf8'), new RegExp(`@layer tokens, base, shell, components, humanized, numbers, ${MIRROR_LAYER}, a11y;`));
  // every transition in every sheet: the mirror keeps an item's place, keeps visibility exactly where the rule named it, and keeps nothing that moves
  const unread: string[] = [], wrong: string[] = [];
  for (const f of walk('src', /\.css$/)) postcss.parse(readFileSync(f, 'utf8')).walkDecls(/^transition(-property)?$/, (d) => {
    const list = reducedList(d.prop, d.value) as string | null;
    if (list == null) { unread.push(`${f}: ${d.value}`); return; }
    if (list === 'none') return;
    const items = splitTop(d.value.replace(/\s*!important$/, ''), ',') as string[], kept = list.split(', ');
    if (kept.length !== items.length) wrong.push(`${f}: ${d.value} -> ${list} (places)`);
    kept.forEach((k, i) => {
      const named = d.prop === 'transition-property' ? items[i]! : (splitTop(items[i]!, ' ') as string[])[0]!;
      if (k === 'visibility' && named !== 'visibility') wrong.push(`${f}: ${d.value} -> ${list} (visibility it never named)`);
      if (k !== stillAt(i) && !KEEP.has(k)) wrong.push(`${f}: ${d.value} -> ${list} (keeps ${k})`);
    });
  });
  assert.deepEqual(wrong, []);
  assert.ok(unread.length <= 1, `transitions the build cannot read (a var() in place of the list; the blanket gives them opacity alone): ${unread.join('; ')}`);
  // the plugin's output: one reduce layer at the sheet's end, the rule's own media kept, !important
  const out = (await postcss([reduceMirror()]).process('@layer components { .a { transition: transform 1s, opacity .2s, visibility 0s linear .2s; } @media (min-width: 9px) { .b { transition: color 1s; } } }', { from: undefined })).css;
  assert.match(out, new RegExp(`@layer ${MIRROR_LAYER} \\{ @media \\(prefers-reduced-motion: reduce\\) \\{ \\.a \\{ transition-property: ${stillAt(0)}, opacity, visibility !important; \\}`));
  assert.match(out, new RegExp(`@media \\(min-width: 9px\\) \\{ \\.b \\{ transition-property: ${stillAt(0)} !important; \\}`));
  // the build's minifier (Lightning CSS, vite 8's) keeps every place of a mirror's list: a repeated name would be folded into one and shift the rest
  const { transform } = await import('lightningcss');
  const minify = (css: string): string => new TextDecoder().decode(transform({ filename: 'm.css', code: new TextEncoder().encode(css), minify: true }).code);
  const min = minify(out);
  assert.match(min, new RegExp(`transition-property:${stillAt(0)},opacity,visibility!important`));
  const six = (await postcss([reduceMirror()]).process('.c { transition: transform 1s, scale 1s, opacity .2s, visibility .2s, translate 1s, rotate 1s; }', { from: undefined })).css;
  assert.match(minify(six), new RegExp(`transition-property:${[0, 1].map(stillAt).join(',')},opacity,visibility,${[4, 5].map(stillAt).join(',')}!important`));
  // no hand-written Reduce Motion rule lays visibility over every element (the old blankets), and the one blanket is opacity alone, not !important (a mirror outranks it)
  for (const r of rules) {
    if (!r.ctx.includes('prefers-reduced-motion')) continue;
    for (const one of splitSel(r.sel)) {
      if (!/(^|\s)\*/.test(one)) continue;
      const tp = r.decls.find((d) => d.prop === 'transition-property');
      if (!tp) continue;
      assert.ok(!/visibility/.test(tp.value), `${r.file}: ${one} times every element's visibility under Reduce Motion`);
      assert.ok(!tp.important, `${r.file}: ${one} would outrank each rule's own mirror`);
    }
  }
  // the shown fade (the vessel card's slider): its mirror keeps visibility at its own 0s
  const fade = readFileSync('src/ui/fade.css', 'utf8');
  const on = /html \[data-fade="on"\] \{ transition: ([^;]+); \}/.exec(fade)![1]!;
  assert.equal(reducedList('transition', on), 'opacity, visibility, display');
  assert.match(on.split(',')[1]!, /visibility 0s/);
});

test('Reduce Motion: no keyframes travels; each one that moves has a still twin, built or by hand (4 Dec M-20: the Tests pane rose 6 px)', async () => {
  const { reduceMirror, srcHandKeyframes, MOVES } = await import('../scripts/reduce-mirror.mjs');
  const postcss = (await import('postcss')).default;
  const hand = await srcHandKeyframes() as Set<string>;
  const moving: string[] = [], still: string[] = [];
  for (const f of walk('src', /\.css$/)) {
    const out = (await postcss([reduceMirror({ hand })]).process(readFileSync(f, 'utf8'), { from: f })).root;
    // (a name's last Reduce Motion definition is the one a reduced screen runs)
    const last = new Map<string, boolean>();
    out.walkAtRules(/keyframes$/i, (k) => {
      let red = false;
      for (let p: { type: string; params?: string; parent?: unknown } | undefined = k.parent; p; p = p.parent as typeof p) if (p.type === 'atrule' && /prefers-reduced-motion/.test(p.params ?? '')) red = true;
      let moves = false;
      k.walkDecls((d) => { if (MOVES.has(d.prop)) moves = true; });
      if (!red && moves) moving.push(k.params);
      if (red) last.set(k.params, moves);
    });
    for (const [n, m] of last) if (!m) still.push(n);
  }
  const bare = moving.filter((n) => !still.includes(n) && !hand.has(n));
  assert.deepEqual(bare, [], 'keyframes that would still travel under Reduce Motion');
  assert.ok(moving.includes('t-pane') && still.includes('t-pane'), 'the Tests pane fades in place');
  const twin = (await postcss([reduceMirror({ hand: new Set() })]).process('@layer x { @keyframes r { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } } }', { from: undefined })).css;
  // (the subject is the plugin's output, not source text)
  const placed = /@layer x \{ @keyframes r \{[^@]*\}\s*@media \(prefers-reduced-motion: reduce\) \{\s*@keyframes r \{ from \{ opacity: 0; \} to \{ opacity: 1; \} \}/;
  assert.ok(placed.test(twin), `in the same layer, right after, the fade kept: ${twin}`);
});

test('Reduce Motion: a sheet\'s own Reduce Motion rule is the word for its selector; the pill\'s glass reaches for the lens key as a short reveal, never a jump (4 Dec M-11)', async () => {
  const { reduceMirror } = await import('../scripts/reduce-mirror.mjs');
  const postcss = (await import('postcss')).default;
  const root = (await postcss([reduceMirror({ hand: new Set() })]).process(readFileSync('src/ui/deck-ui.css', 'utf8'), { from: undefined })).root;
  const lists = new Map<string, string>();
  root.walkAtRules('layer', (l) => { if (l.params === 'reduce') l.walkDecls('transition-property', (d) => { lists.set((d.parent as { selector: string }).selector, d.value); }); });
  const list = (sel: string): string | undefined => lists.get(sel);
  assert.equal(list('html:not([data-noglass]) .deck-ui .dk-bar::before'), 'opacity, inset');
  assert.equal(list('html[data-noglass] .deck-ui .dk-bar::before'), 'inset');
  assert.equal(list('.lb-key-layer'), '--kg-w, --kg-h', 'the key\'s clip goes with the glass');
});
