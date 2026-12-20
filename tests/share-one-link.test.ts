// Copy link gives ONE kind of address wherever it is pressed (9 Dec, Mohammad: "copy link still doesn't give me a nice clean link like the ones you give"). The app's link is the page's own
// address and `#s=<code>`, the code being the original app's (v, preset, params, view): the same shape in free play, in a lobule view with a pick and a hand-turned camera, and in a talk, where the
// code also names the talk and slide. Until 9 Dec a talk's link was a second kind (`?script=&slide=&slideId=#s=`), which still opens. Every device and the clipboard fallback copy the string
// that `shareLinkNow` builds (talk/library.ts copy), so one writer here is one link there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { shareUrl, readShare, sharePayload, type ShareNow } from '../src/ui/shell/share.ts';
import { parseDeepLink, talkInHash, cleanTalk } from '../src/ui/shell/deep-link.ts';
import { defaultParams } from '../src/engine/hales/portal/scenario.js';
import { FIGURE_DEFAULTS } from '../src/ui/shell/store.ts';
import { UI } from '../src/ui/strings.generated.ts';

const BASE = 'https://qaddodi.github.io/portal-pressure-sim-3d/preview/';
const IDS = UI.presets.map((p) => p.id);
const D = FIGURE_DEFAULTS as unknown as Record<string, unknown>;
const fig = { lens: 'pressure', unit: D.unit as string, labels: D.labelLevel as string, figure: { zones: false, lymph: true, bile: true } };
const params = () => { const p = defaultParams(); p.cirrhosis = 0.4; p.splanchnicTone = 0.85; p.tips = { on: true, d: 12 }; return p; };
const base = (over: Partial<ShareNow> = {}): ShareNow => ({ preset: 'cirr-comp', params: params(), view: 'anatomic', sel: null, cam: null, deck: null, ...over });

const states: [string, ShareNow][] = [
  ['free play, nothing moved', base()],
  ['free play with the figure as the app writes it (lens, unit, labels, switches, screen size)', base({ fig, vp: { w: 440, h: 836 } })],
  ['lobule view, a pick, a turned camera, a tool open', base({ view: 'lobule', sel: { type: 'organ', id: 'liver', lobe: 'L' }, cam: { orbit: 3, k: 2, x: 40, y: -20 }, fig: { ...fig, sheet: 'show' }, vp: { w: 1440, h: 900 } })],
  ['circuit view', base({ view: 'circuit', fig })],
  ['in a talk', base({ deck: { id: 'ascites', slide: 7, slideId: 'balance' }, fig, vp: { w: 440, h: 836 } })],
  ['in a talk, a slide with no id', base({ deck: { id: 'hvpg', slide: 1 } })],
];

test('every state makes the same kind of address: the page, then #s=<code>, no query', () => {
  for (const [name, st] of states) {
    const u = shareUrl(st, BASE);
    assert.match(u, /^https:\/\/qaddodi\.github\.io\/portal-pressure-sim-3d\/preview\/#s=[\w-]+$/, name);
    const url = new URL(u);
    assert.equal(url.search, '', `${name}: no query part`);
    assert.deepEqual(Object.keys(parseDeepLink(url.search)), [], `${name}: nothing for the deep-link reader to act on`);
  }
});

test('the code is the original app\'s (v, preset, params, view first), whole settings, and reads back whole from every state', () => {
  for (const [name, st] of states) {
    const p = sharePayload(st);
    assert.deepEqual(Object.keys(p).slice(0, 4), ['v', 'preset', 'params', 'view'], name);
    const s = readShare(new URL(shareUrl(st, BASE)).hash, IDS)!;
    assert.equal(s.preset, 'cirr-comp', name);
    assert.deepEqual(s.params, JSON.parse(JSON.stringify(params())), name);
  }
});

test('a talk\'s link names the talk and its slide inside the code, with no figure, pick or camera (the slide frames itself)', () => {
  const s = readShare(new URL(shareUrl(base({ deck: { id: 'ascites', slide: 7, slideId: 'balance' }, sel: { type: 'edge', id: 'PV_TRUNK' }, cam: { orbit: 1, k: 2, x: 3, y: 4 }, fig }), BASE)).hash, IDS)!;
  assert.deepEqual(s.talk, { id: 'ascites', slide: 6, slideId: 'balance' });
  assert.equal(s.sel, undefined); assert.equal(s.cam, undefined); assert.equal(s.fig, undefined);
  // (and what the address reader acts on is the same as a `?script=&slide=&slideId=` link's)
  assert.deepEqual(talkInHash(new URL(shareUrl(base({ deck: { id: 'ascites', slide: 7, slideId: 'balance' } }), BASE)).hash), parseDeepLink('?script=ascites&slide=7&slideId=balance').script);
  assert.equal(readShare(new URL(shareUrl(base(), BASE)).hash, IDS)!.talk, undefined, 'a free-play link names no talk');
  assert.equal(talkInHash(new URL(shareUrl(base(), BASE)).hash), null);
});

test('a link read from an address anyone can edit: a bad talk id, slide or slide id is cleaned or dropped', () => {
  assert.equal(cleanTalk({ id: 'a/b', slide: 3 }), null);
  assert.equal(cleanTalk({ id: '', slide: 3 }), null);
  assert.equal(cleanTalk(null), null);
  assert.deepEqual(cleanTalk({ id: 'hvpg', slide: -5 }), { id: 'hvpg', slide: 0 });
  assert.deepEqual(cleanTalk({ id: 'hvpg', slide: 'x' }), { id: 'hvpg', slide: 0 });
  assert.deepEqual(cleanTalk({ id: 'hvpg', slide: 1e9 }), { id: 'hvpg', slide: 9998 });
  assert.deepEqual(cleanTalk({ id: 'hvpg', slide: 2, slideId: 'x'.repeat(121) }), { id: 'hvpg', slide: 1 });
});

test('a talk that ends takes its link off the address, in the one form and in the older one, so a reload never starts it again', async () => {
  const { cleanAddress } = await import('../src/ui/shell/talk-history.ts');
  const g = globalThis as unknown as { location?: unknown; history?: unknown };
  const was = { location: g.location, history: g.history };
  const run = (href: string): string => {
    let to = href;
    g.location = { href }; g.history = { replaceState: (_s: unknown, _t: string, url: string) => { to = new URL(url, href).href; } };
    cleanAddress();
    return to;
  };
  try {
    const one = shareUrl(base({ deck: { id: 'ascites', slide: 7, slideId: 'balance' } }), BASE);
    assert.equal(run(one), BASE, 'the one link: the code goes with the talk');
    assert.equal(run(`${BASE}?script=hvpg&slide=4&slideId=x${new URL(one).hash}`), BASE, 'the older form too');
    const free = shareUrl(base(), BASE);
    assert.equal(run(free), free, 'a free-play link is not touched when a talk ends');
    assert.equal(run(`${BASE}?perf=1`), `${BASE}?perf=1`);
  } finally { g.location = was.location; g.history = was.history; }
});

test('reloading from a talk keeps its slide: the one link carries it', async () => {
  const { reloadUrl } = await import('../src/ui/shell/build-pill.ts');
  const one = shareUrl(base({ deck: { id: 'ascites', slide: 7, slideId: 'balance' } }), BASE);
  const u = new URL(reloadUrl(`${BASE}?script=ascites&slide=2`, 5, one));
  assert.equal(u.searchParams.get('script'), null);
  assert.deepEqual(talkInHash(u.hash), { id: 'ascites', slide: 6, slideId: 'balance' });
  assert.equal(u.searchParams.get('r'), '5');
});
