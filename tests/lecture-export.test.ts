// The lecture export (scripts/export-lectures.mjs, src/ui/debug/export/): every talk becomes one Markdown outline with its two cards in full, its figure's framing in words and a flat wireframe per slide,
// in well under a second a slide, with no browser. The rules are checked over EVERY talk the app has, not the one that was looked at.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
(globalThis as Record<string, unknown>).location = { search: '', pathname: '/', hostname: 'localhost' };
const { loadSource, SOURCE_IDS } = await import('../src/decks/source.ts');
const { toDeck } = await import('../src/decks/hp/deck.ts');
const { lectureOf, cardWords } = await import('../src/ui/debug/export/lecture.ts');
const { viewportOf } = await import('../src/ui/debug/export/frame.ts');
const { DEVICES } = await import('../src/ui/debug/devices.ts');
const { zipBytes } = await import('../src/ui/debug/request/bundle.ts');
const { zipNames } = await import('../src/ui/capture/zip.ts');

const mac = DEVICES.find((d) => d.id === 'mac')!;
const make = async (id: string, extra: object = {}) => {
  const copied = await loadSource(id);
  const deck = toDeck(copied);
  return lectureOf({ deck, copied, states: undefined, baked: null, vp: viewportOf(mac.w, mac.h), screen: mac.name, ...extra }, () => performance.now());
};


import { ensureChartsBaked } from './baked-decks.ts';
ensureChartsBaked();

