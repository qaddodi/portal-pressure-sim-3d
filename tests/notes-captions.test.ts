// The captions of the printed Lecture notes name what is shown and for whom, say each thing once, name the view that is drawn, and name every picture of a figure (owner's art-direction
// review of the printed notes, 14 Dec 2026, items 2, 9, 28 and 35: seven profiles of one talk captioned "Pressure from gut to heart"; a close view whose title and sentence list the same
// names; the stent's close-up captioned "the portal veins in the abdomen"; a two-picture figure captioned for one). The pure parts first, then the rule over every talk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { ensureChartsBaked } from './baked-decks.ts';
import { CLOSE_HALF, chartSubject, isCloseShot, legendOf, midSentence, namesOf, slideCause } from '../src/ui/deck/figures/legend.ts';
import { chartName, pictureCaption } from '../src/ui/deck/handout.ts';
import { keyModel } from '../src/scene/labels/key.ts';
import { captionFromLabel, tidyName } from '../src/ui/deck/figures/chart-caption.ts';

/** A name group as figures/svg.ts writes it: the box, then the anchor, marker and rank it may carry, then its texts twice (halo and letters). */
const name = (box: string, extra: string, ...words: string[]): string =>
  `<g data-name="${box}"${extra}>${words.map((w, i) => `<text x="${i * 40}" y="5" font-size="12">${w}</text>`.repeat(2)).join('')}</g>`;
const anchored = ' data-anchor="3.5 -2.0"', ranked = ' data-anchor="1 2" data-rank="quiet"', marked = ' data-marker=""';
const svg = (attrs: string): string => `<svg xmlns="http://www.w3.org/2000/svg" ${attrs} viewBox="0 0 10 10"></svg>`;
const profile = svg('aria-label="Pressure from gut to heart: Intestine 24, Portal vein 21"');

test('a caption says for whom: the case a picture names, or the patient of its slide', () => {
  assert.equal(chartName(profile), ' Pressure from gut to heart.');
  assert.equal(chartName(profile, 'portal vein thrombosis'), ' Pressure from gut to heart in portal vein thrombosis.');
  // (a head that already names the patient says it once)
  assert.equal(chartName(svg('aria-label="Portal vein thrombosis: Intestine 24"'), 'portal vein thrombosis'), ' Portal vein thrombosis.');
  assert.equal(chartSubject(svg('data-name="Schistosomiasis" aria-label="x"')), 'schistosomiasis');
  assert.equal(chartSubject(profile), '');
  // (the patient of a slide: its level, else the cause its title names; a proper name keeps its capitals)
  assert.equal(chartSubject(profile, { title: 'Portal vein thrombosis (PVT)' }), 'portal vein thrombosis');
  assert.equal(chartSubject(profile, { site: 'pre' } as { title?: string }), '', 'the level is where the highest lesion sits: it names no patient');
  assert.equal(chartSubject(profile, { title: 'Budd–Chiari syndrome' }), 'Budd–Chiari syndrome');
  assert.equal(slideCause({ title: 'Right heart failure' }), 'right heart failure');
  assert.equal(slideCause({ title: 'Where does the pressure fall?' }), '');
  assert.equal(midSentence('Cirrhosis'), 'cirrhosis');
  assert.equal(midSentence('SOS'), 'SOS');
});

test('six profiles of one chart are six cases, not six patients: the treatments of one patient are not other people (design lead, 15 Dec 2026, treatment Fig. 15)', () => {
  const svg = (n: string): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" aria-label="Pressure from gut to heart: Intestine 26" data-name="${n}"></svg>`;
  const names = ['Propranolol', 'Carvedilol', 'Terlipressin', 'Octreotide', 'TIPS', 'No treatment'];
  const cap = pictureCaption(names.map(svg), names);
  assert.match(cap, /in six cases\.$/);
  assert.doesNotMatch(cap, /patients/);
  assert.match(pictureCaption(names.slice(0, 3).map(svg), names.slice(0, 3)), /in Propranolol, Carvedilol, and Terlipressin\.$/);
});

