// mirrors the published preview to a folder: files named in sw.js plus the page
import { mkdir, writeFile } from 'node:fs/promises'; import { dirname, join } from 'node:path';
const base = 'https://qaddodi.github.io/portal-pressure-sim-3d/preview/', out = process.argv[2];
const get = async (p, n = 4) => { for (;;) { const r = await fetch(base + p).catch(() => null); if (r?.ok) return Buffer.from(await r.arrayBuffer()); if (r?.status === 404 || --n === 0) return null; await new Promise((d) => setTimeout(d, 1000)); } };
const sw = (await get('sw.js')).toString();
const names = [...new Set([...sw.matchAll(/["']([\w./@-]+\.\w{2,12})["']/g)].map((m) => m[1].replace(/^\.\//, '')))].concat(['index.html', 'build-info.txt', 'sw.js', 'manifest.webmanifest']);
let ok = 0, bad = []; const q = [...new Set(names)];
await Promise.all(Array.from({ length: 24 }, async () => { for (let p; (p = q.pop());) { const b = await get(p); if (!b) { bad.push(p); continue; } const f = join(out, p); await mkdir(dirname(f), { recursive: true }); await writeFile(f, b); ok++; } }));
console.log('mirrored', ok, 'missing', bad.length, bad.slice(0, 10).join(' '));
