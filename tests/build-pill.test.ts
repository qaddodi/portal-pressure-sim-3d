// The build pill says the words and reloads as the pill does (scripts/preview-badge.mjs, tests/preview-badge.test.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as pillModule from '../src/ui/shell/build-pill.ts';
import { buildLabel, pillColor, PILL_COLORS, updateText, buildNote, cachePrefix, reloadUrl, withMenu, BADGE_H } from '../src/ui/shell/build-pill.ts';

test('the label is the short commit the deploy stamped in', () => {
  assert.equal(buildLabel('claude/project-thread-ge1swr@56cb768a'), '56cb768a');
  assert.equal(buildLabel('main@abc12345'), 'abc12345');
  assert.equal(buildLabel(undefined), '');
  assert.equal(buildLabel('unknown@local'), '', 'a local run shows the bare word');
});
test('a reload keeps the page\'s own query (talk, slide, patient) and busts the cache', () => {
  const u = new URL(reloadUrl('https://x.github.io/portal-pressure-sim-3d/?script=hvpg&slide=3', 1700000000000));
  assert.equal(u.searchParams.get('script'), 'hvpg');
  assert.equal(u.searchParams.get('slide'), '3');
  assert.equal(u.searchParams.get('r'), '1700000000000');
});
test('the mark a reload leaves is dropped on arrival, and every other word of the address stays as typed', async () => {
  const { withoutReloadMark } = await import('../src/boot/started.ts');
  assert.equal(withoutReloadMark('?r=1700000000000'), '');
  assert.equal(withoutReloadMark('?script=hvpg&slide=3&r=17'), '?script=hvpg&slide=3');
  assert.equal(withoutReloadMark('?perf&r=17'), '?perf');
  assert.equal(withoutReloadMark('?remote&rr=1&r=x'), '?remote&rr=1&r=x');
  assert.equal(withoutReloadMark(''), '');
});
test('only this copy\'s caches are dropped', () => {
  assert.equal(cachePrefix('https://x.github.io/portal-pressure-sim-3d/?a=1'), 'pps3d@/portal-pressure-sim-3d/@');
  assert.equal(BADGE_H, 16);
});

test('the reload carries what is on the screen, not where the page started: the talk and slide now, or the patient\'s share link; other query words stay', () => {
  const base = 'https://x.github.io/portal-pressure-sim-3d/';
  // a page opened plain, now on slide 7 of a talk: the reload opens that talk at that slide
  const a = new URL(reloadUrl(`${base}?perf`, 5, `${base}?script=circulation&slide=7`));
  assert.equal(a.searchParams.get('script'), 'circulation'); assert.equal(a.searchParams.get('slide'), '7'); assert.ok(a.searchParams.has('perf')); assert.equal(a.hash, '');
  // opened on slide 3, moved on to 9: the old slide is replaced, not kept beside the new one
  const b = new URL(reloadUrl(`${base}?script=circulation&slide=3&r=1`, 6, `${base}?script=circulation&slide=9`));
  assert.deepEqual(b.searchParams.getAll('slide'), ['9']); assert.deepEqual(b.searchParams.getAll('script'), ['circulation']);
  // in free play: a talk's old words go, the share link's patient and settings (in the hash) come
  const c = new URL(reloadUrl(`${base}?script=circulation&slide=3`, 7, `${base}#s=abc123`));
  assert.ok(!c.searchParams.has('script') && !c.searchParams.has('slide')); assert.equal(c.hash, '#s=abc123');
  // a talk after a share link: the stale hash goes
  const d = new URL(reloadUrl(`${base}#s=abc123`, 8, `${base}?script=hvpg&slide=2`));
  assert.equal(d.hash, ''); assert.equal(d.searchParams.get('script'), 'hvpg');
  // no state to carry (the app was not up): the page's own address, as before
  assert.equal(new URL(reloadUrl(`${base}?script=x&slide=2`, 9, null)).searchParams.get('slide'), '2');
});

test('a reload before the link has been shown keeps the link, and an open menu stays asked for', async () => {
  const { linkWaiting, linkLanded } = await import('../src/ui/shell/deep-link.ts');
  assert.equal(linkWaiting('?home=present', '', false), true, 'nothing applied yet');
  linkLanded();
  assert.equal(linkWaiting('?home=present', '', false), false);
  assert.equal(linkWaiting('?script=hvpg&slide=7', '', false), true, 'its talk is still being read in');
  assert.equal(linkWaiting('?script=hvpg&slide=7', '', true), false);
  const base = 'https://x.github.io/portal-pressure-sim-3d/';
  const u = new URL(reloadUrl(`${base}?home=present`, 5, withMenu(`${base}#s=abc123`, 'present')));
  assert.equal(u.searchParams.get('home'), 'present'); assert.equal(u.hash, '#s=abc123');
  assert.equal(new URL(reloadUrl(`${base}?home=present`, 5, withMenu(`${base}#s=abc123`, null))).searchParams.get('home'), null, 'a menu since closed is not asked again');
});

test('the pill reads the screen\'s address when it leaves, through the one link the app already makes (the shared reload, which Settings uses too)', async () => {
  const { readFileSync } = await import('node:fs');
  const pill = readFileSync(new URL('../src/ui/shell/BuildPill.tsx', import.meta.url), 'utf8');
  const shared = readFileSync(new URL('../src/boot/reload.ts', import.meta.url), 'utf8');
  assert.match(pill, /loadNewestBuild\(\)/);
  assert.match(shared, /shareLinkNow\(\)/); assert.match(shared, /reloadUrl\(location\.href, Date\.now\(\), state\)/);
});

test('the pill is orange with the commit, or green when a newer build is out, and says nothing else: no checks, no test results, no red', () => {
  assert.equal(PILL_COLORS.current, '#c9430d'); assert.equal(PILL_COLORS.newer, '#0b7a3b');
  assert.equal(pillColor(null), '#c9430d'); assert.equal(pillColor(''), '#0b7a3b'); assert.equal(pillColor('def67890'), '#0b7a3b');
  assert.equal(updateText('d5e89a72', null), 'PREVIEW · d5e89a72');
  assert.equal(updateText('', null), 'PREVIEW');
  assert.equal(updateText('d5e89a72', 'abc12345'), 'NEW BUILD · TAP TO UPDATE · on d5e89a72');
  assert.equal(buildNote('d5e89a72'), 'Build d5e89a72');
  assert.equal(updateText.length, 2, 'the words take the commit and the update state, nothing about checks');
  assert.ok(!('buildChecks' in pillModule) && !('checksFailed' in pillModule), 'the module has no checks to show');
  // (the one component, BuildPill.tsx, draws it on every device from these helpers: tests/update-watch.test.ts pins that)
});