test('a figure of two pictures names each (audit 35): left and right for the pair that reads side by side, top and bottom for a stack', () => {
  const a = svg('aria-label="Intestinal capillary: a continuous wall"'), b = svg('aria-label="Hepatic sinusoid: a fenestrated wall"');
  assert.equal(pictureCaption([a, b], ['', '']), ' Top: Intestinal capillary. Bottom: Hepatic sinusoid.');
  const l = svg('data-row="1" aria-label="TIPS, drawn to scale: 10.0 mm"'), r = svg('data-row="1" aria-label="TIPS, where the pressure goes: 5.0 mmHg"');
  assert.equal(pictureCaption([l, r], ['', '']), ' Left: TIPS, drawn to scale. Right: TIPS, where the pressure goes.');
  // (two pictures that say the same say it once; one chart for several cases says them all)
  assert.equal(pictureCaption([a, a], ['', '']), ' Intestinal capillary.');
  const cells = ['Cirrhosis', 'Schistosomiasis'].map((n) => svg(`data-name="${n}" aria-label="Pressure from gut to heart: Intestine 1"`));
  assert.equal(pictureCaption([cells[0]!, cells[1]!, cells[0]!], ['cirrhosis', 'schistosomiasis', 'x']), ' Pressure from gut to heart in cirrhosis, schistosomiasis, and x.');
  // (a figure whose first picture has no name takes no number)
  assert.equal(pictureCaption([svg('aria-label="Intestine 24, portal vein 21"')], ['']), '');
});

test('a close view names its structures once, in the title, and the sentence says how it is seen (audit 9)', () => {
  const l = legendOf({ view: 'body', lens: 'heat', key: keyModel('heat', 'light'), names: ['right atrium', 'clot in hepatic veins', 'right hepatic vein'] });
  assert.equal(l.title, 'Right atrium, clot in hepatic veins and right hepatic vein, congestion');
  for (const n of ['right atrium', 'clot in hepatic veins', 'right hepatic vein']) assert.ok(!l.sentence.toLowerCase().includes(n), `"${n}" is said in the title only: ${l.sentence}`);
});

test('a legend never says in its sentence what its title says (audit 9): a measure once, a category lens by its colours', () => {
  const scale = legendOf({ view: 'body', lens: 'pressure', key: keyModel('pressure', 'light'), names: [] });
  assert.equal(scale.title, 'Portal circulation, pressure');
  assert.ok(!/pressure/.test(scale.sentence), scale.sentence);
  const system = legendOf({ view: 'body', lens: 'system', key: keyModel('system', 'light'), names: [] });
  assert.equal(system.title, 'Portal circulation', 'no "system" for a title: it counts nothing');
  assert.match(system.sentence, /vessels colored by the system each vessel belongs to: portal, systemic and collateral or shunt/);
});

test('a close shot is not captioned as the whole abdomen, and the stent is named (audit 28)', () => {
  assert.equal(isCloseShot({ half: [0.216, 0.49] }), true);
  assert.equal(isCloseShot({ half: [1.0907, 1.805] }), false);
  assert.equal(isCloseShot({ half: [CLOSE_HALF, 0.5] }), false);
  assert.equal(isCloseShot(undefined), false);
  const key = keyModel('velocity', 'light');
  const stent = legendOf({ view: 'body', lens: 'velocity', key, names: [], tool: 'stent', close: true });
  assert.equal(stent.title, 'TIPS stent, velocity');
  assert.match(stent.sentence, /^In the liver, seen close up from the front/);
  assert.ok(!/in the abdomen/.test(stent.sentence));
  const close = legendOf({ view: 'body', lens: 'flow', key: keyModel('flow', 'light'), names: ['portal vein'], close: true });
  assert.match(close.sentence, /^A close view of the portal veins/);
  assert.ok(!/in the abdomen/.test(close.sentence));
  // (the whole figure keeps its sentence)
  assert.match(legendOf({ view: 'body', lens: 'flow', key: keyModel('flow', 'light'), names: ['portal vein'], close: false }).sentence, /^The portal veins in the abdomen/);
});

