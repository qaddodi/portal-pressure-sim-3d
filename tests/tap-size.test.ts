// Tap sizes (docs/HUMANIZED-DESIGN.md section 3a): lists every control whose visible shorter side is under 44 px on touch (iPhone, iPad) or 36 px on a mouse screen.
// It REPORTS and does not fail on the list (owner's pick of what grows is pending, review 30 Nov item 13); it fails only when the reader itself breaks.
// TAP_REPORT=<file> writes the full list as Markdown.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { measure, under, shortSide, DEVICES, TOUCH_MIN, MOUSE_MIN, type Control, type Size } from './tap-size-helpers.ts';

const cell = (s: Size): string => {
  if (s.h == null && s.w == null) return 'content';
  const h = s.h == null ? '?' : `${s.h}${s.hEst ? '~' : ''}`;
  const ring = s.ringH != null ? ` (ring ${s.ringH})` : '';
  return `${h}${s.w != null ? ' x ' + s.w : ''}${ring}`;
};

test('tap sizes: every control the rules size, listed against 44 touch / 36 mouse (report only)', () => {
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
});
