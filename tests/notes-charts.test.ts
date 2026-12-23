// Each slide's own chart on the printed speaker notes (owner, 1 Dec 2026: "I love the charts and figures in notes. Do it."; docs/approved/notes-charts.md). The slide's data card is
// rendered to markup with its charts set to print (src/ui/deck/notes-charts.ts), as the notes page does when Print notes is pressed. Over every slide of every talk (owner, 1 Dec: "Why only core decks? Do all?"):
// every chart card prints its picture, a card that plays live prints none, a picture prints once in its block, no two pictures on a page share a clip name, and a profile's PPG
// on paper is the PPG the On screen panel prints. No browser: the same server render the card-layer tests use.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { ensureChartsBaked } from './baked-decks.ts';
import type { Slide } from '../src/decks/schema.ts';
import { learnerSlide, patientFirst } from '../src/decks/say/learner.ts';
import { sheetBox, GAP, type Box } from '../src/ui/deck/notes-pages.ts';

// (owner, 1 Dec 2026: "For the printed notes make sure the proportion of the cards make sense": every picture keeps its card's own shape, prints at one scale, fits its column and keeps its
// words readable, on the page box the notes print in: Letter)
const BOXES: Box[] = [sheetBox()];
/** A column of the two-column page, mm: its width, and its height under the running head and above the foot (their two lines and gaps, about 12 mm). */
const colOf = (b: Box) => ({ w: (b.w - 2 * b.pad[1] - GAP) / 2, h: b.h - b.pad[0] - b.pad[2] - 12 });
const NARROW = Math.min(...BOXES.map((b) => colOf(b).w));
const PT = 72 / 25.4;
/** The smallest word a printed picture may carry, pt, in the narrowest column (Nature asks 5 to 7 pt): a chart prints as the card draws it, its words at the card's sizes (svg.ts; owner,
 *  13 Dec evening: nothing on paper may look worse than in the app). */
const MIN_PT = 6;

/** The cards that draw a chart frame (the rest are words, tables or a Tests device, and print as words). */
const DRAWN = new Set(['path', 'profile', 'curve', 'course', 'trace', 'flows', 'fluid', 'plane', 'trial', 'stent', 'vitals', 'menu', 'saag', 'lobule', 'flowtime', 'shift',
  'forest', 'stiffness', 'lumen', 'visual:plane', 'visual:walls', 'visual:ladders', 'visual:allpatients',
  // (the Tests devices that print as the slide leaves them, 1 Dec: "whatever cards we can add to the notes would be perfect to follow along": notes-charts.ts PRINTS_AT_END)
  'hvpg', 'reading', 'fibroscan',
  // (the cards that print from the recording the build made of the slide's own state, 1 Dec: notes-charts.ts RECORDED)
  'doppler', 'evgraph']);
/** The monitors: on paper their tracing is finished, every reading the slide takes on it. */
const MONITORS = new Set(['hvpg', 'reading']);

