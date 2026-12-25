// The sRGB colour profile (ICC v2, IEC 61966-2.1) a paper figure's TIFF carries, built from its published numbers so no profile file ships.
// Pure: tests/paper-figure.test.ts reads it back.

const s15 = (v: number): number[] => u32(Math.round(v * 65536) >>> 0);
const u32 = (v: number): number[] => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
const u16 = (v: number): number[] => [(v >>> 8) & 255, v & 255];
const ascii = (s: string): number[] => Array.from(s, (c) => c.charCodeAt(0));
const xyz = (x: number, y: number, z: number): number[] => [...ascii('XYZ '), 0, 0, 0, 0, ...s15(x), ...s15(y), ...s15(z)];

export function srgbProfile(): Uint8Array {
  const name = 'sRGB IEC61966-2.1\0', curve: number[] = [...ascii('curv'), 0, 0, 0, 0, ...u32(1024)];
  for (let i = 0; i < 1024; i++) { const v = i / 1023; curve.push(...u16(Math.round(65535 * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)))); }
  const data: number[][] = [
    [...ascii('desc'), 0, 0, 0, 0, ...u32(name.length), ...ascii(name), ...new Array<number>(4 + 4 + 2 + 1 + 67).fill(0)],
    [...ascii('text'), 0, 0, 0, 0, ...ascii('No copyright, use freely\0')],
    xyz(0.95045, 1, 1.08905), xyz(0.436066, 0.222488, 0.013916), xyz(0.385147, 0.716873, 0.097076), xyz(0.143066, 0.060608, 0.714096),
    curve,
  ];
  // (the three tone curves are one piece of data)
  const tags: [string, number][] = [['desc', 0], ['cprt', 1], ['wtpt', 2], ['rXYZ', 3], ['gXYZ', 4], ['bXYZ', 5], ['rTRC', 6], ['gTRC', 6], ['bTRC', 6]];
  const at: number[] = [], body: number[] = [];
  const start = 128 + 4 + tags.length * 12;
  for (const d of data) { at.push(start + body.length); body.push(...d, ...new Array<number>((4 - (d.length % 4)) % 4).fill(0)); }
  const size = start + body.length;
  const header = [
    ...u32(size), ...u32(0), ...u32(0x02100000), ...ascii('mntrRGB XYZ '), ...u16(2026), ...u16(1), ...u16(1), ...u16(0), ...u16(0), ...u16(0), ...ascii('acsp'),
    ...new Array<number>(28).fill(0), ...s15(0.9642), ...s15(1), ...s15(0.8249), ...new Array<number>(48).fill(0),
  ];
  return new Uint8Array([...header, ...u32(tags.length), ...tags.flatMap(([sig, i]) => [...ascii(sig), ...u32(at[i]!), ...u32(data[i]!.length)]), ...body]);
}
