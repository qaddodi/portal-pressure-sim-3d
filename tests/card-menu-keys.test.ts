// A card's own menu and keys (Opus card review, rec 85, 1 Dec 2026): a right-click on a widget card (gallery or pinned column, Mac) opens the app's approved menu with the card's rows,
// and a focused pinned card moves up and down the column with Alt and the arrow keys.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cardMenu, moveAim } from '../src/ui/widgets/column-glide.ts';
import { pinInto } from '../src/ui/widgets/store.ts';
import { CARD_IDS, hasBack, type CardId } from '../src/ui/widgets/catalogue-list.ts';

const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const labels = (g: ReturnType<typeof cardMenu>) => g.flatMap((x) => x.rows.map((r) => r.label));

test('a move lands one place up or down among the cards that stand, never past the ends or into the cards waiting off the column', () => {
  assert.equal(moveAim(0, -1, 3), null);
  assert.equal(moveAim(0, 1, 3), 1);
  assert.equal(moveAim(2, 1, 3), null, 'the lowest standing card cannot go down');
  assert.equal(moveAim(2, -1, 3), 1);
  assert.equal(moveAim(3, -1, 3), null, 'a card waiting off the column is not moved');
  assert.equal(moveAim(-1, 1, 3), null, 'not pinned');
  // with pinInto, a move is one swap of neighbours, every card kept once
  const p: CardId[] = [CARD_IDS[0]!, CARD_IDS[1]!, CARD_IDS[2]!];
  assert.deepEqual(pinInto(p, p[0]!, moveAim(0, 1, 3)!), [p[1], p[0], p[2]]);
  assert.deepEqual(pinInto(p, p[2]!, moveAim(2, -1, 3)!), [p[0], p[2], p[1]]);
});

test("every card's menu: Card settings only where it has a back, Pin or Remove, the moves only where they go", () => {
  for (const id of CARD_IDS) {
    const back = hasBack(id);
    assert.deepEqual(labels(cardMenu({ back, face: 'front', index: -1, standing: 2 })), [...(back ? ['Card settings'] : []), 'Pin'], `${id} in the gallery`);
    assert.deepEqual(labels(cardMenu({ back, face: 'front', index: 0, standing: 2 })), [...(back ? ['Card settings'] : []), 'Remove', 'Move down'], `${id} pinned on top`);
    assert.deepEqual(labels(cardMenu({ back, face: 'front', index: 1, standing: 2 })), [...(back ? ['Card settings'] : []), 'Remove', 'Move up'], `${id} pinned under`);
    assert.deepEqual(labels(cardMenu({ back, face: 'front', index: 0, standing: 1 })), [...(back ? ['Card settings'] : []), 'Remove'], `${id} pinned alone`);
  }
  assert.equal(labels(cardMenu({ back: true, face: 'back', index: -1, standing: 0 }))[0], 'Back to the card', 'while its back shows, the row turns it back');
  const g = cardMenu({ back: true, face: 'front', index: 1, standing: 3 });
  assert.equal(g.length, 1, 'one group, no heading');
  assert.equal(g[0]!.title, null);
  assert.deepEqual(g[0]!.rows.filter((r) => r.hint).map((r) => r.hint), ['⌥↑', '⌥↓'], 'the moves name their keys');
  for (const r of g[0]!.rows) assert.ok(r.label.length <= 26, 'no row is clipped in the 236 px menu');
});

test('the menu opens from every widget card on a Mac, through the one app menu; the keys move a focused pinned card and give the focus back', () => {
  const ui = src('src/ui/widgets/WidgetsUi.tsx'), cm = src('src/ui/shell/context-menu/ContextMenu.tsx'), css = src('src/ui/widgets/widgets.css');
  assert.match(ui, /onContextMenu=\{onMenu \? \(e\) => \{ e\.preventDefault\(\); onMenu\(e\.clientX, e\.clientY, fl\); \} : undefined\}/);
  assert.match(ui, /onMenu=\{leaving \|\| off \? undefined : menuOf\(id\)\} onKey=\{leaving \|\| off \? undefined : keyOf\(id\)\}/, 'every pinned card that stands');
  assert.match(ui, /near=\{near\.has\(id\)\} onMenu=\{menuOf\(id\)\}/, 'every gallery card');
  assert.match(ui, /openContextMenu\(x, y, false, \{/);
  assert.match(ui, /row === 'card-pin'\) flyPin\(id\)/, 'Pin from the menu flies, as the button does (rec 82)');
  assert.match(ui, /e\.button !== 0 \|\| e\.ctrlKey/, "a Mac's Control-click is the menu, never a drag");
  assert.match(ui, /if \(!e\.altKey \|\| e\.metaKey \|\| e\.ctrlKey \|\| \(e\.key !== 'ArrowUp' && e\.key !== 'ArrowDown'\)/);
  assert.match(ui, /flushSync\(\(\) => pin\(id, to, true\)\);\s*\/\/[^\n]*\n\s*colRef\.current\?\.querySelector<HTMLElement>\(`:scope > \.wg-card\[data-card="\$\{id\}"\]`\)\?\.focus\(\{ preventScroll: true \}\);/);
  // the menu runs a card's own rows and nothing of the figure's
  assert.match(cm, /if \(t\.own\) \{ t\.own\.run\(id\); return; \}/);
  assert.match(cm, /const groups = useMemo\(\(\) => \(own \? own\.groups :/);
  assert.match(css, /\.wg-col > \.wg-card:focus-visible \{ outline: none; \}/, 'no ring: cards carry no outline');
});

test('a pinned card keeps its element (and so its focus and its drawn pictures) when it moves: the column is one flat list keyed by card', async () => {
  const { Children, createElement } = await import('react');
  const ui = src('src/ui/widgets/WidgetsUi.tsx');
  const col = ui.slice(ui.indexOf('{shown.flatMap(({ id, leaving }) => {'), ui.indexOf('{drag && drag.fits && drag.at != null && drag.at >= rest.length'));
  assert.ok(col.length > 0, 'the column is built by flatMap');
  assert.match(col, /return slot \? \[slot, card\] : \[card\];/);
  assert.doesNotMatch(col, /return \[slot, <WidgetCard/, 'no unkeyed pair per card');
  // React's own keys for the two shapes: the pair is matched by its place, the flat list by the card
  const card = (id: string) => createElement('article', { key: id });
  const keysOf = (kids: Parameters<typeof Children.toArray>[0]) => Children.toArray(kids).map((k) => (k as { key: string }).key);
  const flat = (ids: string[]) => keysOf(ids.flatMap((id) => [card(id)]));
  const pairs = (ids: string[]) => keysOf(ids.map((id) => [null, card(id)]));
  assert.deepEqual(flat(['a', 'b']).sort(), flat(['b', 'a']).sort(), 'flat: the card keeps its key at any place');
  assert.equal(pairs(['a', 'b'])[0], '.0:$a');
  assert.equal(pairs(['b', 'a'])[1], '.1:$a', 'pairs: card a moved down is a new key, so a new element (focus lost, pictures drawn again)');
  assert.equal(flat(['a', 'b'])[0], '.$a');
  assert.equal(flat(['b', 'a'])[1], '.$a', 'flat: the same key, the same element');
});
