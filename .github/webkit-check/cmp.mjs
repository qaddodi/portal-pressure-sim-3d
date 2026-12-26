import { readFileSync, existsSync } from 'node:fs';
import { decodePng } from '../../scripts/browser-lib.mjs';
const [a, b] = process.argv.slice(2);
for (const n of ['gross', 'h', 't', 'r', 'restored']) {
  if (!existsSync(`${a}/${n}.png`) || !existsSync(`${b}/${n}.png`)) { console.log(n, 'missing'); continue; }
  const x = decodePng(readFileSync(`${a}/${n}.png`)), y = decodePng(readFileSync(`${b}/${n}.png`));
  let diff = 0, big = 0, max = 0;
  for (let i = 0; i < x.width * x.height; i++) { let d = 0; for (let c = 0; c < 3; c++) d = Math.max(d, Math.abs(x.pixels[i * x.channels + c] - y.pixels[i * y.channels + c])); if (d) diff++; if (d > 12) big++; max = Math.max(max, d); }
  console.log(n, `${x.width}x${x.height}`, 'differ', diff, 'over12', big, 'max', max);
}
