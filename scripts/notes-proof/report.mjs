// The proof's one report (scripts/notes-proof.mjs): per talk, per device, per page, every fault with its place on the page (mm from the sheet's top left corner), and the counts.
import { writeFileSync } from 'node:fs';

const RULES = {
  near: 'Rule 1: a word within 4 mm of a figure (its ink, as printed, or a name)',
  holes: 'Rule 2: a blank 45 x 13.2 mm or more in the type area (figures and charts painted solid)',
  balance: 'Rule 2, last sheet: the columns left unbalanced beside the talk\'s last block',
  cover: 'Rule 2, opening: a blank inside the cover band (title, summary, outline), the cover\'s own design',
  figs: 'Rule 3: a figure that bleeds its ground or prints black (data-faults)',
  ink: 'Rule 4: a name on a vessel stroke (3 or more strong-ink cells under its letters)',
  clash: 'Rule 4: two names of one figure whose letters run into each other',
  initials: 'Rule 5: an initial beside empty space (or touching its words)',
  clipped: 'Rule 8: a label cut by its own picture\'s edge',
  smallAlgos: 'Rule 14: a flowchart whose words print under 8 pt',
  fonts: 'Rule 7: text set in a face the notes do not carry (the browser drew a fallback)',
  edge: 'Rule 14: a drawing or label in the outer 5 mm of the paper, where a home printer prints nothing',
  margin: 'Rule 6: text (a word, or a figure\'s own label) outside the sheet\'s safe margin',
  heads: 'Rule 13: a head set under the type scale, or ending its last line on one word (title, kicker, label, section line, question, key line)',
  pending: 'A chart that printed its waiting words in place of its picture',
};
const at = (r) => (r ? `(${r.x0}, ${r.y0})` : '');

/** The counts of one device's sheets. */
export function counts(sheets) {
  const c = { sheets: sheets.length, near: 0, holes: 0, balance: 0, cover: 0, figs: 0, margin: 0, edge: 0, heads: 0, ink: 0, clash: 0, initials: 0, pending: 0, plateNames: 0 };
  for (const s of sheets) {
    c.near += s.wordsNear.length; c.ink += s.onInk.filter((x) => !x.error).length; c.figs += s.figFaults.length; c.pending += s.pending.length; c.margin += s.margin?.length ?? 0; c.edge += s.edge?.length ?? 0; c.heads += s.heads?.length ?? 0;
    c.initials += s.initials.filter((x) => x.faults.length).length; c.plateNames += s.onPlate.length; c.clash += s.clash?.length ?? 0;
    for (const h of s.holes ?? []) { if (h.balance) c.balance++; else if (h.cover) c.cover++; else c.holes++; }
  }
  return c;
}

