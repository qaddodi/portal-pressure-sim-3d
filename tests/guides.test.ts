// The two tester start guides (batch B15): the PDFs with only the 3D build's words changed (tests/fixtures/guides-edits.json says which words). Node only: the PDF text is
// checked from the bytes (the script writes its streams uncompressed), so no PDF tool is needed to run this.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

const FILES = ['beta-start-guide.pdf', 'beta-start-guide-iphone.pdf'];
const bytes = (f: string) => readFileSync(new URL(`../public/guides/${f}`, import.meta.url));
/** The file as text with every stream that inflates inflated in place (the page streams are Flate or plain; the pictures stay noise). */
const read = (f: string) => {
  const raw = bytes(f), out: string[] = [];
  let at = 0;
  for (;;) {
    const s = raw.indexOf('stream', at, 'latin1');
    if (s < 0) break;
    out.push(raw.subarray(at, s).toString('latin1'));
    const start = raw[s + 6] === 13 ? s + 8 : s + 7, end = raw.indexOf('endstream', start, 'latin1');
    if (end < 0) { at = s + 6; continue; }
    const body = raw.subarray(start, end);
    let text: string;
    try { text = inflateSync(body).toString('latin1'); } catch { text = body.toString('latin1'); }
    out.push(text.length < 200_000 ? text : '');
    at = end + 9;
  }
  out.push(raw.subarray(at).toString('latin1'));
  return out.join('\n');
};
/** The words of the page streams: every (string) the PDF shows, run together with single spaces (a wrapped line ends a string; a bold word is its own). */
const words = (f: string) => [...read(f).matchAll(/\(((?:\\.|[^\\)])*)\) Tj/g)].map((m) => m[1]!.replace(/\\([()\\])/g, '$1')).join(' ').replace(/\s+/g, ' ');
/** The guide's words say something: a check on the PDF's text, not on source. */
const says = (w: string, re: RegExp, why: string): void => assert.ok(re.test(w), why);
const edits = JSON.parse(readFileSync(new URL('./fixtures/guides-edits.json', import.meta.url), 'utf8'));

test('both guides are there under the stable names the testers get as links, as PDFs of a size a phone opens', () => {
  for (const f of FILES) {
    const b = read(f);
    assert.ok(b.startsWith('%PDF-'), f); assert.ok(b.includes('%%EOF'), f);
    assert.ok(statSync(new URL(`../public/guides/${f}`, import.meta.url)).size < 4 * 1024 * 1024, `${f} is over 4 MB`);
  }
  assert.equal(FILES.length, Object.keys(edits.files).length);
});

test('they send the tester to the 3D preview, never another one, and carry no email address', () => {
  for (const f of FILES) {
    const b = read(f);
    assert.ok(b.includes(edits.url.to), `${f} does not name the 3D preview`);
    assert.ok(!b.includes(edits.url.from), `${f} still names the old preview`);
    assert.ok(!/[\w.+-]+@[\w-]+\.(com|org|net|edu)/.test(b), `${f} carries an email address`);
  }
});

