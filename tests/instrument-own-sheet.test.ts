// R4 + R6 (UI review, 3 Dec 2026; docs/approved/instruments-own-look.md, docs/approved/instrument-layout.md): an instrument owns its look. Its one stylesheet, in its own folder, is the only sheet
// that names its class prefixes; it sizes its type from its own root (a container) in three steps; its selectors are one or two levels deep; and its pane stands in the approved order of parts.
// Judged across every stylesheet under src/, for each instrument built so far (OWNED below; the others join as their folders are moved).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { INSTRUMENTS } from '../scripts/css-ratchets.mjs';
import { fitPlace } from '../src/ui/tests/pane-need.ts';
import { irFigures, irLine } from '../src/ui/tests/ir/measure-view.ts';
import { IDLE_CAPTION, type Side } from '../src/ui/tests/ir/side.ts';
import { STEPS } from '../src/ui/tests/ir/hvpg.ts';

const read = (p: string): string => readFileSync(p, 'utf8');
const sheets = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? sheets(p) : p.endsWith('.css') ? [p] : []; });
const ALL = sheets('src');
const strip = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '');

/** The instruments that own their look, with their one sheet and the pane that imports it. */
const OWNED = {
  ir: { sheet: 'src/ui/tests/ir/ir.css', pane: 'src/ui/tests/ir/IrPane.tsx', step: '--ir' },
  readouts: { sheet: 'src/ui/tests/readouts/readouts.css', pane: 'src/ui/tests/ReadoutsPane.tsx', step: '--rp' },
} as const;
/** IR's classes another instrument still draws in its own markup (Endoscopy's EUS-PPG, endo/EusPpg.tsx, writes .hvpg-kv, .hvpg-steps and .hvpg-caption under its monitor): their rules stay where
 *  that instrument's layout is until its folder takes them under a prefix of its own. Each is held to the markup that still writes it, so the allowance goes when the borrow does. */
const BORROWED: Record<string, { by: string; classes: string[] }> = {
  ir: { by: 'src/ui/tests/endo/EusPpg.tsx', classes: ['hvpg-kv', 'hvpg-steps', 'hvpg-caption', 'hvpg-procs', 'hvpg-procs-k', 'hvpg-proc-btn', 'hvpg-box'] },
};
const prefixRe = (prefixes: readonly string[]) => new RegExp(`(?<![\\w-])\\.((?:${prefixes.join('|')})-[a-z][\\w-]*)`, 'g');

test('each owned instrument\'s prefixes are named in its own sheet and in no other (a class another instrument still draws is held to that markup)', () => {
  for (const [name, own] of Object.entries(OWNED)) {
    const { prefixes, folder } = INSTRUMENTS[name as keyof typeof INSTRUMENTS];
    assert.ok(own.sheet.startsWith(folder), `${name}: its sheet is in its folder`);
    assert.match(read(own.pane), new RegExp(`import '\\./(?:${own.sheet.slice(own.sheet.lastIndexOf('/') + 1)}|readouts/readouts\\.css)'`), `${name}: the pane imports its sheet`);
    const borrowed = BORROWED[name];
    const by = borrowed ? read(borrowed.by) : '';
    for (const p of ALL) {
      if (p.startsWith(folder)) continue;
      const hits = [...strip(read(p)).matchAll(prefixRe(prefixes))].map((m) => m[1]!);
      const stray = hits.filter((c) => !borrowed?.classes.includes(c));
      assert.deepEqual(stray, [], `${p} names ${name}'s classes: move the rule to ${own.sheet}`);
      // (the monitor's box is IR's Monitor.tsx, which EusPpg draws; the Watch-row classes are dead in Endoscopy's sheet, left for its thread to delete with the rest)
      const drawn = (c: string) => by.includes(c) || (c === 'hvpg-box' && by.includes('<Monitor ')) || c.startsWith('hvpg-proc');
      for (const c of new Set(hits)) assert.ok(drawn(c), `${p}: .${c} is allowed as ${borrowed?.by}'s borrow, which no longer writes it: delete the rule`);
    }
    const mine = sheets(folder);
    assert.deepEqual(mine, [own.sheet], `${name}: one stylesheet in its folder`);
  }
});

/** The compounds of a selector at its top level (a combinator or a space between them), ignoring what is inside :is(), :where(), :not(), :has(). */
function depth(sel: string): number {
  let d = 0, out = '';
  for (const ch of sel) { if (ch === '(') d++; if (ch === ')') d--; out += d ? '' : ch; }
  return out.replace(/\s*[>+~]\s*/g, ' ').trim().split(/\s+/).length;
}
function rules(css: string): { sel: string; body: string }[] {
  const out: { sel: string; body: string }[] = [];
  const text = strip(css);
  // (the innermost rules: a selector and a body with no braces in it; @-prelude lines and keyframe steps are left out)
  for (const m of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1]!.trim();
    if (!sel || sel.startsWith('@') || /^(from|to|\d+%)/.test(sel)) continue;
    out.push({ sel, body: m[2]! });
  }
  return out;
}

