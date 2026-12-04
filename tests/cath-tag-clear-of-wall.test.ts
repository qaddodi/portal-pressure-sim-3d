// A catheter reading's tag never stands across a vessel's wall (capture 94f3447 S1, HVPG 3, Mac: "FHVP 5.2 mmHg" straddled the hepatic vein's wall; on the iPhone the tag stood off with a leader).
// placePills takes the vessels as segments with their half width and moves a tag that would touch one to the nearest place clear of every vessel, its leader running on to the point. Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placePills, tagOnVessel, TAG_WALL_AIR, type VesselBand } from '../src/scene/labels/cath.ts';

const band = { x0: 0, y0: 60, x1: 900, y1: 700 };
const tag = { id: 'f', x: 450, y: 380, w: 130, h: 26, prefer: true, was: null };

test('with no vessel in the way the tag stands where it always did, above its point', () => {
  const [o] = placePills([tag], band, [], []);
  assert.equal(o!.above, true);
  assert.equal(o!.side.dx, 0);
});

test('a vein running up through the point: the tag stands to the side of its wall, not across it, and the leader reaches the point', () => {
  const vein: VesselBand[] = [[450, 120, 450, 640, 14]];
  const [o] = placePills([tag], band, [], vein);
  const rect = { x0: o!.x0, y0: o!.y0, x1: o!.x0 + tag.w, y1: o!.y0 + tag.h };
  assert.equal(tagOnVessel(rect, vein), false, 'clear of the wall and its air');
  assert.ok(rect.x1 < 450 - 14 - TAG_WALL_AIR + 0.5 || rect.x0 > 450 + 14 + TAG_WALL_AIR - 0.5, 'wholly on one side of the vein');
  assert.ok(o!.box.x0 <= 450 && o!.box.x1 >= 450 - 1 || Math.abs(o!.side.dx) > 0, 'its box and leader still lead to the point');
  assert.ok(o!.y0 >= band.y0 && o!.y0 + tag.h <= band.y1, 'inside the stage');
});

test('a wide vein running across the tag is cleared by standing further off along the leader', () => {
  const vein: VesselBand[] = [[100, 330, 800, 330, 18]];
  const [o] = placePills([tag], band, [], vein);
  const rect = { x0: o!.x0, y0: o!.y0, x1: o!.x0 + tag.w, y1: o!.y0 + tag.h };
  assert.equal(tagOnVessel(rect, vein), false);
});

test('two tags stay clear of the vessel and of each other', () => {
  const vein: VesselBand[] = [[450, 120, 450, 640, 14]];
  const w = { id: 'w', x: 470, y: 420, w: 130, h: 26, prefer: false, was: null };
  const [a, b] = placePills([tag, w], band, [], vein);
  const ra = { x0: a!.x0, y0: a!.y0, x1: a!.x0 + tag.w, y1: a!.y0 + tag.h }, rb = { x0: b!.x0, y0: b!.y0, x1: b!.x0 + w.w, y1: b!.y0 + w.h };
  assert.equal(tagOnVessel(ra, vein) || tagOnVessel(rb, vein), false);
  assert.ok(!(ra.x0 < rb.x1 && ra.x1 > rb.x0 && ra.y0 < rb.y1 && ra.y1 > rb.y0), 'the tags do not meet');
});