test('every talk exports: one heading per slide, a wireframe per slide, no unfilled braces, and a slide takes well under a second', async () => {
  let slides = 0, worst = 0;
  for (const id of SOURCE_IDS) {
    const out = await make(id);
    const deck = toDeck(await loadSource(id));
    assert.equal(out.slides.length, deck.slides.length, `${id}: every slide is in the outline`);
    assert.equal(out.wires.length, deck.slides.length, `${id}: a wireframe for every slide`);
    for (const s of deck.slides) assert.ok(out.markdown.includes(`id \`${s.id}\``), `${id}: slide ${s.id} is in the file`);
    assert.ok(!/\{[a-z]+[:@}]/.test(out.markdown.replace(/`[^`]*`/g, '')), `${id}: a reading was left as a brace`);
    for (const w of out.wires) { assert.ok(w.svg.startsWith('<svg') && w.svg.trim().endsWith('</svg>'), `${id}: ${w.name} is a whole svg`); assert.ok(!/NaN|Infinity/.test(w.svg), `${id}: ${w.name} has a number that is not one`); }
    slides += deck.slides.length;
    worst = Math.max(worst, out.seconds / deck.slides.length);
  }
  assert.ok(slides >= 500, `all the talks were read (${slides} slides)`);
  assert.ok(worst < 0.25, `a slide took ${(worst * 1000).toFixed(0)} ms on average in the slowest talk (the ask: well under a second)`);
});

test('the words card and the data card are printed in full with the card\'s own number format, and the camera is told in words', async () => {
  const out = await make('tips-complete');
  const md = out.markdown;
  assert.match(md, /### Card 1: the words/);
  assert.match(md, /### Card 2: the data/);
  assert.match(md, /\*\*Framing:\*\* (the whole figure|a wide view|a medium close-up|a close-up), centred on/);
  assert.match(md, /\*\*Organs in the room:\*\*/);
  assert.match(md, /\*\*Lens:\*\*/);
  assert.equal(cardWords('the PPG is {ppg} and {>=10 mmHg} is the cut-off, **bold** and [the portal vein](pv)', { ppg: 8.46 }, () => null), 'the PPG is **8.5 mmHg** and ≥10 mmHg is the cut-off, **bold** and the portal vein');
  assert.equal(cardWords('the PPG is {ppg}', null, () => null), 'the PPG is **…**', 'a reading with no state prints as the card does while it waits');
});

test('--no-wire leaves the wireframes out, and a picked slide list leaves the others out', async () => {
  const none = await make('day', { wire: false });
  assert.equal(none.wires.length, 0);
  assert.ok(!none.markdown.includes('![wireframe'));
  const two = await make('tips-complete', { only: [2, 3] });
  assert.deepEqual(two.slides.map((s) => s.n), [2, 3]);
  assert.equal(two.wires.length, 2);
});

test('a slide whose labelled stations stand under 40 px from the room\'s edge is called out (the framing rule F3, read from the same numbers)', async () => {
  // the check is the survey's own `clear`: every station a slide labels has one, and the words say when it is short
  const out = await make('tips-complete');
  assert.ok(/Labels on the figure:/.test(out.markdown));
  for (const m of out.markdown.matchAll(/(\d+) px clear/g)) assert.ok(Number(m[1]) >= 40);
});

test('the zip holds INDEX.md, the talks and the wireframes under the paths the Markdown points at', async () => {
  const out = await make('day');
  const files = [{ name: 'INDEX.md', text: '# x' }, { name: `lectures/${out.file}`, text: out.markdown }, ...out.wires.map((w) => ({ name: `lectures/${w.name}`, text: w.svg }))];
  const names = zipNames(zipBytes(files, new Date(2026, 10, 28))).map((z) => z.name);
  assert.ok(names.includes('INDEX.md') && names.includes('lectures/day.md'));
  for (const m of out.markdown.matchAll(/\]\((wire\/[^)]+)\)/g)) assert.ok(names.includes(`lectures/${m[1]}`), `${m[1]} is in the zip`);
});

test('honest export (review 3 Dec, 01-clinical F5, 04-slides X9): each button prints its own readings, a split table only its own rows, a response slide its HVPG fall', async () => {
  const { trustBaked, bakedById } = await import('../src/ui/charts/baked/store.ts');
  const { mergeStates } = await import('../src/ui/charts/baked/view.ts');
  const { buttonStates, deckResults } = await import('../src/ui/debug/export/lecture.ts');
  const { nodeEngine } = await import('../src/ui/charts/baked/make.ts');
  const eng = nodeEngine();
  const full = async (id: string) => {
    const copied = await loadSource(id), deck = toDeck(copied);
    trustBaked(copied);
    const results = deckResults(copied);
    assert.ok(results, `${id}: baked chain (node scripts/bake-charts.mjs --only ${id})`);
    const buttons = await buttonStates(deck, copied, results!, eng.sequence);
    return { deck, buttons, md: lectureOf({ deck, copied, states: mergeStates(id, undefined), baked: bakedById(id), vp: viewportOf(mac.w, mac.h), screen: mac.name, wire: false, buttons }, () => performance.now()).markdown };
  };
  try {
    // every button that moves the model prints the readings of its own state: two buttons of one slide that give different states never print the same tiles
    const pre = await full('prehepatic');
    const after = [...pre.md.matchAll(/- after "([^"]+)"[^\n]*\n {4}- tiles: ([^\n]+)/g)].map((m) => [m[1], m[2]]);
    assert.ok(after.length >= 2, 'buttons print their tiles');
    const clot = pre.buttons[pre.deck.slides.find((s) => s.controls?.compare?.opts.some((o) => o.label === 'No anticoagulation'))!.id]!;
    const [on, off] = [clot.find((b) => b.label === 'Anticoagulation')!, clot.find((b) => b.label === 'No anticoagulation')!];
    assert.notEqual(on.fp!.ppg, off.fp!.ppg, 'the two buttons give two patients');
    assert.match(pre.md, new RegExp(`after "No anticoagulation"[^\\n]*${String((off.fp!.ppg as number).toFixed(1)).replace('.', '\\.')} mmHg`));
    // a response slide whose trial card prints the fall: the export prints it too
    const tr = await full('treatment');
    assert.match(tr.md, /HVPG fall \(printed on the instrument\):\*\* −\d+% from \d+\.\d mmHg/);
    // a summary table shared out over slides (table.window) prints only that slide's rows, as the card shows them
    for (const id of SOURCE_IDS) {
      const d = toDeck(await loadSource(id));
      const split = d.slides.find((s) => s.table?.window);
      if (!split) continue;
      const md = (await make(id)).markdown, w = split.table!.window!;
      const block = md.slice(md.indexOf(`id \`${split.id}\``)).split('### Figure')[0]!;
      const rows = block.split('\n').filter((l) => /^ {2}\| /.test(l) && !/\| --- /.test(l)).length - 1;
      assert.equal(rows, Math.min(w[1], split.table!.of.length) - w[0], `${id}/${split.id}: rows ${w[0] + 1} to ${w[1]} only`);
    }
  } finally { eng.dispose(); }
});

