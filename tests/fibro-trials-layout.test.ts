// FibroScan and Trials own their look (R4, docs/approved/instruments-own-look.md) and are built as the one instrument layout (R6, docs/approved/instrument-layout.md); Trials is on the type ladder
// (R5, docs/approved/type.md). The rule is checked for every instrument that has reached it (an INSTRUMENTS entry no sheet outside its folder still names: scripts/css-ratchets.mjs counts it), not for one case:
// its folder holds one stylesheet, no other sheet in src/ names its prefix, the sheet sizes three steps from its own box (a container query on its root), states no px type and no raw space, and no
// selector in it is deeper than two levels; a host names the box only, never its type. Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { INSTRUMENTS, instrumentPrefixOf, typeLadderOf, rawSpaceOf } from '../scripts/css-ratchets.mjs';
import { figuresOf } from '../src/ui/trials/trials-model.ts';

const read = (p: string) => readFileSync(p, 'utf8');
const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]);
const ALL = walk('src');
const SHEETS = ALL.filter((p) => p.endsWith('.css'));
const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '');
const ALLOW: Record<string, Record<string, number>> = Object.fromEntries(SHEETS.map((p) => [p, instrumentPrefixOf(read(p), p) as Record<string, number>]));
type Name = keyof typeof INSTRUMENTS;
/** the instruments whose prefix is named by no sheet outside their folder's allowance: those that own their look */
const DONE = (Object.keys(INSTRUMENTS) as Name[]).filter((n) => !Object.values(ALLOW).some((a) => (a[n] ?? 0) > 0));

/** each rule's selectors (at-rule preludes left out), from a sheet with no comments */
function selectorsOf(css: string): string[] {
  const out: string[] = [];
  for (const m of strip(css).matchAll(/([^{}]+)\{/g)) {
    const pre = m[1]!.trim();
    if (!pre || pre.startsWith('@') || /^(from|to|\d+%)$/.test(pre)) continue;
    out.push(...pre.split(',').map((s) => s.trim()).filter(Boolean));
  }
  return out;
}
/** how many compound selectors a selector chains (`.a > .b .c` is 3); what is inside brackets or parentheses is not a combinator */
const depthOf = (sel: string): number => sel.replace(/\([^()]*\)/g, '()').replace(/\[[^\]]*\]/g, '[]').trim().split(/\s*[>+~]\s*|\s+/).filter(Boolean).length;

test('the instruments that own their look include FibroScan and Trials', () => {
  assert.ok(DONE.includes('fibro' as Name) && DONE.includes('trials' as Name), `done: ${DONE.join(', ')}`);
});

test('an instrument that owns its look has one stylesheet in its folder, imported by its pane, and no other sheet in src/ names its prefix', () => {
  for (const n of DONE) {
    const { folder, prefixes } = INSTRUMENTS[n];
    const own = SHEETS.filter((p) => p.startsWith(folder));
    assert.equal(own.length, 1, `${n}: one sheet in ${folder} (${own.join(', ')})`);
    const base = own[0]!.slice(folder.length);
    // (the pane imports it from its folder, or from beside the folder: Readouts' pane is src/ui/tests/ReadoutsPane.tsx, which imports './readouts/readouts.css')
    const dir = folder.replace(/\/$/, ''), up = dir.slice(dir.lastIndexOf('/') + 1);
    assert.ok(ALL.some((p) => p.endsWith('.tsx') && ((p.startsWith(folder) && read(p).includes(`import './${base}';`)) || (p.startsWith(dir.slice(0, dir.lastIndexOf('/') + 1)) && read(p).includes(`import './${up}/${base}';`)))), `${n}: a pane imports its ${base}`);
    for (const p of SHEETS.filter((x) => !x.startsWith(folder))) assert.equal((instrumentPrefixOf(read(p), p) as Record<string, number>)[n] ?? 0, 0, `${p} names .${prefixes.join('-, .')}-`);
    assert.ok(prefixes.some((x) => new RegExp(`\\.${x}-[a-z]`).test(read(own[0]!))), `${n}: its own sheet names its prefix`);
  }
});

/** the instruments built to this sheet's step names (--<prefix>-reading, -label, -caption) and an unnamed query on the root. The others that own their look were built in parallel to their own
 *  names and are held by their own tests: Doppler (--dop-read, @container dop) tests/doppler-own-look.test.ts, Endoscopy (@container endo) tests/endo-own-look.test.ts, IR and Readouts
 *  (--ir-*, --rp-*) tests/instrument-own-sheet.test.ts. */
