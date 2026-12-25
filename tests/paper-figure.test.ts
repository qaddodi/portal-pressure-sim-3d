// new-feature: docs/approved/paper-figure.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layout, crosses, wrap, numbering, LINE_MM, PX_PER_MM, WIDTH_MM, type Anchor, type LayoutIn } from '../src/ui/paper/layout.ts';
import { lzw, tiff } from '../src/ui/paper/tiff.ts';
import { gradients, legendText } from '../src/ui/paper/legend.ts';
import { pngWithDpi, pngWithSrgb } from '../src/ui/capture/png-text.ts';
import { srgbProfile } from '../src/ui/paper/srgb-icc.ts';

const measure = (s: string): number => s.length * 1.25;
/** Names bunched where the figure is busiest: eight a side within a fifth of its height. */
const anchors: Anchor[] = Array.from({ length: 16 }, (_, i) => ({
  key: `k${i}`, text: i % 3 === 0 ? 'Superior mesenteric vein' : `Vein ${i}`, x: i % 2 === 0 ? 0.3 + (i % 5) * 0.03 : 0.6 + (i % 4) * 0.05, y: 0.4 + (i % 8) * 0.025,
}));
const page = (o: Partial<LayoutIn>) => layout({ widthMm: WIDTH_MM.two, aspect: 0.8, panels: [{ anchors }], labels: 'names', scale: false, measure, ...o });

test('labels never overlap, leaders never cross, and everything stays on the page, for one and two columns and a pair of panels', () => {
  for (const widthMm of [WIDTH_MM.one, WIDTH_MM.two]) for (const panels of [[{ anchors }], [{ letter: 'A', anchors }, { letter: 'B', under: 'HVPG', anchors }]]) {
    const p = page({ widthMm, panels });
    const boxes = p.words.map((w) => {
      const width = measure(w.text), x = w.align === 'right' ? w.x - width : w.align === 'center' ? w.x - width / 2 : w.x;
      return { x0: x, x1: x + width, y0: w.y - LINE_MM / 2, y1: w.y + LINE_MM / 2, t: w.text };
    });
    boxes.forEach((a, i) => {
      assert.ok(a.x0 >= -0.01 && a.x1 <= p.w + 0.01 && a.y0 >= -0.01 && a.y1 <= p.h + 0.01, `${a.t} is off the page at ${widthMm}`);
      for (const b of boxes.slice(i + 1)) assert.ok(a.x1 <= b.x0 + 0.01 || b.x1 <= a.x0 + 0.01 || a.y1 <= b.y0 + 0.01 || b.y1 <= a.y0 + 0.01, `${a.t} over ${b.t} at ${widthMm}`);
    });
    p.leaders.forEach((a, i) => {
      for (const b of p.leaders.slice(i + 1)) if (a.panel === b.panel) assert.ok(!crosses(a, b), `${a.key} crosses ${b.key} at ${widthMm}`);
    });
    assert.equal(p.leaders.length, anchors.length * panels.length);
    assert.equal(p.figures.length, panels.length);
  }
});

test('two panels stand side by side across two columns and one above the other in one', () => {
  const panels = [{ anchors: [] }, { anchors: [] }];
  const wide = page({ panels, labels: 'none' }), narrow = page({ panels, labels: 'none', widthMm: WIDTH_MM.one });
  assert.ok(wide.figures[1]!.x > wide.figures[0]!.x && wide.figures[1]!.y === wide.figures[0]!.y);
  assert.ok(narrow.figures[1]!.y > narrow.figures[0]!.y + narrow.figures[0]!.h - 0.01);
});

test('numbers run down the figure, one per thing across both panels, with a key under it', () => {
  const two = [{ anchors: [{ key: 'b', text: 'Spleen', x: 0.8, y: 0.6 }, { key: 'a', text: 'Portal vein', x: 0.4, y: 0.2 }] }, { anchors: [{ key: 'a', text: 'Portal vein', x: 0.4, y: 0.2 }] }];
  assert.deepEqual(numbering(two).map((k) => [k.key, k.n]), [['a', 1], ['b', 2]]);
  const p = page({ panels: two, labels: 'numbers' });
  assert.ok(p.words.some((w) => w.text === '1  Portal vein') && p.words.some((w) => w.text === '2  Spleen'));
  assert.equal(p.words.filter((w) => w.text === '1').length, 2);
});

test('a long name wraps at spaces, and a single long word stands alone', () => {
  assert.deepEqual(wrap('Inferior mesenteric vein', 25, measure), ['Inferior mesenteric', 'vein']);
  assert.deepEqual(wrap('Retroperitoneal', 3, measure), ['Retroperitoneal']);
});

/** TIFF's LZW read back, as a journal's software reads it (the width steps one code early). */
function unlzw(d: Uint8Array): number[] {
  const out: number[] = [];
  let at = 0, acc = 0, bits = 0, width = 9, table: number[][] = [], prev: number[] | null = null;
  const reset = (): void => { table = Array.from({ length: 258 }, (_, i) => [i]); width = 9; prev = null; };
  for (;;) {
    while (bits < width) { acc = ((acc << 8) | d[at++]!) & 0xffffff; bits += 8; }
    bits -= width;
    const code = (acc >>> bits) & ((1 << width) - 1);
    if (code === 257) return out;
    if (code === 256) { reset(); continue; }
    const was = prev as number[] | null;
    const s: number[] = code < table.length ? table[code]! : [...was!, was![0]!];
    if (was) table.push([...was, s[0]!]);
    out.push(...s); prev = s;
    if (table.length === (1 << width) - 1 && width < 12) width++;
  }
}