test('a chart sentence of a known kind is read into the phrase a journal prints (B1, B2)', () => {
  assert.equal(captionFromLabel('PPG and HVPG against portal vein thrombus, 0 to 100 %; this case at 100 %: PPG 27.3 mmHg, HVPG 2.0 mmHg'), 'PPG and HVPG against portal vein thrombus');
  assert.equal(captionFromLabel('PPG (PV − IVC), mmHg against HVPG (WHVP − FHVP), mmHg: Healthy, 2.3 and 4.1'), 'PPG against HVPG');
  assert.equal(captionFromLabel('Wedged pressure, mmHg against Portal vein pressure, mmHg: Healthy'), 'Wedged pressure against portal vein pressure');
  assert.equal(captionFromLabel('Esophageal varix and Wall stress against hvpg (wedged − free), 0.0 to 20.0 mmHg; this case at 13.5 mmHg'), 'Esophageal varix and wall stress against HVPG');
  assert.equal(captionFromLabel('Platelets, K/µL against Liver stiffness, kPa: Case 1'), 'Platelets against liver stiffness');
  assert.equal(captionFromLabel('Garcia-Tsao 1985, Hepatology. Who: 93 patients with alcohol-associated cirrhosis'), 'Garcia-Tsao 1985, Hepatology');
  assert.equal(captionFromLabel('Transfusion 2013 trial: patients 921 patients: Severe upper GI bleeding'), 'Transfusion 2013 trial');
  assert.equal(captionFromLabel('Timolol 2005 and PREDESCI, side by side. N Engl J Med 2005 · Groszmann'), 'Timolol 2005 and PREDESCI, side by side');
  assert.equal(captionFromLabel('Child–Pugh B 8: Bilirubin 1, Albumin 3'), 'Child–Pugh score');
  assert.equal(captionFromLabel('Pressure from gut to heart: Intestine 24'), '');
  // (a course reads as what it follows after what, not as its axis title: Landmark trials 15 was captioned "Ascites, liters.")
  assert.equal(captionFromLabel('Ascites, liters: tense ascites, 6.1 liters; after the lvp 1.1 liters, 3.9 liters at 7 days; No stent 5.9 liters at 28 days; Covered TIPS 0 liters at 28 days'),
    'Ascites after the LVP: No stent and Covered TIPS');
  // (names as a caption writes them: abbreviations in capitals, no formula, no "(model)", the first letter capital)
  assert.equal(tidyName('ppg and he risk (model) over 60 days'), 'PPG and HE risk over 60 days');
  assert.equal(chartName(svg('aria-label="main portal vein in cross-section: 100% of the lumen occluded"')), ' Main portal vein in cross-section.');
  assert.equal(chartName(svg('aria-label="PPG and sinusoidal flow, 20 s after stent open: PPG 18.8 mmHg to 8.4 mmHg"')), ' PPG and sinusoidal flow after stent open.');
  assert.equal(chartName(svg('aria-label="Degree of portal vein occlusion, the patient\'s path lit. Remnant lumen 0%"')), ' Degree of portal vein occlusion.');
  // (a chart that says nothing a caption can use takes the words of its slide)
  assert.equal(chartName(svg('aria-label="HVPG 14.5 mmHg, from 16.6"'), '', 'Propranolol lowers the HVPG'), ' Propranolol lowers the HVPG.');
});

