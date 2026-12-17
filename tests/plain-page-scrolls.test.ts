// A page that is not the app must scroll (17 Dec 2026, owner: "the ?audit page does NOT scroll"). The app's own `body { overflow: hidden }` (global.css) is right for the app, whose fixed #root draws
// everything, but the built copy loads those sheets on every page, the audit's Mac page included: its form was taller than the screen and the part under the fold could not be reached (the dev
// server injects the app's CSS from script and the page does not get it, so only the built preview showed it). plainPage() marks the body `pps-plain`; global.css lets that body scroll.
// Proven in headless Chromium with the real global.css put on the page: before, a wheel moved nothing (scrollY 0 of 1756 px); after, scrollY reached its end (856).
// Here, in node: the cascade of global.css decides `auto` for a marked body, and plainPage() marks it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import postcss from 'postcss';
import { FakeEl, installFakeDom } from './fr-fake-dom.ts';
import { plainPage } from '../src/boot/plain-page.ts';

const root = installFakeDom();
const css = postcss.parse(readFileSync(new URL('../src/ui/shell/global.css', import.meta.url), 'utf8'));

/** The `overflow` a `<body class="pps-plain">` gets from global.css: the highest specificity wins, the later rule on a tie. */
function overflowOfPlainBody(): string | null {
  let best: { spec: number; value: string } | null = null;
  css.walkRules((rule) => {
    for (const sel of rule.selectors) {
      const s = sel.trim();
      // (only the selectors that are the body: `body` (0,0,1) and `body.pps-plain` (0,1,1))
      const spec = s === 'body' ? 1 : s === 'body.pps-plain' ? 11 : 0;
      if (!spec) continue;
      rule.walkDecls('overflow', (d) => { if (!best || spec >= best.spec) best = { spec, value: d.value.trim() }; });
    }
  });
  return (best as { value: string } | null)?.value ?? null;
}

test('the app\'s body does not scroll, and a plain page\'s body does', () => {
  assert.equal(overflowOfPlainBody(), 'auto', 'body.pps-plain must out-rank the app\'s `body { overflow: hidden }`');
  let bareBody: string | null = null;
  css.walkRules((rule) => { if (rule.selectors.some((x) => x.trim() === 'body')) rule.walkDecls('overflow', (d) => { bareBody = d.value.trim(); }); });
  assert.equal(bareBody, 'hidden', 'the app itself keeps a body that never scrolls');
});

test('no rule of global.css hides the page\'s own scrolling on the root element', () => {
  const bad: string[] = [];
  css.walkRules((rule) => {
    for (const sel of rule.selectors) if (/^(html|:root)\b/.test(sel.trim())) rule.walkDecls(/^overflow(-y)?$/, (d) => { if (d.value.trim() !== 'visible') bad.push(`${sel.trim()} { overflow: ${d.value} }`); });
  });
  assert.deepEqual(bad, []);
});

test('plainPage() marks the body, takes the empty #root away and lifts the cover', () => {
  const body = new FakeEl('body'), rootEl = new FakeEl('div'), html = new FakeEl('html');
  (html as unknown as { style: Record<string, string> }).style = {};
  let lifted = 0;
  const doc = { body, documentElement: html, getElementById: (id: string) => (id === 'root' ? rootEl : null) };
  const win = { ppsBootLift: () => { lifted++; }, matchMedia: () => ({ matches: false }) };
  (rootEl as unknown as { style: Record<string, string> }).style = {};
  plainPage(win as never, doc as never);
  assert.ok(body.classList.contains('pps-plain'));
  assert.equal((rootEl as unknown as { style: { display: string } }).style.display, 'none');
  assert.equal(lifted, 1);
  void root;
});
