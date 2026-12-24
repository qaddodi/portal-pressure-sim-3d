// The instruments in the printed notes are figures of the page, not cards (owner, 14 Dec 2026): a pressure tracing stands on the paper with no plate behind it, a Doppler is the app's own
// picture in a rounded black image, and each carries a textbook caption: what is plotted against what, never a reading (docs/approved/notes-charts.md, Instruments as figures).
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { ensureChartsBaked } from './baked-decks.ts';
import { frameSvg } from '../src/ui/charts/svg.ts';

const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
after(() => server.close());
// (notes-charts.ts reads the cards' .tsx: loaded through vite, as the card-layer tests do)
const { instrumentCaption, onThePage, dropHead } = await server.ssrLoadModule('/src/ui/deck/notes-charts.ts') as typeof import('../src/ui/deck/notes-charts.ts');

const PLATE = '<rect x="0" y="0" width="330" height="190" rx="12" fill="rgba(245,240,230,1)" stroke="none"/>';

test('a tracing prints without the monitor\'s plate, and only that rect goes', () => {
  const svg = `<svg viewBox="0 0 330 190">${PLATE}<rect x="36" y="166" width="282" height="1" fill="red"/><text>WHVP</text></svg>`;
  const out = onThePage(svg);
  assert.ok(!out.includes('rx="12"'), 'the rounded plate is gone');
  assert.ok(out.includes('<rect x="36" y="166"'), 'the grid stays');
  assert.equal(onThePage(out), out, 'a second pass changes nothing');
  assert.equal(onThePage('<svg><rect x="3" y="0" width="10" height="10" rx="12"/></svg>'), '<svg><rect x="3" y="0" width="10" height="10" rx="12"/></svg>', 'a rect that is not the whole box stays');
});

test('a frame\'s picture is one image under its shapes, its corners rounded, and its caption travels on the svg', () => {
  const svg = frameSvg({ w: 330, h: 200, shapes: [], label: 'x', caption: 'A caption: velocity (cm/s) against time.', picture: { href: 'data:image/jpeg;base64,AAAA', x: 0, y: 0, w: 330, h: 200, r: 12 } }, 'p1');
  assert.match(svg, /<clipPath id="p1p"><rect [^>]*rx="12"\/><\/clipPath><image href="data:image\/jpeg;base64,AAAA"[^>]*clip-path="url\(#p1p\)"\/>/);
  assert.match(svg, /data-caption="A caption: velocity \(cm\/s\) against time\."/);
});

test('an instrument caption says what is plotted, never a reading or an app word', () => {
  const heads: [string, string, string][] = [['hvpg', 'x', 'FHVP'], ['hvpg', 'x', 'WHVP'], ['hvpg', 'x', 'HVPG'], ['reading', 'PV 22.6 mmHg, HV 7.6 mmHg, EUS-PPG 15.0 mmHg.', 'EUS-PPG'],
    ['reading', 'IVC 7.1 mmHg, PV 22.8 mmHg, PPG 15.7 mmHg.', 'PPG'], ['reading', 'x', ''], ['fibroscan', 'Liver stiffness 12.4 kPa on Baveno VIII\'s rule of five: Suggests cACLD.', ''],
    ['fibroscan', 'Spleen stiffness 40 kPa', ''], ['fibroscan', 'Liver elastogram', 'map'], ['fibroscan', 'Spleen elastogram', 'map']];
  const seen = new Set<string>();
  for (const [kind, label, head] of heads) {
    const c = instrumentCaption(kind, label, head);
    assert.ok(c.length > 20, `${kind}/${head}: a caption`);
    assert.ok(!/\d/.test(c.replace(/\bBaveno VIII\b/, '').replace(/\(mmHg\)|\(kPa\)/g, '')), `${kind}/${head}: no reading in it: ${c}`);
    assert.ok(!/\b(card|tile|button|slider|tap|slide|chart|monitor)\b/i.test(c), `${kind}/${head}: no app word: ${c}`);
    seen.add(c);
  }
  assert.ok(seen.size >= 9, 'free, wedged, gradient, EUS, catheter, liver and spleen (bar and map) each read differently');
  assert.equal(instrumentCaption('doppler', '', ''), '', 'the Doppler\'s own caption comes from its frame');
});

