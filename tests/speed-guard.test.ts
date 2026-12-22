// new-feature: scripts/speed-guard.mjs
// The speed guard's rules (docs/speed-guard.md): what counts as worse, what it measures for a change, and how a cost is let through. The walk itself runs in the push gate.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RAISE, heldKb, inBoth, judgeCounts, judgeSize, judgeTimes, wanted } from '../scripts/speed-guard.mjs';

const view = { passes: 3, draws: 157, tris: 931_852, uploadKb: 58, ms: 2.5 };
const walked = (over: Partial<typeof view> = {}, sceneMs = 3200, patientMs = 7500) => ({ patientMs, sceneMs, views: { body: { ...view, ...over } } });

test('a download is worse past 30 kB a push, 150 kB for the whole app, or when it grows past the budget', () => {
  const was = { bootKb: 3875, totalKb: 18_665 };
  assert.deepEqual(judgeSize(was, { bootKb: 3900, totalKb: 18_800 }, 4000), []);
  assert.match(judgeSize(was, { bootKb: 3920, totalKb: 18_665 }, 4000)[0]!, /before the app is usable: 3,875 kB before, 3,920 kB now/);
  assert.match(judgeSize(was, { bootKb: 3875, totalKb: 18_900 }, 4000)[0]!, /whole app/);
  assert.match(judgeSize({ bootKb: 3990, totalKb: 1 }, { bootKb: 4005, totalKb: 1 }, 4000)[0]!, /over the 4000 kB budget/);
  // a base already over the budget does not stop a push that leaves it alone
  assert.deepEqual(judgeSize({ bootKb: 4100, totalKb: 1 }, { bootKb: 4100, totalKb: 1 }, 4000), []);
});

test('a frame is worse with an extra pass, or over 3% more draws or triangles, or a quarter more data sent', () => {
  assert.deepEqual(judgeCounts(walked(), walked({ draws: 160, tris: 950_000, uploadKb: 66 })), []);
  assert.equal(judgeCounts(walked(), walked({ passes: 4, draws: 170, tris: 1_000_000, uploadKb: 90 })).length, 4);
  // a small count's small change is not a finding, however large its share
  assert.deepEqual(judgeCounts(walked({ draws: 4, tris: 100, uploadKb: 2 }), walked({ draws: 6, tris: 400, uploadKb: 9 })), []);
});

test('a time is worse only past both its share and its floor, and only when both walks say so', () => {
  assert.deepEqual(judgeTimes(walked(), walked({ ms: 2.9 }, 3650, 8000)), []);
  const once = judgeTimes(walked(), walked({ ms: 5 }, 4400, 7500));
  assert.equal(once.length, 2);
  const again = judgeTimes(walked(), walked({ ms: 4.6 }, 3300, 7500));
  assert.deepEqual(inBoth(once, again).map((l) => l.split(':')[0]), ['body'], 'the loading that was slow once is dropped');
});

test('what is measured follows what changed', () => {
  const reaches = (files: string[]) => (files.includes('src/scene/camera/rig.ts') ? ['src/scene/scene.ts'] : []);
  assert.deepEqual(wanted(['docs/a.md', 'tests/a.test.ts'], reaches), { size: false, walk: false });
  assert.deepEqual(wanted(['src/ui/menu/UMenu.tsx'], reaches), { size: true, walk: false });
  assert.deepEqual(wanted(['src/scene/camera/rig.ts'], reaches), { size: true, walk: true });
  assert.deepEqual(wanted(['scripts/speed-walk.ts'], reaches), { size: true, walk: true });
  assert.deepEqual(wanted(['public/guides/tutorial.pdf'], reaches), { size: false, walk: false });
});

test('a cost the owner accepted is named in a commit trailer', () => {
  assert.equal(RAISE.exec('A shinier liver\n\nSpeed-Raise: owner, decision card 22 Dec\n')?.[1], 'owner, decision card 22 Dec');
  assert.equal(RAISE.exec('A shinier liver\n\nSpeed-Raise:\n'), null);
});

test('the whole app is what the worker holds: a launch picture, which no visitor downloads with the app, adds nothing', () => {
  const read = () => Buffer.alloc(100 * 1024);
  assert.equal(heldKb(['fonts/a.woff2', 'brand/launch/750x1334-navy.png'], read), 100);
});
