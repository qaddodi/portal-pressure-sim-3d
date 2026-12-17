// A printed figure's legend says what the picture shows, read off the picture itself (notes review of the core 12 talks, 17 Dec 2026: Ascites Figs 3, 9 and 15 were captioned "Liver lobule ...
// seen in section" and "Hepatic sinusoid" under the whole abdomen; Stiffness Fig. 8 carried the elastogram's caption under the endoscopy circle; Varices Fig. 10 said "without red wale marks"
// under streaks). The view and the lens the picture was drawn in ride on its root (`data-view`, `data-drawn-lens`: figures/group.ts tagView, set by in-app.ts drawFigure from the scene),
// never the view its slide asks for: a slide's beats change both. The rule is pinned over every figure of every talk, single and grouped.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { figureAsks } from '../src/ui/deck/figures/blocks.ts';
import { readDrawnLens, readView, tagArtery, tagPanel, tagView } from '../src/ui/deck/figures/group.ts';
import { handoutHTML, pictureCaption, picturesApart } from '../src/ui/deck/handout.ts';
import { createServer } from 'vite';
import { RED_FULL, RED_SEEN, redDrawn, scopeCaption } from '../src/ui/tests/endo/print.ts';

/** notes-charts.ts draws React cards (.tsx): read it through the dev server's loader, as tests/notes-captions.test.ts does. */
async function instrumentCaptionOf(): Promise<typeof import('../src/ui/deck/notes-charts.ts')['instrumentCaption']> {
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
  try { return ((await server.ssrLoadModule('/src/ui/deck/notes-charts.ts')) as typeof import('../src/ui/deck/notes-charts.ts')).instrumentCaption; } finally { await server.close(); }
}

const IDS = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
const VIEWS = ['body', 'lobule', 'sinusoid', 'circuit'] as const;
const TITLE = { body: /^Portal circulation/, lobule: /^Liver lobule/, sinusoid: /^Hepatic sinusoid/, circuit: /^Portal circuit/ } as const;

test('the view and the lens a picture was drawn in ride on its root, and survive the other tags', () => {
  const svg = '<svg viewBox="0 0 10 10"><g/></svg>';
  assert.equal(readView(svg), null);
  assert.equal(readDrawnLens(svg), null);
  const t = tagPanel(tagArtery(tagView(svg, 'sinusoid', 'heat'), 'artery'), { label: 'Day 0', lens: 'flow' });
  assert.equal(readView(t), 'sinusoid');
  assert.equal(readDrawnLens(t), 'heat', 'the panel tag has its own `data-lens`');
  assert.equal(readView(tagView(t, 'body', 'pressure')), 'body', 'drawn again, replaced');
  assert.equal(readView(tagView(t, 'nonsense')), null, 'a view that is not one of the four is no view');
});