test('over every talk, no two chart captions of one talk read the same, and a profile names its patient', { timeout: 600_000 }, async () => {
  ensureChartsBaked();
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
  try {
    const nc = await server.ssrLoadModule('/src/ui/deck/notes-charts.ts');
    const reg = await server.ssrLoadModule('/src/decks/registry.ts');
    const h = await server.ssrLoadModule('/src/ui/deck/handout.ts');
    const IDS: string[] = [...new Set([...reg.builtinDecks().map((x: { id: string }) => x.id), ...reg.lazyDecks().map((x: { id: string }) => x.id)])];
    const same: string[] = [], bare: string[] = [], bad: string[] = [], bald: string[] = [];
    let captions = 0;
    for (const id of IDS) {
      const d = await reg.loadBuiltin(id), charts: Map<string, string[]> = await nc.deckCharts(d);
      const html: string = h.handoutHTML(d, [], '', charts);
      const caps = [...html.matchAll(/<p class="pic-cap"><b class="[ft]k-no">(?:Fig\. |Table )\d+<\/b><span class="fk-name">([^<]*)<\/span>/g)].map((m) => m[1]!.trim());
      captions += caps.length;
      // (B1: every chart in print has its number and its caption)
      // (a table is numbered in its own sequence, Table 1: it is no figure)
      for (const m of html.matchAll(/<figure class="pic(?![^"]*\btbl\b)[^"]*"[^>]*>([\s\S]*?)<\/figure>/g)) if (!/<p class="pic-cap"><b class="[ft]k-no">(?:Fig\. |Table )\d+<\/b><span class="fk-name">\s*\S/.test(m[1]!)) bald.push(`${id}: ${(/aria-label="([^"]{0,60})/.exec(m[1]!)?.[1] ?? '').trim()}`);
      // (B2: a caption starts with a capital, holds no lower-case abbreviation, no "(model)", no unit after a comma)
      // (C2: no machine string: "Section 6.", "(model)", "the patient's path lit")
      for (const c of caps) if (/\bSection \d|path lit|\(model\)/.test(c)) bad.push(`${id}: machine words: ${c}`);
      for (const c of caps) if (!/^[\p{Lu}\d“"]/u.test(c) || /\b(?:ppg|hvpg|psg|whvp|fhvp|lsm)\b|\(model\)|,\s*(?:mmHg|kPa|L\/min|K\/µL|g\/dL)\b/.test(c)) bad.push(`${id}: ${c}`);
      // (a talk's question is no reference on paper: no caption ends "For the question ...", figure or chart, 17 Dec)
      for (const m of html.matchAll(/<span class="fk-name">([^<]*For the question[^<]*)<\/span>/g)) bad.push(`${id}: a caption names a slide's question: ${m[1]!.trim()}`);
      const seen = new Set<string>();
      for (const c of caps) { if (seen.has(c)) same.push(`${id}: ${c}`); seen.add(c); }
      // (more than one profile in a talk: each says whose it is, or is the one for no named patient, the healthy reference)
      const profiles = caps.filter((c) => /^Pressure from gut to heart/.test(c));
      if (profiles.length > 1) for (const c of profiles) if (c === 'Pressure from gut to heart.' && profiles.filter((x) => x === c).length > 1) bare.push(`${id}: ${c}`);
    }
    assert.ok(captions > 150, `${captions} captions read`);
    assert.deepEqual(same, [], 'two charts of one talk print the same caption: a caption says what is drawn and for whom (handout.ts captionsOf)');
    assert.deepEqual(bare, []);
    assert.deepEqual(bald, [], 'a chart prints without a number or a caption: handout.ts chartName falls back to the slide\'s words');
    assert.deepEqual(bad, [], 'a caption starts with a capital and has no lower-case abbreviation, "(model)" or unit');
    // (Sites, the review's own case: the six patients' profiles each name theirs)
    const sites = await reg.loadBuiltin('sites'), html: string = h.handoutHTML(sites, [], '', await nc.deckCharts(sites));
    for (const cause of ['portal vein thrombosis', 'schistosomiasis', 'cirrhosis', 'sinusoidal obstruction syndrome', 'Budd–Chiari syndrome', 'right heart failure'])
      assert.ok(html.includes(`Pressure from gut to heart in ${cause}.`), `Sites: the profile of ${cause}`);
  } finally { await server.close(); }
});

test('a recording shown as a spectrum on one slide and as color on another is two pictures, never the first for both (B4)', async () => {
  const { keep, spectrumOf } = await import('../src/ui/tests/doppler/print-gl.ts');
  const note = {};
  keep(note, 0, 420, 'spectral.jpg');
  assert.equal(spectrumOf(note, 0, 420), 'spectral.jpg');
  assert.equal(spectrumOf(note, 1, 420), undefined, 'color has none yet: it is drawn, not borrowed');
  keep(note, 1, 420, 'color.jpg');
  assert.equal(spectrumOf(note, 1, 420), 'color.jpg');
  assert.equal(spectrumOf(note, 0, 420), 'spectral.jpg');
});

test('the FibroScan legend names the organ the slide puts the probe on, the spleen as well as the liver (B4)', () => {
  const base = { view: 'body', shot: null, lens: null, key: null, names: ['Liver'], tool: 'fibroscan' } as unknown as Parameters<typeof legendOf>[0];
  assert.match(legendOf(base).sentence, /probe over the liver/);
  assert.match(legendOf({ ...base, organ: 'spleen' }).sentence, /probe over the spleen/);
});

test('a timeline names its start by the state it begins from, never "Day 0:" in front of a state that names its own time (B4)', async () => {
  const { restWords } = await import('../src/ui/deck/figures/timeline.ts');
  const lapse = (from: string | undefined, to?: string) => ({ lapse: { days: 730, from, to, plays: true } }) as unknown as Parameters<typeof restWords>[0];
  assert.equal(restWords(lapse('Two years on', 'Six years on'), 'start'), 'Two years on');
  assert.equal(restWords(lapse('Fasting', 'After a meal'), 'start'), 'Fasting');
  assert.equal(restWords(lapse(undefined), 'start'), 'Day 0');
  assert.equal(restWords(lapse('Varices banded'), 'end'), '2 years later');
});

test('a slider\'s panels say which quantity they step, from the first value to the last (B3)', async () => {
  const { groupHTML } = await import('../src/ui/deck/handout.ts');
  const { settingOf } = await import('../src/ui/deck/figures/setting.ts');
  const panel = (v: string): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 80" width="100" height="80" data-setting="Portal vein occlusion" data-setting-value="${v}"><g></g></svg>`;
  assert.deepEqual(settingOf(panel('None')), { name: 'Portal vein occlusion', value: 'None' });
  assert.equal(settingOf('<svg viewBox="0 0 1 1"></svg>'), null);
  const html = groupHTML(['None', '¼', '½', 'Occlusive'].map(panel), 3);
  assert.match(html, /The panels step the portal vein occlusion from none to occlusive\./);
  // (panels of no slider say nothing of one)
  assert.doesNotMatch(groupHTML(['a', 'b'].map(() => '<svg viewBox="0 0 100 80" width="100" height="80"></svg>'), 4), /The panels step/);
});

test('a part letter is keyed once: a panel named by its lens is said by the lens key alone, and a split slide\'s second card line is a key line (B6)', async () => {
  const { groupHTML, handoutHTML } = await import('../src/ui/deck/handout.ts');
  const { tagPanel } = await import('../src/ui/deck/figures/group.ts');
  const base = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 80" width="100" height="80"></svg>';
  const html = groupHTML([tagPanel(base, { label: 'Origin', lens: 'origin' }), tagPanel(base, { label: 'Oxygen', lens: 'oxygen' })], 3);
  assert.doesNotMatch(html, /gp-legend-row/, 'the parts row would key a and b a second time');
  assert.equal((html.match(/<b class="gp-for">a<\/b>/g) ?? []).length, 1, 'a is keyed once');
  // (panels that say more than their lens keep their row)
  const more = groupHTML([tagPanel(base, { label: 'Day 0', lens: 'pressure' }), tagPanel(base, { label: 'Day 90', lens: 'pressure' })], 3);
  assert.match(more, /gp-legend-row/);
  // (every card's key line of a cut slide is in the key block: none is left loose in the On screen words)
  const { loadBuiltin } = await import('../src/decks/registry.ts');
  const d = (await loadBuiltin('prehepatic'))!;
  const page = handoutHTML(d);
  assert.match(page, /<div class="line-say">(?:<p>[^]*?<\/p>)*?<p>[^<]*The anticoagulant is chosen by liver function/, 'the second card\'s key line stands in the key block');
  assert.doesNotMatch(page, /<div class="screen"><p>[^<]*The anticoagulant is chosen by liver function/, 'and not as the first words of the On screen panel');
});

test('the change-from-healthy chart names its states by what changed and its caption names the last one reached (B5)', async () => {
  const { changeName, shiftData } = await import('../src/ui/charts/shift/data.ts');
  const { SHIFT_KEYS } = await import('../src/ui/charts/shift/model.ts');
  const rd = (o: Record<string, number>): Record<string, number> => Object.fromEntries(SHIFT_KEYS.map((k) => [k, o[k] ?? 10]));
  const A = rd({}), B = rd({ co: 16 }), C = rd({ co: 16, svr: 6 }), D = { ...C };
  assert.equal(changeName(A, B), 'CO up');
  assert.equal(changeName(B, C), 'SVR down');
  assert.equal(changeName(C, D), 'No change');
  assert.equal(captionFromLabel('Change from healthy: Healthy, CO 100%, SVR 100%; Compensated, CO 106%, SVR 93%; Is the heart failing?, CO 164%, SVR 55%, MAP 98%'), 'Change from healthy in cardiac output, resistance, pressure, volume and inflow. Last step: Is the heart failing?');
  const slides = ['A healthy circulation', 'What happens to the arteries?', 'Is the heart failing?'].map((title) => ({ title, tool: { kind: 'shift' } })) as never;
  const names = shiftData(slides, (j) => ({ fp: [A, B, B][j] as never })).stages.map((x) => x.name);
  assert.deepEqual(names, ['A healthy circulation', 'CO up', 'No change'], 'a state a question names is named by its change');
});

test('the cover standfirst runs the whole measure (no balancing, his 16 Dec ruling), a bold question head never hyphenates, and the objectives stand in columns by their count (B7)', async () => {
  const { CSS } = await import('../src/ui/deck/handout.ts');
  assert.match(CSS, /\.sum \{[^}]*max-width: none;[^}]*\n\s*color: var\(--ink-2\); text-wrap: wrap/, 'the standfirst takes every word a line holds, across the whole measure');
  assert.match(CSS, /\.full\.paged :is\([^)]*\bh1\b[^)]*\.q\b[^)]*\.line-say[^)]*\) \{ -webkit-hyphens: manual; hyphens: manual;/, 'bold question heads are not hyphenated (the one HEADS list)');
  assert.match(CSS, /aims ol:is\(\[data-count="2"\], \[data-count="4"\]\) \{ grid-template-columns: repeat\(2/, 'four objectives stand in two columns');
  const { loadBuiltin } = await import('../src/decks/registry.ts');
  const { handoutHTML } = await import('../src/ui/deck/handout.ts');
  for (const id of ['sites', 'hvpg', 'tips-complete']) {
    const d = (await loadBuiltin(id))!, html = handoutHTML(d);
    assert.match(html, new RegExp(`<ol data-count="${d.objectives.length}">`), `${id}: the count is on the list`);
  }
});

