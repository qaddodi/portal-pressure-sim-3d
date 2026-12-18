// A talk's summary table prints in the notes (owner, 14 Dec 2026: "Print the tables"): the card's own cells (talk/table-model.ts), across both columns, numbered "Table N", with its legend;
// a table whose numbers are not all known prints nothing, and a table of trials keeps its own form (notes-trials.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin, builtinDecks, lazyDecks } from '../src/decks/registry.ts';
import { TYPE } from '../src/ui/deck/notes-type.ts';
import { LABS_PT } from '../src/ui/deck/notes-labs.ts';
import { ARROW_GAP_MM, ARROW_PATH, ARROW_PT, ARROW_RATIO, COLUMN_MM, LABEL_MAX_MM, MEASURE_MM, PT, legendHTML, marksAsText, summaryTableHTML, summaryTableCSS, tableCols, textMm } from '../src/ui/deck/notes-table.ts';
import { readFileSync } from 'node:fs';
import { handoutHTML } from '../src/ui/deck/handout.ts';
import { TABLE_SLOT } from '../src/ui/deck/notes-labs.ts';
import type { Fp } from '../src/ui/talk/table-model.ts';
import type { Fp as StateFp } from '../src/ui/talk/slide-states.ts';

const healthy: Fp & StateFp = { pv: 9.5, whvp: 8.3, fhvp: 6, ivc: 4, ra: 3.5, hvpg: 2.3, ppg: 4.1, asc: 0, saag: 0, tp: 0 };
const sick = (pv: number, hvpg: number): Fp & StateFp => ({ ...healthy, pv, whvp: 6 + hvpg, hvpg, ppg: pv - 4, asc: 2, saag: 1.5, tp: 1.2 });

test('the Sites summary prints as a table across both columns: every patient, the reference row\'s numbers, an arrow and its number on the others, the legend under it', async () => {
  const d = (await loadBuiltin('sites'))!;
  const s = d.slides.find((x) => x.table?.of.length)!;
  const fps: Record<string, Fp> = { pvt: sick(21, 2), presin: sick(23, 3.2), sin: sick(25, 16.6), postsin: sick(18, 11), post: sick(24, 2), cardiac: sick(21, 0.9) };
  const html = summaryTableHTML(d, [s], (id) => fps[id] ?? null, 1, () => healthy);
  assert.match(html, /^<figure class="pic wide tbl" style="--tw:[\d.]+mm"><table class="labs tsum"/, 'a wide figure: the page lays it across both columns');
  for (const t of ['Healthy', 'Portal vein thrombosis', 'Schistosomiasis', 'Cirrhosis', 'Sinusoidal obstruction syndrome', 'Budd–Chiari syndrome', 'Right heart failure']) assert.ok(html.replace(/\u00a0/g, ' ').includes(t), t);
  assert.match(html, /<tr class="ref">/, 'the reference row is marked');
  assert.match(html, /<span class="ta"><svg class="ar up"/, 'the other rows carry arrows');
  // (owner, 14 Dec 9:54 AM ET: "arrows only in tables no numbers"): a patient's cell is its arrow alone; the numbers are the reference row's and the normal ranges'
  const cells = [...html.matchAll(/<tr>(?:(?!<\/tr>)[\s\S])*<\/tr>/g)].map((m) => m[0]).filter((r) => !r.includes('th-site') || true).flatMap((r) => [...r.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]!));
  assert.ok(cells.length > 0, 'the patients\' rows have cells');
  for (const c of cells) assert.doesNotMatch(c.replace(/<span class="ls">[^<]*<\/span>/, '').replace(/<svg[\s\S]*?<\/svg>/g, ''), /\d/, `a patient's cell prints no number: ${c}`);
  assert.match(html, /<tr class="ref">[\s\S]*?<span class="n">\d/, 'the reference row carries its numbers');
  assert.match(html, /<b class="tk-no">Table 1<\/b><span class="fk-name"> [\s\S]*[a-z][\s\S]*\.<\/span>/, 'numbered, with the legend as its caption');
  assert.doesNotMatch(html, /fk-no/, 'never in the figures\' sequence (notes-pages.ts renumber makes every fk-no a Fig.)');
  assert.equal(summaryTableHTML(d, [s], (id) => (id === 'sin' ? null : fps[id] ?? null), 1, () => healthy), '', 'a number not known: no table, never a stand-in');
});