test('every figure of every talk is captioned for the view and the lens it was drawn in, whatever view its slide asks for', async () => {
  let single = 0, grouped = 0;
  for (const id of IDS) {
    const d = (await loadBuiltin(id))!;
    const asks = figureAsks(d);
    // (a different view for each figure: the slide's own is never the one tagged for most)
    const view = new Map(asks.map((a, i) => [a.block, VIEWS[(i + 1) % VIEWS.length]!]));
    const figs = new Map(asks.map((a) => {
      const svg = tagView(`<svg data-fig="${a.block}" viewBox="0 0 340 280"><text>Portal vein 21.0</text></svg>`, view.get(a.block), 'heat');
      return [a.block, a.label || a.button ? tagPanel(svg, { label: a.label ?? 'b', lens: null }) : svg];
    }));
    const html = handoutHTML(d, [], '', undefined, figs);
    for (const fig of html.split(/<figure class="fig/).slice(1)) {
      const body = fig.slice(0, fig.indexOf('</figure>')), ids = [...body.matchAll(/data-fig="([^"]+)"/g)].map((m) => m[1]!);
      const title = /<b class="fk-title">([^<]*)<\/b>/.exec(body)?.[1] ?? '';
      if (!title || !ids.length) continue;
      const first = view.get(ids[0]!)!;
      // (a stent, the FibroScan and a close view of other structures name what they show in place of the view's own name: the rule is for the plain legend)
      const named = /^(?:Portal circulation|Liver lobule|Hepatic sinusoid|Portal circuit)/.test(title);
      if (named) assert.match(title, TITLE[first], `${id} ${ids[0]}: drawn as ${first}, captioned "${title}"`);
      assert.match(title, /congestion/, `${id} ${ids[0]}: drawn in the congestion lens, captioned "${title}"`);
      if (ids.length > 1) grouped++; else single++;
    }
  }
  assert.ok(single > 100 && grouped > 20, `${single} single figures and ${grouped} groups checked`);
});

test('a picture with no tag is captioned from its slide, as before', async () => {
  const d = (await loadBuiltin('ascites'))!;
  const hf = figureAsks(d).find((a) => a.slide === 'hf')!;
  const html = handoutHTML(d, [], '', undefined, new Map([[hf.block, `<svg data-fig="${hf.block}" viewBox="0 0 340 280"><text>Sinusoids 18.4</text></svg>`]]));
  assert.match(html, /Hepatic sinusoid/);
});

test('a figure of several kinds of picture under one number says what each is, in the order they print (Stiffness Fig. 8)', async () => {
  const instrumentCaption = await instrumentCaptionOf();
  const svg = (label: string, cap = ''): string => `<svg xmlns="http://www.w3.org/2000/svg" ${cap ? `data-caption="${cap}" ` : ''}aria-label="${label}" viewBox="0 0 10 10"></svg>`;
  const map = svg('Simulated FibroScan, spleen: 50.4 kilopascals', instrumentCaption('fibroscan', 'Simulated FibroScan, spleen: 50.4 kilopascals', 'map'));
  const bar = svg('Spleen stiffness 50.4 kPa', instrumentCaption('fibroscan', 'Spleen stiffness 50.4 kPa on the 100 Hz probe'));
  const scope = svg('Endoscopic view of the distal esophagus', scopeCaption({ present: true, grade: 'Small', redOn: false, bands: 0 }));
  const cap = pictureCaption([map, bar, scope], ['', '', '']);
  assert.match(cap, /Spleen elastogram/, 'the map is the spleen\'s, not the liver\'s');
  assert.doesNotMatch(cap, /Liver/);
  assert.match(cap, /Spleen stiffness by transient elastography/);
  assert.match(cap, /Endoscopic view of the distal esophagus: small varices/);
  assert.ok(cap.indexOf('elastogram') < cap.indexOf('Spleen stiffness') && cap.indexOf('Spleen stiffness') < cap.indexOf('Endoscopic'), 'in the order they print');
  // (three kinds of picture are three figures: a caption is only ever under the picture it describes, wherever the columns set the pictures)
  assert.ok(picturesApart([map, bar, scope], ['', '', '']), 'three kinds are apart');
  const d = (await loadBuiltin('stiffness'))!;
  const ssm = d.slides.find((x) => x.id === 'ssm')!, ssm2 = d.slides.find((x) => x.id === 'ssm-2')!;
  const html = handoutHTML(d, [], '', new Map([[ssm.id, [map, bar]], [ssm2.id, [scope]]]));
  const figs = [...html.matchAll(/<figure class="pic">([\s\S]*?)<\/figure>/g)].map((m) => m[1]!).filter((f) => /<svg /.test(f) && /pic-cap/.test(f));
  const own = (label: string): string => figs.find((f) => f.includes(`aria-label="${label}`)) ?? '';
  const capOf = (f: string): string => /<span class="fk-name">([^<]*)/.exec(f)?.[1] ?? '';
  assert.match(capOf(own('Simulated FibroScan, spleen')), /^ ?Spleen elastogram/);
  assert.match(capOf(own('Spleen stiffness')), /Spleen stiffness by transient elastography/);
  assert.match(capOf(own('Endoscopic view')), /^ ?Endoscopic view of the distal esophagus: small varices/);
  for (const f of figs) assert.equal((f.match(/<svg /g) ?? []).length, 1, 'one picture under its own caption');
  assert.doesNotMatch(capOf(own('Endoscopic view')), /elastogram|kPa/, 'the scope\'s caption says nothing of the elastogram');
  // (one kind of picture for several cases is still said once)
  assert.equal(pictureCaption([scope, scope, scope], ['', '', '']), ` ${scopeCaption({ present: true, grade: 'Small', redOn: false, bands: 0 })}`);
});

test('the elastogram names its own organ, from the label the map carries or the bar carries', async () => {
  const instrumentCaption = await instrumentCaptionOf();
  assert.match(instrumentCaption('fibroscan', 'Simulated FibroScan, spleen: 50.4 kilopascals', 'map'), /^Spleen elastogram/);
  assert.match(instrumentCaption('fibroscan', 'Simulated FibroScan, liver: 5.0 kilopascals', 'map'), /^Liver elastogram/);
  assert.match(instrumentCaption('fibroscan', 'Spleen stiffness 50.4 kPa on the 100 Hz probe'), /^Spleen stiffness/);
  assert.match(instrumentCaption('fibroscan', 'Liver stiffness 12.4 kPa on Baveno'), /^Liver stiffness/);
});

test('the scope is captioned for the red it is drawn with, never for the model\'s flag alone (Varices Fig. 10)', () => {
  const rd = { present: true, grade: 'Large', bands: 0 };
  assert.equal(scopeCaption({ ...rd, ...redDrawn(0) }), 'Endoscopic view of the distal esophagus: large varices, without red wale marks.');
  assert.equal(scopeCaption({ ...rd, ...redDrawn(RED_SEEN + 0.1) }), 'Endoscopic view of the distal esophagus: large varices, with faint red wale marks.');
  assert.equal(scopeCaption({ ...rd, ...redDrawn(RED_FULL) }), 'Endoscopic view of the distal esophagus: large varices, with red wale marks.');
  assert.equal(scopeCaption({ ...rd, ...redDrawn(1) }), scopeCaption({ ...rd, redOn: true }), 'a full red is the flag on');
});
