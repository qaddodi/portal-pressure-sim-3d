import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

// One Play (owner's pick A, 3 Dec 2026, review R2; docs/approved/one-play.md): play and pause is one ink key wherever time or a procedure plays: the transport bar, the case bar and the
// procedure step rail. Each is the primary's ink with its glyph in the card's colour, square on the case bar and the rail and the tap floor wide in the transport's split (no 50 px slab, no round disc, no accent), the card's corner. Every rule that paints one is read.
const strip = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rulesOf = (css: string, re: RegExp) => [...css.matchAll(/([^{}@;][^{}]*)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1]!.trim(), body: m[2]! })).filter((r) => re.test(r.sel));
const KEYS: { site: string; file: string; re: RegExp }[] = [
  { site: 'transport bar', file: 'src/ui/base-overrides.css', re: /\.tl-split \.ib\.play\b/ },
  { site: 'case bar', file: 'src/ui/case/case.css', re: /\.cb-ib\.cb-play\b/ },
  { site: 'step rail', file: 'src/ui/base-overrides.css', re: /(^|\s)\.pz-prail-go$/ },
];

test('each play key is the ink with the card-coloured glyph, never the accent', () => {
  for (const k of KEYS) {
    const paint = rulesOf(strip(k.file), k.re).filter((r) => /background/.test(r.body) && !/:not\(\.cb-play\)|:hover|:active|:disabled/.test(r.sel));
    assert.ok(paint.length, `${k.site}: a rule paints the key`);
    for (const r of paint) {
      assert.match(r.body, /background:\s*var\(--text\)/, `${k.site}: ${r.sel} is ink`);
      assert.match(r.body, /(^|;)\s*color:\s*var\(--surface\)/, `${k.site}: ${r.sel} has its glyph in the card's colour`);
      assert.doesNotMatch(r.body, /--accent/, `${k.site}: no accent`);
    }
  }
});

test('each play key has the one shape: no slab width, no round disc', () => {
  const caseCss = strip('src/ui/case/case.css');
  for (const r of rulesOf(caseCss, /\.cb-ib\.cb-play\b/)) assert.doesNotMatch(r.body, /width:\s*\d+px/, 'the case bar key takes the row\'s square button size, no slab width');
  const over = strip('src/ui/base-overrides.css');
  const tr = rulesOf(over, /\.tl-split \.ib\.play\b/);
  assert.ok(tr.some((r) => /width:\s*var\(--hit\)/.test(r.body)), 'the transport key is as wide as the tap floor, not the old 46 px');
  const go = rulesOf(over, /(^|\s)\.pz-prail-go$/)[0]!;
  assert.match(go.body, /width:\s*var\(--pr-b\)/); assert.match(go.body, /height:\s*var\(--pr-b\)/);
  assert.match(go.body, /border-radius:\s*var\(--r-control\)/, 'the rail key has the buttons\' 6 px corner (his pick, 4 Dec, K-18), not a disc');
  // the transport rule must beat the dark looks' 84 % mix (app-03-layouts.css) and the time-lapse tint (app-08-cards.css): it is written later in the same layer with :root in front
  assert.ok(tr.some((r) => r.sel.startsWith(':root') && /\.lapse/.test(r.sel)), 'the transport key stays ink in time-lapse and in the dark looks');
});

// Mohammad, 4 Dec 2026: "the play pause button when highlighted basically looks disappeared". The buttons' shared hover and press tint (.ib::before, --hv-bg) lay over the ink key,
// under its card-coloured glyph: dark on dark. The key paints no tint in any state; every rule that sets the tint on a plain .ib is outweighed by the key's own.
test('the transport key shows its glyph on hover and press: no button tint lies over its ink', () => {
  const over = strip('src/ui/base-overrides.css');
  const own = rulesOf(over, /\.tl-split \.ib\.play\b/).filter((r) => /--hv-bg/.test(r.body));
  assert.ok(own.length, 'the key sets its own tint');
  for (const r of own) assert.match(r.body, /--hv-bg:\s*transparent/, `${r.sel}: no tint over the ink`);
  const sels = own.flatMap((r) => r.sel.split(/,(?![^(]*\))/).map((x) => x.trim()));
  assert.ok(sels.some((x) => /:hover/.test(x)) && sels.some((x) => /:active/.test(x)) && sels.some((x) => !/:hover|:active/.test(x)), 'at rest, on hover and on press');
  // (the plain .ib's own tint rules, app-02-controls.css: `.ib` on hover, `.ib:not(:disabled):active` on press, three classes at most; the key's own start at five)
  const ctl = strip('src/ui/styles/app-02-controls.css');
  const tint = rulesOf(ctl, /(^|[\s,])\.ib\b/).filter((r) => /--hv-bg/.test(r.body));
  const weight = (sel: string) => (sel.match(/\.[\w-]+|:(?!is\(|not\(|where\()[\w-]+|\[[^\]]+\]/g) ?? []).length;
  const most = Math.max(...tint.flatMap((r) => r.sel.split(/,(?![^(]*\))/)).filter((x) => /\.ib\b/.test(x) && !/\.pz|\.pzb/.test(x)).map(weight));
  for (const x of sels) assert.ok(weight(x) > most, `${x} outweighs the plain button's tint (${most})`);
});

// Pick 3:1 (21 Dec): the key's picture changes under a fade, so every picture it can show is in the key and one is lit.
test('the key holds each of its pictures and lights the current one, so a change is a cross-fade', async () => {
  const server = await createServer({ configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { SwapIcon } = await server.ssrLoadModule('/src/ui/shell/icons.tsx');
    for (const n of ['play', 'pause', 'playlapse']) {
      const html = renderToStaticMarkup(createElement(SwapIcon, { n, of: ['play', 'pause', 'playlapse'] }));
      assert.equal(html.match(/<svg/g)!.length, 3, n);
      assert.deepEqual([...html.matchAll(/class="ic ic-(\w+) on"/g)].map((m) => m[1]), [n], `${n} alone is lit`);
    }
  } finally { await server.close(); }
});