test('a compare panel that is not the slide\'s own case says so in its caption, in every talk (design lead, 14 Dec 2026)', async () => {
  const { builtinDecks, lazyDecks, loadBuiltin } = await import('../src/decks/registry.ts');
  const { figureAsks } = await import('../src/ui/deck/figures/blocks.ts');
  const { buttonStates, stampState } = await import('../src/ui/deck/figures/states.ts');
  const { groupHTML } = await import('../src/ui/deck/handout.ts');
  const { readOther, tagPanel } = await import('../src/ui/deck/figures/group.ts');
  const ids = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
  let marked = 0, own = 0;
  for (const id of ids) {
    const d = (await loadBuiltin(id))!;
    for (const a of figureAsks(d).filter((x) => x.button)) {
      const s = d.slides.find((x) => x.id === a.slide)!, st = buttonStates(s)!.find((x) => x.k === a.button!.k)!;
      const opt = s.controls!.compare!.opts[st.k]!;
      // (the ask carries what the state says; the own button, a lens and a unit are the slide's own case looked at: no mark)
      assert.equal(a.button!.other ?? null, st.other, `${id}/${a.slide}/${st.label}: the ask carries the button's mark`);
      if (st.own || opt.how === 'lens' || opt.how === 'unit' || opt.how === 'stain') { assert.equal(st.other, null, `${id}/${a.slide}/${st.label}: the slide's own case needs no mark`); own++; continue; }
      if (opt.preset || opt.patient) assert.equal(st.other, 'patient', `${id}/${a.slide}/${st.label}: a patient of its own says so`);
      else assert.equal(st.other, null, `${id}/${a.slide}/${st.label}: the same patient with another thing done is named by its own words, not marked as another patient`);
      if (st.other) {
        marked++;
        // (the panel carries the mark, and the group's caption prints it after the panel's words)
        const base = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 80" width="100" height="80"></svg>';
        const panel = stampState(tagPanel(base, { label: a.button!.label, lens: a.lens }), a);
        assert.equal(readOther(panel), st.other);
        const ownPanel = stampState(tagPanel(base, { label: 'Own', lens: a.lens }), { ...a, button: { ...a.button!, own: true, other: undefined } });
        const html = groupHTML([ownPanel, panel], 2);
        const word = 'another patient';
        assert.match(html, new RegExp(`\\(${word}\\)`), `${id}/${a.slide}/${st.label}: the caption says ${word}`);
        assert.equal((html.match(/another (patient|case)/g) ?? []).length, 1, 'only the other panel says it');
      }
    }
  }
  assert.ok(marked >= 20 && own >= 60, `${marked} marked panels, ${own} own/lens/unit panels`);
  // (the design lead's case: the TIPS Doppler's stenosis row; the slide is on the distal stenosis, the mid-stent one is another patient)
  const t = (await loadBuiltin('tips-doppler'))!, narrow = t.slides.find((s) => s.id === 'narrow')!;
  assert.deepEqual(buttonStates(narrow)!.map((b) => [b.label, b.other]), [['Proximal stenosis', 'patient'], ['Mid-stent stenosis', 'patient'], ['Distal stenosis', null]]);
});

