// Cards carry one face, the UI face (owner, 1 Dec 2026 5:52 PM: the serif card titles and Readings words read as an "AI font": "just use the unified font"), and the Cards / Readings
// switch is the app's segmented control, not two plain words ("doesn't even look like a button"); the Cards button wears the widget grid, not the Chart button's line chart.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const read = (f: string) => readFileSync(f, 'utf8');
const SERIF = /var\(--display\b|var\(--font-display\b|Source Serif|Georgia|\bserif\b(?<!sans-serif)/;

test('every card surface and every slide data card takes the display face back to the UI face at its root', () => {
  const g = read('src/ui/shell/global.css');
  const m = /:is\(([^)]*)\)\s*\{\s*--display: var\(--ui\); --font-display: var\(--font-ui, var\(--ui\)\); \}/.exec(g);
  assert.ok(m, 'global.css: the card roots set --display and --font-display to the UI face');
  for (const root of ['.pz-data', '.wg-card', '.wg-gallery', '.wg-foot', '.wg-col', '.wg-fly', '.wg-side']) assert.ok(m[1]!.split(',').map((s) => s.trim()).includes(root), `${root} is a card root`);
});

test('no widget stylesheet names the serif', () => {
  for (const f of readdirSync('src/ui/widgets').filter((x) => x.endsWith('.css'))) {
    read(`src/ui/widgets/${f}`).split('\n').forEach((l, i) => {
      if (/^\s*(\/\*|\*)/.test(l)) return;
      const code = l.replace(/\/\*.*?\*\//g, '');
      assert.doesNotMatch(code.replace(/sans-serif/g, ''), SERIF, `src/ui/widgets/${f}:${i + 1} names the serif`);
    });
  }
});

test('Cards or Readings is the segmented Tabs control, raised on a Mac as Treat\'s and Tests\' tabs are', () => {
  const ui = read('src/ui/widgets/ReadingsUi.tsx'), css = read('src/ui/widgets/widgets.css');
  assert.match(ui, /<Tabs ref=\{glide\} variant="text" className="wg-sec" label="Cards or readings"/);
  assert.doesNotMatch(css, /\.wg-sw\b/, 'the two plain words are gone');
  assert.match(css, /@media \(min-width: 1024px\) and \(pointer: fine\) \{\s*\.instr-tabs:is\(\.wg-tabs, \.wg-sec\) \{ gap: 2px; padding: 3px; border-radius: 10px; background: var\(--surface-2\); \}/);
  assert.match(css, /:is\(\.wg-tabs, \.wg-sec\) \.instr-tab\[aria-selected="true"\] \{ background: var\(--surface\);/);
});

test('the Cards button wears its own stacked cards, never the Chart button\'s line chart nor Keyboard shortcuts\' grid', () => {
  assert.match(read('src/ui/shell/icons.tsx'), /\n  cards: 'M9\.5 3\.5h7\.5/, 'the stroke family has a cards glyph');
  for (const f of ['src/ui/shell/TopBar.tsx', 'src/ui/shell/ThumbBar.tsx']) {
    const s = read(f);
    assert.match(s, /<Icon n="cards" \/><span[^>]*>Cards<\/span>/, `${f}: Cards wears the stacked cards`);
    assert.doesNotMatch(s, /<I n="(?:chart|grid)" \/><span[^>]*>Cards<\/span>/, `${f}: not the chart, not the grid`);
  }
});

test('a card\'s own right-click menu names the card in the UI face', () => {
  assert.match(read('src/ui/shell/context-menu/ContextMenu.tsx'), /className=\{`fcm-name\$\{own \? ' fcm-card' : ''\}`\}/);
  assert.match(read('src/ui/shell/context-menu/context-menu.css'), /\.fcm-name\.fcm-card \{ font-family: var\(--font-ui\); \}/);
});

test('the switch and the groups glide their chosen half, as Treat\'s tabs do, each on its own glide so Treat\'s is never stopped', () => {
  const g = read('src/ui/widgets/glide.ts');
  assert.match(g, /startSegGlide\(el\)/);
  assert.doesNotMatch(g, /startSegGlideOn\(/, 'never the one-at-a-time glide Treat holds');
  assert.match(read('src/ui/widgets/ReadingsUi.tsx'), /const glide = useSegGlide\(\);\s*return \(\s*<Tabs ref=\{glide\}/);
  assert.match(read('src/ui/widgets/WidgetsUi.tsx'), /const glide = useSegGlide\(\);\s*return <Tabs ref=\{glide\} variant="text" className="wg-tabs"/);
  assert.match(read('src/ui/widgets/widgets.css'), /\.instr-tabs:is\(\.wg-tabs, \.wg-sec\)\.seg-glide::before \{ display: block; \}/);
});

test('the phone sheet\'s room for its card leaves out every row the sheet stands: the switch\'s row too', async () => {
  const { FOOT_UNDER } = await import('../src/ui/widgets/place.ts');
  const css = read('src/ui/widgets/widgets.css');
  assert.match(css, /\.wg-fh \{ padding: 2px 16px 8px; \}/);
  assert.match(css, /\.wg-groups \.wg-tabs \{ margin: 2px 6px 10px; \}/);
  // top 18, the switch's row 2 + 50 + 8, two 4 px gaps, the groups' row 6 + 2 + 50 + 10, the foot 10 (a 44 px tab in a 3 px inset)
  assert.equal(FOOT_UNDER, 18 + 60 + 8 + 68 + 10);
});

test('the readings\' full note is always in the gallery\'s foot and fades in only while full (it never showed: a bare .wg-full is clear)', () => {
  const r = read('src/ui/widgets/ReadingsUi.tsx'), ui = read('src/ui/widgets/WidgetsUi.tsx');
  assert.match(r, /<p className="wg-full" data-on=\{full \|\| undefined\} aria-live="polite">/);
  assert.doesNotMatch(r, /full \? <p className="wg-full">/);
  assert.match(ui, /<div className="wg-list wg-rlist"><ReadingsList phone=\{false\} \/><\/div><ReadingsFull \/>/);
});
