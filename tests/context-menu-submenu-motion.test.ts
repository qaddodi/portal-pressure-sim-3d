// A submenu never pops (owner, 2 Dec 2026: "submenus should always be a transition NEVER pop"). The list and the submenu are two panes on one track, both always in the page: opening slides the
// track one pane left and Back slides it home, the list glides to the height of the pane showing, and the pane waiting is inert and faded. Reduced motion keeps a fade, never a snap.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { submenuPose } from '../src/ui/shell/context-menu/model.ts';

const css = readFileSync('src/ui/shell/context-menu/context-menu.css', 'utf8');
const rule = (sel: string): string => { const i = css.indexOf(`\n${sel} {`); assert.ok(i >= 0, `${sel} has a rule`); return css.slice(i, css.indexOf('}', i)); };
const H = { main: 120, sub: 220 };

test('the pose: the track is one pane left while a submenu is open, the pane waiting is inert, the list takes the pane\'s height', () => {
  assert.deepEqual(submenuPose(null, H), { track: 'main', mainInert: false, subInert: true, height: 120 });
  assert.deepEqual(submenuPose('layers', H), { track: 'sub', mainInert: true, subInert: false, height: 220 });
  assert.equal(submenuPose('layers', { main: 120, sub: null }).height, null, 'unmeasured: the list is its own height, no jump');
  for (const page of [null, 'layers']) { const p = submenuPose(page, H); assert.notEqual(p.mainInert, p.subInert, 'exactly one pane waits'); }
});

test('the slide, the height glide and the fade each have a transition on the shared tokens', () => {
  assert.ok(rule('.fcm-track').includes('transition: transform var(--d-small) var(--ease-move)'));
  assert.ok(rule('.fcm-track[data-sub]').includes('translateX(-100%)'), 'the submenu is one whole pane to the left');
  assert.ok(rule('.fcm-list').includes('transition: height var(--d-small) var(--ease)'), 'the list glides between the two heights');
  assert.ok(rule('.fcm-pane').includes('transition: opacity var(--d-small) var(--ease)'));
  assert.ok(rule('.fcm-pane[inert]').includes('opacity: 0'), 'the pane waiting is faded, not hidden or removed');
  assert.ok(!/\.fcm-(pane|track|list)[^{]*\{[^}]*(display: none|visibility: hidden)/.test(css), 'no pane is ever shown or hidden by display or visibility');
});

test('reduced motion stops the slide but keeps the cross-fade, so even then nothing pops', () => {
  const m = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce) { .fcm-track'));
  const block = m.slice(0, m.indexOf('}') + 1);
  assert.ok(block.includes('.fcm-track { transition: transform 0s; }'), 'only the travel is cut (MOT-02: no `transition: none` under Reduce Motion)');
  assert.ok(!block.includes('.fcm-pane'), 'the pane\'s opacity transition stays');
});

test('both panes are always drawn, so opening and Back are never a mount or an unmount', () => {
  const src = readFileSync('src/ui/shell/context-menu/ContextMenu.tsx', 'utf8');
  assert.equal(src.split('className="fcm-pane"').length - 1, 2, 'the list\'s pane and the submenu\'s pane');
  assert.ok(src.includes('const pose = submenuPose(page, heights);') && src.includes('inert={pose.mainInert}') && src.includes('inert={pose.subInert}'));
  assert.ok(!src.includes('const shownGroups'), 'the list is never swapped for the submenu\'s rows');
});
