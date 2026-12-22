// The cover's first paint is the saved look's ground (index.html's first script reads the save before anything paints), so Navy, Black, Soft, or Light on a dark device never show one colour and then snap to another (22 Nov splash review, item 4).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { LOOKS, LOOK_IDS, resolveLook, themeAttrs } from '../src/looks/looks.ts';
import { parseSettings } from '../src/state/settings.ts';
import { launchImages } from '../src/looks/looks.ts';
import { prefixFor } from '../src/state/storage-scope.ts';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const script = html.match(/<script>(\/\* The saved look, whole[\s\S]*?)<\/script>/)![1];

/** The page's Home Screen launch links, one per device scheme. */
const launchLinks = () => ['light', 'dark'].map((scheme) => {
  const a: Record<string, string> = { media: `(orientation: portrait) and (prefers-color-scheme: ${scheme})`, href: `./brand/launch/1206x2622-${scheme}.png` };
  return { a, getAttribute: (k: string) => a[k] ?? null, setAttribute: (k: string, v: string) => { a[k] = v; } };
});

function run(save: string | null | Record<string, string>, dark = false, pathname = '/') {
  const links = launchLinks(), stored = save !== null && typeof save === 'object' ? save : save === null ? {} : { [`${prefixFor(pathname)}settings.v1`]: save };
  const props: Record<string, string> = {}, metas = [{ c: '' }, { c: '' }].map((m) => ({ setAttribute: (_k: string, v: string) => { m.c = v; }, m }));
  const dataset: Record<string, string> = {}, style = { setProperty: (k: string, v: string) => { props[k] = v; }, colorScheme: '' };
  const ctx = {
    JSON, location: { pathname, search: '' }, localStorage: { getItem: (k: string) => stored[k] ?? null }, matchMedia: () => ({ matches: dark }),
    document: { documentElement: { style, dataset }, querySelectorAll: (q: string) => (q.startsWith('link') ? links : metas) },
  };
  vm.runInNewContext(script, { ...ctx, window: ctx });
  return { props, dataset, colorScheme: style.colorScheme, themeColors: metas.map((m) => m.m.c), launch: links.map((l) => l.a.href!) };
}
/** What applyLook sets for the look the app boots into from the same save (parseSettings, then resolveLook). */
function expected(save: string | null, dark: boolean) {
  const id = resolveLook(parseSettings(save).look, dark), a = themeAttrs(id);
  return { id, theme: a.theme, palette: a.palette ?? undefined, scheme: LOOKS[id].scheme };
}

test('each saved look sets the same ground, text and mute colours as the look table', () => {
  for (const id of LOOK_IDS) {
    const { props, themeColors } = run(JSON.stringify({ look: id, lookChosen: true }));
    assert.equal(props['--bg'], LOOKS[id].bg, id); assert.equal(props['--text'], LOOKS[id].text, id); assert.equal(props['--text-3'], LOOKS[id].text3, id);
    assert.deepEqual(themeColors, [LOOKS[id].bg, LOOKS[id].bg], id);
  }
});

test('the whole look matches applyLook for every save, with and without lookChosen, on a light and a dark device', () => {
  const saves: (string | null)[] = [null, '{', '{}', JSON.stringify({ look: 'plaid', lookChosen: true }), JSON.stringify({ look: 'toString', lookChosen: true }), JSON.stringify({ look: 'system', lookChosen: true })];
  for (const id of LOOK_IDS) saves.push(JSON.stringify({ look: id, lookChosen: true }), JSON.stringify({ look: id }), JSON.stringify({ look: id, lookChosen: false }));
  for (const save of saves) for (const dark of [false, true]) {
    const e = expected(save, dark), r = run(save, dark), msg = `${save} dark=${dark}`;
    assert.equal(r.dataset.look, e.id, msg); assert.equal(r.dataset.theme, e.theme, msg); assert.equal(r.dataset.palette, e.palette, msg); assert.equal(r.colorScheme, e.scheme, msg);
    assert.equal(r.props['--bg'], LOOKS[e.id].bg, msg); assert.equal(r.props['--text'], LOOKS[e.id].text, msg); assert.equal(r.props['--text-3'], LOOKS[e.id].text3, msg);
    assert.deepEqual(r.themeColors, [LOOKS[e.id].bg, LOOKS[e.id].bg], msg);
  }
});

test('the first paint reads the save where the app keeps it, under the page folder (20 Dec: every look first showed as the device\'s own)', () => {
  const black = JSON.stringify({ look: 'black', lookChosen: true }), navy = JSON.stringify({ look: 'navy', lookChosen: true });
  for (const path of ['/', '/portal-pressure-sim-3d/', '/portal-pressure-sim-3d/preview/', '/portal-pressure-sim-3d/preview/index.html', '/Other Repo/']) {
    assert.equal(run(black, true, path).dataset.look, 'black', path);
  }
  const preview = '/portal-pressure-sim-3d/preview/';
  assert.equal(run({ 'pps3d.settings.v1': black }, true, preview).dataset.look, 'black', 'a save from before the folder prefix');
  assert.equal(run({ 'pps3d.settings.v1': navy, [`${prefixFor(preview)}settings.v1`]: black }, true, preview).dataset.look, 'black', 'the folder\'s own save wins');
});

test('the Home Screen launch pictures follow the chosen look, at boot and on a change in Settings; System keeps Light and Dark', () => {
  const file = (n: string) => `./brand/launch/1206x2622-${n}.png`;
  for (const id of LOOK_IDS) assert.deepEqual(run(JSON.stringify({ look: id, lookChosen: true }), true).launch, [file(id), file(id)], id);
  assert.deepEqual(run(null, true).launch, [file('light'), file('dark')]);
  const links = launchLinks(), doc = { querySelectorAll: () => links } as unknown as Document;   // lint-ok as-unknown-as: a two-link stand-in for the page
  for (const choice of [...LOOK_IDS, 'system'] as const) {
    launchImages(choice, doc);
    assert.deepEqual(links.map((l) => l.a.href), choice === 'system' ? [file('light'), file('dark')] : [file(choice), file(choice)], choice);
  }
});

test('the page ground follows --bg from the first paint', () => {
  assert.match(html, /html, body \{ margin: 0; background: var\(--bg, #F1EBE0\); \}/);
});