test('every talk\'s notes print each summary table that has its numbers, once, numbered in order; a talk with none prints no table', async () => {
  const ids = [...new Set([...builtinDecks().map((x) => x.id), ...lazyDecks().map((x) => x.id)])];
  let withTable = 0, kinds = 0;
  for (const id of ids) {
    const d = (await loadBuiltin(id))!;
    // (every slide's numbers known: a stand-in patient for each, so each table that is not a table of trials prints)
    const fps = d.slides.map(() => sick(20, 12));
    const html = handoutHTML(d, fps);
    const nos = [...html.matchAll(/<b class="tk-no">Table (\d+)<\/b>/g)].map((m) => Number(m[1]));
    assert.deepEqual(nos, nos.map((_, k) => k + 1), `${id}: one sequence`);
    // (every table of every kind is numbered and captioned, journal style: summary tables, the trials table and the lab tables are one sequence, in the order they print, design lead 15 Dec 2026)
    const tables = (html.match(/<table\b/g) ?? []).length;
    assert.equal(nos.length, tables, `${id}: ${tables} tables, ${nos.length} numbered`);
    kinds += (html.match(/<table class="labs trials"/g) ?? []).length * 1000 + (html.match(/<table class="labs">/g) ?? []).length;
    assert.ok(!html.includes(TABLE_SLOT), `${id}: no number slot is left in the markup`);
    // (whether a table prints is read with a stand-in for its own patients too, so the count never hangs on whether this machine holds the baked files (public/baked): with none,
    // a table of a patient no slide shows printed nothing, and the count fell to 19 on a thread with no bake, 14 Dec)
    const s = d.slides.find((x) => x.table?.of.length);
    if (s && summaryTableHTML(d, [s], () => sick(20, 12), 1, () => healthy)) withTable++;
  }
  assert.ok(withTable >= 20, `most talks end on a table (${withTable})`);
  assert.ok(kinds >= 1000 && kinds % 1000 >= 1, `a trials table and a lab table are in the sequence (${kinds})`);
});

