// A line never opens by saying again how its title ends (capture 94f3447 S6, Choose treatment: the title "Six months later, the lumen in cross-section" and the line "In cross-section, the acute thrombus has resolved…").
// A closing "in <noun>" qualifier of the title is already read; the line carries on from it. Judged over every slide of every deck. Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';

const words = (x: string) => x.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);

/** The closing "in <one or two words>" of a title that the line's own first words repeat, or ''. */
function repeatedTail(title: string, line: string): string {
  const t = words(title), l = words(line);
  for (let n = 3; n >= 2; n--) {
    if (t.length <= n || l.length < n) continue;
    const tail = t.slice(-n);
    if (tail[0] === 'in' && tail.join(' ') === l.slice(0, n).join(' ')) return tail.join(' ');
  }
  return '';
}

test('the rule sees the slides that were seen, and not a line that carries on', () => {
  assert.equal(repeatedTail('Six months later, the lumen in cross-section', 'In cross-section, the acute thrombus has resolved.'), 'in cross section');
  assert.equal(repeatedTail('New portal vein thrombus in cirrhosis', 'In cirrhosis, anticoagulate recent thrombosis.'), 'in cirrhosis');
  assert.equal(repeatedTail('A healthy circulation at rest', 'At rest the cardiac output is {co}.'), '', 'only an "in …" qualifier');
  assert.equal(repeatedTail('Six months later, the lumen in cross-section', 'The acute thrombus has resolved.'), '');
});

test('no slide of any deck opens its line with the closing "in …" of its own title', async () => {
  const found: string[] = [];
  let slides = 0;
  for (const { id } of UI.decks as readonly { id: string }[]) {
    const deck = await loadBuiltin(id);
    if (!deck) continue;
    deck.slides.forEach((s, i) => {
      slides++;
      const hit = repeatedTail(s.title ?? '', s.line ?? '');
      if (hit) found.push(`${id} ${i + 1} (${s.id}): "${hit}"`);
    });
  }
  assert.ok(slides >= 508, `slides read (${slides})`);
  assert.deepEqual(found, []);
});
