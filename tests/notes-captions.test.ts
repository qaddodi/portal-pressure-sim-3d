// The captions of the printed Lecture notes name what is shown and for whom, say each thing once, name the view that is drawn, and name every picture of a figure (owner's art-direction
// review of the printed notes, 14 Dec 2026, items 2, 9, 28 and 35: seven profiles of one talk captioned "Pressure from gut to heart"; a close view whose title and sentence list the same
// names; the stent's close-up captioned "the portal veins in the abdomen"; a two-picture figure captioned for one). The pure parts first, then the rule over every talk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { ensureChartsBaked } from './baked-decks.ts';
import { CLOSE_HALF, chartSubject, isCloseShot, legendOf, midSentence, slideCause } from '../src/ui/deck/figures/legend.ts';
import { chartName, pictureCaption } from '../src/ui/deck/handout.ts';
import { keyModel } from '../src/scene/labels/key.ts';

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
  assert.equal(chartSubject(profile, { site: 'pre' }), 'portal vein thrombosis');
  assert.equal(chartSubject(profile, { site: 'post' }), 'Budd–Chiari syndrome');
  assert.equal(slideCause({ title: 'Right heart failure' }), 'right heart failure');
  assert.equal(slideCause({ title: 'Where does the pressure fall?' }), '');
  assert.equal(midSentence('Cirrhosis'), 'cirrhosis');
  assert.equal(midSentence('SOS'), 'SOS');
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
  assert.match(stent.sentence, /^The stent in the liver, seen close up from the front/);
  assert.ok(!/in the abdomen/.test(stent.sentence));
  const close = legendOf({ view: 'body', lens: 'flow', key: keyModel('flow', 'light'), names: ['portal vein'], close: true });
  assert.match(close.sentence, /^A close view of the portal veins/);
  assert.ok(!/in the abdomen/.test(close.sentence));
  // (the whole figure keeps its sentence)
  assert.match(legendOf({ view: 'body', lens: 'flow', key: keyModel('flow', 'light'), names: ['portal vein'], close: false }).sentence, /^The portal veins in the abdomen/);
});

test('over every talk, no two chart captions of one talk read the same, and a profile names its patient', { timeout: 600_000 }, async () => {
  ensureChartsBaked();
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
  try {
    const nc = await server.ssrLoadModule('/src/ui/deck/notes-charts.ts');
    const reg = await server.ssrLoadModule('/src/decks/registry.ts');
    const h = await server.ssrLoadModule('/src/ui/deck/handout.ts');
    const IDS: string[] = [...new Set([...reg.builtinDecks().map((x: { id: string }) => x.id), ...reg.lazyDecks().map((x: { id: string }) => x.id)])];
    const same: string[] = [], bare: string[] = [];
    let captions = 0;
    for (const id of IDS) {
      const d = await reg.loadBuiltin(id), charts: Map<string, string[]> = await nc.deckCharts(d);
      const html: string = h.handoutHTML(d, [], '', charts);
      const caps = [...html.matchAll(/<p class="pic-cap"><b class="fk-no">Fig\. \d+<\/b><span class="fk-name">([^<]*)<\/span>/g)].map((m) => m[1]!.trim());
      captions += caps.length;
      const seen = new Set<string>();
      for (const c of caps) { if (seen.has(c)) same.push(`${id}: ${c}`); seen.add(c); }
      // (more than one profile in a talk: each says whose it is, or is the one for no named patient, the healthy reference)
      const profiles = caps.filter((c) => /^Pressure from gut to heart/.test(c));
      if (profiles.length > 1) for (const c of profiles) if (c === 'Pressure from gut to heart.' && profiles.filter((x) => x === c).length > 1) bare.push(`${id}: ${c}`);
    }
    assert.ok(captions > 150, `${captions} captions read`);
    assert.deepEqual(same, [], 'two charts of one talk print the same caption: a caption says what is drawn and for whom (handout.ts captionsOf)');
    assert.deepEqual(bare, []);
    // (Sites, the review's own case: the six patients' profiles each name theirs)
    const sites = await reg.loadBuiltin('sites'), html: string = h.handoutHTML(sites, [], '', await nc.deckCharts(sites));
    for (const cause of ['portal vein thrombosis', 'schistosomiasis', 'cirrhosis', 'sinusoidal obstruction syndrome', 'Budd–Chiari syndrome', 'right heart failure'])
      assert.ok(html.includes(`Pressure from gut to heart in ${cause}.`), `Sites: the profile of ${cause}`);
  } finally { await server.close(); }
});
