// The widget cards (docs/approved/widget-cards.md, owner's picks M3 and P1, then Q2 on the phone, 1 Dec 2026): the pure rules (two pinned at most, a full column swaps, the phone's swipe carries on
// from group to group and wraps), where the boxes stand on every screen, that nothing in the widgets publishes room to the figure (pinning never pans or zooms it), and a
// real server render of the Mac gallery and column and the phone's foot card with a live patient, every card, without throwing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer, type Plugin } from 'vite';
import { CARD_IDS, GROUPS, SLIDE_KIND, cardsOf, groupOf, type CardId } from '../src/ui/widgets/catalogue-list.ts';
import { MAX_PINNED, pinInto, placeInGroup, stepCard } from '../src/ui/widgets/store.ts';
import { columnRect, footPlace, galleryRect, pinsHere, FOOT_UNDER, GALLERY_PAD } from '../src/ui/widgets/place.ts';
import { slideCardW, slideClasses } from '../src/ui/layout/slide-scale.ts';
import { layoutOf } from '../src/ui/layout/rules2d.ts';
import { deviceClass } from '../src/ui/layout/device.ts';

const ROOT = new URL('..', import.meta.url).pathname;
const SIZES = [
  { name: 'mac', w: 1440, h: 900 }, { name: 'small mac', w: 1280, h: 720 }, { name: 'ipad on its side', w: 1180, h: 820 },
  { name: 'ipad upright', w: 820, h: 1180 }, { name: 'iphone', w: 390, h: 844 }, { name: 'small iphone', w: 375, h: 667 },
];
const safe = { top: 0, right: 0, bottom: 0, left: 0 };

test('at most two pinned; a full column swaps (the lower card unless a place is given); a pinned card moves rather than doubling', () => {
  let p = pinInto([], 'profile');
  p = pinInto(p, 'ladder');
  assert.deepEqual(p, ['profile', 'ladder']);
  assert.deepEqual(pinInto(p, 'flows'), ['profile', 'flows'], 'Pin with two pinned swaps the lower one');
  assert.deepEqual(pinInto(p, 'flows', 0), ['flows', 'ladder'], 'a drop onto the upper card swaps that one');
  assert.deepEqual(pinInto(p, 'ladder', 0), ['ladder', 'profile'], 'a pinned card dropped higher moves up');
  assert.deepEqual(pinInto(['profile'], 'ladder', 0), ['ladder', 'profile'], 'a drop above a card lands above it');
  for (const a of CARD_IDS) for (const b of CARD_IDS) for (const c of CARD_IDS) for (const at of [undefined, 0, 1, 5]) {
    const out = pinInto(pinInto(pinInto([], a), b), c, at);
    assert.ok(out.length <= MAX_PINNED && new Set(out).size === out.length && out.includes(c), `${a},${b} then ${c}@${at}: ${out}`);
  }
});

test('the phone steps through every card, group after group, and wraps; the count is the card\'s place in its group', () => {
  assert.deepEqual([...GROUPS], ['Pressure', 'Look inside', 'Decide', 'Course']);
  assert.deepEqual(CARD_IDS, GROUPS.flatMap((g) => cardsOf(g)), 'the cards run group by group');
  let id = CARD_IDS[0]!;
  const seen = [id];
  for (let i = 1; i < CARD_IDS.length; i++) { id = stepCard(id, 1); seen.push(id); }
  assert.deepEqual(seen, [...CARD_IDS]);
  assert.equal(stepCard(id, 1), CARD_IDS[0], 'the last card wraps to the first');
  assert.equal(stepCard(CARD_IDS[0]!, -1), id, 'the first steps back to the last');
  for (const c of CARD_IDS) { const p = placeInGroup(c); assert.ok(p.at >= 1 && p.at <= p.of && p.of === cardsOf(groupOf(c)).length, c); }
});