test('every instrument picture the notes print on the instrument talks has its caption and no plate', { timeout: 300_000 }, async () => {
  ensureChartsBaked();
  {
    const nc = await server.ssrLoadModule('/src/ui/deck/notes-charts.ts');
    const reg = await server.ssrLoadModule('/src/decks/registry.ts');
    const { copiedOf } = await server.ssrLoadModule('/src/decks/hp/copied-of.ts');
    const bad: string[] = [];
    let n = 0;
    for (const id of ['hvpg', 'doppler', 'stiffness', 'tips-doppler']) {
      const d = await reg.loadBuiltin(id), charts: Map<string, string[]> = await nc.deckCharts(d), cs = copiedOf(id).slides as { tool?: { kind?: string } }[];
      d.slides.forEach((s: { id: string }, i: number) => {
        const kind = cs[i]?.tool?.kind ?? '';
        if (!['hvpg', 'reading', 'doppler', 'fibroscan'].includes(kind)) return;
        for (const svg of charts.get(s.id) ?? []) {
          n++;
          const cap = /^<svg [^>]*data-caption="([^"]*)"/.exec(svg)?.[1];
          if (!cap) bad.push(`${id}/${s.id} (${kind}): no caption`);
          if (kind !== 'doppler' && /^<svg [^>]*>(<rect [^>]*rx="12")/.test(svg)) bad.push(`${id}/${s.id} (${kind}): the monitor's plate is printed`);
        }
      });
    }
    assert.ok(n >= 20, `${n} instrument pictures walked`);
    assert.deepEqual(bad, []);
  }
});

test('a catheter run prints its whole tracing once, on its last slide, and each map says whose it is', { timeout: 300_000 }, async () => {
  const nc = await server.ssrLoadModule('/src/ui/deck/notes-charts.ts') as typeof import('../src/ui/deck/notes-charts.ts');
  const reg = await server.ssrLoadModule('/src/decks/registry.ts');
  const { copiedOf } = await server.ssrLoadModule('/src/decks/hp/copied-of.ts');
  const d = await reg.loadBuiltin('hvpg');
  const early = nc.earlierSteps(d, copiedOf('hvpg'));
  assert.deepEqual([...early].sort(), ['free', 'wedge', 'wedge-leak'],
    'the free and wedge slides of a run print nothing, nor the leaking wedge between its low result and the re-wedge: the result slides print the whole record');
  const c = nc.instrumentCaption('fibroscan', 'Liver elastogram', 'map', { named: ', case 1: untreated hepatitis C', zone: ': the reading falls in the zone "suggests cACLD"' });
  assert.match(c, /elastography, case 1: untreated hepatitis C: the shear wave/);
  assert.match(c, /rule of five: the reading falls in the zone "suggests cACLD"\.$/);
});

test('a Doppler that records no flow prints no box; the slide\'s words say so instead', { timeout: 300_000 }, async () => {
  ensureChartsBaked();
  const nc = await server.ssrLoadModule('/src/ui/deck/notes-charts.ts') as typeof import('../src/ui/deck/notes-charts.ts');
  const reg = await server.ssrLoadModule('/src/decks/registry.ts');
  const d = await reg.loadBuiltin('ascites'), charts = await nc.deckCharts(d);
  assert.equal((charts.get('bc') ?? []).length, 0, 'no black box for the shut hepatic vein');
  assert.match(nc.noFlowLines('ascites').get('bc') ?? '', /^No flow is recorded on Doppler in the .+\.$/);
});