test('each unit stands under its own column heading, set like it, a unit shared by neighbours repeated under each (review item 33, 14 Dec)', async () => {
  const d = (await loadBuiltin('sites'))!;
  const s = d.slides.find((x) => x.table?.of.length)!;
  const html = summaryTableHTML(d, [s], () => sick(20, 12), 1, () => healthy);
  const rows = [...html.matchAll(/<tr( class="[^"]*")?>([\s\S]*?)<\/tr>/g)];
  const heads = rows[0]![2]!, units = rows.find((r) => r[1] === ' class="tu"')?.[2] ?? '';
  assert.ok(units, 'a unit row');
  const cells = (t: string) => [...t.matchAll(/<th([^>]*)>/g)].map((m) => m[1]!);
  assert.equal(cells(units).length, cells(heads).length, 'one unit cell under each heading');
  assert.doesNotMatch(units, /colspan/, 'never one unit across columns');
  cells(units).slice(1).forEach((a, i) => assert.match(a, /class="tr"/, `the unit of column ${i + 1} is aligned as its heading is`));
});

test('no rule of the notes\' stylesheet reaches into the summary table unless it is the table\'s own: a class it shares with another part of the page restyles it', async () => {
  // (the table was first classed "labs sum", and the cover's summary rule (.sum: a 150 mm measure, the lede's font) set it a fifth short of the page's measure: Sites 10, 14 Dec)
  const d = (await loadBuiltin('sites'))!;
  const html = handoutHTML(d, d.slides.map(() => sick(20, 12)));
  // (the table built with a stand-in for its own healthy row, so it prints on a machine with no baked files)
  const s = d.slides.find((x) => x.table?.of.length)!;
  const tbl = /<table class="labs tsum"[^>]*>[\s\S]*?<\/table>/.exec(summaryTableHTML(d, [s], () => sick(20, 12), 1, () => healthy))?.[0] ?? '';
  assert.ok(tbl, 'Sites prints its table');
  // (the number class is shared on purpose: tabular figures wherever a number stands)
  const shared = new Set(['labs', 'n']);
  const cls = new Set([...tbl.matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1]!.split(/\s+/)).filter((c) => !shared.has(c)));
  const css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  const sels = [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap((m) => m[1]!.split(',').map((x) => x.trim()));
  for (const c of cls) {
    const hit = new RegExp(`\\.${c}(?![\\w-])`);
    const stray = sels.filter((s) => hit.test(s) && !/\.(?:tsum|labs)(?![\w-])|figure\.tbl/.test(s));
    assert.deepEqual(stray, [], `.${c} is styled outside the table`);
  }
});

test('the table opens on the normal ranges, one row, each a sourced fact (owner, 14 Dec: "normal ranges ... first line", "Ranges", "one row"; his pick: dash WHVP/FHVP)', async () => {
  const { normalCell } = await import('../src/ui/deck/notes-table.ts');
  const { FACTS } = await import('../src/clinical/facts.ts');
  assert.deepEqual(['pv', 'whvp', 'fhvp', 'ra', 'hvpg', 'ppg'].map(normalCell), ['5–10', '', '', '0–8', '1–5', '≤5']);
  for (const k of ['pv.normal', 'ra.normal'] as const) assert.ok(FACTS[k].source.doc && FACTS[k].source.ref, `${k}: sourced`);
  const d = (await loadBuiltin('sites'))!;
  const s = d.slides.find((x) => x.table?.of.length)!;
  const html = summaryTableHTML(d, [s], () => sick(20, 12), 1, () => healthy);
  const rows = [...html.matchAll(/<tr( class="[^"]*")?>/g)].map((m) => m[1] ?? '');
  const firstBody = html.split('<tbody>')[1]!;
  assert.match(firstBody, /^<tr class="nr"><th scope="row">Normal range<\/th>/, 'the first row of the body');
  const nr = /<tr class="nr">([\s\S]*?)<\/tr>/.exec(html)![1]!;
  assert.equal((nr.match(/<td/g) ?? []).length, (/<tr class="ref">([\s\S]*?)<\/tr>/.exec(html)![1]!.match(/<td/g) ?? []).length, 'as many cells as a patient\'s row');
  assert.ok(nr.includes('–</td>'), 'a column with no range prints a dash');
  assert.equal(rows.filter((r) => r.includes('nr')).length, 1, 'one row');
});

test('a table of trials goes across both columns as a summary table does, never among what is on screen in one column (landmark-trials p9, design lead A10)', async () => {
  const ids = [...new Set([...builtinDecks().map((x) => x.id), ...lazyDecks().map((x) => x.id)])];
  let seen = 0;
  for (const id of ids) {
    const d = (await loadBuiltin(id))!;
    const html = handoutHTML(d, d.slides.map(() => sick(20, 12)));
    const screens = [...html.matchAll(/<div class="screen">([\s\S]*?)<\/div>\s*(?=<|$)/g)].map((m) => m[1]!);
    assert.ok(!screens.some((s) => s.includes('labs trials')), `${id}: a table of trials set among what is on screen`);
    const n = (html.match(/<table class="labs trials">/g) ?? []).length;
    assert.equal((html.match(/<figure class="pic wide tbl trials-tbl"><table class="labs trials">/g) ?? []).length, n, `${id}: each table of trials is a wide figure`);
    seen += n;
  }
  assert.ok(seen >= 1, `some talk prints a table of trials (${seen})`);
});

// (the widths a reader's PDF sets the table's words at: the sans's own advances (public/fonts/pdf, the fonts the PDF embeds), a symbol from the symbols face)
type Face = { upem: number; cmap: Record<string, number>; adv: number[] };
const face = (w: number): Face => JSON.parse(readFileSync(`public/fonts/pdf/inter-${w}-14.json`, 'utf8')) as Face;
const SYM = JSON.parse(readFileSync('public/fonts/pdf/symbols-400-14.json', 'utf8')) as Face;
// (a run of marks: each arrow a shape PT.arrow tall and ARROW_RATIO as wide, a gap between a double's two; a dot the face's bullet at 1.7 times the words)
const markWidth = (r: string): number => (/^[↑↓]+$/.test(r) ? r.length * PT.arrow * ARROW_RATIO * (25.4 / 72) + (r.length - 1) * ARROW_GAP_MM : [...r].reduce((a, c) => a + realMm(c, PT.cell * 1.7, 600), 0));
const realMm = (t: string, pt: number, w: number, track = 0, caps = false): number => {
  const f = face(w);
  let em = 0;
  for (const c of caps ? t.toUpperCase() : t) {
    const k = String(c.codePointAt(0)), g = f.cmap[k] != null ? f : SYM;
    em += (g.cmap[k] != null ? g.adv[g.cmap[k]!]! / g.upem : 0.6) + track;
  }
  return em * pt * (25.4 / 72);
};

test('a summary table is as wide as its content needs: its columns hold their widest row, none more than 40% empty there, flush left; one that fits a column is set in it (A10 ruling)', async () => {
  const ids = [...new Set([...builtinDecks().map((x) => x.id), ...lazyDecks().map((x) => x.id)])];
  const strip = (t: string): string => marksAsText(t).replace(/<span class="(ls|th-site)">[\s\S]*?<\/span>/g, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
  let n = 0;
  for (const id of ids) {
    const d = (await loadBuiltin(id))!;
    const s = d.slides.find((x) => x.table?.of.length);
    const html = s ? summaryTableHTML(d, [s], () => sick(20, 12), 1, () => healthy) : '';
    if (!html) continue;
    n++;
    // (each column's planned width, mm; the table prints at its measure, each column its share of it)
    const cols = [...html.matchAll(/<col style="width:[\d.]+%" data-mm="([\d.]+)">/g)].map((m) => Number(m[1]));
    const total = Number(/<table class="labs tsum" style="width:100%" data-mm="([\d.]+)">/.exec(html)![1]);
    assert.ok(Math.abs(cols.reduce((a, x) => a + x, 0) - total) < 0.5 || total >= MEASURE_MM - 0.1, `${id}: the columns add up to the table`);
    assert.ok(total <= MEASURE_MM + 0.05, `${id}: never past the measure`);
    assert.equal(/class="pic( wide)? tbl"/.exec(html)![1] === ' wide', total > COLUMN_MM, `${id}: across both columns only when it does not fit one (${total.toFixed(1)} mm)`);
    // (each column's widest row, as the PDF's fonts set it: the heads in spaced capitals, the reference row's numbers bold, a row's name in the medium weight)
    const rows = [...html.matchAll(/<tr( class="[^"]*")?>([\s\S]*?)<\/tr>/g)];
    const widest = cols.map(() => 0), narrow = cols.map(() => 0);
    for (const [, cls, body] of rows) {
      const cells = [...body!.matchAll(/<(th|td)([^>]*)>([\s\S]*?)<\/\1>/g)];
      let j = 0;
      for (const [, tag, attrs, inner] of cells) {
        const span = Number(/colspan="(\d)"/.exec(attrs!)?.[1] ?? 1), t = strip(inner!);
        const head = /<thead>[\s\S]*$/.test(html.slice(0, html.indexOf(body!))) && !html.slice(0, html.indexOf(body!)).includes('<tbody>');
        // (the sizes are the table's own, PT: its words, its heads, the reference row's numbers and the arrows and dots)
        const arrows = /^[↑↓•○\s]+$/.test(t);
        // (a cell of a number and its arrow: the number at the words' size, the arrow at its own)
        const runs = tag === 'th' || arrows ? [t] : t.split(/([↑↓•○]+)/).filter(Boolean);
        const w = head ? realMm(t, PT.head, cls === ' class="tu"' ? 400 : 600, cls === ' class="tu"' ? 0 : 0.12, cls !== ' class="tu"')
          : runs.reduce((a, r) => a + (/^[↑↓•○]+$/.test(r) ? markWidth(r) : realMm(r, cls === ' class="ref"' && tag === 'td' ? PT.ref : PT.cell, tag === 'th' ? 500 : cls === ' class="ref"' ? 600 : 400)), 0);
        // (a site's name over its rows, in small spaced capitals, stands in the row names' column too)
        const site = /<span class="th-site">([\s\S]*?)<\/span>/.exec(inner!)?.[1];
        // (a head wraps between its words: the column must hold its longest word, and is judged empty against the whole head)
        const wn = head && cls !== ' class="tu"' ? Math.max(...t.split(/\s+/).map((x) => realMm(x, PT.head, 600, 0.12, true))) : w;
        if (span === 1) { widest[j] = Math.max(widest[j]!, w, site ? realMm(strip(site), PT.site, 600, 0.12, true) : 0); narrow[j] = Math.max(narrow[j]!, wn, site ? realMm(strip(site), PT.site, 600, 0.12, true) : 0); }
        j += span;
      }
    }
    cols.forEach((c, j) => {
      const room = c - (j === 0 ? 3 : 2.4);
      // (the row names may wrap at their widest, LABEL_MAX_MM: their room is then full, never empty)
      if (j > 0 || widest[0]! <= room) assert.ok(narrow[j]! <= room + 0.3, `${id}: column ${j} holds ${narrow[j]!.toFixed(1)} mm in ${room.toFixed(1)} mm`);
      if (j === 0) assert.ok(room >= Math.min(widest[0]!, LABEL_MAX_MM) - 0.3, `${id}: the row names keep their room (${room.toFixed(1)} mm for a name ${widest[0]!.toFixed(1)} mm wide)`);
      assert.ok(Math.min(widest[j]!, room) / room >= 1 - 0.4, `${id}: column ${j} is ${Math.round(100 * (1 - widest[j]! / room))}% empty at its widest row`);
    });
  }
  assert.ok(n >= 20, `the talks' tables are read (${n})`);
});

test('a summary table is set large: its words at the body size, its arrows and dots much larger and heavy, on both sheets (owner, 16 Dec: "MUCH BIGGER font and bigger bolder arrows in these tables")', async () => {
  // (the sizes are one object, PT; the stylesheet and the planned column widths read it, and the iPhone sheet's tables are the same markup under the same stylesheet)
  // (every type size a table sets is a step of the notes' scale, never its own: the sizes thread removed 7.4 pt)
  const steps = new Set(Object.values(TYPE).map(parseFloat));
  for (const [of, t] of [['PT', PT], ['LABS_PT', LABS_PT]] as const) for (const [k, v] of Object.entries(t)) if (k !== 'arrow') assert.ok(steps.has(v), `${of}.${k} ${v} pt is a step of the type scale`);
  assert.ok(PT.cell >= 10, `the words are 10 pt or more (${PT.cell})`);
  assert.ok(PT.head >= 7.2 && PT.site >= 6.6 && PT.note >= 7.2, 'the heads, the sites over their rows and the notes under a name are over 7 pt, never the 6 pt they were');
  assert.ok(PT.arrow >= 1.4 * PT.cell, `a mark is at least 1.4 times the words (${PT.arrow} pt)`);
  const css = summaryTableCSS('.S');
  assert.match(css, new RegExp(`\\.labs\\.tsum \\{[^}]*font-size: ${PT.cell}pt`), 'the table is set at PT.cell');
  // (the arrows are shapes of the table's own size, PT.arrow tall, filled in the cell's colour, a thick shaft under a solid head)
  assert.match(css, new RegExp(`figure\\.tbl \\.ar \\{[^}]*height: ${PT.arrow}pt; width: ${(PT.arrow * ARROW_RATIO).toFixed(2)}pt; fill: currentColor;`), 'each arrow is PT.arrow tall');
  // (the shaft is the run between the two inner x coordinates, the head the run between the two outer x coordinates)
  const heft = (d: string): number => {
    const xs = [...d.matchAll(/[MLH]([\d.]+)/g)].map((m) => Number(m[1]));
    const minX = Math.min(...xs), maxX = Math.max(...xs), mid = (minX + maxX) / 2;
    const inner = xs.filter((x) => Math.abs(x - mid) > 0.5 && x > minX + 0.5 && x < maxX - 0.5);
    return (Math.max(...inner) - Math.min(...inner)) / (maxX - minX);
  };
  for (const d of [ARROW_PATH.up, ARROW_PATH.down]) assert.ok(heft(d) >= 0.2 && heft(d) <= 0.3, `the shaft is a quarter of the head's width, neither a hairline nor fat (${heft(d).toFixed(2)})`);
  assert.match(css, /\.labs\.tsum thead th \{ font-size: [\d.]+pt; \}/);
  const sizes = [...css.matchAll(/font-size: ([\d.]+)pt/g)].map((m) => Number(m[1]));
  assert.ok(sizes.length >= 5 && Math.min(...sizes) >= 6.6, `no rule of the table sets type under 6.6 pt (${sizes.join(' ')})`);
  // (the arrows and dots are the table's marks in every talk: a table that prints at all prints them in `.ta`, which this size governs)
  const d = (await loadBuiltin('sites'))!;
  const s = d.slides.find((x) => x.table?.of.length)!;
  const html = summaryTableHTML(d, [s], () => sick(20, 12), 1, () => healthy);
  assert.match(html, /<span class="ta"><svg class="ar up"/);
  assert.doesNotMatch(html, /font-size/, 'no inline size overrides the table\'s type');
});

// (owner, 17 Dec 2026, on Sites Table 1: "the arrows are not all the same size"): the numbered cells were set at 0.8 of a cell's arrow and the legend's at 1.1 em, so one table showed three sizes.
test('every arrow of a summary table, in a cell, beside its number and in its legend, is one size: ARROW_PT tall and ARROW_RATIO of that wide', () => {
  assert.equal(PT.arrow, ARROW_PT, 'PT.arrow is the one size');
  const css = summaryTableCSS('.S');
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1]!.replace(/\/\*[\s\S]*?\*\//g, '').trim(), body: m[2]! }));
  const sizing = rules.filter((r) => /\.ar\b/.test(r.sel) && /(?<![-\w])(height|width|font-size|transform|scale|zoom)\s*:/.test(r.body));
  assert.ok(sizing.length >= 1, 'the stylesheet sizes the arrows');
  for (const r of sizing) {
    assert.match(r.body, new RegExp(`height: ${ARROW_PT}pt; width: ${(ARROW_PT * ARROW_RATIO).toFixed(2)}pt`), `${r.sel} sets the one size, not its own`);
    assert.doesNotMatch(r.body, /(?<![-\w])(font-size|transform|scale|zoom)\s*:/, `${r.sel} does not scale the arrow`);
  }
  // (the legend's arrows and a numbered cell's arrow take the same rule as an arrow alone: none of them has a size rule of its own)
  assert.doesNotMatch(css, /\.ar-s\s*\{[^}]*\b(height|width)\b/, 'the legend arrow has no size of its own');
  assert.doesNotMatch(css, /\.n \+ \.ta \.ar/, 'a numbered cell\'s arrow has no size of its own');
  // (the legend's "a red" arrow is red, as the cells it keys are; the other two are the caption's ink)
  const legend = legendHTML('↑ above normal, ↓ below; a red ↑ is past the red cut-off');
  assert.equal([...legend.matchAll(/class="ar (?:up|down) ar-s"/g)].length, 2);
  assert.match(legend, /a red <svg class="ar up ar-s ar-red"/);
  assert.match(css, /figure\.tbl \.ar\.ar-red \{ color: var\(--accent\); \}/);
});

// (18 Dec 2026, final notes review item 3, Gastric varices p13: six heads set whole, with the longest in one line, left the row names 23 mm of the 186; the notes under a name wrapped a word a line, the rows
// stood taller than a sheet, the table did not fit across and went into one column at its planned widths, heads and cells overprinting.)
test('a table of many wide heads keeps its row names their room: the heads wrap between words, the columns shrink to their longest word, the table stays across the measure', () => {
  const cell = (kind: 'floor' | 'dir' | 'ref', text: string): never[] => [{ k: 'x', kind, text, arrow: 1, rate: null, eff: null, miss: '', sr: '' }] as never[];
  const row = (title: string, text: string) => ({ title, head: 'Splenic vein', cells: cell('floor', text).concat(cell('floor', text), cell('dir', '1'), cell('dir', '1'), cell('dir', '1'), cell('dir', '1')) });
  const m = {
    rowHead: 'Patient', rows: [row('Splenic vein thrombosis', 'None'), row('EUS coils and cyanoacrylate', 'None')],
    cols: [['gv', 'Fundal varix', 'mm'], ['varix', 'Esophageal varix', 'mm'], ['ppg', 'PPG · PSG', 'mmHg'], ['liver', 'Liver flow', '% of normal'], ['he', 'HE risk', 'index'], ['plt', 'Platelets', 'K/µL']]
      .map(([k, label, unit]) => ({ k: k!, label: label!, unit })),
  };
  const w = tableCols(m, (c) => c.label);
  const widest = Math.max(...m.rows.map((r) => textMm(r.title, PT.cell)));
  assert.ok(w.label >= Math.min(LABEL_MAX_MM, widest) + 2.9, `the row names keep their width (${w.label.toFixed(1)} mm for a name ${widest.toFixed(1)} mm wide)`);
  assert.ok(w.total <= MEASURE_MM + 0.05 && Math.abs(w.label + w.cols.reduce((a, x) => a + x, 0) - w.total) < 0.1, 'the columns add up to the table, never past the measure');
  m.cols.forEach((c, j) => assert.ok(w.cols[j]! >= Math.max(...c.label.split(' ').map((x) => textMm(x, PT.head, 0.12, true))), `${c.label}: the column holds its longest head word`));
  assert.match(summaryTableCSS('.S'), /thead tr:first-child th\.tr \{ white-space: normal;/, 'a head may wrap');
});