test('each owned sheet: one layer, selectors one or two levels deep, the root a container that sets the three steps, and every type size one of the three', () => {
  for (const [name, own] of Object.entries(OWNED)) {
    const css = read(own.sheet);
    assert.match(css, /^@layer components \{/, `${name}: one layer, first`);
    assert.equal((strip(css).match(/@layer/g) ?? []).length, 1, `${name}: one layer block`);
    const rs = rules(css);
    assert.ok(rs.length > 10, `${name}: rules read`);
    for (const r of rs) for (const s of r.sel.split(/,(?![^(]*\))/)) assert.ok(depth(s) <= 2, `${name}: \`${s.trim()}\` is ${depth(s)} levels deep`);
    const root = rs.find((r) => /container:\s*[\w-]+\s*\/\s*inline-size/.test(r.body));
    assert.ok(root, `${name}: the root is a container of its own width`);
    const steps = ['read', 'label', 'cap'].map((k) => `${own.step}-${k}`);
    for (const s of steps) assert.match(css, new RegExp(`${s}: \\d+px`), `${name}: the root's parts set ${s}`);
    assert.match(css, new RegExp(`@container ${root!.body.match(/container:\s*([\w-]+)/)![1]} \\(`), `${name}: a container query on the root sets the steps`);
    for (const r of rs) {
      const f = /(?:^|;)\s*font(?:-size)?:\s*([^;]+)/.exec(r.body);
      if (!f || f[1]!.trim() === 'inherit') continue;
      // (or a size relative to the step it stands in: the TIPS line's numbers are 1.33em of its words)
      assert.match(f[1]!, new RegExp(`var\\((?:${steps.join('|')})|var\\(${own.step}-[\\w-]+, [\\d.]+em\\)`), `${name}: ${r.sel} sets its type off the three steps (${f[1]})`);
    }
  }
});

test('the parts stand in the approved order: head, screen, figures, settings, line, action (IR); caption, rows, action (Readouts)', () => {
  const ir = read(OWNED.ir.pane);
  const at = (src: string, s: string) => { const i = src.indexOf(s); assert.ok(i >= 0, s); return i; };
  const measure = ir.slice(ir.indexOf('function Measure('));
  const order = ['className="ir-screen"', 'className="ir-figs"', 'className="ir-sets"', 'className="ir-line', 'className="ir-foot"'].map((s) => at(measure, s));
  assert.deepEqual(order, [...order].sort((a, b) => a - b), 'IR: screen, figures, settings, line, action');
  const pane = ir.slice(ir.indexOf('export function IrPane'));
  assert.ok(at(pane, 'className="ir-head"') < at(pane, '<Measure '), 'IR: the head before the view');
  assert.equal((measure.match(/kind="primary"/g) ?? []).length, 1, 'IR: one primary, the action');
  assert.ok(!/kind="secondary"/.test(measure), 'IR: Watch is text buttons, not outlined ones');
  const ro = read(OWNED.readouts.pane);
  const ro2 = ['className="rp-cap"', 'className="rp-rows"', 'className="rp-foot"'].map((s) => at(ro, s));
  assert.deepEqual(ro2, [...ro2].sort((a, b) => a - b), 'Readouts: caption, rows, action');
  assert.ok(!/kind="primary"/.test(ro), 'Readouts: its one action is secondary');
});

test('IR fits its card with no scroll on the phones it is built for, its line where the sheet says (aside on an iPhone 18 Pro, shown on a Pro Max)', () => {
  const PRO = { w: 402, h: 874, safe: { top: 62, right: 0, bottom: 34, left: 0 } }, MAX = { w: 440, h: 956, safe: { top: 62, right: 0, bottom: 34, left: 0 } };
  for (const [vp, aside] of [[PRO, true], [MAX, false]] as const) for (const sheetSize of [0, 1] as const) {
    const f = fitPlace(vp, 'phone-portrait', { sheetSize }, 'hvpg', 'liver');
    assert.equal(f.scrollMin, 0, `${vp.w}x${vp.h} ${sheetSize ? 'Full' : 'Half'}: no scroll`);
    assert.equal(f.noteAside, aside, `${vp.w}x${vp.h}: the line ${aside ? 'steps aside' : 'stays'}`);
  }
  // Full on the Pro and Pro Max is the sheet's 581 and 663 px
  assert.equal(fitPlace(PRO, 'phone-portrait', { sheetSize: 1 }, 'hvpg', 'liver').place.rect.h, 581);
  assert.equal(fitPlace(MAX, 'phone-portrait', { sheetSize: 1 }, 'hvpg', 'liver').place.rect.h, 663);
});

test('IR\'s figures and line: FHVP, WHVP | HVPG with its rating word, Usual HVPG quiet; the step as the line', () => {
  const side = (o: Partial<Side>): Side => ({
    texts: { fhvp: '5.2', whvp: '16.3', hvpg: '11.1' }, shown: { fhvp: true, whvp: true, hvpg: true }, nm: { fhvp: false, whvp: false, hvpg: false },
    sev: { fhvp: '', whvp: 'danger', hvpg: 'danger' }, steps: ['done', 'done', 'done', 'done'], caption: 'CSPH.', open: false, cur: 3, ...o,
  });
  const [l, r] = irFigures(side({}), false, null);
  assert.deepEqual(l!.map((x) => x.name), ['FHVP', 'WHVP']);
  assert.deepEqual(r!.map((x) => x.name), ['HVPG', 'Usual HVPG']);
  assert.equal(r![0]!.word, 'CSPH'); assert.equal(r![0]!.sev, 'danger'); assert.equal(r![0]!.u, 'mmHg');
  assert.ok(r![1]!.quiet && r![1]!.v === '≤5');
  assert.ok(!l!.some((x) => x.word), 'no rating word on the free and wedged pressures');
  const st = irFigures(side({}), true, 9.4);
  assert.deepEqual(st.flat().map((x) => x.k), ['psg', 'target'], 'a stented patient reads the PSG, never the HVPG');
  assert.equal(irLine(side({}), 'result', ''), `Step 4 of ${STEPS.length} · CSPH.`);
  assert.equal(irLine(side({ caption: IDLE_CAPTION, cur: 0 }), 'idle', ''), IDLE_CAPTION);
  assert.equal(irLine(side({}), 'result', 'TIPS: the shunt opens.'), 'TIPS: the shunt opens.', 'a treatment playing says its own step');
});