test('the scope\'s caption says the view and what it shows in a textbook\'s words, never a measurement', async () => {
  const { scopeCaption, scopeInput } = await server.ssrLoadModule('/src/ui/tests/endo/print.ts') as typeof import('../src/ui/tests/endo/print.ts');
  assert.equal(scopeCaption({ present: true, grade: 'Large', redOn: true, bands: 0 }), 'Endoscopic view of the distal esophagus: large varices, with red wale marks.');
  assert.equal(scopeCaption({ present: true, grade: 'Small', redOn: false, bands: 0 }), 'Endoscopic view of the distal esophagus: small varices, without red wale marks.');
  assert.equal(scopeCaption({ present: false, grade: 'None', redOn: false, bands: 0 }), 'Endoscopic view of the distal esophagus: no varices.');
  assert.match(scopeCaption({ present: false, grade: 'None', redOn: false, bands: 4 }), /varices flattened by banding; 4 bands are in place\.$/);
  assert.equal(scopeInput(null, null, { air: 0, red: null, readings: false }), null, 'no model frame: nothing to draw');
});

test('the instruments drawn with the figures are laid with their slide\'s charts and leave the figures as they were', async () => {
  const { withInstruments } = await server.ssrLoadModule('/src/ui/deck/figures/instrument-merge.ts') as typeof import('../src/ui/deck/figures/instrument-merge.ts');
  const { isFigureMsg } = await server.ssrLoadModule('/src/ui/deck/figures/protocol.ts') as typeof import('../src/ui/deck/figures/protocol.ts');
  const figs = new Map([['a', '<svg>A</svg>'], ['scope:b', '<svg>S</svg>']]), charts = new Map([['c', ['<svg>C</svg>']]]);
  const r = withInstruments(charts, figs);
  assert.deepEqual([...(r.figures ?? [])], [['a', '<svg>A</svg>']]);
  assert.deepEqual(r.charts?.get('b'), ['<svg>S</svg>']);
  assert.deepEqual(r.charts?.get('c'), ['<svg>C</svg>'], 'the slide charts stay');
  assert.equal(withInstruments(charts, new Map([['a', '<svg>A</svg>']])).figures?.get('a'), '<svg>A</svg>', 'no instrument: untouched');
  assert.ok(isFigureMsg({ nf: 'extra', key: 'scope:b', svg: '<svg>S</svg>' }));
  assert.ok(!isFigureMsg({ nf: 'extra', key: 'b', svg: '<svg>S</svg>' }), 'only an instrument key');
});

test('every scope slide of the talks is found, including endoscopy sections whose data card is not the scope', async () => {
  const reg = await server.ssrLoadModule('/src/decks/registry.ts');
  const { scopeSlidesOf } = await server.ssrLoadModule('/src/ui/deck/figures/instruments.ts') as typeof import('../src/ui/deck/figures/instruments.ts');
  const eso = scopeSlidesOf(await reg.loadBuiltin('endoscopy'));
  assert.ok(eso.length >= 6, `all endoscopy talk scope slides are found (${eso.length})`);
  assert.ok(eso.every((x) => x.tool.kind === 'scope'));
  const vb = scopeSlidesOf(await reg.loadBuiltin('variceal-bleed'));
  assert.ok(vb.some((x) => x.slide === 'band') && vb.some((x) => x.slide === 'tear') && vb.some((x) => x.slide === 'controlled'),
    `variceal-bleed prints scope pictures on its endoscopy and bleeding slides (${vb.map((x) => x.slide).join(', ')})`);
  const b72 = scopeSlidesOf(await reg.loadBuiltin('bleed-72h'));
  assert.ok(b72.some((x) => x.slide === 'scope'), 'bleed-72h prints a scope picture on its endoscopy slide');
});

