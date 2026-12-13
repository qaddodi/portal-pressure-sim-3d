// Tap sizes (docs/HUMANIZED-DESIGN.md section 3a): a control's visible shorter side is --hit: 44 px on touch (iPhone, iPad), 36 px on a mouse screen (W4, UI production audit 2 Dec).
// RATCHET: tests/tap-size-baseline.json lists every control that is under a floor today and by how much, per device. A control that is not in it, or that is shorter than it says, fails;
// a control that grows or goes leaves the list (`TAP_UPDATE=1 node --test tests/tap-size.test.ts` lowers it, never raises it). The file is frozen (scripts/frozen.mjs): it may only shrink.
// TAP_REPORT=<file> writes the full list as Markdown.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { measure, under, shortSide, offenders, judgeTaps, lowered, tappableClasses, DEVICES, TOUCH_MIN, MOUSE_MIN, type Control, type Size, type Shortfall } from './tap-size-helpers.ts';
import { stylesheets, parseCss } from './css-parse.ts';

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
  // (a control that grew or went fails too, until the baseline is lowered in the same push: the list is always the truth; 4 Dec UI review K-23)
  // (13 Dec: a control that grew or went no longer fails the test, so no thread has to edit the baseline just for fixing one; `TAP_UPDATE=1 node --test tests/tap-size.test.ts` lowers it when someone wants to)
  if (stale.length) console.log(`tap sizes: ${stale.length} control(s) cleared their floor or went; the baseline can be lowered with TAP_UPDATE=1`);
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

// An invisible ring never counts (tap-size.md, HUMANIZED 3a; 4 Dec UI review K-23): no ::before or ::after on a control may reach past it, by a negative inset or side, or a
// 44 px box laid over it. The only rings left are the bar keys his card on the bars decides (K-03, K-06): this list only shrinks.
const BAR_RINGS = new Set([
  '.app.thumb .vdock .readouts .rd-chart::after', '.zoom-pill .ib::after', '.zoom-pill .stage-fit::after', '.zoom-pill .stage-rotate::after', '.tl-split .ib.play::after',
  '.vdock :is(.tl-ff, .tl-pin)::after', 'html.thumb-ui :is(.tl-split .ib.play, .tl-ff, .lens-btn)::after',
]);
test('no control wears an invisible ring: a ::before or ::after that reaches past it is not a tap size', () => {
  const tap = tappableClasses();
  const rings: string[] = [];
  for (const [f, css] of stylesheets()) for (const r of parseCss(f, css)) for (const raw of r.sel.split(/,(?![^()]*\))/)) {
    const sel = raw.trim(), m = /::?(?:before|after)$/.exec(sel);
    if (!m) continue;
    const last = sel.slice(0, m.index).split(/[\s>+~]+/).pop() ?? '';
    if (![...last.matchAll(/\.([\w-]+)/g)].some((x) => tap.has(x[1]!))) continue;
    const reach = r.decls.some((d) => (d.prop === 'inset' && /(^|\s)-\d/.test(d.value)) || (/^(width|height)$/.test(d.prop) && /max\(100%,\s*(44px|var\(--hit\))\)/.test(d.value)));
    const empty = r.decls.some((d) => d.prop === 'content' && /^(''|"")$/.test(d.value));
    if (reach && empty && !BAR_RINGS.has(sel)) rings.push(`${f}: ${sel}`);
  }
  assert.deepEqual(rings, [], 'make the control --hit itself (44 on touch, 36 with a mouse) instead of a ring');
  // the rule's own cases: K-02's switch-row ring and K-10's old grab are what it catches
  const seen = (css: string): boolean => parseCss('x.css', css).some((r) => r.decls.some((d) => d.prop === 'inset' && /-\d/.test(d.value)));
  assert.ok(seen(".ac-toggle::before { content: ''; position: absolute; inset: -4px -2px; }"));
  assert.ok(!seen(".ac-toggle::before { content: ''; position: absolute; inset: 0; }"));
});
