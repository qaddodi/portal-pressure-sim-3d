// Tap sizes (docs/HUMANIZED-DESIGN.md section 3a): a control's visible shorter side is --hit: 44 px on touch (iPhone, iPad), 36 px on a mouse screen (W4, UI production audit 2 Dec).
// RATCHET: tests/tap-size-baseline.json lists every control that is under a floor today and by how much, per device. A control that is not in it, or that is shorter than it says, fails;
// a control that grows or goes leaves the list (`TAP_UPDATE=1 node --test tests/tap-size.test.ts` lowers it, never raises it). The file is frozen (scripts/frozen.mjs): it may only shrink.
// TAP_REPORT=<file> writes the full list as Markdown.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { measure, under, shortSide, offenders, judgeTaps, lowered, DEVICES, TOUCH_MIN, MOUSE_MIN, type Control, type Size, type Shortfall } from './tap-size-helpers.ts';

const BASELINE = new URL('./tap-size-baseline.json', import.meta.url);

const cell = (s: Size): string => {
  if (s.h == null && s.w == null) return 'content';
  const h = s.h == null ? '?' : `${s.h}${s.hEst ? '~' : ''}`;
  const ring = s.ringH != null ? ` (ring ${s.ringH})` : '';
  return `${h}${s.w != null ? ' x ' + s.w : ''}${ring}`;
};

test('tap sizes: the controls under 44 touch / 36 mouse may only be the ones in the baseline, and only as short', () => {
  const { controls, scanned, tappable } = measure();
  assert.ok(scanned > 3000, `the reader saw only ${scanned} rules`);
  assert.ok(tappable > 100, `the reader found only ${tappable} control classes in the source`);
  assert.ok(controls.length > 100, `the reader measured only ${controls.length} controls`);
  const sized = controls.filter((c) => DEVICES.some((d) => shortSide(c.sizes[d.id]) != null));
  assert.ok(sized.length > 80, `only ${sized.length} controls have a size`);
  const bad = (id: 'phone' | 'ipad' | 'mouse'): Control[] => sized.filter((c) => under(c, id));
  const phone = bad('phone'), ipad = bad('ipad'), mouse = bad('mouse');
  const any = sized.filter((c) => phone.includes(c) || ipad.includes(c) || mouse.includes(c));
  console.log(`tap sizes: ${controls.length} controls read (${sized.length} with a size); under ${TOUCH_MIN} on a phone: ${phone.length}, on an iPad: ${ipad.length}; under ${MOUSE_MIN} on a mouse screen: ${mouse.length}`);
  const lines = ['# Tap sizes', '', `Controls whose shorter visible side is under ${TOUCH_MIN} px on touch or ${MOUSE_MIN} px on a mouse screen. "~" is estimated from font, line height, padding and border; "ring" is the invisible tap area, which does not count.`, '', '| Area | Control | Phone | iPad | Mouse | Source |', '|---|---|---|---|---|---|'];
  const est = (c: Control): boolean => DEVICES.some((d) => c.sizes[d.id].hEst && under(c, d.id));
  const row = (c: Control): string => `| ${c.area} | \`${c.selector}\` | ${cell(c.sizes.phone)} | ${cell(c.sizes.ipad)} | ${cell(c.sizes.mouse)} | ${c.file} |`;
  const stated = any.filter((c) => !est(c)), guessed = any.filter(est);
  lines.push(...stated.map(row), '', `## Height not stated by any rule (${guessed.length}): estimated, check on a device`, '', '| Area | Control | Phone | iPad | Mouse | Source |', '|---|---|---|---|---|---|', ...guessed.map(row));
  console.log(`tap sizes: ${stated.length} have a stated size under the rule, ${guessed.length} more are estimated`);
  if (process.env.TAP_REPORT) writeFileSync(process.env.TAP_REPORT, lines.join('\n') + '\n');
  else for (const l of any.slice(0, 15)) console.log(`  ${l.area}: ${l.selector} phone ${cell(l.sizes.phone)}`);
  // the ratchet
  const now = offenders(controls);
  const baseline = JSON.parse(readFileSync(BASELINE, 'utf8')) as Record<string, Shortfall>;
  if (process.env.TAP_UPDATE) {
    const next = lowered(now, baseline);
    writeFileSync(BASELINE, `${JSON.stringify(next, null, 1)}\n`);
    console.log(`tap sizes: baseline lowered from ${Object.keys(baseline).length} to ${Object.keys(next).length} controls`);
    return;
  }
  const { fresh, worse, stale } = judgeTaps(now, baseline);
  assert.deepEqual(fresh, [], `a control under its floor that the baseline does not list: give it --hit (44 on touch, 36 with a mouse), or move it onto a control that has it; the baseline is frozen and never grows`);
  assert.deepEqual(worse, [], 'a control got shorter than the baseline allows');
  if (stale.length) console.log(`tap sizes: ${stale.length} control(s) grew or went since the baseline was written: run TAP_UPDATE=1 node --test tests/tap-size.test.ts and commit tests/tap-size-baseline.json`);
});

test('the tap-size ratchet judges: a new offender and a shorter one fail, a grown one is stale', () => {
  const c = (key: string, h: number, w = h): Control => ({ key, selector: key, file: 'x.css', area: 'x', sizes: { phone: { h, w, hEst: false, ringH: null, ringW: null }, ipad: { h, w, hEst: false, ringH: null, ringW: null }, mouse: { h, w, hEst: false, ringH: null, ringW: null } } });
  assert.deepEqual(offenders([c('.a', 40), c('.b', 44), c('.c', 36)]), { '.a': { phone: 4, ipad: 4 }, '.c': { phone: 8, ipad: 8 } }, 'a mouse screen needs 36, touch 44');
  const base = { '.a': { phone: 4, ipad: 4 }, '.c': { phone: 8, ipad: 8 } };
  assert.deepEqual(judgeTaps(offenders([c('.a', 40), c('.c', 36)]), base), { fresh: [], worse: [], stale: [] });
  assert.equal(judgeTaps(offenders([c('.a', 40), c('.c', 36), c('.new', 30)]), base).fresh.length, 1, 'a control that is not in the baseline');
  assert.equal(judgeTaps(offenders([c('.a', 38), c('.c', 36)]), base).worse.length, 2, 'shorter than the baseline allows, on two devices');
  const grown = judgeTaps(offenders([c('.a', 44), c('.c', 36)]), base);
  assert.deepEqual([grown.fresh, grown.worse, grown.stale], [[], [], ['.a']], 'a control that cleared its floor leaves the list');
  assert.deepEqual(lowered(offenders([c('.a', 42), c('.c', 36), c('.new', 30)]), base), { '.a': { phone: 2, ipad: 2 }, '.c': { phone: 8, ipad: 8 } }, 'lowered never adds and never raises');
});
