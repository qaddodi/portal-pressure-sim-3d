#!/usr/bin/env node
// Build privacy check (audit C1, 20 Dec): a static site publishes every VITE_* string, so no address may be in dist/ but the one public feedback address, never a personal mailbox.
// `node scripts/dist-addresses.mjs [dist]` exits 1 and lists each masked address with its file; build.mjs runs it after the bundle, on a branch too (docs/release.md).
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const TEXT = /\.(html|css|js|mjs|json|txt|md|svg|webmanifest|xml|yml|yaml)$/i;
const ADDRESS = /[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})/g;
const PLACEHOLDER = /^example\.|\.(?:invalid|test|example|localhost)$/i;
/** Consumer mailbox providers: an address there is somebody's own inbox, never a role. A plus-tag on one is still that person's address. */
const PERSONAL = /^(?:gmail|googlemail|outlook|hotmail|live|msn|yahoo|ymail|rocketmail|icloud|me|mac|aol|proton|protonmail|pm|gmx|mail|zoho|fastmail|hey|tutanota|tuta|yandex|qq|163|126|comcast|verizon|att|sbcglobal|bellsouth|cox)\.[a-z.]+$/i;

export const isPlaceholder = (domain) => PLACEHOLDER.test(domain);
export const isPersonalMailbox = (domain) => PERSONAL.test(domain);
/** `***@gmail.com`: the domain says what kind it is; the run's log never holds the person. */
export const mask = (address) => address.replace(/^[^@]*@/, '***@');

/** Why `address` may not be the build's feedback address, or '' (empty is fine: the build then has no Send feedback row). */
export function feedbackAddressProblem(address) {
  const a = String(address ?? '').trim();
  if (!a) return '';
  const m = /^[^@\s]+@([^@\s]+\.[A-Za-z]{2,})$/.exec(a);
  if (!m) return 'it is not an email address';
  if (isPersonalMailbox(m[1])) return `it is on a personal mailbox provider (${m[1]}); use a role alias or an address made for feedback`;
  return '';
}

/** Every address in `text` that is not allowed: not a placeholder and not `allowed` (the one public feedback address). */
export function strayAddresses(text, allowed = '') {
  const ok = String(allowed ?? '').trim().toLowerCase(), out = [];
  for (const m of text.matchAll(ADDRESS)) {
    if (isPlaceholder(m[1])) continue;
    if (ok && m[0].toLowerCase() === ok && !isPersonalMailbox(m[1])) continue;
    out.push(m[0]);
  }
  return out;
}

function files(dir) {
  const out = [];
  const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (TEXT.test(n)) out.push(p); } };
  walk(dir);
  return out.sort();
}

/** `[{ file, address }]` for every stray address under `dir`, the address already masked. */
export function scanDist(dir, allowed = '') {
  const found = [];
  for (const p of files(dir)) for (const a of new Set(strayAddresses(readFileSync(p, 'utf8'), allowed))) found.push({ file: relative(dir, p).split('\\').join('/'), address: mask(a) });
  return found;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2] ?? fileURLToPath(new URL('../dist', import.meta.url));
  const configured = process.env.VITE_FEEDBACK_EMAIL ?? '';
  const why = feedbackAddressProblem(configured);
  const found = scanDist(dir, configured);
  if (why || found.length) {
    if (why) console.error(`the feedback address (VITE_FEEDBACK_EMAIL) cannot ship: ${why}`);
    for (const f of found) console.error(`email address in the shipped build: ${f.address} in ${f.file}`);
    console.error('A static site publishes every address it holds. Remove it, or set the public feedback address (docs/release.md).');
    process.exit(1);
  }
  console.log(`no stray email address in ${dir}${configured ? ' (the public feedback address is the only one)' : ''}`);
}
