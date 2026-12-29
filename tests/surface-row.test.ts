// The one list row and the one choice by weight (UI production audit, 2 Dec 2026; owner: "I agree with everything"; his pick: the row you are on is told by
// weight and a check). Pins the general rule for every menu and list, not one menu: the parts' roles, their chosen look (no wash, ring, tile or underline),
// and that the menus moved onto them draw no row of their own. Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rowRole } from '../src/ui/surface/row-role.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const blank = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, ' ');
const rulesFor = (css: string, sel: RegExp) => [...blank(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => sel.test(m[1]!)).map((m) => m[2]!);

test('a Row\'s end sets its role: a check is a radio, a switch a switch, each with its state; the rest are plain buttons', () => {
  assert.deepEqual(rowRole({ kind: 'check', on: true }), { role: 'radio', checked: true });
  assert.deepEqual(rowRole({ kind: 'check', on: false }), { role: 'radio', checked: false });
  assert.deepEqual(rowRole({ kind: 'check', on: true, many: true }), { role: 'checkbox', checked: true });
  assert.deepEqual(rowRole({ kind: 'switch', on: true }), { role: 'switch', checked: true });
  assert.deepEqual(rowRole({ kind: 'chevron' }), {});
  assert.deepEqual(rowRole(undefined), {});
});

test('the chosen row is told by weight and a check: no wash, ring, edge or underline (owner, 2 Dec)', () => {
  const css = read('src/ui/surface/row.css');
  const chosen = rulesFor(css, /\[aria-checked="true"\]/);
  assert.ok(chosen.some((b) => /font-weight:\s*600/.test(b)), 'the chosen name is heavier');
  assert.ok(chosen.some((b) => /opacity:\s*1/.test(b)), 'the check shows');
  for (const b of rulesFor(css, /\[data-end="check"\]\[aria-checked="true"\]/)) assert.doesNotMatch(b, /background|box-shadow|border|text-decoration/, 'no wash, ring, edge or underline');
  assert.match(css, /min-height:\s*44px/, 'a row is 44 px, the Show menu\'s approved row');
  assert.match(css, /transition:[^;]*font-weight/, 'the weight eases');
});

test('a choice between words is told by weight only, and holds its chosen width from the first frame', () => {
  const css = read('src/ui/surface/choice.css');
  const chosen = rulesFor(css, /\[aria-pressed="true"\]/).filter((b) => !/Highlight/.test(b));
  assert.ok(chosen.length >= 1);
  for (const b of chosen) assert.doesNotMatch(b, /background|box-shadow|border|text-decoration/, 'no fill, ring or underline');
  assert.match(css, /content:\s*attr\(data-w\)[^}]*font-weight:\s*600/, 'a hidden heavy copy holds the width');
  assert.match(css, /min-height:\s*var\(--hit/, 'each word is a full tap target');
});

test('the menus moved onto Row draw no row of their own (lens, Show, Figure, speed, jump)', () => {
  for (const f of ['src/ui/shell/LensMenu.tsx', 'src/ui/shell/ShowMenu.tsx', 'src/ui/shell/PlayBar.tsx', 'src/ui/shell/Menu.tsx', 'src/ui/deck/JumpList.tsx']) {
    const s = read(f);
    assert.match(s, /<Row /, `${f} uses Row`);
    assert.doesNotMatch(s, /className="(sh-row|lens|lens-opt|menu-item)["\s]/, `${f} draws no row of its own`);
  }
  const play = read('src/ui/shell/PlayBar.tsx');
  assert.match(play, /end=\{\{ kind: 'check', on: !lapse && speed === v \}\}/, 'the speed in force is marked (it had no mark before)');
  assert.doesNotMatch(read('src/ui/shell/shell.css'), /^\.sh-row\b/m, 'the old row\'s rules are gone');
});

test('Trials and the TIPS stent picker choose by weight, never by underline or an ink chip', () => {
  assert.match(read('src/ui/trials/TrialsPane.tsx'), /<Choice className="trials-chips"/);
  assert.match(read('src/ui/tests/ir/TipsView.tsx'), /<Choice className="ir-chips"/);
  const css = read('src/ui/humanized.css') + read('src/ui/styles/tests-card.css') + read('src/ui/styles/app-06-plate.css') + read('src/ui/trials/trials.css');
  assert.doesNotMatch(css, /\.(tr-chip|trials-chip|ir-chip)\b/, 'the chip rules are gone');
  assert.doesNotMatch(css, /\.(tr-need|trials-need|ir-stent)[^{]*\{[^}]*(text-decoration|background|box-shadow)/, 'no chosen word is underlined or filled');
});

test('Settings and Help rows are the one Row: a toggle is the one switch, a key hint is the row\'s value', () => {
  const m = read('src/ui/shell/Menu.tsx');
  assert.match(m, /export function MenuToggle[\s\S]*?<Row [^>]*end=\{\{ kind: 'switch', on: checked \}\}/);
  assert.match(m, /export function MenuItem[\s\S]*?<Row /);
  const all = ['app-02-controls', 'app-08-cards', 'app-11-deck-visuals', 'ease-states'].map((f) => read(`src/ui/styles/${f}.css`)).join('\n');
  assert.doesNotMatch(blank(all), /\.(lens-opt|mt-sw|bo-ic)\b/, 'the old Settings row and its own switch are gone from the sheets');
});

test('the main menu marks the deck or patient you are on as every list does: its words by weight and the check, no accent wash', () => {
  assert.ok(read('src/ui/menu/UMenu.tsx').includes('<span className="um-t rw-cur">{text}{sub}</span>{metas}{CHECK}'));
  // (one mark for the row you are on: the shared check. The menu's own accent check beside it drew a second tick on the current patient, 11 Dec review)
  assert.ok(!read('src/ui/menu/UMenu.tsx').includes('um-check'));
  const sheets = ['src/ui/styles/app-07-floating.css', 'src/ui/histories/histories.css'].map((f) => blank(read(f))).join('\n');
  const own = [...sheets.matchAll(/([^{}]+)\{[^{}]*\}/g)].map((m) => m[1]!).filter((s) => s.includes('um-row[aria-current'));
  assert.deepEqual(own, [], 'the row you are on is painted only by surface/row.css');
});
