// Home-screen launch images (splash plan A8, 22 Nov): the cover as it paints, Light and Dark, for each phone and iPad size, so an iPhone's launch screen, the cover and the figure follow on with nothing changing between them.
// scripts/startup-images.py writes the files and the <link> block; this holds the block to the files (they exist, are exactly the device's pixels, and have the cover's ground) and the ground to the look table.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { LOOKS, LOOK_IDS } from '../src/looks/looks.ts';

const html = readFileSync('index.html', 'utf8');
const block = html.slice(html.indexOf('<!-- startup-images:begin -->'), html.indexOf('<!-- startup-images:end -->'));
const links = [...block.matchAll(/<link rel="apple-touch-startup-image" media="\(device-width: (\d+)px\) and \(device-height: (\d+)px\) and \(-webkit-device-pixel-ratio: (\d)\) and \(orientation: (portrait|landscape)\) and \(prefers-color-scheme: (light|dark)\)" href="\.\/brand\/launch\/([^"]+)">/g)]
  .map((m) => ({ w: +m[1]!, h: +m[2]!, d: +m[3]!, o: m[4]!, scheme: m[5]!, file: m[6]! }));

/** A launch picture read whole: its size and the colour at a pixel (a palette PNG, one byte a pixel). */
function png(file: string) {
  const b = readFileSync(`public/brand/launch/${file}`);
  assert.equal(b.subarray(1, 4).toString(), 'PNG');
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20), idat: Buffer[] = [];
  assert.deepEqual([b[24], b[25]], [8, 3], `${file}: 8-bit palette`);
  let palette = Buffer.alloc(0);
  for (let i = 8; i < b.length;) { const n = b.readUInt32BE(i), t = b.subarray(i + 4, i + 8).toString(), d = b.subarray(i + 8, i + 8 + n); if (t === 'IDAT') idat.push(d); if (t === 'PLTE') palette = d; i += 12 + n; }
  const raw = inflateSync(Buffer.concat(idat)), out = Buffer.alloc(w * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (w + 1)]!, src = raw.subarray(y * (w + 1) + 1, (y + 1) * (w + 1));
    for (let x = 0; x < w; x++) {
      const a = x ? out[y * w + x - 1]! : 0, up = y ? out[(y - 1) * w + x]! : 0, c = x && y ? out[(y - 1) * w + x - 1]! : 0;
      const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c);
      const pred = f === 0 ? 0 : f === 1 ? a : f === 2 ? up : f === 3 ? (a + up) >> 1 : (pa <= pb && pa <= pc ? a : pb <= pc ? up : c);
      out[y * w + x] = (src[x]! + pred) & 255;
    }
  }
  const at = (x: number, y: number): string => `#${palette.subarray(out[y * w + x]! * 3, out[y * w + x]! * 3 + 3).toString('hex').toUpperCase()}`;
  return { w, h, at, first: at(0, 0) };
}

test('every launch link names a file that exists, with exactly the device\'s pixels and the cover\'s ground (Light and Dark)', () => {
  assert.ok(links.length >= 40, `phones and iPads, both orientations of the iPads, both looks (${links.length})`);
  for (const l of links) {
    assert.ok(existsSync(`public/brand/launch/${l.file}`), l.file);
    const p = png(l.file);
    const pw = l.w * l.d, ph = l.h * l.d;
    assert.deepEqual([p.w, p.h], [pw, ph], l.file);
    assert.equal(l.file, `${pw}x${ph}-${l.scheme}.png`);
    assert.equal(p.first, l.scheme === 'dark' ? LOOKS.dark.bg.toUpperCase() : LOOKS.light.bg.toUpperCase(), `${l.file}: the cover's ground`);
    if (l.o === 'portrait') assert.ok(l.h > l.w, l.file); else assert.ok(l.w > l.h, l.file);
  }
});

test('both looks for every size, and the iPads in both orientations; the generator keeps the same grounds and name colours as the look table', () => {
  const keys = new Set(links.map((l) => `${l.w}x${l.h}@${l.d}/${l.o}`));
  for (const k of keys) for (const s of ['light', 'dark']) assert.ok(links.some((l) => `${l.w}x${l.h}@${l.d}/${l.o}` === k && l.scheme === s), `${k} ${s}`);
  assert.ok(links.some((l) => l.o === 'landscape' && l.w >= 1024), 'an iPad on its side');
  const py = readFileSync('scripts/startup-images.py', 'utf8');
  assert.match(py, new RegExp(`'light': \\('${LOOKS.light.bg}', '${LOOKS.light.text}'\\)`.replace(/#/g, '#')), 'Light ground and name colour as the look table');
  assert.match(py, new RegExp(`'dark': \\('${LOOKS.dark.bg}', '${LOOKS.dark.text}'\\)`), 'Dark ground and name colour');
});

test('every linked picture also exists in every other look, at the same size, on that look\'s ground (a chosen look swaps the name in)', () => {
  for (const l of links) for (const id of LOOK_IDS) {
    const file = l.file.replace(/-(light|dark)\.png$/, `-${id}.png`), p = png(file);
    assert.deepEqual([p.w, p.h, p.first], [l.w * l.d, l.h * l.d, LOOKS[id].bg.toUpperCase()], file);
  }
});

// ---- 22 Dec (his pick 2c): the cover's first paint has the liver where the cover draws it, so every launch image has it there too ----
test('every launch image has the liver where the cover draws it at that screen size', () => {
  const rule = /--art-r: ([\d.]+); --art-rx: ([\d.]+); --art-ry: ([\d.]+);/.exec(html)!;
  const [r] = rule.slice(1).map(Number) as [number, number, number];
  for (const l of links) {
    const im = png(l.file), bg = (l.scheme === 'dark' ? LOOKS.dark : LOOKS.light).bg.toUpperCase();
    // (the cover's own rule, in the viewport below the status bar; a few px of slack for the bar's height, which differs by device)
    const pad = Math.min(l.w, l.h) >= 700, sb = pad ? 24 : l.h <= 667 ? 20 : 54, h = l.h - sb, home = pad ? 20 : l.h <= 667 ? 0 : 34;
    const wide = l.o === 'landscape', aw = Math.max(120, Math.min(0.95 * l.w, (h - (wide ? 186 : 224) - home) * 0.5744));
    const top = sb + h / 2 - (wide ? 45 : 68) - home / 2 - (aw * r) / 2, left = l.w / 2 - aw * 0.5184;
    const at = (fx: number, fy: number) => im.at(Math.round((left + aw * fx) * l.d), Math.round((top + aw * r * fy) * l.d));
    assert.notEqual(at(0.14, 0.14), bg, `${l.file}: the liver`);
    assert.equal(at(0.5, -0.12), bg, `${l.file}: bare ground above it`);
  }
});

test('every iPad size the layout tests name has its launch image, upright and sideways (4 Dec review E-03: iPad mini had none)', () => {
  const screens = readFileSync('tests/layout-class.test.ts', 'utf8');
  const pads = [...screens.matchAll(/\['iPad [^',]*(?:upright|sideways)', (\d+), (\d+), '[^']+'\]/g)].map((m) => [+m[1]!, +m[2]!]);
  assert.ok(pads.length >= 6, `iPad rows found (${pads.length})`);
  for (const [w, h] of pads) assert.ok(links.some((l) => l.w === w && l.h === h), `a launch image for ${w} x ${h}`);
});