// Audit H1 (20 Dec 2026): "No stent" said all portal blood must cross the sinusoids while 55% bypassed. A state with an open bypass (shunted flow, no stent flow)
// carries no all-or-none claim anywhere (words, notes, answer, say, export), and "rises" or "falls" holds between the paired states.
test('a state with an open bypass carries no all-or-none claim, and a direction word in a paired state\'s words is the direction the pair moves', async () => {
  const { trustBaked, bakedById } = await import('../src/ui/charts/baked/store.ts');
  const { mergeStates } = await import('../src/ui/charts/baked/view.ts');
  const { buttonStates, deckResults } = await import('../src/ui/debug/export/lecture.ts');
  const { nodeEngine } = await import('../src/ui/charts/baked/make.ts');
  const { controlsOf } = await import('../src/decks/controls.ts');
  const { sayOf } = await import('../src/decks/say/index.ts');
  type Fp = Record<string, number | null | undefined>;
  const ALL_OR_NONE = new RegExp([
    String.raw`\b(?:all|every|each|whole|entire)\b[^.;]{0,40}\b(?:portal (?:blood|flow|inflow)|liter|drop)\b[^.;]{0,60}\b(?:sinusoid|through the liver|crosses? the liver)`,
    String.raw`\bmust (?:cross|pass|go through)\b[^.;]{0,40}\bsinusoid`,
    String.raw`\bonly (?:path|route|way)\b[^.;]{0,40}\b(?:liver|sinusoid)`,
  ].join('|'), 'i');
  assert.match('Without a stent every liter of portal blood crosses the sinusoids', ALL_OR_NONE, 'the guard catches the wording it was written for');
  assert.match('all of the portal blood must cross the sinusoids, whose resistance holds the pressure up.', ALL_OR_NONE);
  assert.doesNotMatch('In health every drop of portal blood passes the liver first.', ALL_OR_NONE, 'a healthy liver has no bypass to contradict');
  // the decks whose compare button switches the stent off on the slide's own patient
  const ids: string[] = [], offLines = new Set<string>();
  for (const id of SOURCE_IDS) {
    const d = (await loadSource(id)) as unknown as { slides: Parameters<typeof controlsOf>[0][] };
    const off = (o: { params?: Record<string, unknown>; preset?: string }) => !o.preset && (o.params?.tips as { on?: boolean } | undefined)?.on === false;
    const offs = d.slides.flatMap((s) => (controlsOf(s)?.compare?.opts ?? []).filter(off));
    if (offs.length) ids.push(id);
    for (const o of offs) if (o.line) offLines.add(o.line);
  }
  assert.ok(ids.includes('tips-complete'), 'the TIPS comparison is among them');
  const eng = nodeEngine();
  let open = 0, paired = 0;
  try {
    for (const id of ids) {
      const copied = await loadSource(id), deck = toDeck(copied);
      trustBaked(copied);
      const results = deckResults(copied);
      assert.ok(results, `${id}: baked chain (node scripts/bake-charts.mjs --only ${id})`);
      const buttons = await buttonStates(deck, copied, results!, eng.sequence, (line) => offLines.has(line));
      const at = { deck, copied, states: mergeStates(id, undefined), baked: bakedById(id), vp: viewportOf(mac.w, mac.h), screen: mac.name, wire: false, buttons };
      const md = lectureOf(at, () => performance.now()).markdown;
      deck.slides.forEach((s, i) => {
        const states = [{ fp: results![i]?.fp as Fp | undefined, line: s.line }, ...(buttons[s.id] ?? []).filter((b) => !b.own).map((b) => ({ fp: b.fp as Fp | null | undefined, line: b.line }))];
        const bypass = (f?: Fp | null) => !!f && (f.shunt ?? 0) > 0.02 && !((f.stentFlow ?? 0) > 0);
        if (states.some((x) => bypass(x.fp))) {
          open++;
          const block = md.slice(md.indexOf(`id \`${s.id}\``)).split(/\n## \d+\. /)[0]!;
          const words = [s.title, s.vignette, s.notes, s.ask?.[1], sayOf(id, s.id), block, ...states.map((x) => x.line)];
          for (const w of words) assert.doesNotMatch(String(w ?? ''), ALL_OR_NONE, `${id}/${s.id}: a state with an open bypass says all or none`);
        }
        // two states with a pressure each: a line that says the pressure rises (falls) has the higher (lower) one of the pair
        const two = states.filter((x) => typeof x.fp?.ppg === 'number');
        if (two.length === 2 && two[0]!.fp!.ppg !== two[1]!.fp!.ppg) {
          for (const [a, b] of [[two[0]!, two[1]!], [two[1]!, two[0]!]] as const) {
            const up = /\bpressure rises\b|\bPPG rises\b/i.test(a.line), down = /\bpressure falls\b|\bPPG falls\b|\bgradient\b[^.]{0,80}\bfalls\b/i.test(a.line);
            if (up) { paired++; assert.ok(a.fp!.ppg! > b.fp!.ppg!, `${id}/${s.id}: "${a.line}" says the pressure rises, and it does not against its pair`); }
            if (down) { paired++; assert.ok(a.fp!.ppg! < b.fp!.ppg!, `${id}/${s.id}: "${a.line}" says the pressure falls, and it does not against its pair`); }
          }
        }
      });
    }
  } finally { eng.dispose(); }
  assert.ok(open >= 1, `${open} slides with an open bypass looked at`);
  assert.ok(paired >= 2, `${paired} direction words checked against their pair (the TIPS comparison says both)`);
});