test('the TIFF packs losslessly, past a full code table, and says it is 600 dpi', async () => {
  let seed = 7;
  const noise = Uint8Array.from({ length: 40000 }, () => (seed = (seed * 75) % 65537) & 255);
  for (const data of [new Uint8Array(0), new Uint8Array(5000), noise]) assert.deepEqual(unlzw(lzw(data)), Array.from(data));
  const w = 70, h = 150, rgba = Uint8ClampedArray.from({ length: w * h * 4 }, (_, i) => (i % 4 === 3 ? 255 : (i * 13) % 251));
  const file = await tiff(rgba, w, h, 600), v = new DataView(file.buffer, file.byteOffset, file.byteLength);
  const tags = new Map<number, { count: number; value: number }>();
  for (let i = 0, n = v.getUint16(8, true); i < n; i++) { const o = 10 + i * 12; tags.set(v.getUint16(o, true), { count: v.getUint32(o + 4, true), value: v.getUint32(o + 8, true) }); }
  assert.deepEqual([tags.get(256)!.value, tags.get(257)!.value, v.getUint32(tags.get(282)!.value, true)], [w, h, 600]);
  const strips = tags.get(273)!, sizes = tags.get(279)!, back: number[] = [];
  for (let s = 0; s < strips.count; s++) {
    const from = v.getUint32(strips.value + s * 4, true), len = v.getUint32(sizes.value + s * 4, true);
    const row = unlzw(file.subarray(from, from + len));
    for (let i = 0; i < row.length; i++) if (i % (w * 3) >= 3) row[i] = (row[i]! + row[i - 3]!) & 255;
    back.push(...row);
  }
  assert.deepEqual(back, Array.from(rgba).filter((_, i) => i % 4 !== 3));
  const icc = tags.get(34675)!, profile = file.subarray(icc.value, icc.value + icc.count);
  assert.deepEqual(profile, srgbProfile(), 'the file carries its colour profile');
  assert.equal(new DataView(profile.buffer, profile.byteOffset).getUint32(0), profile.length);
  assert.equal(String.fromCharCode(...profile.subarray(36, 40)), 'acsp');
});

test('the PNG says its colours are sRGB, once', () => {
  const head = [137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, ...new Array(17).fill(0)];
  const out = pngWithSrgb(new Uint8Array(head));
  assert.equal(String.fromCharCode(...out.subarray(37, 41)), 'sRGB');
  assert.equal(pngWithSrgb(out).length, out.length);
});

test('the PNG carries its resolution after the header; a file that is no PNG is left alone', () => {
  const head = [137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, ...new Array(17).fill(0)];
  const out = pngWithDpi(new Uint8Array(head), 600);
  assert.equal(String.fromCharCode(...out.subarray(37, 41)), 'pHYs');
  assert.equal(new DataView(out.buffer).getUint32(41), Math.round(600 / 0.0254));
  assert.equal(pngWithDpi(new Uint8Array([1, 2, 3]), 600).length, 3);
});

test('the legend says who, that it is a model, and spells out only the abbreviations on the figure', () => {
  const t = legendText({ panels: 'healthy', labels: 'pressures', patient: 'Decompensated cirrhosis', used: ['PV 25.5', 'HVPG 16.6 mmHg    PPG 17.5 mmHg'] });
  assert.match(t, /healthy adult \(A\) and in a model patient with decompensated cirrhosis \(B\)/);
  assert.match(t, /mathematical model .* not from a patient/);
  assert.match(t, /HVPG, hepatic venous pressure gradient; PPG, portal pressure gradient; PV, portal vein\./);
  assert.doesNotMatch(t, /RHV|LGV/);
  assert.match(legendText({ panels: 'patient', labels: 'names', patient: 'Budd–Chiari (hepatic vein occlusion)', used: [] }), /with Budd–Chiari/);
});

test('under a panel: no HVPG beside a stent or through a blocked vein, and a line wider than its panel breaks in two', () => {
  assert.equal(gradients({ hvpg: 16.6 }, 17.5, {}), 'HVPG 16.6 mmHg    PPG 17.5 mmHg');
  assert.equal(gradients({ hvpg: 4, tips: {} }, 8.1, { tips: { on: true } }), 'PSG 8.1 mmHg');
  assert.equal(gradients({ hvpg: 9, hvpgValid: false }, 17, {}), 'HVPG not measurable    PPG 17.0 mmHg');
  assert.equal(gradients({ hvpg: 2.4 }, 4.1, null, true), 'PPG 4.1 mmHg');
  const p = page({ widthMm: WIDTH_MM.one, panels: [{ under: 'HVPG not measurable    PPG 17.0 mmHg', anchors: [] }, { under: 'PPG 4.1 mmHg', anchors: [] }] });
  const narrow = layout({ widthMm: 30, aspect: 0.8, panels: [{ under: 'HVPG not measurable    PPG 17.0 mmHg', anchors: [] }], labels: 'none', scale: false, measure });
  assert.deepEqual(narrow.words.map((w) => w.text), ['HVPG not measurable', 'PPG 17.0 mmHg']);
  assert.equal(p.words.length, 2);
});

test('a name’s size at 7 pt is measured in the figure’s own millimetres', () => {
  assert.ok(Math.abs(PX_PER_MM - 600 / 25.4) < 1e-9 && LINE_MM > 2.4 && LINE_MM < 3.2);
});
