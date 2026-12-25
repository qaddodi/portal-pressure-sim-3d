#!/usr/bin/env node
// `npm run spoiler-check -- [options]`: the editorial spoiler check (deck review 11 Dec, feature 9). Lists every slide title that shares its key words with its own reveal (the answer to the
// slide's question, an `interact` reveal, or its teaching line), or that states a result on a slide that asks, as a Markdown report for a human pass. It is NOT a gate and not a test: it exits 0
// whatever it finds, and it changes no slide, no deck and no title. The logic is scripts/spoiler-check-lib.mjs; the words it reads are the loaded talks' (decks/source.ts loadSource, the overlay on).
//
//   npm run spoiler-check                          the whole report on stdout (strong and likely first; the weak list at the end)
//   --deck ascites,tips-complete                   only these talks (ids)
//   --band strong|likely|weak                      only rows of this band or stronger (default: all, the weak ones in an appendix)
//   --json                                         the rows as JSON instead of Markdown
//   --out <dir>                                    write report.md and report.json there instead of printing (the folder is made)
//   --list                                         print the talk ids and stop
// A draft asking title is the slide's own short question (the case question, or the question for the room) when there is one of 64 characters or fewer; otherwise the cell says "(write one)".
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { checkDecks } from './spoiler-check-lib.mjs';

const argv = process.argv.slice(2);
const flag = (n) => argv.includes(n);
const opt = (n) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] ? argv[i + 1] : null; };

globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: '', pathname: '/', hostname: 'localhost' }));
const { loadSource, SOURCE_IDS } = await import('../src/decks/source.ts');
if (flag('--list')) { console.log(SOURCE_IDS.join('\n')); process.exit(0); }

const only = opt('--deck')?.split(',').filter(Boolean);
const bad = (only ?? []).filter((id) => !SOURCE_IDS.includes(id));
if (bad.length) { process.stderr.write(`spoiler-check: no such talk: ${bad.join(', ')} (--list shows the ids)\n`); process.exit(2); }
const decks = [];
for (const id of SOURCE_IDS) { const d = await loadSource(id); decks.push({ id, title: d.title, slides: d.slides }); }
const result = checkDecks(decks);   // the rare words are weighed over every talk, so a subset run scores the same as the whole
const rank = { strong: 3, likely: 2, weak: 1 };
const floor = rank[opt('--band') ?? 'weak'] ?? 1;
const rows = result.rows.filter((r) => (!only || only.includes(r.deck)) && rank[r.band] >= floor);

const commit = (() => { try { return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { return 'unknown'; } })();
const cell = (t) => String(t ?? '').replace(/\|/g, '/').replace(/\s+/g, ' ');
const table = (rs) => ['| Talk | Slide | Title today | Why | Draft asking title |', '|---|---|---|---|---|',
  ...rs.map((r) => `| ${r.deck} | ${r.n} | ${cell(r.title)} | ${cell(r.kind === 'overlap' ? `shares "${r.phrase || r.shared.slice(0, 4).join(' ')}" with ${r.matched}${r.tier === 'A' ? '; the question is on the card' : ''}` : `states a result${r.tier === 'A' ? '; the question is on the card' : ''}`)} | ${cell(r.draft ?? '(write one)')} |`)];
const md = [`# Slide spoiler check (${commit})`, '',
  'An editorial list for a human pass, not a gate. A title is listed when it shares its key words with its own reveal, or states a result on a slide that asks. Nothing was changed.', '',
  `${result.counted.slides} slides read; ${result.counted.asking} ask (on the card, or aloud from the notes); ${result.counted.plain} are plain statements and ${result.counted.summary} are summary slides (a summary states its point by design); neither is listed. Listed: ${result.rows.length} (${result.counted.overlap} share words with their reveal, ${result.counted.claim} state a result).`, '',
  ...['strong', 'likely', 'weak'].flatMap((b) => { const rs = rows.filter((r) => r.band === b); return rs.length ? [`## ${b[0].toUpperCase()}${b.slice(1)} (${rs.length})`, '', ...table(rs), ''] : []; })].join('\n');

const out = opt('--out');
if (out) {
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'report.md'), md);
  writeFileSync(join(out, 'report.json'), `${JSON.stringify({ commit, counted: result.counted, rows }, null, 1)}\n`);
  process.stderr.write(`spoiler-check: ${rows.length} rows written to ${out}\n`);
} else console.log(flag('--json') ? JSON.stringify({ commit, counted: result.counted, rows }, null, 1) : md);
