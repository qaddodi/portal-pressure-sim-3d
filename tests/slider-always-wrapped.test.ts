// Mohammad, 1 Dec 2026: "the sliders should be unified across the app", his pick U1 (docs/approved/sliders.md): name, a 140 px track, the value, on one line.
// Root cause of the mismatch: five sites each wrapped the one `.range-wrap` base in their own markup and type (and the Your guess slider had no wrapper, so no track).
// Rule held here: an <input type="range"> is written in exactly one component, controls/SliderRow.tsx, and every slider site uses it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { createServer } from 'vite';

const files = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? files(p) : p.endsWith('.tsx') ? [p] : []; });

test('the range input is written only in SliderRow', () => {
  const own = files('src/ui').filter((f) => !f.endsWith('SliderRow.tsx')).filter((f) => readFileSync(f, 'utf8').includes('type="range"'));
  assert.deepEqual(own.map((f) => f.replaceAll('\\', '/')), []);
});

test('every slider site draws a SliderRow', () => {
  for (const f of ['src/ui/action/ActionCard.tsx', 'src/ui/action/stent/StentPanel.tsx', 'src/ui/cards/SlideControls.tsx', 'src/ui/cards/InteractControls.tsx', 'src/ui/settings/Advanced.tsx']) {
    assert.match(readFileSync(f, 'utf8'), /<SliderRow\b/, `${f} draws its slider as a SliderRow`);
  }
});

test('a SliderRow mounts: name, one wrapped range input with --p, value; a start ring and a band only when asked', { timeout: 120_000 }, async () => {
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  try {
  const { SliderRow } = await server.ssrLoadModule('/src/ui/controls/SliderRow.tsx');
  const row = (extra: object) => renderToStaticMarkup(createElement(SliderRow, { name: 'Diameter', label: 'Diameter', min: 6, max: 12, step: 0.5, value: 7.8, show: (v: number) => `${v.toFixed(1)} mm`, onValue: () => {}, ...extra }));
  const html = row({});
  assert.match(html, /class="sl-row"/);
  assert.match(html, /<span class="sl-n">Diameter<\/span><div class="sl-t"><div class="range-wrap" style="--p:0.3"[^>]*><input[^>]*type="range"/);
  assert.match(html, /class="ui-b ui-b-text sl-v"[^>]*><span class="ui-b-w">7.8 mm<\/span><\/button>/, 'the value is a text Button showing the value');
  assert.doesNotMatch(html, /sl-start|class="normal"/);
  const wi = renderToStaticMarkup(createElement(SliderRow, { name: 'x', label: 'x', min: 0, max: 1, step: 0.01, value: 0.5, start: 0.25, show: () => 'y', onValue: () => {}, band: { left: '10px', width: '20px' } }));
  assert.match(wi, /--s:0.25/); assert.match(wi, /sl-start/); assert.match(wi, /class="normal"/);
  } finally { await server.close(); }
});

test('a slider speaks the words it shows: aria-valuetext from the value when the site gives none, the site\'s own when it does', { timeout: 120_000 }, async () => {
  // Mohammad, 2 Dec 2026 (controls review M2): Pregnancy read "20" to VoiceOver while the row showed "20 weeks".
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  try {
    const { SliderRow } = await server.ssrLoadModule('/src/ui/controls/SliderRow.tsx');
    const { SwitchNum } = await server.ssrLoadModule('/src/ui/patients/SwitchNum.tsx');
    // What a screen reader is told (the attribute's text, or null when there is none): read from the markup by position, not by pattern.
    const say = (html: string): string | null => { const k = 'aria-valuetext="', i = html.indexOf(k); return i < 0 ? null : html.slice(i + k.length, html.indexOf('"', i + k.length)); };
    const row = (value: unknown, extra: object = {}) => say(renderToStaticMarkup(createElement(SliderRow, { name: 'Pregnancy', label: 'Pregnancy', min: 0, max: 40, step: 1, value: 20, show: () => value, onValue: () => {}, ...extra })));
    assert.equal(row('20 weeks'), '20 weeks');
    assert.equal(row(createElement(SwitchNum, { text: '20 weeks' })), '20 weeks', 'a value drawn by SwitchNum is spoken as its text');
    assert.equal(row(createElement('span', null, '8.0', ' mm')), '8.0 mm');
    assert.equal(row('shown', { say: () => 'open' }), 'open', 'the site\'s own words win');
    assert.equal(row(null), null);
  } finally { await server.close(); }
});

test('one length: the track is the same --len everywhere and never the card width', () => {
  const css = readFileSync('src/ui/styles/slider-row.css', 'utf8');
  assert.match(css, /\.sl-row \{ --len: 140px;/);
  assert.match(css, /\.sl-row \.range-wrap \{[^}]*width: var\(--len\)/);
});

