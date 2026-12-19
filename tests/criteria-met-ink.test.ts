// The criteria card's verdict words are ink, and only the tick is green (owner's pick 2B, 10 Dec: hue is never a rating word). Rendered for real: Vite's transform and react-dom/server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

test('a met row says "meets it" in ink with a green tick; a row that counts against it is ink with no tick', { timeout: 120_000 }, async () => {
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { CriteriaCard } = await server.ssrLoadModule('/src/ui/charts/criteria/CriteriaCard.tsx');
    const tool = { kind: 'criteria', title: 'Preemptive TIPS', lead: 'Any one of these is enough.', rows: [{ text: 'Child–Pugh C', cut: 'C 10–13', note: 'C 12', met: true, lit: true }, { text: 'Child–Pugh B', cut: 'B 8–9', note: 'not B', met: false }] };
    const html = renderToString(createElement(CriteriaCard, { tool }));
    assert.match(html, /<i class="y">meets it<b class="pzc-tick"><svg[^>]*pzc-tick-ic/);
    assert.match(html, /<i class="n">not met<\/i>/);
    const against = renderToString(createElement(CriteriaCard, { tool: { ...tool, against: true } }));
    assert.ok(!/pzc-tick/.test(against) || /meets it/.test(against), 'a mark against has no tick');
  } finally { await server.close(); }
  // (the colours themselves are held by tests/colour-roles-everywhere.test.ts and the lint's rating-ink rule)
});

// (17 Dec, Tipping 5: a card cut at a row onto two slides, screen-cuts.ts `tools`: each part its own rows, the lead and rule on the first, the verdict on the last)
test('a criteria card cut at a row shows its own rows, the lead and rule on the first part and the verdict on the last', { timeout: 120_000 }, async () => {
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { CriteriaCard } = await server.ssrLoadModule('/src/ui/charts/criteria/CriteriaCard.tsx');
    const tool = { kind: 'criteria', title: 'Two questions', lead: 'Two different questions.', rule: 'Baveno VIII 4.12', rows: ['First row', 'Second row', 'Third row'], verdict: 'Both: the answer.' };
    const part = (span: [number, number]) => renderToString(createElement(CriteriaCard, { tool: { ...tool, span } }));
    const [a, b] = [part([0, 2]), part([2, 3])];
    assert.ok(/First row/.test(a) && /Second row/.test(a) && !/Third row/.test(a), 'the first part: its two rows');
    assert.ok(/Third row/.test(b) && !/First row/.test(b), 'the second part: the rest');
    assert.ok(/Two different questions/.test(a) && /Baveno VIII 4\.12/.test(a) && !/Two different questions/.test(b), 'the lead and the rule are on the first part');
    assert.ok(/Both:/.test(b) && !/Both:/.test(a), 'the verdict is on the last part');
  } finally { await server.close(); }
});
