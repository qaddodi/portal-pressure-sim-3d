// Reduce Motion, the rule a11y/motion.ts states: a fade is not motion, so it keeps its time; only travel is removed (owner, 15 Nov: "nothing can pop in or out"; review MOT-02, 3 Dec).
// Four things are pinned across the whole tree, not one case: the one read of the media query, the one block of distances in tokens.css, no fade switched off in any reduced-motion block, and the fade
// primitives that carry no reduced-motion override at all.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { lintFiles, reducedMotionJumps, reducedMotionCounts, judgeReducedMotion } from '../scripts/lint-rules.mjs';
import { reduced, reducedOn, reducedMql, fadeMs, motionFor, stillFrames, REDUCED_MOVE_MS, D_SMALL, D_SURFACE, type MotionKind } from '../src/ui/a11y/motion.ts';

const walk = (dir: string, ext: RegExp, out: Array<{ path: string; text: string }> = []): Array<{ path: string; text: string }> => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) walk(p, ext, out); else if (ext.test(e.name) && !e.name.endsWith('.d.ts')) out.push({ path: p, text: readFileSync(p, 'utf8') });
  }
  return out;
};

test('one read: reduced() follows the media query live, reducedOn(win) and reducedMql() answer for any window, nothing off the browser', () => {
  const g = globalThis as { matchMedia?: unknown };
  const was = g.matchMedia;
  try {
    delete g.matchMedia;
    assert.equal(reduced(), false, 'no matchMedia: not reduced');
    assert.equal(reducedMql(), null);
    let on = false;
    const asked: string[] = [];
    g.matchMedia = (q: string) => { asked.push(q); return { get matches() { return on; } }; };
    assert.equal(reduced(), false);
    on = true;
    assert.equal(reduced(), true, 'live: the same list answers the new setting');
    assert.deepEqual([...new Set(asked)], ['(prefers-reduced-motion: reduce)']);
    assert.equal(reducedOn({ matchMedia: () => ({ matches: true }) as MediaQueryList }), true);
    assert.equal(reducedOn({}), false);
    assert.equal(reducedOn({ matchMedia: () => { throw new Error('refused'); } }), false);
  } finally { g.matchMedia = was; }
});

test('no code outside src/ui/a11y/ reads (prefers-reduced-motion) itself', () => {
  const files = walk('src', /\.(ts|tsx)$/);
  assert.ok(files.length > 500, 'the walk found the sources');
  const hits = (lintFiles(files) as Array<{ rule: string; path: string; line: number }>).filter((h) => h.rule === 'reduced-motion-read');
  assert.deepEqual(hits, [], `a second read of Reduce Motion: ${hits.map((h) => `${h.path}:${h.line}`).join(', ')} (use reduced() from src/ui/a11y/motion.ts)`);
});

test('tokens.css holds the one block that removes travel under Reduce Motion, and sets no time in it', () => {
  const css = readFileSync('src/ui/styles/tokens.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const blocks = css.match(/@media[^{]*prefers-reduced-motion[^{]*\{/g) ?? [];
  assert.equal(blocks.length, 1, 'one block');
  const at = css.indexOf(blocks[0]!);
  const body = css.slice(at, css.indexOf('}', css.indexOf('}', at) + 1));
  for (const d of ['--rise', '--drop', '--throw', '--rise-x', '--rise-y', '--sheet-rise', '--panel-in']) assert.ok(new RegExp(`${d}:\\s*0px`).test(body), `${d} goes to 0`);
  assert.ok(!/--d-|duration|transition|opacity/.test(body), 'it removes distance and nothing else: every time and fade stays');
});

test('no reduced-motion block switches a fade or a colour change off: a transition is `none` or 0s only when it names travel (transform, translate, scale, rotate)', () => {
  const sheets = walk('src', /\.css$/);
  assert.ok(sheets.length > 60);
  const allow = JSON.parse(readFileSync('scripts/lint-reduced-motion.json', 'utf8')) as Record<string, number>;
  const { over } = judgeReducedMotion(reducedMotionCounts(sheets), allow) as { over: Array<{ path: string; count: number; allowed: number }> };
  assert.deepEqual(over, [], over.map((o) => `${o.path}: ${o.count} > ${o.allowed}`).join('; '));
  // the named offenders of the review are fixed, not allowed
  for (const f of ['src/ui/fade.css', 'src/ui/shell/ease.css', 'src/ui/action/action.css', 'src/ui/deck-ui.css', 'src/ui/styles/app-08-cards.css']) {
    const s = sheets.find((x) => x.path === f)!;
    assert.deepEqual(reducedMotionJumps(s.text), [], f);
    assert.equal(allow[f], undefined, `${f} has no allowance`);
  }
  // the allowances only name stylesheets that still hold a jump
  for (const p of Object.keys(allow)) assert.ok(reducedMotionJumps(sheets.find((x) => x.path === p)!.text).length > 0, `${p} is clean now: lower the allowance`);
});

test('the one fade (fade.css) has no reduced-motion override, and the policy for a fade is never 0', () => {
  const fade = readFileSync('src/ui/fade.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!fade.includes("prefers-reduced-motion"));
  for (const ms of [0, 1, 120, 240, 420, 5000]) { const f = fadeMs(ms, true); assert.ok(f >= D_SMALL && f <= D_SURFACE && f > 0, `${ms} -> ${f}`); }
});

// The one policy (review A8-01): under Reduce Motion every kind still takes time (never 0, nothing lands at once), only travel is taken away, and no WAAPI frame
// keeps a transform. Off, every kind is untouched.
test('motionFor: under Reduce Motion nothing lands at once and only travel goes', () => {
  const kinds: MotionKind[] = ['fade', 'travel', 'resize', 'settle', 'camera'];
  for (const k of kinds) for (const ms of [120, 240, 420, 900, 2400]) {
    assert.deepEqual(motionFor(k, ms, false), { ms, travel: true }, `${k} ${ms} off`);
    const m = motionFor(k, ms, true);
    assert.ok(m.ms >= Math.min(ms, D_SMALL) && m.ms > 0, `${k} ${ms}: ${m.ms} ms under Reduce Motion`);
    assert.ok(m.ms <= Math.max(D_SURFACE, REDUCED_MOVE_MS), `${k} ${ms}: short form`);
    if (k === 'fade' || k === 'travel' || k === 'resize') assert.equal(m.travel, false, `${k} travels under Reduce Motion`);
  }
  const frames: Keyframe[] = [{ opacity: 0, transform: 'translateY(8px)', scale: '0.9' }, { opacity: 1, transform: 'none', translate: '0' }];
  const still = stillFrames(frames, true);
  assert.deepEqual(still, [{ opacity: 0 }, { opacity: 1 }]);
  assert.deepEqual(stillFrames(frames, false), frames);
});
