// No ring of a printed chart stands on a word (design lead, 16 Dec 2026, "fix every step and zone chart in notes"): the case's ring at week 0 sat on the left axis numbers of the two
// pregnancy charts ("1", "3.5"). One rule for every picture of every talk, read off the markup: a ring (a circle with no fill) never covers the ink of any word.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { ensureChartsBaked } from './baked-decks.ts';
import { wordBoxes } from './helpers-chart-svg.ts';
import { marksOf } from './helpers-chart-leaders.ts';

const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
after(() => server.close());

/** The words a marker ring of the picture covers (6 to 20 px; a vessel's cross-section drawn as a circle, with its words inside, is not a marker). */
export function ringFaults(svg: string): string[] {
  const boxes = wordBoxes(svg), bad: string[] = [];
  for (const m of marksOf(svg).filter((q) => q.ring && q.r >= 6 && q.r <= 20)) for (const b of boxes) {
    const nx = Math.max(b.x0, Math.min(m.cx, b.x1)), ny = Math.max(b.y0, Math.min(m.cy, b.y1));
    if (Math.hypot(nx - m.cx, ny - m.cy) < m.r - 0.5) bad.push(`a ring at ${m.cx.toFixed(0)},${m.cy.toFixed(0)} covers "${b.s}"`);
  }
  return bad;
}

test('the checker finds a ring on a word and leaves a clear one alone', () => {
  const word = '<text x="20" y="50" font-size="12" font-weight="500" text-anchor="end" dominant-baseline="alphabetic" fill="#000">3.5</text>';
  const ring = (cx: number) => `<circle cx="${cx}" cy="46" r="10" fill="none" stroke="red" stroke-width="1.8"/>`;
  assert.equal(ringFaults(`<svg viewBox="0 0 200 100">${word}${ring(22)}</svg>`).length, 1);
  assert.deepEqual(ringFaults(`<svg viewBox="0 0 200 100">${word}${ring(40)}</svg>`), []);
});

test('every printed chart of every talk: no ring stands on a word', { timeout: 600_000 }, async () => {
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
    for (const [sid, pics] of charts) for (const raw of pics) {
      n++;
      const f = ringFaults(raw.replace(/data-(tall|strip)="[^"]*" /g, ''));
      if (f.length) bad.push(`${id}/${sid}: ${f.slice(0, 2).join('; ')}`);
    }
  }
  assert.ok(n >= 200, `${n} pictures walked`);
  assert.deepEqual(bad, []);
});
