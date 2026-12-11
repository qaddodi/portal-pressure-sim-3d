// The desktop Chart's side column folds away while nothing has happened (B2, owner's pick A, 11 Dec 2026): the chart takes the whole card, Story and What to graph become two words in the
// head, the Story's empty sentence moves into the reading row, and the column opens by itself with the first thing recorded (or a tap) and stays open. A phone is untouched.
// The card is mounted for real (Vite's ssrLoadModule and react-dom/server, no browser): what it does not cover is the glide itself (CSS), which a person has to see.
import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import { sideFolded, sideOpensItself } from '../src/ui/bigtime/side.ts';
import { openPatch } from '../src/ui/bigtime/open.ts';

test('the rule: folded only on a desktop, only while empty and not asked for; it opens itself once, then `side` keeps it open', () => {
  for (const compact of [false, true]) for (const side of [false, true]) for (const empty of [false, true]) {
    const folded = sideFolded(compact, side, empty), opens = sideOpensItself(compact, side, empty);
    assert.equal(folded, !compact && !side && empty, `folded ${compact}/${side}/${empty}`);
    assert.equal(opens, !compact && !side && !empty, `opens ${compact}/${side}/${empty}`);
    assert.ok(!(folded && opens), 'never both');
    if (compact) assert.ok(!folded && !opens, 'a phone has pages: no column to fold, nothing to open');
    if (side) assert.ok(!folded, 'a column asked for stays open');
  }
  assert.equal(openPatch({ side: 'graph' }).side, true, 'openChart({ side }) asks for the column');
  assert.equal(openPatch({ preset: '2m' }).side, undefined, 'a preset alone leaves the column as it was');
});

test('mounted: folded at rest on a desktop, open once asked or once something is recorded, and a phone has none of it', { timeout: 180_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { TimelineCard } = await server.ssrLoadModule('/src/ui/bigtime/TimelineCard.tsx');
    const { useUi } = await server.ssrLoadModule('/src/ui/ui-store.ts');
    const { useBig } = await server.ssrLoadModule('/src/ui/bigtime/store.ts');
    const { timeline } = await server.ssrLoadModule('/src/ui/timeline/index.ts');
    const mount = (w: number, h: number): string => {
      useUi.getState().setViewport({ w, h, safe: { top: 0, right: 0, bottom: 0, left: 0 } });
      return renderToString(createElement(TimelineCard));
    };
    const attrs = (html: string, cls: string): string => { const m = new RegExp(`<[a-z]+ [^>]*class="${cls}[ "][^>]*>`).exec(html); assert.ok(m, `${cls} is drawn`); return m![0]; };
    const nothing = 'Nothing has happened yet.';

    // 1. a desktop, nothing recorded, no one asked: folded
    timeline.reset();
    assert.ok(timeline.entries().length <= 1, 'the course holds only its start');
    useBig.setState({ side: false, panel: 'story' });
    const rest = mount(1440, 900);
    assert.match(rest, /<div class="bt" data-side="folded">/, 'folded at rest');
    assert.match(attrs(rest, 'bt-side'), /data-fade="off"/, 'the column is eased out');
    assert.match(attrs(rest, 'bt-side'), / inert/, 'and cannot be reached');
    assert.match(attrs(rest, 'bt-ways'), /data-fade="on"/, 'Story, What to graph and the X are in the head');
    assert.match(rest, /<span class="bt-ways"[^>]*><span class="fade-in"><button[^>]*><span class="ui-b-w">Story<\/span><\/button><button[^>]*><span class="ui-b-w">What to graph<\/span><\/button><button[^>]*aria-label="Close"/, 'two text buttons, then the X');
    assert.match(attrs(rest, 'ch-nothing'), /data-fade="on"/, 'the empty sentence is said in the reading row');
    assert.ok(rest.includes(nothing), 'its words');

    // 2. asked for by a tap (or openChart): open, and the head's words and the sentence ease out
    useBig.setState({ side: true, panel: 'graph' });
    const asked = mount(1440, 900);
    assert.match(asked, /<div class="bt" data-side="open">/);
    assert.match(attrs(asked, 'bt-side'), /data-fade="on"/);
    assert.doesNotMatch(attrs(asked, 'bt-side'), / inert/);
    assert.match(attrs(asked, 'bt-ways'), /data-fade="off"/);
    assert.match(attrs(asked, 'ch-nothing'), /data-fade="off"/);

    // 3. the first thing recorded opens it without a tap (the card's effect then keeps `side`)
    useBig.setState({ side: false, panel: 'story' });
    timeline.addEvents([{ id: 'bleed', title: 'Variceal bleed', t: 1, day: 3 }]);
    assert.ok(timeline.entries().length > 1, 'something happened');
    const happened = mount(1440, 900);
    assert.match(happened, /<div class="bt" data-side="open">/, 'open at the first event');
    assert.match(attrs(happened, 'bt-ways'), /data-fade="off"/);
    assert.ok(!/class="hist-empty"/.test(happened), 'the Story is no longer the empty sentence');

    // 4. a phone: pages, no column, no words in the head, no sentence
    useBig.setState({ side: false });
    timeline.reset();
    const phone = mount(440, 956);
    assert.match(phone, /<div class="bt" data-compact="true" data-page="chart">/);
    assert.ok(!/data-side=|bt-ways|ch-nothing|<aside/.test(phone), 'a phone is as it was');
  } finally { (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = live; await server.close(); }
});
