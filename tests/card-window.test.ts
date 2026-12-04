// The card's height glide on translates only (review P10-12, owner's pick 4 Dec 2026, mock /mnt/project-files/mocks/2026-12-04-card-glide). The rule: on every frame, for every anchor
// (foot, middle, top), growing and shrinking, the box the two sliding windows leave is exactly the box the old `clip-path: inset(...)` drew, and the card inside them never moves.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { windowOffsets, drawnBox, sinkSpan, revealSpan, type Anchor } from '../src/ui/cards/card-window.ts';

const src = (f: string) => readFileSync(new URL(f, import.meta.url), 'utf8');
// the old drawing, as CardFrame.tsx had it until 4 Dec: the inset [top, bottom] of the held frame
const oldReveal = (a: Anchor, g: number): [number, number] => (a === 'foot' ? [g, 0] : a === 'mid' ? [g / 2, g / 2] : [0, g]);
const oldSink = (a: Anchor, d: number): [number, number] => (a === 'foot' ? [d, 0] : a === 'mid' ? [d / 2, d / 2] : [0, d]);
const ease = (p: number) => 1 - (1 - p) ** 3;   // any monotone progress: insets and translates are interpolated by the same eased fraction
const mix = (x: number, y: number, k: number) => x + (y - x) * k;

test('every frame of every glide draws the old inset box, and the card stands still', () => {
  for (const a of ['foot', 'mid', 'top'] as Anchor[]) for (const [prev, next] of [[186, 267], [270, 351], [400, 158], [732, 158], [300, 301]]) {
    const grow = next > prev, H = grow ? next : prev, d = Math.abs(next - prev);
    const from = grow ? revealSpan(a, H, d) : ([0, H] as const), to = grow ? ([0, H] as const) : sinkSpan(a, H, d);
    const ins0 = grow ? oldReveal(a, d) : [0, 0], ins1 = grow ? [0, 0] : oldSink(a, d);
    const f = windowOffsets(H, from), t = windowOffsets(H, to);
    for (let i = 0; i <= 20; i++) {
      const k = ease(i / 20);
      const off = [0, 1, 2].map((j) => mix(f[j]!, t[j]!, k)) as [number, number, number];
      const box = drawnBox(H, off);
      const want = [mix(ins0[0]!, ins1[0]!, k), H - mix(ins0[1]!, ins1[1]!, k)];
      assert.ok(Math.abs(box[0] - want[0]!) < 1e-9 && Math.abs(box[1] - want[1]!) < 1e-9, `${a} ${prev}->${next} frame ${i}: ${box} vs ${want}`);
      assert.ok(Math.abs(off[0] + off[1] + off[2]) < 1e-9, 'the card inside the windows never moves');
    }
  }
});

test('nothing in the card glide animates clip-path, and the windows clip only while gliding', () => {
  const frame = src('../src/ui/cards/CardFrame.tsx'), css = src('../src/ui/deck-ui.css'), win = src('../src/ui/cards/card-window.ts');
  // (the only clip-path left is the shadow plate's under Reduce Motion: the plate holds no words or glass)
  assert.doesNotMatch(frame.replace(/const plateClip: Keyframe\[\] = [^\n]*/g, ''), /clipPath/);
  assert.match(frame, /className="dk-win"[\s\S]*className="dk-win-b"[\s\S]*className="dk-win-c"[\s\S]*className=\{`dk-card /, 'A > B > C > card');
  assert.match(win, /\(el, i\) => el\.animate\(\[\{ transform: ty\(f\[i\]!\) \}, \{ transform: ty\(t\[i\]!\) \}\], o\)/, 'translates only');
  assert.match(css, /\.dk-win\[data-gliding\], \.dk-win\[data-gliding\] > \.dk-win-b \{ overflow: hidden; border-radius: var\(--dk-win-r\); \}/);
  assert.doesNotMatch(css, /^\.dk-win(-b|-c)? \{[^}]*overflow/m, 'no clip at rest');
  assert.match(frame, /cancelAnims: \(\) => \{ anims\.current\.forEach\(\(x\) => x\.cancel\(\)\); anims\.current = \[\]; unclipWindows\(winA\.current\); \}/, 'every settle lets go of the clip');
});

test('the plate is found through the carrier, never as the card\'s sibling', () => {
  for (const f of ['../src/ui/cards/CardLayer.tsx', '../src/ui/shell/talk.ts']) assert.doesNotMatch(src(f), /previousElementSibling\?\.classList\.contains\('dk-plate'\)/, f);
});