test('a study\'s card is a table of the study: "Table N", the citation and what it found (history, design lead 15 Dec 2026)', async () => {
  const { captionFromLabel } = await import('../src/ui/deck/figures/chart-caption.ts');
  const label = 'Lebrec 1981, N Engl J Med. Who: 74 patients with cirrhosis. Counted: Patients free of recurrent GI bleeding. Found: Free of rebleeding at one year: 96% on propranolol, 50% on placebo. Limit: A small trial.';
  assert.equal(captionFromLabel(label), 'Lebrec 1981, N Engl J Med. Free of rebleeding at one year: 96% on propranolol, 50% on placebo');
  assert.equal(captionFromLabel('Garcia-Tsao 1985, Hepatology. Who: 93 patients with alcohol-associated cirrhosis'), 'Garcia-Tsao 1985, Hepatology', 'a card with no finding is named by its citation');
  const { createServer } = await import('vite');
  ensureChartsBaked();
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
  try {
    const nc = await server.ssrLoadModule('/src/ui/deck/notes-charts.ts');
    const reg = await server.ssrLoadModule('/src/decks/registry.ts');
    const h = await server.ssrLoadModule('/src/ui/deck/handout.ts');
    const d = await reg.loadBuiltin('history');
    const html: string = h.handoutHTML(d, [], '', await nc.deckCharts(d));
    const tables = [...html.matchAll(/<b class="tk-no">Table (\d+)<\/b><span class="fk-name">([^<]*)<\/span>/g)];
    assert.ok(tables.length >= 11, `${tables.length} study tables`);
    assert.deepEqual(tables.map((m) => Number(m[1])), tables.map((_, i) => i + 1), 'one sequence');
    assert.ok(tables.every((m) => /^ \S+ \d{4}, [^.]+\. \S/.test(m[2]!)), 'each says its citation and then what it found');
    assert.doesNotMatch(html, /<b class="fk-no">Fig\. \d+<\/b><span class="fk-name"> (?:Lebrec|Garcia-Tsao) /, 'no study is a figure');
  } finally { await server.close(); }
});

