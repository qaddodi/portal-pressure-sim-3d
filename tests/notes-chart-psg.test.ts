// A printed chart names its gradient the way its legend does (design lead, 15 Dec 2026, C3: ascites Fig 23 was captioned "PPG and ascites" over a PSG legend): once a stent is in the
// gradient is the PSG, and a picture whose words say PSG and never PPG may not say PPG in its reader label (the line the captions and the page read it from).
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { ensureChartsBaked } from './baked-decks.ts';

const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
after(() => server.close());

/** The faults of one picture: its reader label names a gradient its words do not. */
export function gradientNameFaults(svg: string): string[] {
  const label = /aria-label="([^"]*)"/.exec(svg)?.[1] ?? '';
  const words = [...svg.matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map((m) => m[1]!);
  const says = (re: RegExp) => words.some((w) => re.test(w));
  const out: string[] = [];
  if (/\bPPG\b/i.test(label) && says(/\bPSG\b/) && !says(/\bPPG\b/)) out.push(`the label says PPG over a PSG legend: "${label.slice(0, 60)}"`);
  return out;
}

test('the check finds a PPG label over a PSG legend and leaves a matching one alone', () => {
  const t = (s: string) => `<text x="1" y="1" font-size="12">${s}</text>`;
  assert.equal(gradientNameFaults(`<svg aria-label="PPG and ascites over 28 days">${t('PSG')}${t('mmHg')}</svg>`).length, 1);
  assert.deepEqual(gradientNameFaults(`<svg aria-label="PSG and ascites over 28 days">${t('PSG')}</svg>`), []);
  assert.deepEqual(gradientNameFaults(`<svg aria-label="PPG and PSG">${t('PPG')}${t('PSG')}</svg>`), []);
});

test('every printed chart of every talk names its gradient as its legend does', { timeout: 600_000 }, async () => {
  ensureChartsBaked();
  const nc = await server.ssrLoadModule('/src/ui/deck/notes-charts.ts');
  const reg = await server.ssrLoadModule('/src/decks/registry.ts');
  const ids: string[] = [...new Set([...reg.builtinDecks().map((x: { id: string }) => x.id), ...reg.lazyDecks().map((x: { id: string }) => x.id)])];
  const bad: string[] = [];
  let n = 0, psg = 0;
  for (const id of ids) {
    const d = await reg.loadBuiltin(id);
    if (!d) continue;
    const charts: Map<string, string[]> = await nc.deckCharts(d);
    for (const [sid, pics] of charts) for (const svg of pics) {
      n++;
      if (/>PSG</.test(svg)) psg++;
      for (const f of gradientNameFaults(svg)) bad.push(`${id}/${sid}: ${f}`);
    }
  }
  assert.ok(n >= 200 && psg >= 4, `${n} pictures walked, ${psg} with a PSG legend`);
  assert.deepEqual(bad, []);
});