test('where the boxes stand: the column on the left and the gallery on the right never meet; the phone card sits on screen, over the dock', () => {
  for (const s of SIZES) {
    const vp = { w: s.w, h: s.h, safe }, device = deviceClass(s.w, s.h);
    if (pinsHere(device)) {
      const col = columnRect(vp, device), gal = galleryRect(vp, device);
      // every card is a slide card's own width on this screen (owner, 1 Dec: "the cards proportions isn't correct, should be wider"): pinned, and in the gallery less its padding
      assert.ok(col.x >= 0 && col.w === slideCardW(vp) && col.w > 340 && col.h > 300, `${s.name}: the column ${JSON.stringify(col)}`);
      assert.equal(gal.w - 2 * GALLERY_PAD, slideCardW(vp), `${s.name}: a gallery card is a slide card's width`);
      assert.ok(gal.x + gal.w <= s.w && gal.x > col.x + col.w + 100, `${s.name}: the gallery clears the column with the figure between (${JSON.stringify(gal)})`);
    } else {
      for (const thumb of [true, false]) {
        const f = footPlace(vp, thumb);
        const wide = layoutOf(s.w, s.h) === 'stack' ? s.w - 12 : Math.min(s.w - 12, slideCardW(vp));
        assert.ok(f.x >= 0 && f.x + f.w <= s.w && f.w === wide && f.w >= 300, `${s.name}: the foot card's width ${f.w} (${wide})`);
        assert.ok(f.bottom > 0 && f.maxH > 300, `${s.name}: room over the dock (${JSON.stringify(f)})`);
      }
    }
  }
  assert.ok(pinsHere(deviceClass(1440, 900)) && !pinsHere(deviceClass(390, 844)), 'a Mac pins, an iPhone browses');
});

test('nothing in the widgets takes room from the figure (it never pans or zooms for a card)', () => {
  const dir = `${ROOT}src/ui/widgets/`;
  for (const f of readdirSync(dir)) {
    const src = readFileSync(dir + f, 'utf8');
    assert.ok(!/publishPanel|takesRoom|setRoom|usePanelShell|camera/.test(src.replace(/^\s*(\/\/|\*|\/\*).*$/gm, '')), `${f} must not publish a box to the figure's room`);
  }
  assert.ok(existsSync(`${ROOT}docs/approved/widget-cards.md`), 'the approved sheet is in docs/approved');
});

test('the shell\'s layer takes no presses, so each widget layer opts back in: the gallery, the phone\'s foot card and the pinned cards take presses', () => {
  const shell = readFileSync(`${ROOT}src/ui/shell/chrome-3d.css`, 'utf8');
  assert.match(shell, /\.sh-root > \.app \{[^}]*pointer-events: none/, 'the premise: .app passes presses to the figure');
  const css = readFileSync(`${ROOT}src/ui/widgets/widgets.css`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const auto = [...css.matchAll(/([^{}]+)\{[^}]*pointer-events: auto/g)].map((m) => m[1]!.split(',').map((x) => x.trim())).flat();
  for (const sel of ['.wg-gallery', '.wg-foot', '.wg-col > *']) assert.ok(auto.includes(sel), `${sel} takes presses (${auto.join(' | ')})`);
  // the phone's card stands over the dock as a sheet does: the view pill steps aside for it (the same class every phone sheet sets)
  assert.match(readFileSync(`${ROOT}src/ui/shell/Shell.tsx`, 'utf8'), /const sheetUp = useShell\([^\n]*\) \|\| cardsUp;/);
});

test('the phone\'s card is the sheet (Q2): one glass round card and groups, a swipe from anywhere on it (its picture too) steps, down closes', () => {
  const glass = readFileSync(`${ROOT}src/ui/glass.css`, 'utf8');
  assert.ok(glass.includes('.wg-foot,') && !glass.includes('.wg-foot .wg-card'), 'the sheet itself wears the glass, not the card inside it');
  const ui = readFileSync(`${ROOT}src/ui/widgets/WidgetsUi.tsx`, 'utf8');
  const foot = ui.slice(ui.indexOf('function FootWidgets'));
  const skip = /closest\('([^']+)'\) \? null/.exec(foot)?.[1] ?? '';
  assert.ok(skip && !/canvas|\.cv/.test(skip), `a swipe that starts on the chart steps the card (skipped only on: ${skip})`);
  assert.match(foot, /<GrabBar \/>/);
  assert.match(foot, /dy > 60[^\n]*close\(\)/, 'a swipe down closes it');
  const css = readFileSync(`${ROOT}src/ui/widgets/widgets.css`, 'utf8');
  assert.match(css, /\.wg-foot \{[^}]*touch-action: none/, 'the browser leaves the swipe to the card');
  assert.match(css, /\.wg-foot > \.sh-grabbar \{ display: block; \}/);
  for (const s of SIZES) {
    const vp = { w: s.w, h: s.h, safe };
    if (pinsHere(deviceClass(s.w, s.h))) continue;
    const f = footPlace(vp, true);
    assert.ok(s.w > 600 || f.x === 6, `${s.name}: 6 px in from the sides, as every phone sheet (${f.x})`);
  }
});