test('a legend\'s sentence says how the view is seen, never the title\'s own words again ("Liver lobule. A liver lobule in section")', () => {
  const none = { lens: null, key: null, names: [] as string[] };
  const ins = [{ view: 'lobule' }, { view: 'sinusoid' }, { view: 'circuit' }, { shot: 'route' }, { shot: 'free' }, { shot: 'wedge' }, { shot: 'hvpg' }, { tool: 'stent', view: 'body', close: true }];
  for (const i of ins) {
    const l = legendOf({ ...none, ...i } as Parameters<typeof legendOf>[0]);
    const long = l.title.toLowerCase().split(/\W+/).filter((w) => w.length >= 5);
    for (const w of long) assert.ok(!l.sentence.toLowerCase().includes(w), `"${w}" of the title "${l.title}" is said again: ${l.sentence}`);
  }
});

test('names are read from a figure whose name groups carry an anchor, a marker or a rank (hvpg Figs. 2 and 17 read none and were captioned the portal veins)', () => {
  const svg = `<svg>${name('0 5 60 16 12', anchored, 'IVC', '7', 'mmHg')}${name('0 40 60 16 12', ranked, 'Left', 'hepatic', 'vein', '24')}${name('0 70 60 16 12', marked, 'RIGHT ATRIUM')}</svg>`;
  assert.deepEqual(namesOf(svg), ['IVC', 'left hepatic vein', 'right atrium']);
});