const LADDER: Name[] = ['fibro', 'trials'];

test('its sheet sizes three steps (reading, label, caption) from its own box with a container query on its root, never by its host; no px type, no raw space, no selector deeper than two', () => {
  for (const n of LADDER) {
    assert.ok(DONE.includes(n), `${n} owns its look`);
    const { folder, prefixes } = INSTRUMENTS[n];
    const path = SHEETS.find((p) => p.startsWith(folder))!, css = strip(read(path)), p = prefixes[0]!;
    assert.match(css, new RegExp(`\\.${p}-[a-z-]+ \\{[^}]*container-type: inline-size`), `${n}: the root is an inline-size container`);
    for (const step of ['reading', 'label', 'caption']) assert.match(css, new RegExp(`--${p}-${step}: var\\(--t-[a-z]+\\)`), `${n}: the ${step} step is a role of the ladder`);
    assert.match(css, /@container \((max|min)-width: \d+px\) \{/, `${n}: a container query sets the steps`);
    assert.doesNotMatch(css, /@container \w/, `${n}: the query is its own root's (unnamed), never a host's container`);
    assert.doesNotMatch(css, /(#app|\.t-card|\.instrument-workspace|\.dock-pane|\.pz-|\.deck-ui|:root|html)\b/, `${n}: no host in its selectors`);
    assert.deepEqual(typeLadderOf(css), {}, `${n}: type on the ladder`);
    assert.equal(rawSpaceOf(css), 0, `${n}: space on the 4 px scale`);
    for (const s of selectorsOf(css)) assert.ok(depthOf(s) <= 2, `${n}: ${s} is ${depthOf(s)} levels deep`);
  }
  assert.equal(depthOf('.a > .b'), 2); assert.equal(depthOf('.a .b .c'), 3); assert.equal(depthOf('.a[data-x="1 2"] > .b'), 2); assert.equal(depthOf('.a:is(.b .c)'), 1);
});

test('a host names FibroScan\'s box by its hook and sets its box only: never its type or ink', () => {
  let n = 0;
  for (const p of SHEETS.filter((x) => !x.startsWith(INSTRUMENTS.fibro.folder))) {
    for (const m of strip(read(p)).matchAll(/([^{}]*\[data-box="fibroscan"\][^{}]*)\{([^{}]*)\}/g)) {
      n++;
      assert.doesNotMatch(m[2]!, /(^|[;\s])(font|font-size|font-weight|letter-spacing|color|line-height)\s*:/, `${p}: ${m[1]!.trim().slice(0, 80)} sets type or ink`);
    }
  }
  assert.ok(n >= 8, `the hosts' box rules were found (${n})`);
  assert.match(read('src/ui/tests/fibro/FibroPane.tsx'), /className="chart-box fibroscan-box" data-box="fibroscan"/);
});

test('FibroScan\'s parts are the sheet\'s, in order: head (Liver | Spleen), the elastogram, the approved stiffness bar, the line (the bar\'s note, Mohammad 3 Dec 2026)', () => {
  const src = read('src/ui/tests/fibro/FibroPane.tsx');
  const at = (re: RegExp) => { const m = re.exec(src); assert.ok(m, `${re}`); return m.index; };
  const head = at(/<Seg className="inst-seg fibroscan-organ" label="Organ"/), screen = at(/className="chart-box fibroscan-box"/), bar = at(/<StiffBar organ=/);
  const line = at(/<p className="fibroscan-line" \{\.\.\.fadeAttrs\(!noteAside, 'y'\)\}><span className="fade-in">\{stiffNote\(/);
  // (the bar and its line are one part, StiffBar: the bar first, then the line)
  assert.ok(head < screen && screen < bar && at(/<div className="fibroscan-bar">\s*<StiffCard /) < line, 'head, screen, bar, line');
  assert.doesNotMatch(src, /note=\{/, 'the bar draws no note of its own: the words are the line, set once');
  assert.match(read('src/ui/tests/fibro/fibro.css'), /\.fibroscan-line \{[^}]*--fibroscan-line: 13px;[^}]*color: var\(--text-3\)/, 'the line is 13 px in the third ink');
  assert.doesNotMatch(src, /fs-key|ctl-sub|className="kv/, 'nothing else stands in the pane');
});

test('Trials\' parts are the sheet\'s, in order: head (List | Forest), the patient\'s figures, "Closest to this patient" and its trial rows, the folded sections as rows with their counts', () => {
  const src = read('src/ui/trials/TrialsPane.tsx');
  const body = src.slice(src.indexOf('export function TrialsPane()'));
  const at = (re: RegExp) => { const m = re.exec(body); assert.ok(m, `${re}`); return m.index; };
  const order = [/<Seg<'list' \| 'forest'> className="inst-seg"/, /<Figures cols=\{figuresOf\(facts, m\)\} \/>/, /className="trials-cap" role="heading"/, /\{rowsOf\(true\)\}/, /<Row className="trials-fold" name=\{label\} end=\{\{ kind: 'value', text: items\.length, chevron: true \}\}/].map(at);
  assert.deepEqual([...order].sort((a, b) => a - b), order, 'in the sheet\'s order');
  assert.match(src, /<Row className="trials-row" name=\{t\.short \?\? t\.name\} end=\{\{ kind: 'chevron' \}\}/, 'a trial is a ruled Row with a chevron');
  assert.match(src, /key rules met/, 'the closest say how many key rules they meet');
  assert.doesNotMatch(src, /ratesOf|tr-pips|className="tr-/, 'the rates, the pips and the old classes are gone');
  assert.match(read('src/ui/tests/pane-need.ts'), /trials: \{ kind: 'scrolls'/, 'Trials stays a declared scrolling list');
});

test('the patient\'s four facts as figures: HVPG and PPG with their words, then varices and ascites; a stent reads its gradient against the target', () => {
  const m = { varix: { present: true, grade: { label: 'Large' } }, ascites: { grade: 2, volume: 3400 } };
  const [press, body] = figuresOf({ hvpg: 16.4, ppg: 17.8, blocked: false, stented: false, varix: '', ascites: '' }, m);
  // (PPG red from 10 on its own number (Mohammad, 4 Dec 2026, engine PPG_CUTS); its 12 stays the post-TIPS target only (ruling Q11 A, 3 Dec 2026))
  assert.deepEqual(press.map((r) => [r.name, r.value, r.unit, r.sev]), [['HVPG', '16.4', 'mmHg', 'danger'], ['PPG', '17.8', 'mmHg', 'danger']]);
  assert.equal(press[0]!.word, 'CSPH');
  assert.deepEqual(body.map((r) => [r.name, r.value, r.unit]), [['Varices', 'Large', ''], ['Ascites', '3.4', 'L']]);
  const [st] = figuresOf({ hvpg: null, ppg: 9, blocked: false, stented: true, varix: '', ascites: '' }, { varix: { present: false }, ascites: { grade: 0, volume: 0 } });
  assert.deepEqual(st.map((r) => [r.name, r.sev]), [['PSG', 'ok']]);
  const [bl, none] = figuresOf({ hvpg: null, ppg: 12, blocked: true, stented: false, varix: '', ascites: '' }, { varix: { present: false }, ascites: { grade: 0, volume: 0 } });
  assert.equal(bl[0]!.quiet, true); assert.equal(bl[0]!.value, 'Not measurable');
  assert.deepEqual(none.map((r) => r.value), ['None', 'None']);
});

test('Trials: the closest and the also-possible rows carry the fit meter (one bar per key rule, the count the words say); the folded sections are counts; a phone sheet sets the closest on a plate', () => {
  const src = read('src/ui/trials/TrialsPane.tsx'), css = strip(read('src/ui/trials/trials.css'));
  assert.match(src, /metered=\{hero \|\| k === 'also'\}/, 'the meter is on the closest and the also-possible rows');
  assert.match(src, /<Meter pips=\{pips\} \/>/, 'the meter reads the same pips the words count');
  assert.match(css, /\.trials-meter > i::before \{[^}]*opacity: 0;[^}]*transition: opacity/, 'a met bar is an ink layer that fades in, never a colour step');
  assert.match(css, /\.rw\.trials-fold > \.rw-value \{ grid-area: n;/, 'a folded section is a count over its name');
  assert.match(css, /@container \(max-width: 420px\) \{[^@]*\.trials-sec\[data-sec="closest"\] \.rw\.trials-row \{[^}]*background: var\(--surface-2\)/, 'a phone sheet sets each closest trial on a plate');
});
