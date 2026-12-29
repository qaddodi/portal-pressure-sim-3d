#!/usr/bin/env node
// Build privacy check (audit C1, 20 Dec): a static site publishes every string it holds, so no email address may be in dist/ (the app ships none; owner, 20 Dec).
// `node scripts/dist-addresses.mjs [dist]` exits 1 and lists each masked address with its file; build.mjs runs it after the bundle, on a branch too.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const TEXT = /\.(html|css|js|mjs|json|txt|md|svg|webmanifest|xml|yml|yaml)$/i;
const ADDRESS = /[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})/g;
const PLACEHOLDER = /^example\.|\.(?:invalid|test|example|localhost)$/i;

/** The VITE_ variables the page reads. The bundler copies the whole env object wherever code reads it as an object (`import.meta.env?.X`), so any other VITE_ variable
 *  in the build's environment (the workflow's feedback secret, 20 Dec) would ship in every such file: the build hands the bundler these and nothing else. */
export const APP_VARS = ['VITE_BUILD', 'VITE_BUILT', 'VITE_CHANNEL', 'VITE_FIGURE_CODE', 'VITE_NOTES_PAGE', 'VITE_ORGANS_DIGEST', 'VITE_PATIENTS', 'VITE_RELEASE'];
/** `env` without any VITE_ variable outside APP_VARS. */
export const bundleEnv = (env) => Object.fromEntries(Object.entries(env).filter(([k]) => !k.startsWith('VITE_') || APP_VARS.includes(k)));

/** `***@gmail.com`: the domain says what kind it is; the run's log never holds the person. */
export const mask = (address) => address.replace(/^[^@]*@/, '***@');

/** Every address in `text` except the reserved test names (RFC 2606), which are placeholders, never a person. */
export const strayAddresses = (text) => [...text.matchAll(ADDRESS)].filter((m) => !PLACEHOLDER.test(m[1])).map((m) => m[0]);

function files(dir) {
  const out = [];
  const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (TEXT.test(n)) out.push(p); } };
  walk(dir);
  return out.sort();
}

/** `[{ file, address }]` for every stray address under `dir`, the address already masked. */
export function scanDist(dir) {
  const found = [];
  for (const p of files(dir)) for (const a of new Set(strayAddresses(readFileSync(p, 'utf8')))) found.push({ file: relative(dir, p).split('\\').join('/'), address: mask(a) });
  return found;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2] ?? fileURLToPath(new URL('../dist', import.meta.url));
  const found = scanDist(dir);
  for (const f of found) console.error(`email address in the shipped build: ${f.address} in ${f.file}`);
  if (found.length) { console.error('A static site publishes every address it holds. Take it out of the source (docs/release.md).'); process.exit(1); }
  console.log(`no email address in ${dir}`);
}
