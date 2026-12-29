// new-feature: src/ui/deck/notes-list
// ?notes alone lists the talks to pick printed notes from: the menu's own list, without loading the app.
import test from 'node:test';
import assert from 'node:assert/strict';
import { getWords, listGroups, notesHref } from '../src/ui/deck/notes-list/picks.ts';
import { presentTopics } from '../src/ui/menu/library.ts';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { writeSite } from '../scripts/notes-site.mjs';
import { TRUE_TYPE, isStale, shareOf } from '../scripts/notes-pdf.mjs';

test('the list is the menu’s Present list: every talk once, under the same headings, in the same order', () => {
  const list = listGroups(), menu = presentTopics();
  assert.deepEqual(list.map((g) => [g.label, g.talks.map((t) => t.id)]), menu.map((g) => [g.label, g.decks.map((d) => d.id)]));
  assert.ok(list.every((g) => g.talks.every((t) => t.title)));
});

test('the address names the picked talks in order, as a PDF, and says when no figure is wanted', () => {
  assert.equal(notesHref(['hvpg'], false), './?notes=hvpg&tab&nofig');
  assert.equal(notesHref(['hvpg', 'varices'], true), './?notes=hvpg,varices&tab');
  assert.equal(new URLSearchParams(notesHref(['hvpg', 'varices'], true).slice(3)).get('notes'), 'hvpg,varices');
  assert.deepEqual([0, 1, 3].map(getWords), ['Get notes', 'Get notes for 1 talk', 'Get notes for 3 talks']);
});

test('the plain download page links each printed PDF, runs without a module or an outside file, and marks a talk that changed since', () => {
  const dir = mkdtempSync(join(tmpdir(), 'notes-')), from = join(dir, 'printed'), dist = join(dir, 'dist');
  const talks = [{ id: 'a', title: 'A & B', file: 'a-lecture-notes.pdf', key: 'k1' }, { id: 'b', title: 'Old', file: 'old-lecture-notes.pdf', key: 'k2' }, { id: 'c', title: 'Never', file: 'never-lecture-notes.pdf', key: 'k3' }];
  mkdirSync(from, { recursive: true });
  for (const [id, key] of [['a', 'k1'], ['b', 'earlier']]) { writeFileSync(join(from, `${id}.pdf`), `%PDF ${id}`); writeFileSync(join(from, `${id}.json`), JSON.stringify({ id, key, code: 'c1' })); }
  assert.equal(writeSite(from, dist, [{ topic: 'core', label: 'Core talks', talks }]), 2);
  const html = readFileSync(join(dist, 'notes/index.html'), 'utf8');
  assert.match(html, /<a href="a-lecture-notes\.pdf" download>A &amp; B<\/a>/);
  assert.equal(readFileSync(join(dist, 'notes/a-lecture-notes.pdf'), 'utf8'), '%PDF a');
  assert.equal(html.match(/This talk has changed/g)?.length, 1);
  assert.match(html, /Never<\/b><span>Not printed yet/);
  // (a core zip without every core talk is not offered)
  assert.doesNotMatch(html, /\.zip/);
  assert.doesNotMatch(html, /type="module"|<script src|<link |https?:\/\//);
  // (the one inline script is old enough for any browser: no arrow, const, let or template string)
  const script = html.match(/<script>([\s\S]*)<\/script>/)![1]!;
  new Function(script);
  assert.doesNotMatch(script, /=>|\bconst\b|\blet\b|`/);
  assert.equal(writeSite(from, dist, [{ topic: 'core', label: 'Core talks', talks: talks.slice(0, 2) }]), 2);
  assert.match(readFileSync(join(dist, 'notes/index.html'), 'utf8'), /href="lecture-notes-core\.zip"/);
});

test('a talk is printed again when its words, numbers or printing code changed, and the machines split the list between them', () => {
  const dir = mkdtempSync(join(tmpdir(), 'notes-'));
  writeFileSync(join(dir, 'a.pdf'), '%PDF');
  writeFileSync(join(dir, 'a.json'), JSON.stringify({ id: 'a', key: 'k1', code: 'c1' }));
  assert.equal(isStale(dir, { id: 'a', key: 'k1' }, 'c1'), false);
  assert.equal(isStale(dir, { id: 'a', key: 'k2' }, 'c1'), true);
  assert.equal(isStale(dir, { id: 'a', key: 'k1' }, 'c2'), true);
  assert.equal(isStale(dir, { id: 'b', key: 'k1' }, 'c1'), true);
  writeFileSync(join(dir, 'a.json'), JSON.stringify({ key: 'k1', code: 'c1', missed: ['csph'] }));
  assert.equal(isStale(dir, { id: 'a', key: 'k1' }, 'c1'), true, 'printed without a figure: printed again');
  const all = ['a', 'b', 'c', 'd', 'e'];
  assert.deepEqual([0, 1].flatMap((i) => shareOf(all, `${i}/2`)).sort(), all);
  // (headless Linux rounds letters to whole pixels unless told not to: "s planchnic" in the first published notes)
  assert.ok(TRUE_TYPE.includes('--font-render-hinting=none'));
});