test('the abdomen is a drawing of the belly: its outline stays in its box, the fluid fills to the level the volume gives, the pressure scale stands beside it', async () => {
  const ab = await server.ssrLoadModule('/src/ui/tests/abdomen/print.ts') as typeof import('../src/ui/tests/abdomen/print.ts');
  const { abView } = await server.ssrLoadModule('/src/ui/tests/abdomen/model.ts') as typeof import('../src/ui/tests/abdomen/model.ts');
  const { paletteOf } = await server.ssrLoadModule('/src/ui/charts/palette.ts') as typeof import('../src/ui/charts/palette.ts');
  const { paperPalette } = await server.ssrLoadModule('/src/ui/charts/paper-ink.ts') as typeof import('../src/ui/charts/paper-ink.ts');
  const { frameSvg: fsvg } = await server.ssrLoadModule('/src/ui/charts/svg.ts') as typeof import('../src/ui/charts/svg.ts');
  const pts = ab.bellyOutline(200);
  assert.ok(pts.every((v) => v >= -0.001 && v <= 200.001), 'the outline stays inside its box');
  const fluid = ab.below(pts, 100), ys = fluid.filter((_, i) => i % 2);
  assert.ok(ys.length >= 6 && Math.min(...ys) >= 99.999, 'the fluid is the part of the belly below its level');
  assert.deepEqual(ab.below(pts, 201), [], 'a level under the belly holds none');
  const v = abView({ ascites: { volume: 5900, grade: 3, iap: 14, ratePerDay: 0, totalProtein: 1.2, albumin: 1.0 } }, { albumin: 3 }, null, null)!;
  const svg = fsvg(ab.abdomenFrame(v, paperPalette(paletteOf('light'))), 'ab1');
  assert.match(svg, /data-caption="Abdomen with ascites: the fluid fills the abdomen/);
  assert.match(svg, /5\.9 L/);
  assert.match(svg, />mmHg</, 'the pressure scale is drawn beside it');
  assert.doesNotMatch(ab.abdomenCaption(v), /\b(card|tile|button|slider|tap|dial|slide|model)\b/i, 'textbook words');
  const none = abView({ ascites: { volume: 0, grade: 0, iap: 6, ratePerDay: 0, totalProtein: 0, albumin: 0 } }, { albumin: 3 }, null, null)!;
  assert.match(ab.abdomenCaption(none), /no free fluid/);
});

// A monitor on paper is a figure with a caption, not a card with a title (owner's art direction, 14 Dec 2026, item 17: Fig. 6 of the HVPG talk printed "HVPG   CATHETER TIP PRESSURE · mmHg" over the plot
// and the caption under it): the head line is left off, the unit stands on the axis, and the band the head held is cropped so no gap is left. The app's card keeps its head.
const HEADED = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 190" width="420" height="190" style="aspect-ratio: 420 / 190" role="img" aria-label="x">`
  + `<text x="93.38" y="25" font-size="13" font-weight="600" text-anchor="start" dominant-baseline="alphabetic" fill="red">CATHETER TIP PRESSURE · mmHg</text>`
  + `<text x="36" y="25" font-size="15" font-weight="700" text-anchor="start" dominant-baseline="alphabetic" fill="red">HVPG</text>`
  + `<rect x="36" y="166" width="372" height="1" fill="grey" stroke="none"/><text x="15" y="166.5" font-size="13" font-weight="500" text-anchor="start" dominant-baseline="central" fill="ink">0</text>`
  + `<rect x="36" y="126" width="372" height="1" fill="grey" stroke="none"/><text x="15" y="126.5" font-size="13" font-weight="500" text-anchor="start" dominant-baseline="central" fill="ink">10</text>`
  + `<rect x="36" y="65" width="372" height="1" fill="grey" stroke="none"/><path d="M39 136L94 138" fill="none"/></svg>`;

test('a monitor prints with no head line: its words and its one-word title go, the unit moves to the axis, the empty band is cropped', () => {
  const out = dropHead(HEADED);
  assert.ok(!/CATHETER TIP PRESSURE/.test(out) && !/>HVPG</.test(out), 'no head line, no title word');
  assert.match(out, /<text x="15" y="49" [^>]*dominant-baseline="central"[^>]*>mmHg<\/text>/, 'the unit stands over the axis numbers, in their type');
  assert.match(out, /^<svg [^>]*viewBox="0 0 420 158" width="420" height="158" style="aspect-ratio: 420 \/ 158"/, 'the box says the cropped shape: the band the head held is gone');
  assert.match(out, /<g transform="translate\(0 -32\)">.*<\/g><\/svg>$/, 'the drawing is moved up by what was cut');
  assert.equal(dropHead(out), out, 'a second pass changes nothing');
  const bare = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 330 200" width="330" height="200" style="aspect-ratio: 330 / 200"><text x="5" y="5">Liver stiffness</text></svg>';
  assert.equal(dropHead(bare), bare, 'a picture with no head line (a Doppler, an elastogram) is as it was');
});

test('a step keeps its reading, a name beside its number, and loses only the card\'s title', () => {
  const read = HEADED.replace('</svg>', '<text x="408" y="50" font-size="26" font-weight="700" text-anchor="end" dominant-baseline="alphabetic" fill="red">22.6</text></svg>').replace('>HVPG<', '>PV<');
  const out = dropHead(read);
  assert.ok(!/CATHETER TIP PRESSURE/.test(out), 'the title goes');
  assert.ok(out.includes('>PV</text>') && out.includes('>22.6</text>'), 'the reading and its name stay');
  assert.ok(out.includes('>mmHg</text>'), 'the unit is on the axis');
});

test('no monitor of any talk prints its card\'s head line, and each prints its unit on the axis', { timeout: 600_000 }, async () => {
  ensureChartsBaked();
  const nc = await server.ssrLoadModule('/src/ui/deck/notes-charts.ts');
  const reg = await server.ssrLoadModule('/src/decks/registry.ts');
  const { copiedOf } = await server.ssrLoadModule('/src/decks/hp/copied-of.ts');
  const ids: string[] = [...new Set([...reg.builtinDecks().map((x: { id: string }) => x.id), ...reg.lazyDecks().map((x: { id: string }) => x.id)])];
  const bad: string[] = [];
  let n = 0;
  for (const id of ids) {
    const d = await reg.loadBuiltin(id);
    if (!d) continue;
    const kinds = new Map<string, string>();
    ((copiedOf(id)?.slides ?? []) as { id: string; tool?: { kind?: string } }[]).forEach((c) => { if (c.tool?.kind === 'hvpg' || c.tool?.kind === 'reading') kinds.set(c.id, c.tool.kind); });
    if (!kinds.size) continue;
    const charts: Map<string, string[]> = await nc.deckCharts(d);
    for (const [sid, pics] of charts) {
      if (!kinds.has(sid.split('#')[0]!)) continue;
      for (const svg of pics) {
        n++;
        const at = `${id}/${sid}`;
        // (the strip the page may set across both columns is the same picture drawn wide: it carries the same rule)
        for (const one of [svg, ...(/ data-strip="([^"]*)"/.exec(svg) ? [(/ data-strip="([^"]*)"/.exec(svg)![1]!).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&')] : [])]) {
          if (/>[A-Z][A-Z ,\-]*· mmHg<\/text>/.test(one)) bad.push(`${at}: the card's head line is printed`);
          if (!/>mmHg<\/text>/.test(one)) bad.push(`${at}: no unit on the axis`);
          const box = /^<svg [^>]*viewBox="0 0 ([\d.]+) ([\d.]+)" width="([\d.]+)" height="([\d.]+)" style="aspect-ratio: ([\d.]+) \/ ([\d.]+)"/.exec(one);
          if (!box || box[1] !== box[3] || box[1] !== box[5] || box[2] !== box[4] || box[2] !== box[6]) bad.push(`${at}: the box and its aspect ratio disagree`);
          // (nothing is left over the plot: the top of the picture holds the unit, a title word with its reading, or the axis, never a blank band over 40 px)
          const first = Math.min(...[...one.matchAll(/<text x="[\d.]+" y="([\d.]+)"/g)].map((m) => Number(m[1])));
          const cut = Number(/translate\(0 -(\d+)\)/.exec(one)?.[1] ?? 0);
          if (first - cut > 50) bad.push(`${at}: a ${Math.round(first - cut)} px gap above the first word`);
        }
      }
    }
  }
  assert.ok(n >= 10, `${n} monitor pictures walked`);
  assert.deepEqual(bad, []);
});
