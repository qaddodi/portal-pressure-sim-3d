#!/usr/bin/env node
// The handoff log, one file per push: docs/handoff/<YYYY-MM-DD>-<HHMM Eastern>-<slug>.md (HANDOFF.md section 6, docs/decisions.md 17 Dec).
//   npm run handoff -- new <slug words>   makes this push's file     npm run handoff -- list [n]   the newest n with the commit that added each
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const DIR = 'docs/handoff';
export const NAME = /^(\d{4}-\d{2}-\d{2})-(\d{4})-([a-z0-9][a-z0-9-]*)\.md$/;
export const MAX_BYTES = 6000;

/** The date and time in Eastern, as { date: 'YYYY-MM-DD', time: 'HHMM', human }. */
export function easternNow(now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now).map((x) => [x.type, x.value]));
  const mon = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', month: 'short' }).format(now);
  const h12 = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' }).format(now);
  const human = `${Number(p.day)} ${mon} ${p.year} ${h12} Eastern`;
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}${p.minute}`, human };
}
export const slugOf = (words) => String(words).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 56).replace(/-+$/, '');
export const fileName = (slug, now) => { const e = easternNow(now); return `${e.date}-${e.time}-${slugOf(slug)}.md`; };

export const template = (title, now) => `# ${title}

Logged: ${easternNow(now).human}. The commit that adds this file is the push (\`npm run handoff -- list\` shows it).
Status: pushed, not yet seen

**Problem:** what was wrong, in his words if he gave them.
**Fix:** what now happens instead, and the root cause it answers.
**To test:** a few steps on a device, or the one test command.
`;

/** Why an entry file is not acceptable, or [] (name shape, a heading, a way to test, small). Pure: tests/docs-exist.test.ts runs it over the folder. */
export function entryProblems(name, text) {
  const out = [];
  if (!NAME.test(name)) out.push(`${name}: the name is <YYYY-MM-DD>-<HHMM>-<slug>.md (npm run handoff -- new <slug>)`);
  if (!/^# \S/.test(text)) out.push(`${name}: the first line is a "# title" (the thread or the subject)`);
  if (!/\bto test\b|\btests?:|\bnode --test\b|\bnpm test\b/i.test(text)) out.push(`${name}: say how to test it ("To test:")`);
  if (Buffer.byteLength(text) > MAX_BYTES) out.push(`${name}: over ${MAX_BYTES} bytes; a push report is short, link a file in /mnt/project-files/ for the rest`);
  return out;
}

/** The entry names newest first (the name sorts by date and time). */
export const entries = (root = '.') => (existsSync(join(root, DIR)) ? readdirSync(join(root, DIR)).filter((n) => n.endsWith('.md')).sort().reverse() : []);

function main(argv) {
  const [cmd, ...rest] = argv;
  if (cmd === 'new') {
    const title = rest.join(' ').trim();
    if (!slugOf(title)) { console.error('usage: npm run handoff -- new <a few words naming the push or the thread>'); process.exit(2); }
    mkdirSync(DIR, { recursive: true });
    let name = fileName(title), n = 2;
    while (existsSync(join(DIR, name))) name = fileName(title).replace(/\.md$/, `-${n++}.md`);
    writeFileSync(join(DIR, name), template(title));
    console.log(`${DIR}/${name}`);
    return;
  }
  if (cmd === 'list' || cmd === undefined) {
    const n = Number(rest[0]) || 15;
    for (const name of entries().slice(0, n)) {
      let h = '';
      try { h = execFileSync('git', ['log', '-1', '--format=%h', '--', `${DIR}/${name}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { /* no git */ }
      const title = readFileSync(join(DIR, name), 'utf8').split('\n')[0].replace(/^# /, '');
      console.log(`${name.replace(/\.md$/, '')}  ${h || '(not committed)'}  ${title}`);
    }
    return;
  }
  console.error('usage: npm run handoff -- new <slug words> | list [n]');
  process.exit(2);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