test('every chart card of every slide of every talk prints its own picture on the notes, once, from the card\'s own numbers', { timeout: 600_000 }, async () => {
  ensureChartsBaked();
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
  try {
    const nc = await server.ssrLoadModule('/src/ui/deck/notes-charts.ts');
    const reg = await server.ssrLoadModule('/src/decks/registry.ts');
    const h = await server.ssrLoadModule('/src/ui/deck/handout.ts');
    const { copiedOf } = await server.ssrLoadModule('/src/decks/hp/deck.ts');
    const { mergeStates } = await server.ssrLoadModule('/src/ui/charts/baked/view.ts');
    const { emptyMap } = await server.ssrLoadModule('/src/ui/deck/figures/pair-alike.ts');
    const { isExaggerated } = await server.ssrLoadModule('/src/decks/exaggerated.ts');
    const IDS: string[] = [...new Set([...reg.builtinDecks().map((x: { id: string }) => x.id), ...reg.lazyDecks().map((x: { id: string }) => x.id)])];
    const kinds: Record<string, [number, number]> = {};
    const missing: string[] = [], live: string[] = [], twice: string[] = [], clash: string[] = [], ppg: string[] = [], order: string[] = [], again: string[] = [];
    let pictures = 0, live0 = 0, profiles = 0;
    const empty: string[] = [], dark: string[] = [], shape: string[] = [], scale: string[] = [], fit: string[] = [], words: string[] = [], stretched: string[] = [];
    for (const id of IDS) {
      const d = await reg.loadBuiltin(id);
      const charts: Map<string, string[]> = await nc.deckCharts(d);
      const cs = copiedOf(id).slides as { id: string; tool?: { kind?: string; range?: string; spans?: string[] }; visual?: string }[];
      // (a catheter run's earlier steps print nothing: its whole tracing prints once, on the run's last slide)
      // (a Doppler that records no flow prints its sentence in the slide's words, not a box)
      const earlier = nc.earlierSteps(d, copiedOf(id));
      const fps = ((mergeStates(id, undefined) ?? []) as ({ fp?: Record<string, number> } | undefined)[]).map((r) => r?.fp ?? {});
      d.slides.forEach((s: { id: string; visual?: string }, i: number) => {
        const c = cs[i]!, kind = s.visual && DRAWN.has(`visual:${s.visual}`) ? `visual:${s.visual}` : c.tool?.kind ?? '';
        const got = charts.get(s.id) ?? [];
        if (nc.playsLive(c.tool)) { live0++; if (got.length) live.push(`${id}/${s.id} (${kind})`); return; }
        // (a slide cut into parts prints as one block with its first part's card: the block's picture stands for the part's)
        const block = h.blocksOf(d).find((b: { parts: { id: string }[] }) => b.parts.some((p) => p.id === s.id))!;
        const blockHas = block.parts.some((p: { id: string }) => (charts.get(p.id) ?? []).length > 0);
        // (left off on purpose: a state the deck calls an exaggeration, and a question's SAAG map that names no case)
        const onPurpose = isExaggerated(s as { caveat?: string }) || emptyMap(c.tool, !!(c as { interact?: unknown }).interact);
        if (DRAWN.has(kind) && !blockHas && !earlier.has(s.id) && !nc.noFlowLines(id).has(s.id) && !onPurpose) missing.push(`${id}/${s.id} (${kind})`);
        const k = kinds[kind || '(none)'] ??= [0, 0]; k[0]++; if (blockHas) k[1]++;
        pictures += got.length;
        // (a run caught at its start, as a Doppler's "Acquiring…" or a FibroScan's "–" kPa, 1 Dec: every Tests device is left off, one list, INSTRUMENT_TOOLS)
        // (and a monitor caught before its first reading, "Ready" with no tracing: on paper it is finished, HvpgTool and ReadingTool)
        if (got.some((g) => /Acquiring|>[–—-]<\/text>|>Ready<|tracing starts/.test(g))) empty.push(`${id}/${s.id} (${kind})`);
        if (MONITORS.has(kind) && got.length && !/<path /.test(got[0]!)) empty.push(`${id}/${s.id} (${kind}: no tracing)`);
        for (const g of got) {
          // (a roundel is cut to its circle's square, `data-round` the share of the layout width it fills: it was laid out at hh / share)
          const round = /^<svg data-round="([\d.]+)"/.exec(g)?.[1];
          const box = g.match(/^<svg [^>]*viewBox="(?:0|[\d.]+) 0 ([\d.]+) ([\d.]+)" width="([\d.]+)" height="([\d.]+)" style="aspect-ratio: ([\d.]+) \/ ([\d.]+)/);
          const at = `${id}/${s.id} (${kind})`;
          // (only a chart of time may print as a strip across both columns: a chart of fixed categories stretched to the strip flattened its reading (the ladder, 14 Dec, his pick "A Column width"))
          if (g.includes(' data-strip="') && !nc.TIME_AXIS_KINDS.includes(kind)) stretched.push(at);
          if (!box) { shape.push(`${at}: no box or no aspect ratio`); continue; }
          const [w, hh, aw, ah, rw, rh] = box.slice(1).map(Number) as [number, number, number, number, number, number];
          if (aw !== w || ah !== hh || (round ? rw !== rh : rw !== w || rh !== hh)) shape.push(`${at}: ${w}x${hh} drawn as ${aw}x${ah}, ratio ${rw}/${rh}`);
          const laid = round ? hh / Number(round) : w;
          // (an algorithm is laid out as wide as its whole chart needs and set across both columns, path/frame.ts paperWidthOf: it is the one kind with a width of its own)
          if (kind !== 'path' && Math.abs(laid - nc.PRINT_CHART_W) > 0.5) scale.push(`${at}: laid out ${laid} px wide`);
          // (an algorithm is set across both columns, so it is judged on the whole width of the sheet)
          const across = (b: Box) => b.w - 2 * b.pad[1], mmPx = (kind === 'path' ? Math.min(...BOXES.map(across)) : NARROW) / w;
          for (const b of BOXES) { const c = colOf(b), tall = hh * (kind === 'path' ? across(b) : c.w) / w; if (tall > c.h) fit.push(`${at}: ${Math.round(tall)} mm tall in a ${Math.round(c.h)} mm column`); }
          const small = Math.min(...[...g.matchAll(/font-size="([\d.]+)"/g)].map((m) => Number(m[1])));
          if (Number.isFinite(small) && small * mmPx * PT < MIN_PT) words.push(`${at}: ${(small * mmPx * PT).toFixed(1)} pt`);
        }
        // (in the app's light look, as every chart prints, never the bedside's black: ir-shims.js onPaper)
        // (every card: the vital signs drew the bedside's black too, until the paper palette read its tokens as light ones: charts/paper-ink.ts)
        if (got.some((g) => /rgba\((7,9,12|28,33,40),/.test(g))) dark.push(`${id}/${s.id} (${kind})`);
        // (only a card that prints the PPG bracket: tool.spans absent means HVPG and PPG; spans [] or without 'ppg' prints none, as gradients/where)
        const showsPpg = !c.tool?.spans || c.tool.spans.includes('ppg');
        if (kind === 'profile' && showsPpg && got.length && Number.isFinite(fps[i]?.ppg)) {
          profiles++;
          const want = String(Math.round(fps[i]!.ppg!)); // (every printed pressure whole, b8146fe6c)
          // (beside a stent the bracket is the PSG and its value carries the post-TIPS target after it: ruling Q11)
          if (!got[0]!.includes(`>${want}</text>`) && !got[0]!.includes(`>${want}, post-TIPS target &lt;12</text>`)) ppg.push(`${id}/${s.id}: the On screen PPG is ${want}, the picture's is not`);
        }
      });
      // (drawn at rest: the profile's red block stands on the clotted portal vein, not caught at the start of its fade in)
      if (id === 'sites') assert.ok(((charts.get('pvt') ?? [''])[0]!.match(/<clipPath/g) ?? []).length >= 2, 'sites/pvt: the clot block is in the picture');
      const page: string = h.handoutHTML(d, fps, '', charts);
      // (a section written for the reader prints its case, the first of On screen, before its key line: Mohammad's approved Budd–Chiari pages, 22 Dec 2026)
      const caseFirst = new Set(d.slides.filter((s: Slide) => patientFirst(id, s.id)).map((s: Slide) => learnerSlide(id, s).title));
      for (const block of page.split('<section class="slide">').slice(1)) {
        // (a table's arrow glyph is an inline svg too, aria-hidden, one drawing used many times: it is no picture)
        const svgs = (block.match(/<svg[\s\S]*?<\/svg>/g) ?? []).filter((x) => !/^<svg [^>]*aria-hidden="true"/.test(x));
        const keys = svgs.map((x) => x.replace(/pn\d+x/g, ''));
        const title = `${id}: ${block.match(/<h2><span class="hn n">[^<]*<\/span>([^<]*)/)?.[1]}`;
        if (new Set(keys).size !== keys.length) twice.push(title);
        // (the journal page, owner 1 Dec 2026, "Two columns, recs 2 to 6": the block's top holds the small line, the numbered title, Do, the line to say, On screen and the chart;
        //  the line to say comes before On screen and the chart; a slide of several pictures lets them flow after the top, each whole)
        const top = block.slice(0, block.indexOf('\n</div>\n'));   // (the top's own closing tag stands on its own line)
        const at = (k: string) => block.indexOf(k), say = at('class="line-say"'), scr = at('class="screen"'), pic = at('<figure class="pic');
        if (!block.startsWith('\n<div class="top">') || !/<h2><span class="hn n">\d+(–\d+)?<\/span>/.test(block)) order.push(`${title} (no block top or no number in the title)`);
        else if (say >= 0 && ((scr >= 0 && scr < say && !caseFirst.has(title.slice(id.length + 2))) || (pic >= 0 && pic < say))) order.push(`${title} (the line to say is not under the title)`);
        else if (svgs.length === 1 && !/<figure class="pic(?: wide)?"/.test(top)) order.push(`${title} (its one chart is not in the block's top)`);
        // (each patient once: a ladder's phone strip repeats the profile above it, and the stations line names nothing on a wide page)
        const labels = svgs.map((x) => x.match(/aria-label="([^"]*)"/)?.[1] ?? '');
        if (labels.some((l, k) => l.startsWith('Stations from gut') || labels.some((m, j) => j !== k && m.length > l.length && m.startsWith(l.replace(/\.$/, ''))))) again.push(title);
      }
      const ids = [...page.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]!);
      const dup = ids.filter((x, k) => ids.indexOf(x) !== k);
      if (dup.length) clash.push(`${id}: ${[...new Set(dup)].slice(0, 3).join(', ')}`);
    }
    if (process.env.NOTES_CHARTS_COUNT) console.log(JSON.stringify({ decks: IDS.length, slides: Object.values(kinds).reduce((a, [n]) => a + n, 0), withPicture: Object.values(kinds).reduce((a, [, y]) => a + y, 0), kinds }));
    assert.deepEqual(empty, [], 'a picture caught before its run (an empty monitor: "Acquiring…", a "–" reading)');
    assert.deepEqual(missing, [], 'a chart card that printed no picture');
    assert.deepEqual(dark, [], 'a card printed in the bedside monitor\'s black');
    assert.deepEqual(stretched, [], 'a chart whose x axis is not time carries a strip to print across both columns (notes-charts.ts TIME_AXIS_KINDS)');
    assert.deepEqual(shape, [], 'a picture whose printed shape is not its card\'s own (stretched or squashed)');
    assert.deepEqual(scale, [], 'a picture laid out at another width than the rest, so it prints at another scale');
    assert.deepEqual(fit, [], 'a picture taller than the shortest column it can print in');
    assert.deepEqual(words, [], `a picture whose smallest word prints under ${MIN_PT} pt in the narrowest column`);
    // (the page sets each picture to its column's width and lets its height follow its shape: never a fixed height)
    const css: string = h.CSS;
    assert.match(css, /\.pic svg \{[^}]*width: 100%;[^}]*height: auto/);
    assert.doesNotMatch(css, /\.pic svg \{[^}]*height: \d/);
    assert.deepEqual(live, [], 'a card that plays live (the abdominal ultrasound, the scope) printed a still picture of its start');
    assert.deepEqual(twice, [], 'a picture printed twice in one block (a cut slide carries its first part\'s card)');
    assert.deepEqual(clash, [], 'two pictures on one page share a clip or gradient name');
    assert.deepEqual(ppg, [], 'the picture\'s numbers are the On screen panel\'s');
    assert.deepEqual(order, [], 'a full-notes block out of the approved order (docs/approved/notes-pdf-layout.md)');
    assert.deepEqual(again, [], 'a patient printed twice, or the bare stations line printed, on a ladder slide');
    assert.ok(IDS.length >= 40 && pictures >= 350 && profiles >= 30 && live0 >= 13, `the walk is not vacuous (${pictures} pictures, ${profiles} profiles, ${live0} live cards)`);
  } finally { await server.close(); }
});
