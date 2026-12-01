// The gallery's Readings section (owner's pick, 1 Dec 2026 3:14 PM, mock 6-readings-grid.png; docs/approved/widget-cards.md): every reading as the slide's own tile, three to one
// card's width on a Mac and two on a phone, the gap between tiles the gap between cards, so a row of tiles lines up with the cards; at most six pinned, over the pinned cards.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { flagStep } from '../src/engine/hv-flag.ts';
import { READING_KEYS, READING_GROUPS, MAX_READINGS, maxReadings, tilesAcross, toggleReading, isReading, type ReadingKey } from '../src/ui/widgets/readings-list.ts';
import { readingTile } from '../src/ui/widgets/reading-tile.ts';
import { tileView } from '../src/ui/cards/tiles-2d.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('three tiles to a card on a Mac, two on a phone, at the cards\' own gap', () => {
  assert.equal(tilesAcross(false), 3);
  assert.equal(tilesAcross(true), 2);
  const css = read('src/ui/widgets/widgets.css');
  const colGap = /\.wg-col \{[^}]*?gap: (\d+)px/s.exec(css)?.[1];
  assert.equal(/\.wg-tiles \.pz-tiles \{ gap: (\d+)px; \}/.exec(css)?.[1], colGap, 'tiles stand as far apart as the cards do');
  const ui = read('src/ui/widgets/WidgetsUi.tsx');
  assert.ok(ui.indexOf('<PinnedReadings') < ui.indexOf('{shown.flatMap'), 'the pinned readings stand over the pinned cards');
  assert.match(read('src/ui/widgets/ReadingsUi.tsx'), /gridTemplateColumns: `repeat\(\$\{across\}, minmax\(0, 1fr\)\)`/);
});

test('pinning: a press pins or takes off; six at most, and a seventh waits rather than pushing one out', () => {
  let p: ReadingKey[] = [];
  for (const k of READING_KEYS.slice(0, 8)) p = toggleReading(p, k);
  assert.equal(p.length, MAX_READINGS);
  assert.deepEqual(p, READING_KEYS.slice(0, 6));
  assert.deepEqual(toggleReading(p, 'hvpg'), READING_KEYS.slice(1, 6));
  // (one row on a screen under 1000 px tall, two where the room holds them: Fable rec 28)
  assert.equal(maxReadings(900), 3);
  assert.equal(maxReadings(1117), 6);
  assert.deepEqual(toggleReading(READING_KEYS.slice(0, 3), 'map', 3), READING_KEYS.slice(0, 3));
  assert.equal(new Set(READING_KEYS).size, READING_KEYS.length, 'each reading once');
  assert.ok(isReading('hvpg') && !isReading('nope'));
  assert.deepEqual(READING_GROUPS.map(([g]) => g), ['Pressure', 'Flow', 'Consequences', 'Stiffness', 'Bedside']);
});

test('every reading is the slide\'s tile for the live patient; the blood pressure tile leads with the MAP and keeps the two pressures on its word line', async () => {
  const out: Record<string, number | null>[] = [];
  const core = createCore((m: { type: string; i?: number; fp?: never; params?: unknown }) => { if (m.type === 'seqStep') out[m.i!] = flagStep({ fp: m.fp!, params: m.params }).fp as never; });
  core.handle({ type: 'run', running: false });
  await core.handle({ type: 'sequence', steps: [{ preset: 'cirr-decomp' }], reqId: 1 });
  core.dispose();
  const fp = out[0]!;
  for (const k of READING_KEYS) {
    const t = readingTile(k, fp), s = tileView(k, fp);
    assert.ok(t.name && t.text, `${k}: a name and a number`);
    if (k !== 'map') assert.deepEqual(t, s, `${k}: the slide's own tile`);
  }
  const bp = readingTile('map', fp), slide = tileView('map', fp).text;
  const [, sd, mean] = /^(\d+\/\d+) \((\d+)\)$/.exec(slide)!;
  assert.equal(bp.text, mean);
  assert.ok(bp.word.startsWith(`${sd}, `), bp.word);
  assert.equal(bp.name, 'MAP', 'the term a US physician reads at once (Fable rec 30)');
});


test('Fable recs 64, 65: a pinned tile eases in and out, Remove crossfades with the word line, and hidden saved readings are counted', () => {
  const ui = read('src/ui/widgets/ReadingsUi.tsx'), css = read('src/ui/widgets/widgets.css');
  assert.match(ui, /export function useKept/, 'a removed tile is kept mounted until its fade is done');
  assert.match(ui, /LEAVE_MS = 420/);
  assert.match(css, /--d-surface: 420ms/.test(read('src/ui/styles/tokens.css')) ? /\.wg-rt\.pinned\.leaving \{ animation: wg-out var\(--d-surface\)/ : /never/);
  assert.match(css, /\.wg-rt\.pinned \{ animation: wg-in var\(--d-surface\)/);
  // Remove is always mounted (opacity only), never mounted with the gallery, and takes the word line's place
  assert.doesNotMatch(ui, /\{open \? <button/);
  assert.match(css, /\.wg-rt-act \{[^}]*\}|\.wg-rt-word, \.wg-rt-act \{[^}]*opacity: 0/s);
  assert.match(css, /\.wg-rt\.pinned:has\(\.wg-rt-act\[data-on\]\) \.pz-tile :is\(\.pzt-r, \.pzt-d, \.pzt-bar\)[^{]*\{ opacity: 0; \}/);
  // the gallery's own Remove word is also always there
  assert.match(ui, /<span className="wg-rt-word" data-on=/);
  // 65: the count line, for every screen height under 1000 px
  assert.match(ui, /no room on this screen/);
  assert.match(css, /\.wg-more\[data-on\] \{ grid-template-rows: 1fr; opacity: 1; \}/);
  assert.equal(maxReadings(999), 3);
  const saved = READING_KEYS.slice(0, 6);
  assert.equal(saved.length - maxReadings(900), 3, 'six saved on a 900 px screen: three are counted');
});