test('nothing on the phone\'s card is clipped: a card taller than the room over the dock scrolls in the sheet; the stage clips only sideways', () => {
  const css = readFileSync(`${ROOT}src/ui/widgets/widgets.css`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const stage = /\.wg-stage \{([^}]*)\}/.exec(css)?.[1] ?? '';
  assert.ok(!/overflow: hidden/.test(stage) && /overflow-x: clip/.test(stage) && /overflow-y: visible/.test(stage), `the stage never clips upright (${stage})`);
  assert.match(css, /\.wg-stage\.scrolls \{[^}]*overflow-y: auto[^}]*touch-action: pan-y/, 'a card taller than the room scrolls, and the browser pans it');
  for (const sel of ['.wg-card', '.wg-pic', '.wg-foot']) {
    const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((m) => m[1]!.split(',').some((x) => x.trim().endsWith(sel)) && /overflow: hidden|overflow-y: hidden/.test(m[2]!));
    assert.deepEqual(rules.map((m) => m[1]!.trim()), [], `${sel} hides nothing`);
  }
  const ui = readFileSync(`${ROOT}src/ui/widgets/WidgetsUi.tsx`, 'utf8');
  const foot = ui.slice(ui.indexOf('function FootWidgets'));
  assert.match(foot, /const scrolls = fit\.h > p\.maxH;/, 'the measured card against the room');
  assert.match(foot, /wg-stage\$\{scrolls \? ' scrolls' : ''\}/);
  assert.match(foot, /boxRef: fit\.ref/, 'the card on screen is the one measured');
  assert.match(foot, /!scrolls && dy > 60/, 'a scrolling card\'s vertical swipe is its scroll, not a close');
  // and the room is a real room at every phone size and on an upright iPad, so a card scrolls only when it is truly taller than a short phone's room
  for (const s of SIZES) {
    if (pinsHere(deviceClass(s.w, s.h))) continue;
    for (const thumb of [true, false]) {
      const f = footPlace({ w: s.w, h: s.h, safe }, thumb);
      assert.ok(f.maxH >= 300, `${s.name}: ${f.maxH} px for the card`);
      assert.ok(f.bottom + f.maxH + FOOT_UNDER <= s.h, `${s.name}: the sheet stays on screen`);
    }
  }
});

test('the profile card in a widget is as tall as its chart: height 0 is the chart\'s own height, and its waiting box stands at it', () => {
  assert.match(readFileSync(`${ROOT}src/ui/widgets/catalogue.tsx`, 'utf8'), /<ProfileCard [^>]*height=\{0\}/);
  assert.match(readFileSync(`${ROOT}src/ui/charts/profile/ProfileCard.tsx`, 'utf8'), /own === 0 \? heightFor\(c\.w, f, spans\)/);
});

test('every card\'s picture stands in a stacked data card\'s boxes with the kind a slide gives it, so the slide rules size it', () => {
  const ui = readFileSync(`${ROOT}src/ui/widgets/WidgetsUi.tsx`, 'utf8');
  assert.match(ui, /<div className=\{`wg-pic \$\{slideClasses\(w, h\)\}`\} style=\{slideVars\(w, h\)\}>/, 'the slide cards\' classes and type on this screen');
  assert.match(ui, /<div className="pz-data has-tool"><div className="pz-tool" data-kind=\{SLIDE_KIND\[id\]\}>/);
  // the card layer itself reads the same one place
  assert.match(readFileSync(`${ROOT}src/ui/DeckUi.tsx`, 'utf8'), /const cls = `deck-ui \$\{slideClasses\(vp\.w, vp\.h\)\}`;/);
  assert.ok(!(CARD_IDS as readonly string[]).includes('walls'), 'The two walls is no card (owner, 1 Dec)');
  const tool = readFileSync(`${ROOT}src/ui/talk/ToolCardBody.tsx`, 'utf8');
  for (const id of CARD_IDS) {
    const k = SLIDE_KIND[id];
    assert.ok(new RegExp(`case '${k}'|'${k}'`).test(tool) || ['ladder', 'readouts', 'trace', 'walls'].includes(k), `${id}: '${k}' is a kind a slide's data card draws`);
  }
});

