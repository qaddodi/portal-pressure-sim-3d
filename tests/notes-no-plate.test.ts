// A printed chart is a figure on the page, not a card (owner, 14 Dec 2026; design lead, review of all 43 talks, section C1): the screen card's rounded ground (one filled rect across the picture,
// its corners rounded) is left off every picture of every talk, whatever the card, not only on the monitors. One rule, walked over every printed picture, its wide strip too.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { ensureChartsBaked } from './baked-decks.ts';

const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
after(() => server.close());
const { onThePage } = await server.ssrLoadModule('/src/ui/deck/notes-charts.ts') as typeof import('../src/ui/deck/notes-charts.ts');

/** The filled, rounded rects of a picture that run across it and cover over half of it: the card's ground. */
export function plates(svg: string): string[] {
  const box = /^<svg [^>]*?viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"/.exec(svg);
  if (!box) return [];
  const W = Number(box[1]), H = Number(box[2]);
  // (a rect inside a clip group is a part of the plot: a flow bar of one part fills the picture and is the bar)
  let open = 0;
  return [...svg.matchAll(/<g [^>]*>|<\/g>|<rect ([^>]*?)\/>/g)].filter((m) => {
    if (m[1] === undefined) { open += m[0].startsWith('</') ? -1 : 1; return false; }
    if (open > 0) return false;
    const g = (k: string): number => Number(new RegExp(`(?:^|\\s)${k}="([-\\d.]+)"`).exec(m[1]!)?.[1]);
    const fill = /(?:^|\s)fill="([^"]*)"/.exec(m[1]!)?.[1];
    return g('rx') > 0 && g('width') * g('height') > 0.5 * W * H && !!fill && fill !== 'none' && !/data-zone=/.test(m[1]!);
  }).map((m) => m[0]);
}

test('the card ground goes from any picture: a rounded filled rect across it, whatever its y; bars, tags and bare boxes stay', () => {
  const head = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 200" width="420" height="200" style="aspect-ratio: 420 / 200">';
  const ground = '<rect x="0" y="23.13" width="420" height="176.87" rx="10" fill="rgba(242,239,233,1)" stroke="none"/>';
  const bar = '<rect x="40" y="60" width="30" height="80" rx="4" fill="red"/>', tag = '<rect x="300" y="10" width="60" height="18" rx="9" fill="blue"/>', hair = '<rect x="36" y="166" width="372" height="1" fill="grey"/>';
  const out = onThePage(`${head}${ground}${hair}${bar}${tag}</svg>`);
  assert.equal(out, `${head}${hair}${bar}${tag}</svg>`);
  assert.equal(onThePage(out), out, 'a second pass changes nothing');
  const sharp = `${head}<rect x="0" y="0" width="420" height="200" fill="none" stroke="grey"/></svg>`;
  assert.equal(onThePage(sharp), sharp, 'a bare box (no fill) is not a ground');
  assert.deepEqual(plates(`${head}${ground}</svg>`).length, 1, 'the checker sees the ground');
  // (a plane's zone tint is data, drawn across the picture too: it stays, and the checker does not call it a ground)
  const zone = '<rect x="0" y="0" width="420" height="200" data-zone="1" rx="6" fill="rgba(224,185,213,1)" stroke="none"/>';
  assert.equal(onThePage(`${head}${zone}</svg>`), `${head}${zone}</svg>`);
  assert.equal(plates(`${head}${zone}</svg>`).length, 0);
});

test('a flow bar of one part (100%) is one rounded rect across the whole picture inside the bar\'s clip: it is the bar, not the ground, and stays (Two inflows Fig 13, Encephalopathy Fig 2 printed empty)', () => {
  const head = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 330 68" width="330" height="68" style="aspect-ratio: 330 / 68">';
  const bar = '<clipPath id="c0"><rect x="0" y="28.58" width="330" height="36.74" rx="6"/></clipPath><g clip-path="url(#c0)"><rect x="0" y="28.58" width="330" height="36.74" rx="6" fill="rgba(22,152,143,0.7)" stroke="none"/><rect x="330" y="28.58" width="0" height="36.74" fill="rgba(238,93,38,0)" stroke="none"/></g>';
  const ground = '<rect x="0" y="0" width="330" height="68" rx="10" fill="rgba(242,239,233,1)" stroke="none"/>';
  assert.equal(onThePage(`${head}${bar}</svg>`), `${head}${bar}</svg>`, 'the bar stays');
  assert.equal(onThePage(`${head}${ground}${bar}</svg>`), `${head}${bar}</svg>`, 'the ground beside it still goes');
});

test('no printed chart of any talk keeps a filled rounded rect over half of its box', { timeout: 600_000 }, async () => {
  ensureChartsBaked();
  const nc = await server.ssrLoadModule('/src/ui/deck/notes-charts.ts');
  const reg = await server.ssrLoadModule('/src/decks/registry.ts');
  const ids: string[] = [...new Set([...reg.builtinDecks().map((x: { id: string }) => x.id), ...reg.lazyDecks().map((x: { id: string }) => x.id)])];
  const bad: string[] = [];
  let n = 0;
  for (const id of ids) {
    const d = await reg.loadBuiltin(id);
    if (!d) continue;
    const charts: Map<string, string[]> = await nc.deckCharts(d);
    for (const [sid, pics] of charts) {
      for (const svg of pics) {
        n++;
        const strip = /^<svg [^>]*? data-strip="([^"]*)"/.exec(svg)?.[1]?.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
        for (const one of strip ? [svg, strip] : [svg]) if (plates(one).length) bad.push(`${id}/${sid}: ${plates(one)[0]!.slice(0, 90)}`);
      }
    }
  }
  assert.ok(n >= 200, `${n} pictures walked`);
  assert.deepEqual(bad, []);
});