export function writeReport(run, out) {
  const L = [];
  L.push(`# Printed notes proof (${run.started.slice(0, 10)})`, '');
  L.push(`Commit ${run.commit}. Command: \`${run.command}\`.`);
  const raised = run.raised ? ' (raised from the app\'s 45 s for this proof only, with the notes page\'s watch over its frame, in the served code; the files are unchanged)' : '';
  const talks = Object.values(run.talks), reused = talks.filter((t) => t.capture?.reused).length;
  if (reused && reused === talks.length) L.push('Figures reused from saved captures (each talk\'s source below), drawn earlier by the app; this run laid out and judged the pages only.');
  else L.push(`Figures drawn by the app (\`?notes=<id>\`, headless Chromium, SwiftShader, 1280 x 800 frame). One figure's time limit: ${run.figureS} s${raised}.`);
  L.push(`Devices: ${run.devices.join(', ')} (Letter, the one sheet: a Mac at 1280 px).`
    + ` Positions are mm from the sheet's top left corner. Ink: a channel more than ${run.ink}/255 off paper white.`);
  L.push('A figure\'s own caption is not held to rule 1. Names on a plate (tissue to its frame) are listed apart, not counted.'
    + ' Holes on the last sheet that reach the foot are listed as unbalanced columns.', '');
  L.push('Page pictures: `pages/<talk>-<device>-NN.jpg`; a sheet with faults also has `-marked.jpg`'
    + ' (red: words too near; orange: name on a stroke; blue: hole; purple: figure, initial or chart fault; green: a head).', '');
  L.push('| Talk | Device | Sheets | Words near | Holes | Unbalanced end | Cover blanks | Figure faults | Names on strokes | Names overlap | Initials | Heads | Charts waiting | Capture misses |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  const total = { near: 0, holes: 0, balance: 0, cover: 0, figs: 0, ink: 0, clash: 0, initials: 0, heads: 0, pending: 0, misses: 0 };
  for (const t of Object.values(run.talks)) {
    const miss = t.capture?.misses?.length ?? 0;
    total.misses += miss;
    for (const [dev, v] of Object.entries(t.devices ?? {})) {
      if (v.error) { L.push(`| ${t.id} | ${dev} | FAILED: ${v.error.replace(/\|/g, '/')} | | | | | | | | | | | ${miss} |`); continue; }
      const c = counts(v.sheets);
      for (const k of Object.keys(total)) if (k !== 'misses') total[k] += c[k];
      const cells = [c.sheets, c.near, c.holes, c.balance, c.cover, c.figs, c.ink, c.clash, c.initials, c.heads, c.pending, miss];
      L.push(`| ${t.id}${t.custom ? ' (custom)' : ''} | ${dev} | ${cells.join(' | ')} |`);
    }
  }
  const b = (k) => `**${total[k]}**`;
  L.push(`| **All** | | | ${['near', 'holes', 'balance', 'cover', 'figs', 'ink', 'clash', 'initials', 'heads', 'pending', 'misses'].map(b).join(' | ')} |`, '');
  L.push('## Rules', '', ...Object.values(RULES).map((r) => `- ${r}`), '');
  for (const t of Object.values(run.talks)) {
    L.push(`## ${t.id}${t.custom ? ' (a talk of your own)' : ''}`, '');
    const c = t.capture ?? {};
    if (c.reused) L.push(`Figures reused from ${c.reused} (${c.drawn}).`);
    else if (c.error) L.push(`Capture FAILED: ${c.error}`);
    else {
      const tried = c.tries?.length > 1 ? `; tries ${c.tries.map((x) => `#${x.try} ${x.drawn}/${x.asked}`).join(', ')}` : '';
      L.push(`Figures: ${c.drawn} of ${c.asked} drawn${tried}.${c.misses?.length ? ` **Still missing after every retry: ${c.misses.join(', ')}.**` : ''}`);
    }
    L.push('');
    for (const [dev, v] of Object.entries(t.devices ?? {})) {
      if (v.error) { L.push(`### ${dev}: FAILED`, '', v.error, ''); continue; }
      L.push(`### ${dev} (${v.sheets.length} sheets${v.errors?.length ? `; page errors: ${v.errors.join(' / ')}` : ''})`, '');
      for (const s of v.sheets) {
        const rows = [];
        for (const f of s.wordsNear) {
          const what = f.near === 'ink' ? `the ink of ${f.figNo} ${f.figure} at (${f.ink_at.x}, ${f.ink_at.y})` : `${f.near} on ${f.figNo} ${f.figure}`;
          rows.push(`- near: "${f.word}"${f.words > 1 ? ` (+${f.words - 1} more on the line)` : ''} at ${at(f.word_at)} is ${f.mm} mm from ${what}`);
        }
        for (const h of s.holes ?? []) rows.push(`- ${h.balance ? 'unbalanced end' : h.cover ? 'cover blank' : 'hole'}: ${h.w} x ${h.h} mm at (${h.x0}, ${h.y0})`);
        for (const f of s.clash ?? []) rows.push(`- names overlap: "${f.names[0]}" and "${f.names[1]}" on ${f.figNo} ${f.figure} at ${at(f.at)} (${f.mm2} mm² of letters)`);
        for (const f of s.figFaults) rows.push(`- figure: ${f.figNo} ${f.figure} at ${at(f.at)}: ${f.faults.join('; ')}`);
        for (const f of s.onInk) {
          rows.push(f.error ? `- name: ${f.figure} "${f.name}": ${f.error}`
            : `- name on a stroke: "${f.name}" on ${f.figNo} ${f.figure} at ${at(f.at)}: ${f.cells} of ${f.of} cells (${f.share}%)`);
        }
        for (const x of s.initials) for (const f of x.faults) rows.push(`- initial "${x.letter}" (${x.kind}, ${x.title}) at ${at(x.at)}: ${f}`);
        for (const f of s.edge ?? []) rows.push(`- edge: ${f.figNo ? `Fig. ${f.figNo} ` : ''}"${f.figure}" prints ink in the outer 5 mm of the paper at ${at(f.at)} (${f.cells} cells)`);
        for (const f of s.margin ?? []) rows.push(`- margin: "${f.t}"${f.fig ? ' (a figure label)' : ''} at ${at(f.at)} is ${f.out}${f.in ? ` (in ${f.in})` : ''}`);
        for (const f of s.clipped ?? []) rows.push(`- cut label: "${f.t}" on ${f.no} ${f.figure} at ${at(f.at)} runs ${f.by} mm past its picture's edge${f.name ? ` (its name box "${f.name}")` : ''}`);
        for (const f of s.smallAlgos ?? []) rows.push(`- small flowchart: ${f.no} prints its words at ${f.pt} pt (least 8) at ${at(f.at)}`);
        for (const f of s.marks ?? []) rows.push(`- text: ${f.kind}: "${f.at}"`);
        for (const f of s.overlaps ?? []) rows.push(`- overlap: "${f.a}" over "${f.b}" at ${at(f.at)} (${f.kinds})`);
        for (const f of s.cut ?? []) rows.push(`- cut word: "${f.t}" at ${at(f.at)} runs ${f.by} mm past its box`);
        for (const f of s.widows ?? []) rows.push(`- widow: "${f.t}" alone on a paragraph's last line at ${at(f.at)} (in ${f.in})`);
        for (const f of s.fonts ?? []) rows.push(`- font: ${f.n} text(s) set in "${f.family}", a face the notes do not carry (first: "${f.first}")`);
        for (const f of s.heads ?? []) rows.push(`- head: ${f.kind} "${f.text}" at ${at(f.at)}: ${f.faults.join('; ')}`);
        for (const f of s.pending) rows.push(`- chart waiting: "${f.words}" in ${f.title} at ${at(f.at)}`);
        if (s.noInk?.length) rows.push(`- (no ink grid on: ${s.noInk.join('; ')})`);
        if (s.onPlate?.length) rows.push(`- (names on a plate, not counted: ${s.onPlate.map((f) => `"${f.name}"`).join(', ')})`);
        if (!rows.length) continue;
        L.push(`**Sheet ${s.sheet}** (${s.figures.length} figure${s.figures.length === 1 ? '' : 's'}; \`pages/${t.id}-${dev}-${String(s.sheet).padStart(2, '0')}-marked.jpg\`)`, '', ...rows, '');
      }
    }
  }
  writeFileSync(`${out}report.md`, `${L.join('\n')}\n`);
}