// (the live patient comes from the model; in node the model's fingerprint is the engine's own, run once for decompensated cirrhosis)
const liveNow: Plugin = {
  name: 'live-now', enforce: 'pre',
  transform(code, id) {
    if (!id.split('?')[0]!.endsWith('/src/decks/hp/figure-engine.ts')) return undefined;
    return code.replace('export function liveFp()', 'export function liveFp() { const o = (globalThis as { __wgFp?: unknown }).__wgFp; if (o) return o as never; return liveFp0(); }\nfunction liveFp0()');
  },
};

test('the Mac gallery and column and the phone\'s foot card render every card for a live patient, at every size, without throwing', { timeout: 180_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: ROOT, logLevel: 'error', appType: 'custom', plugins: [liveNow], server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { runStepsNode } = await server.ssrLoadModule('/src/decks/rw/numbers-node.ts');
    const [fp] = await runStepsNode([{ preset: 'cirr-decomp' }]);
    assert.ok(fp && typeof fp.hvpg === 'number', 'the engine gave a fingerprint');
    (globalThis as { __wgFp?: unknown }).__wgFp = fp;
    const { WidgetsUi } = await server.ssrLoadModule('/src/ui/widgets/WidgetsUi.tsx');
    const { useUi } = await server.ssrLoadModule('/src/ui/ui-store.ts');
    const { useWidgets } = await server.ssrLoadModule('/src/ui/widgets/store.ts');
    const list = await server.ssrLoadModule('/src/ui/widgets/catalogue-list.ts');
    const threw: string[] = [];
    for (const s of SIZES) {
      useUi.getState().setViewport({ w: s.w, h: s.h, safe });
      const mac = pinsHere(useUi.getState().device);
      const thumb = s.w <= 1100 && s.h > s.w;
      for (const g of list.GROUPS as string[]) for (const card of list.cardsOf(g) as string[]) {
        useWidgets.setState({ open: true, group: g, card, pinned: mac ? [card, card === 'profile' ? 'ladder' : 'profile'] : [] });
        try {
          const html = renderToString(createElement(WidgetsUi, { thumb, away: false }));
          const shown = [...html.matchAll(/data-card="([^"]+)"/g)].map((m) => m[1]);
          assert.ok(shown.includes(card), `${s.name} ${card}: the card is drawn (${shown.join(',')})`);
          const lazy = /^(overtime|readouts|doppler|fibroscan|endoscopy|trials)$/.test(card);
          const pic = lazy ? 'drawn' : new RegExp(`data-card="${card}"[\\s\\S]*?class="pz-tool"[^>]*>([\\s\\S]{0,40})`).exec(html)?.[1] ?? '';
          assert.ok(html.includes(`class="wg-pic ${slideClasses(s.w, s.h)}"`), `${s.name}: the picture wears the slide cards' classes`);
          assert.ok(pic.length > 0 && !pic.startsWith('</div>'), `${s.name} ${card}: the card has its picture`);
          if (mac) assert.ok(html.includes('Add a card') && html.includes('Remove'), `${s.name}: the gallery and Remove`);
          else {
            // the card is the sheet (Q2): the grab bar on its edge, "n of N" in the card's head, the groups at its foot, no arrows
            const at = placeInGroup(card as CardId);
            assert.ok(html.includes('sh-grabbar') && html.includes(`class="wg-count" aria-live="polite">${at.at} of ${at.of}<`), `${s.name}: the grab bar and the count in the head`);
            assert.ok(!html.includes('Previous card') && !html.includes('wg-pager'), `${s.name}: no arrows, it swipes`);
            // every card, every phone size: it stands in the stage that scrolls rather than clips, bounded by the room over the dock
            const room = footPlace({ w: s.w, h: s.h, safe }, thumb).maxH;
            assert.ok(new RegExp(`class="wg-stage[^"]*" style="max-height:${room}px"`).test(html), `${s.name} ${card}: the stage at the room (${room})`);
          }
        } catch (e) { if (threw.length < 12) threw.push(`${s.name} ${card}: ${String(e).slice(0, 240)}`); }
      }
    }
    assert.deepEqual(threw, []);
  } finally {
    (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = live;
    delete (globalThis as { __wgFp?: unknown }).__wgFp;
    await server.close();
  }
});
