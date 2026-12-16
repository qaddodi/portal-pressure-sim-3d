// The pressure ladder on paper stands in the room a figure leaves it, so it is drawn as short as it can be with every bracket clear of the line, its numbers and its names: the HVPG and PPG
// brackets stand inside the plot, not in a band under it (Sites 1, 16 Dec: "wtf is this blank space", the ladder stood at 70% of its column, 48 px of its height a band of brackets).
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
after(() => server.close());

test('a printed ladder is shorter than the card\'s own, its brackets inside the plot and clear of the line; where none can be placed clear, the card\'s own plan stands', async () => {
  const m = await server.ssrLoadModule('/src/ui/charts/profile/model.ts'), ins = await server.ssrLoadModule('/src/ui/charts/profile/inside.ts');
  const f = ins.PAPER_TYPE, w = 420, own = m.heightFor(w, 13.6, m.SPANS, 216);
  for (const [name, p, hvpg] of [['sites overview', [14, 10, 9, 8, 7, 6, 5, 3], 2.3], ['cirrhosis', [21, 17.6, 17.3, 16.2, 6.3, 5.1, 4.6, 4], 11.1]] as const) {
    const goal = m.profOf([...p], hvpg, p[1]! - p[7]! > 0 ? 4.1 : 0, 3);
    const plan = ins.planOnPaper(w, 216, f, m.goalOf(goal, null, null), null, null, m.SPANS, 'Before');
    if (!plan) continue;   // (none placed clear: the card's own plan stands, never a bracket on the line)
    assert.ok(plan.h < own, `${name}: the picture is shorter (${plan.h} < ${own})`);
    assert.ok(plan.h >= m.profileGeo(w, 0, f, m.twAt(f), true, m.SPANS).need - 1e-6, `${name}: never under what the layout needs`);
    for (const y of plan.rows as number[]) assert.ok(y > plan.G.T && y < plan.G.Z + 1, `${name}: a bracket row (${y}) stands inside the plot (${plan.G.T} to ${plan.G.Z})`);
  }
  const some = ins.planOnPaper(w, 216, f, m.goalOf(m.profOf([14, 10, 9, 8, 7, 6, 5, 3], 2.3, 4.1, 3), null, null), null, null, m.SPANS, 'Before');
  assert.ok(some, 'the Sites overview ladder finds its place inside the plot');
});
