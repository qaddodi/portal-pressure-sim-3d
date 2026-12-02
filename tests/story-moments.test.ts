// The Story by moment on the stay clock (the Chart rethink, direction A; owner, 2 Dec 2026: "way too many events under one day; even if one day they should separate by time").
// A change made at the bedside is a card of its own, led by the change, with what it set off within seconds on it (marks.ts FOLLOW_S, the Chart's own rule); a later change, or an
// event long after, is another card the same day. A bedside change is compared before and after on the bedside record, seconds apart, never on the day point taken before it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { storyOf, type Bedside, type Moment, type StoryEntry } from '../src/ui/timeline/story.ts';
import { STORY } from '../src/ui/timeline/story-words.ts';

const S = 1 / 86400;
const E = (i: number, kind: string, label: string, at: number, sev?: string): StoryEntry => ({ i, kind, label, day: Math.floor(at), at, ...(sev ? { sev } : {}), ...(kind === 'change' ? { keys: ['cirrhosis'] } : {}) });
const C = 150 * S;
const ENTRIES: StoryEntry[] = [
  E(0, 'start', 'Healthy', 0), E(1, 'change', 'Cirrhosis 100%', C),
  E(2, 'event', 'Intrahepatic portal branches reversed', C + 3 * S, 'info'), E(3, 'event', 'Hepatofugal flow in the portal vein', C + 5 * S, 'danger'),
  E(4, 'event', 'Splenic vein flow reversed', C + 8 * S, 'caution'), E(5, 'event', 'SMV flow reversed', C + 10 * S, 'caution'),
  E(6, 'event', 'Clinically significant portal hypertension', C + 12 * S, 'danger'), E(7, 'event', 'Bleeding more likely', C + 16 * S, 'danger'),
  E(8, 'event', 'Liver hypoperfusion', C + 19 * S, 'caution'), E(9, 'event', 'Portal vein stasis', C + 27 * S, 'caution'),
  E(10, 'change', 'Carvedilol', C + 400 * S), E(11, 'event', 'Variceal bleed', C + 2000 * S, 'danger'),
];
const keys = (ch: ReturnType<typeof storyOf>) => ch.flatMap((c) => c.moments).filter((m): m is Extract<Moment, { type: 'key' }> => m.type === 'key');
// the bedside record: PV 7.9 and HVPG 2.5 before the change, 30.0 and 25.8 once it settled (a visit 0 to 10 min)
const bedside: Bedside = {
  read: (id, at) => (id === 'hvpg' ? (at < C ? 2.5 : 25.8) : id === 'ra' ? 2.9 : null),
  settled: (at) => (at <= 600 * S ? Math.min(600 * S, at + 180 * S) : null),
};

test('one card a moment, not a day: the change leads its card with what it set off; a later change and an event long after are cards of their own the same day', () => {
  const ks = keys(storyOf({ entries: ENTRIES, end: 0, series: {} }));
  assert.deepEqual(ks.map((m) => m.head.title), ['Cirrhosis 100%', 'Carvedilol', 'Variceal bleed']);
  const c = ks[0]!;
  assert.equal(c.at, C, 'the card knows its moment on the stay clock');
  assert.ok(c.then.length >= 6 && c.then.every((t) => t.at != null && t.at > C), 'what followed, each with its moment');
  assert.ok(!c.then.some((t) => t.title === 'Cirrhosis 100%'));
  assert.equal(STORY.after(5), '+5 s');
  assert.equal(STORY.after(240), '+4 min');
});

test('a bedside change is compared on the bedside record, seconds apart: HVPG 2.5 → 25.8, "180 s later" said as minutes', () => {
  const c = keys(storyOf({ entries: ENTRIES, end: 0, series: {}, bedside }))[0]!;
  assert.equal(c.nums.mode, 'change');
  const hv = c.nums.rows.find((r) => r.k === 'hvpg');
  assert.ok(hv && hv.a === 2.5 && hv.b === 25.8, JSON.stringify(c.nums));
  assert.equal(c.nums.when, '3 min later');
  assert.ok(!c.nums.rows.some((r) => r.k === 'ra'), 'a reading that did not move is not said');
});

test('entries of one moment (a course step and what it starts, all at the day) keep one card and the usual head', () => {
  const day = [E(0, 'start', 'Healthy', 0), E(1, 'change', 'Propranolol', 3), E(2, 'event', 'Screening endoscopy', 3, 'danger')];
  const ks = keys(storyOf({ entries: day, end: 3, series: {} }));
  assert.equal(ks.length, 1);
  assert.equal(ks[0]!.head.title, 'Screening endoscopy');
});