test('what is no structure is no name: "No reading" and the unit that ends a long reading', () => {
  const svg = `<svg>${name('0 5 60 16 12', anchored, 'No', 'reading')}${name('0 40 60 16 12', '', 'mmHg', 'above', 'healthy')}${name('0 70 60 16 12', '', 'Right', 'hepatic', 'vein', '23')}</svg>`;
  assert.deepEqual(namesOf(svg), ['right hepatic vein']);
});

test('a close view of the hepatic veins and the heart is not captioned the portal veins, though it names the esophagus or the right atrium', () => {
  const key = keyModel('pressure', 'light');
  const l = legendOf({ view: 'body', lens: 'pressure', key, names: ['esophagus', 'right atrium', 'IVC', 'right hepatic vein'] });
  assert.equal(l.title, 'Right atrium, IVC and right hepatic vein, pressure');
  assert.match(l.sentence, /^Shown close up/);
  // (a vein of the portal system keeps the portal caption, and so does a figure that names only organs: a wide picture of the abdomen)
  assert.equal(legendOf({ view: 'body', lens: 'pressure', key, names: ['esophagus', 'right atrium', 'PV', 'stomach'] }).title, 'Portal circulation, pressure');
  assert.equal(legendOf({ view: 'body', lens: 'pressure', key, names: ['liver', 'spleen'] }).title, 'Portal circulation, pressure');
  // (a close shot that names no portal vein says only that it is close)
  assert.match(legendOf({ view: 'body', lens: 'pressure', key, names: ['liver'], close: true }).sentence, /^A close view, seen from the front/);
  assert.match(legendOf({ view: 'body', lens: 'pressure', key, names: ['portal vein'], close: true }).sentence, /^A close view of the portal veins/);
});

test('a slide that names its catheter shot is captioned by the shot, whatever view the figure was drawn in (hvpg Fig. 2)', () => {
  const key = keyModel('pressure', 'light');
  const free = legendOf({ view: 'body', shot: 'free', lens: 'pressure', key, names: ['IVC', 'FHVP'] });
  assert.equal(free.title, 'Hepatic veins, pressure');
  assert.match(free.sentence, /^With the inferior vena cava and the catheter tip free/);
  assert.equal(legendOf({ view: 'body', shot: 'route', lens: null, key: null, names: [] }).title, 'Catheter route');
  // (a slide with a shot that no caption words keeps the view's own)
  assert.equal(legendOf({ view: 'body', shot: 'other', lens: null, key: null, names: [] }).title, 'Portal circulation');
});

test('the lobule under the trichrome stain is captioned as the stain, with no pressure scale and no artery (lobule Fig. 4, ncph Fig. 10)', () => {
  const l = legendOf({ view: 'lobule', lens: 'stain', stain: true, key: null, names: ['central vein'] });
  assert.equal(l.title, 'Liver lobule, trichrome stain');
  assert.match(l.sentence, /^Seen in section; the collagen is blue and the hepatocytes pink\.$/);
  assert.doesNotMatch(`${l.title} ${l.sentence}`, /pressure|artery|arteriole/);
  assert.equal(legendOf({ view: 'lobule', lens: 'pressure', key: keyModel('pressure', 'light'), names: [] }).title, 'Liver lobule, pressure');
});

