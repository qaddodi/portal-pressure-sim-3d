// A phone card's key controls stand where the eye first looks (external card review, 1 Dec 2026, #2 and #3): at 375 x 667 the Baveno VIII path back's six words began 160 px under the
// stage's fold, and the TIPS stent test (691 px in a 316 px stage) kept "No TIPS in this patient" and Place a TIPS, and its back's View words, below it. Causes: (1) a card taller than
// the stage scrolls, but its back and its empty words were centred in the WHOLE card, not in the part seen first; (2) a stacked wide row's name kept `flex: 1`, so in a column it
// stretched down the back and pushed its words to the foot. Pins, for every card with a back, at 375 x 667 and 390 x 844 (upright and on the thumb dock): the back's rows fit the room the
// eye sees at the first scroll position, and the CSS and code that put them there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HAS_BACK } from '../src/ui/widgets/catalogue-list.ts';
import { footPlace, seenBody, bodyTopIn } from '../src/ui/widgets/place.ts';
import { SWEEPS } from '../src/ui/widgets/decide-tools.ts';
import { HE_CHOICES, LAB_BANDS } from '../src/ui/widgets/scores-live.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const css = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '');
/** A words list written in a .tsx source (node runs no .tsx): its [id, 'name'] pairs, read from the declaration. */
const pairs = (p: string, name: string): (readonly [string, string])[] => {
  const src = read(p), at = src.indexOf(`${name}`), decl = src.slice(src.indexOf('[', src.indexOf('=', at)), src.indexOf('] as const', at));
  return [...decl.matchAll(/\[\s*'([^']+)'\s*,\s*(?:'([^']*)'|"([^"]*)")\s*\]/g)].map((m) => [m[1]!, m[2] ?? m[3]!] as const);
};
const PATH_CHOICES = pairs('src/ui/widgets/Flip.tsx', 'export const PATH_CHOICES');
const STENT_VIEWS = pairs('src/ui/widgets/stent.tsx', 'export const STENT_VIEWS');

// The phone card's measures (widgets.css, flip.css, controls.css, tap-size.css): its side padding, the head above the body (the name's line and margins, the 44 px flip glyph's box
// less its -8 px margins; taken high), the back's "Settings for this card" line, a row's least height on touch (44), a wide row's name line, and a semibold 13.5 px word's width per letter
// (Inter averages near 7 px; taken high) with the words' 14 px gap.
const PAD = 16, HEAD = 48, BS = 22, ROW = 44, NAME = 6 + 17, CH = 7.6, GAP = 14;
type Row = { wide?: boolean; words?: readonly string[] };
const names = (xs: readonly (readonly [string, string])[]) => xs.map(([, n]) => n);
/** Each back's rows, as Flip.tsx, stent.tsx and the ascites pane write them (counted against their source below). */
const BACKS: Record<string, Row[]> = {
  flows: [{ wide: true, words: ['Where it goes', 'Where it comes from'] }],
  doppler: [{}, {}, {}, {}],
  fibroscan: [{}],
  endoscopy: [{}],
  abdomen: [{}, {}],
  lumen: [{}],
  stent: [{}, { wide: true, words: names(STENT_VIEWS) }],
  path: [{ wide: true, words: names(PATH_CHOICES) }],
  scores: [
    { wide: true, words: ['Not given', ...LAB_BANDS.bili.map((b) => b.replace(' mg/dL', ''))] }, { wide: true, words: ['Not given', ...LAB_BANDS.inr] },
    { wide: true, words: ['Not given', ...HE_CHOICES.map(([, n]) => n.replace('Grade ', ''))] },
  ],
  whatif: [{ words: names(SWEEPS) }],
};

/** Lines the words take wrapped to `w` (controls.css: a stacked wide row's words wrap). */
function lines(words: readonly string[], w: number): number {
  let n = 1, at = 0;
  for (const word of words) {
    const ww = word.length * CH;
    if (at > 0 && at + GAP + ww > w) { n++; at = ww; } else at += (at > 0 ? GAP : 0) + ww;
  }
  return n;
}
/** The back's least height: its line, then each row (a wide row stacks under 380 px: its name, then its wrapped words). */
function need(rows: Row[], w: number): number {
  return BS + rows.reduce((a, r) => a + (r.wide && w <= 380 ? NAME + lines(r.words ?? [], w) * ROW : ROW), 0);
}

const SIZES = [{ name: 'iPhone SE 375x667', w: 375, h: 667, top: 20, bottom: 0 }, { name: 'iPhone 390x844', w: 390, h: 844, top: 47, bottom: 34 }];

test('the words read from the sources are the backs\' own', () => {
  assert.equal(PATH_CHOICES.length, 6);
  assert.deepEqual(STENT_VIEWS.map(([, n]) => n), ['Inside the stent', 'Tube vs patient', 'Compare']);
});

test('every card with a back: its rows fit the room seen at the first scroll position, at 375 x 667 and 390 x 844, upright and on the thumb dock', () => {
  assert.deepEqual(Object.keys(BACKS).sort(), [...HAS_BACK].sort(), 'every back is listed here');
  const out: string[] = [];
  for (const s of SIZES) for (const thumb of [false, true]) {
    const f = footPlace({ w: s.w, h: s.h, safe: { top: s.top, bottom: s.bottom, left: 0, right: 0 } }, thumb);
    // (a card taller than this stage scrolls; its body starts under its head, so the eye first sees the stage less the head)
    const see = seenBody(f.maxH, HEAD), backW = f.w - 2 * PAD;
    assert.ok(see > 0, `${s.name}: a room is seen`);
    for (const [id, rows] of Object.entries(BACKS)) {
      const n = need(rows, backW);
      if (n > see) out.push(`${s.name}${thumb ? ' thumb' : ''} ${id}: back needs ${n} px, ${see} px seen`);
    }
  }
  assert.deepEqual(out, []);
});

test('the path back at 375 x 667: its six words wrap under "Path" and start inside the stage (they began 160 px under it)', () => {
  const f = footPlace({ w: 375, h: 667, safe: { top: 20, bottom: 0, left: 0, right: 0 } }, false), backW = f.w - 2 * PAD;
  const n = lines(names(PATH_CHOICES), backW);
  assert.ok(n >= 2 && n <= 3, `wrapped to ${n} lines, never squeezed into one`);
  assert.ok(need(BACKS.path!, backW) <= seenBody(f.maxH, HEAD));
});

test('the rows each back source writes are the rows counted here', () => {
  const flip = read('src/ui/widgets/Flip.tsx'), stent = read('src/ui/widgets/stent.tsx');
  const body = (src: string, fn: string) => src.slice(src.indexOf(`function ${fn}(`), src.indexOf('\n}\n', src.indexOf(`function ${fn}(`)));
  const rowsIn = (src: string) => (src.match(/\brow\(/g) ?? []).length + (src.match(/\blab\('/g) ?? []).length - (/const lab = /.test(src) ? 1 : 0);
  const fns: Record<string, [string, string]> = {
    flows: [flip, 'FlowsBack'], doppler: [flip, 'DopplerBack'], fibroscan: [flip, 'FibroBack'], endoscopy: [flip, 'EndoBack'], lumen: [flip, 'LumenBack'],
    path: [flip, 'PathBack'], scores: [flip, 'ScoresBack'], whatif: [flip, 'WhatIfBack'], stent: [stent, 'StentBack'],
  };
  for (const [id, [src, fn]] of Object.entries(fns)) assert.equal(rowsIn(body(src, fn)), BACKS[id]!.length, `${id}: ${fn}'s rows`);
  // (the wide rows are the ones written wide)
  assert.match(body(flip, 'PathBack'), /row\('Path', [^\n]*, true\)/);
  assert.match(body(stent, 'StentBack'), /row\('View', [^\n]*, true\)/);
});

test('a stacked wide row keeps its name on its own line and wraps its words (the name no longer stretches down the back)', () => {
  const c = css('src/ui/widgets/controls.css');
  const q = c.slice(c.indexOf('@container (max-width: 380px)'));
  assert.match(q, /\.wg-row-wide \{[^}]*flex: 0 1 auto;[^}]*flex-direction: column/);
  assert.match(q, /\.wg-row-wide > \.wg-rn \{[^}]*flex: none/);
  assert.match(q, /\.wg-row-wide \.wg-words \{[^}]*flex-wrap: wrap/);
});

test('in a stage that scrolls, the back and the TIPS card\'s empty words stand in the room seen first; the flip starts the other face at the stage\'s top', () => {
  const w = css('src/ui/widgets/widgets.css');
  assert.match(w, /\.wg-stage\.scrolls \.wg-back \{ bottom: auto; height: min\(100%, var\(--wg-see, 100%\)\); \}/);
  assert.match(w, /\.wg-stage\.scrolls \.wg-stent \.wg-snone \{ align-self: start;[^}]*height: min\(100%, calc\(var\(--wg-see, 100%\) - var\(--wg-lens-at\)\)\)/);
  // (the lens strip above the room: 26 or 44 px tall on touch, its 2 px inset each side, the 8 px gap: app-08-cards.css .pressure-switch, tap-size.css, controls.css .wg-stent)
  assert.match(w, /\.wg-stent \{ --wg-lens-at: 38px; \}/);
  assert.match(w, /@media \(pointer: coarse\) \{ \.wg-stent \{ --wg-lens-at: 56px; \} \}/);
  const ui = read('src/ui/widgets/WidgetsUi.tsx');
  assert.match(ui, /'--wg-see': `\$\{see\}px`/, 'the stage carries the seen room');
  assert.match(ui, /const see = scrolls && !readings \? seenBody\(stageH, bodyAt\) : 0;/);
  assert.match(read('src/ui/widgets/Flip.tsx'), /closest<HTMLElement>\('\.wg-stage\.scrolls'\); if \(st\) st\.scrollTop = 0;/);
  // (the no-stent words and Place a TIPS are one block, never split)
  assert.match(read('src/ui/widgets/stent.tsx'), /<div className="wg-snone"[^>]*>\s*<p>No TIPS in this patient\.<\/p>\s*<button type="button" className="wg-actb" onClick=\{placeTips\}>Place a TIPS<\/button>/);
});

test('the seen room: the stage less the head; unknown until measured; the body measured from the card adds the card\'s top', () => {
  assert.equal(seenBody(316, 48), 268);
  assert.equal(seenBody(316, 0), 0);
  assert.equal(seenBody(40, 48), 0);
  assert.equal(bodyTopIn(0, 44, true), 44);
  assert.equal(bodyTopIn(10, 44, false), 44);
});

test('slide cards share the backs (talk/SlideFlip.tsx) and never scroll: the seen-room rules are the phone stage\'s only', () => {
  const sf = css('src/ui/talk/slide-flip.css');
  assert.doesNotMatch(sf, /--wg-see/);
  const w = css('src/ui/widgets/widgets.css');
  for (const m of w.matchAll(/([^{}]*)\{[^}]*--wg-see/g)) assert.match(m[1]!, /\.wg-stage\.scrolls/, `${m[1]!.trim()} is the scrolling stage's`);
});

test('the fold sweep is a guard: --check fails on a control under the fold or past its card\'s edge, every card face and back, both phone sizes', () => {
  const s = read('scripts/card-fold-sweep.mjs');
  assert.match(s, /const SIZES = \{ se: \[375, 667\], iphone: \[390, 844\] \}/);
  assert.match(s, /process\.exit\(bad\.length \? 1 : 0\)/);
  assert.match(s, /if \(hasBack\(id\)\)/);
});

test('Watch a procedure on a short phone: the rows first, the rail\'s room under them (his pick, 1 Dec); elsewhere B1\'s order', () => {
  const c = css('src/ui/widgets/controls.css');
  assert.match(c, /@media \(max-height: 699\.98px\) \{\s*\.wg-foot:not\(\.side\) \.wg-watch > \.wg-wtop \{ order: 1;/);
  assert.equal((c.match(/\.wg-wtop \{[^}]*[{;\s]order:/g) ?? []).length, 1, 'the one order rule is the short phone\'s');
  assert.match(read('src/ui/widgets/watch.tsx'), /<div className="wg-wtop"[\s\S]*<ul className="wg-wl">/, 'the source keeps B1\'s order');
});

test('the HVPG card keeps its whole room (the tracing\'s box and Measure\'s foot line) before the patient\'s levels come, never its head alone', () => {
  const src = read('src/ui/widgets/instruments.tsx');
  const body = src.slice(src.indexOf('export function HvpgPicture('), src.indexOf('\n}\n', src.indexOf('export function HvpgPicture(')));
  assert.doesNotMatch(body, /return null/);
  assert.match(body, /!lv\s*\?\s*<div className="chart-box hvpg-box wg-waitline" style=\{\{ height: HVPG_H \}\} data-chart-waiting="">/);
  assert.equal((body.match(/<div className="wg-actline">/g) ?? []).length, 1, 'one foot line in every state');
  assert.match(body, /off = busy\(\) \|\| !lv/);
});