test('the words that are not true of the 3D app are gone (a loading screen, a feedback card after ten minutes) and what Copy feedback report does now is said', () => {
  for (const f of FILES) {
    const w = words(f);
    assert.ok(!/loading screen/.test(w), `${f} still mentions a loading screen`);
    assert.ok(!/asks once/.test(w), `${f} still mentions the timed feedback card`);
    says(w, /what the app's own checks found/, `${f} does not say what Copy feedback report carries`);
    assert.ok(!/starts an email|Send feedback|draft/i.test(w), `${f} still describes a mail draft`);
    says(w, /the app sends\s+nothing/, `${f} does not say the app sends nothing`);
    says(w, /3D build/, f);
    says(w, /Light, Soft, Dark, Navy, Black or System/, `${f}: the Settings row list changed`);
  }
});

test('the edits table is whole: every paragraph says where it is and what it may be found by, and the new link is the one in the table', () => {
  assert.equal(edits.url.to, 'https://qaddodi.github.io/portal-pressure-sim-3d/preview/');
  for (const [name, f] of Object.entries<any>(edits.files)) {
    assert.ok(f.title && f.subtitle?.from && f.subtitle?.to, name);
    for (const p of f.paragraphs) { assert.ok(Number.isInteger(p.page) && p.find && p.width > 100 && p.size > 6 && p.leading > p.size && Array.isArray(p.runs), `${name} page ${p.page}`); }
  }
});

test('the words name what the 3D app shows now (R8, 25 Nov): the vessel card rows, the Tests tabs, the Figure presets; not the old labels', async () => {
  const { TABS, shortName } = await import('../src/ui/tests/panes.ts');
  for (const f of FILES) {
    const w = words(f);
    for (const gone of [/Narrow and Clot/, /Add shunt/, /Inject dye/, /Auto detail/, /Pressure, HVPG/]) assert.ok(!gone.test(w), `${f} still says ${gone}`);
    says(w, /Stenosis and Thrombus/, f);
    // (27 Nov, 1614611b: the wide card's names; since 1 Dec the iPhone guide uses the same names, so both guides name the tabs alike)
    // one set of names in both guides, the app's own tab labels, read from the app (panes.ts TABS and SHORT): a new tab fails here until the guides name it (audit 10 Dec: Kidney was missing)
    const names = TABS.map((p) => shortName(p));
    const list = `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
    assert.ok(w.replace(/\s+/g, ' ').includes(list), `${f} does not list the Tests tabs as the app has them: ${list}`);
    says(w, /Figure:? ?\(?Basic, Balanced or Rich/, f);
  }
});

test('the pictures are the 3D app\'s ten shots, laid in as JPEGs, each with the build\'s own PREVIEW tab (docs/guides.md): ten per guide, and every paragraph has the words to find it by again', () => {
  for (const f of FILES) assert.equal(bytes(f).toString('latin1').split('/DCTDecode').length - 1, 10, `${f}: ten shots expected`);
  for (const [name, f] of Object.entries<any>(edits.files)) for (const p of f.paragraphs) assert.ok(p.find3d, `${name} page ${p.page}: no find3d`);
  assert.equal(Object.keys(edits.pictures).length, 10);
});

// Root cause (2 Dec 2026, Mohammad's iPhone capture): the iPhone guide still said the bottom bar was "Treat, Tests, Search, Layers, Settings" a week after the app's bar read "Figure": a guide's words were checked
// against other guide words and never against the app. The rule, for every guide and every control it names: each is a label the app really shows, read from the app's own tables.
test('every control a guide names in bold is a label the app shows (the bar, the menu tabs, the Tests tabs, Settings, the vessel card), and the bar is listed as it stands', async () => {
  const { UI } = await import('../src/ui/strings.generated.ts');
  const { barControls } = await import('../src/ui/shell/features.ts');
  const tabs = barControls('thumb', 'phone').map((c) => c.word);
  const { shortName, BUILT_PANES } = await import('../src/ui/tests/panes.ts');
  const { SECTIONS } = await import('../src/ui/settings/rows.ts');
  const { cardFor } = await import('../src/ui/action/cards.ts');
  const { controlLabels } = await import('./helpers/control-labels.ts');   // (3 Dec 2026: the one table of labels the tutorial is checked against too)
  const { BUILD_PILL_ROW } = await import('../src/ui/settings/depth-rows.ts');   // (Settings > Diagnostics > Preview pill, the switch the guides name since 4 Dec)
  const labels = new Set<string>([
    ...controlLabels().all,
    ...tabs, ...UI.menus.mainMenu.tabs.map((t: { label: string }) => t.label), 'Histories', ...BUILT_PANES.map((p) => shortName(p)),
    ...SECTIONS.flatMap((s) => [...(s.title ? [s.title] : []), ...s.rows.map((r) => r.row.label)]),
    BUILD_PILL_ROW.label,
    ...(cardFor({ type: 'edge', id: 'PV_TRUNK' })?.verbs ?? []).map((v) => ('label' in v && typeof v.label === 'string' ? v.label : '')),
  ]);
  // (words a guide sets in bold that are not controls: a heading, the build tab, a picture of an icon, or the iPhone's own Share sheet)
  const NOT_CONTROLS = new Set(['gear', 'PREVIEW', 'Add to Home Screen', 'Main menu', 'Shunt', 'iPhone or iPad:', 'On iPhone', 'Send']);
  const heading = (s: string) => /^\d$/.test(s) || s.startsWith('http');
  const bar = tabs.join(', ');
  for (const f of FILES) {
    const raw = read(f);
    // (inline bold: the font is set in the same text block as the word; a heading's font is set in a block of its own, ending in ET)
    const bold = [...raw.matchAll(/\/F2 [\d.]+ Tf([^()]*)\(((?:\\.|[^\\)])*)\) Tj/g)].filter((m) => !/\bET\b/.test(m[1]!)).map((m) => m[2]!.replace(/\\([()\\])/g, '$1'));
    assert.ok(bold.length > 8, `${f}: the bold words are read`);
    for (const b of bold) if (!heading(b) && !NOT_CONTROLS.has(b)) assert.ok(labels.has(b), `${f}: names "${b}", which the app does not show`);
    const w = words(f), listed = /\(Treat, Tests, Search, ([\w ]+), Settings\)/.exec(w);
    if (listed) assert.equal(`Treat, Tests, Search, ${listed[1]}, Settings`, bar, `${f}: the bar along the bottom is "${bar}" in the app`);
    assert.ok(!/Layers/.test(w), `${f}: "Layers" is the figure's old name; the app says Show`);
    assert.ok(!/\bFigure,|Figure and Settings|Figure\s+Settings/.test(w), `${f}: the bar's Figure tab is Show now (owner, 2 Dec: "Show everywhere")`);
  }
});

// Leftover (4 Dec 2026 bug hunt L-2): the guides told testers an orange PREVIEW tab shows the build and to screenshot it, a week after the tab went off by default
// (Mohammad, 1 Dec: settings.ts showBuildPill false). The rule: wherever a guide speaks of the tab, it says how to turn it on, with the switch's own words, as long as the tab starts off.
test('wherever a guide names the orange build tab, it says where the switch is while the tab starts off', async () => {
  const { DEFAULTS } = await import('../src/state/settings.ts');
  const { BUILD_PILL_ROW } = await import('../src/ui/settings/depth-rows.ts');
  if (DEFAULTS.showBuildPill) return;
  const path = `Settings > Diagnostics > ${BUILD_PILL_ROW.label}`;
  for (const f of FILES) {
    const w = words(f);
    const tab = [...w.matchAll(/orange (PREVIEW )?tab/g)].length;
    assert.ok(tab > 0, `${f}: the guide no longer speaks of the build tab; check this rule still reads it`);
    assert.ok(!/orange PREVIEW tab at the top shows which build/.test(w), `${f}: says the tab shows the build without saying how to turn it on`);
    assert.ok(w.split(path).length - 1 >= 2, `${f}: names the build tab but not "${path}" in step 1 and in the bug report`);
    assert.match(w, /Preview pill (on|to see the build)/, `${f}`);
  }
});
