#!/usr/bin/env node
// @ts-check

// `npm run lint`: the files nobody may hand-edit, then the project's rules over src/ (scripts/lint-rules.mjs, one pass, about a second).
// A rule fails on any hit, except the few in TOUCHED_RULES (scripts/lint-rules.mjs) and the long-line rule: those fail only on a line this branch adds or changes (scripts/touched-lines.mjs). No counter file is kept.
import { readFileSync, readdirSync, existsSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { checkFrozen, skipGit } from './frozen.mjs';
import { touchedLines, isTouched } from './touched-lines.mjs';
import { forkContext, versus } from './fork-counts.mjs';
import { TEXT_RATCHETS, countText } from './text-ratchets.mjs';
import { commentJudged } from './comment-lines.mjs';
import { newTestFileProblems } from './test-growth.mjs';
import { checkDup } from './dup-blocks.mjs';
import { reachability, judge as judgeReach, readAllowed } from './reachability.mjs';
import { countGreps, countReads, judgeGreps, grepExempt } from './source-grep-ratchet.mjs';
import { ratchetCounts, judgeRatchet, RATCHET_KEYS, RATCHET_RULE, RATCHET_HINT } from './css-ratchets.mjs';
import { held, saysWhy, legacyFile, legacyCounts, judgeLegacy, lintFiles, judge, RULES, TOUCHED_RULES, touchedHits, longLinesTouched, conflictMarkers, deadLintDirectives, typeSilencers, cssProblems, longLines, LONG_LINE, cssShape, judgeCssShape, wideHasHits, reducedMotionCounts, judgeReducedMotion, focusRingHits, borderChevronHits, ratingWordRateHits, ratingInkHits, textCloud, rootHasHits, naSpellingHits, storesMade, storeTableProblems, importCycles } from './lint-rules.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const problems = [];
// A check that cannot run is a problem, never a quiet pass (review 3 Dec, CH-04): each `catch` below names the check. PPS_SKIP_GIT=1 skips the git-backed checks on purpose, and says so.
const skipped = [];
const couldNotRun = (/** @type {string} */ check, /** @type {any} */ e) => {
  if (skipGit()) { skipped.push(check); return; }
  problems.push(`${check}: the check could not run (${String(e?.message ?? e).split('\n')[0].slice(0, 160)}); set PPS_SKIP_GIT=1 to skip the git-backed checks on purpose`);
};
// The ratchets that used to keep a count in a JSON file (a file may not gain a hit) are judged against the file as it was at the fork point instead (scripts/fork-counts.mjs): nothing is stored.
const fk = forkContext(root);
if (fk.problem) problems.push(`ratchets against the fork point: ${fk.problem}`);
if (fk.skipped) skipped.push('ratchets against the fork point');
const pinned = JSON.parse(readFileSync(join(root, 'src/engine/PINNED.json'), 'utf8'));
if (!pinned.engine?.commit) problems.push('src/engine/PINNED.json has no pinned commits: run npm run sync:engine');
for (const f of ['AGENTS.md', 'CLAUDE.md', 'index.html']) if (!existsSync(join(root, f))) problems.push(`missing ${f}`);

// Conflict markers anywhere in a tracked text file (never allowed, no allowance): a merge that was committed with them breaks the build.
let tracked = /** @type {string[]} */ ([]);
try {
  tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\0')
    .filter((f) => /\.(m?[jt]sx?|json|css|html|md|ya?ml|glsl|vert|frag|txt)$/.test(f) && existsSync(join(root, f)));
} catch (e) { couldNotRun('tracked files (conflict markers, stylesheets)', e); }
for (const f of tracked) { const at = conflictMarkers(readFileSync(join(root, f), 'utf8')); if (at.length) problems.push(`${f}: unresolved merge conflict markers at line ${at.slice(0, 5).join(', ')}`); }
// (no ESLint here: a comment that silences it silences nothing. Copied code and the rule's own text are not ours to edit.)
for (const f of tracked) { if (!/\.(m?[jt]sx?)$/.test(f) || held(f) || f === 'scripts/lint-rules.mjs' || f === 'tests/lint-rules.test.ts') continue; const at = deadLintDirectives(readFileSync(join(root, f), 'utf8')); if (at.length) problems.push(`${f}: an eslint-disable comment at line ${at.slice(0, 5).join(', ')}: there is no ESLint here, so it guards nothing; delete it (a real rule is silenced with \`lint-ok <rule>: <why>\`)`); }
for (const f of tracked) { if (!/\.(m?[jt]sx?)$/.test(f) || held(f) || f === 'scripts/lint-rules.mjs' || f === 'tests/lint-rules.test.ts') continue; const at = typeSilencers(readFileSync(join(root, f), 'utf8')); if (at.length) problems.push(`${f}: @ts-ignore or @ts-nocheck at line ${at.slice(0, 5).join(', ')}: it hides every error there. Delete it, or use @ts-expect-error with the reason`); }

// A big file that is not an asset (a Python wheel rode in with a commit, 55 MB, 2 Dec): nothing outside public/ and art/ may be tracked above MAX_PLAIN_BYTES. No allowance; put real assets in public/ or art/.
const MAX_PLAIN_BYTES = 2 * 1024 * 1024;
try {
  for (const f of execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\0').filter(Boolean)) {
    if (f.startsWith('public/') || f.startsWith('art/') || !existsSync(join(root, f))) continue;
    const size = statSync(join(root, f)).size;
    if (size > MAX_PLAIN_BYTES) problems.push(`${f}: ${(size / 1048576).toFixed(1)} MB is over the ${MAX_PLAIN_BYTES / 1048576} MB limit for a file outside public/ and art/ (a stray download? remove it and ignore its type in .gitignore)`);
  }
} catch (e) { couldNotRun('big files', e); }

// Reachability (dead-code audit 3 Dec): a code file under src/ that src/entry.ts cannot reach must be on tests/unreachable-allow.json (frozen: it only loses names). Wire the file in, or delete it.
try {
  const srcFiles = execFileSync('git', ['ls-files', '-z', 'src'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\0').filter((f) => f && existsSync(join(root, f)));
  const reach = reachability(srcFiles, (f) => readFileSync(join(root, f), 'utf8'));
  const verdict = judgeReach(reach.dead, readAllowed(root));
  for (const f of verdict.fresh) problems.push(`${f}: nothing the app loads reaches this file (src/entry.ts walks its imports; imported only by ${/** @type {string[]} */ (reach.importers.get(
    f)).slice(0, 2).join(', ') || 'nothing'}). Wire it in, or delete it with what only it feeds. tests/unreachable-allow.json is frozen, so it is not a place to add it.`);
  if (verdict.stale.length) console.log(`lint: ${verdict.stale.length} file(s) on tests/unreachable-allow.json are reachable or gone now (${verdict.stale.slice(0, 3).join(', ')}): run node scripts/reachability.mjs --write and commit it`);
} catch (e) { couldNotRun('reachability', e); }

// Every tracked stylesheet must be well-formed: one cut off mid-rule fails the production build ("Unclosed block") although nothing else notices.
for (const f of tracked) if (f.endsWith('.css')) for (const p of cssProblems(readFileSync(join(root, f), 'utf8'))) problems.push(`${f}:${p.line}: ${p.message} (the build's CSS parser would stop here)`);
for (const f of tracked) if (f.endsWith('.css')) for (const p of textCloud(readFileSync(join(root, f), 'utf8'))) problems.push(`${f}:${p.line}: ${p.message}`);
for (const f of tracked) if (f.endsWith('.css') && f.startsWith('src/')) for (const p of rootHasHits(readFileSync(join(root, f), 'utf8'))) problems.push(`${f}:${p.line}: ${p.message}`);

// The tree-wide rules that need no test run (review 2 Dec, F-04): the source-grep ratchet (a test file may not add a regex over raw source text) and the frozen allowances (they may only go down, against
// the branch this one forks from). They read the tests directory and git, about half a second, so the pre-push and the build see them on every push; they were tests the pre-push never picked.
{
  const testFiles = fk.changed ? [...fk.changed.keys()].filter((f) => /^tests\/[^/]+\.test\.ts$/.test(f) && !grepExempt(f) && existsSync(join(root, f))).map((path) => ({ path, text: readFileSync(join(root, path), 'utf8') })) : [];
  const grepsVs = versus(fk, testFiles, (list) => Object.fromEntries(list.map(({ path, text }) => [path, countGreps(text)]).filter(([, n]) => n)));
  const greps = judgeGreps(grepsVs.now, grepsVs.then);
  if (greps.over.length) problems.push(`source-grep ratchet: ${greps.over.length} test file(s) have more raw-source greps than at the fork point (read the assembled text through tests/shader-text.ts, check the behaviour or add a lint rule; the allowance is frozen):`, ...greps.over.slice(0, 12).map((o) => `  ${o}`), ...(greps.over.length > 12 ? [`  ... and ${greps.over.length - 12} more (node scripts/source-grep-ratchet.mjs lists them all)`] : []));
  const readsVs = versus(fk, testFiles, (list) => Object.fromEntries(list.map(({ path, text }) => [path, countReads(text)]).filter(([, n]) => n)));
  const reads = judgeGreps(readsVs.now, readsVs.then);
  if (reads.over.length) problems.push(`source-read ratchet: ${reads.over.length} test file(s) read more code files than at the fork point (a test checks behaviour, not source text: docs/tests-check-behaviour.md; import the function and call it):`, ...reads.over.slice(0, 12).map((o) => `  ${o}`));
  const frozen = checkFrozen(root);
  problems.push(...frozen.problems);
  if (frozen.skipped) skipped.push('frozen allowances');
  // duplicate code blocks (review 3 Dec, CH-10): a file may not gain a copied block against the fork point (scripts/dup-blocks.mjs)
  const dup = checkDup(root, fk);
  problems.push(...dup.problems);
}

// One palette (4 Dec UI review C-01): the stylesheet's generated block is printed from the look table (scripts/gen-theme.mjs). A hand edit inside it, or a table change not printed, fails.
try {
  const { printedCss } = await import('./gen-theme.mjs');
  const css = readFileSync(join(root, 'src/ui/styles/tokens.css'), 'utf8');
  if ((await printedCss(css)) !== css) problems.push('tokens.css: the generated block differs from the look table (src/ui/charts/kit/theme-tokens.js with looks.ts laid over it): run npm run gen:theme');
} catch (e) { problems.push(`tokens.css generator: the check could not run (${String(/** @type {{ message?: string } | null} */ (e)?.message ?? e).split('\n')[0].slice(0, 160)})`); }

/** @type {(dir: string) => string[]} */
const walk = (dir) => readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => {
  const p = `${dir}/${e.name}`;
  // (every code file of the app: .ts/.tsx and, since review 3 Dec CH-01, the owned .js/.mjs too; the vendored engine is each rule's own exemption)
  return e.isDirectory() ? walk(p) : /\.(ts|tsx|js|mjs|jsx)$/.test(e.name) && !e.name.endsWith('.d.ts') ? [p] : [];
});
const files = walk('src').map((path) => ({ path, text: readFileSync(join(root, path), 'utf8') }));
// One owner per fact (docs/store-owners.md): every store the source makes has a row, and every row has its store.
if (existsSync(join(root, 'docs/store-owners.md'))) problems.push(...storeTableProblems(files.flatMap((f) => storesMade(f.path, f.text)), readFileSync(join(root, 'docs/store-owners.md'), 'utf8')));
else problems.push('docs/store-owners.md is missing: it says which module owns each store');
for (const c of importCycles(files)) problems.push(`import cycle: ${c.join(' <-> ')} import one another; move what both need into a leaf module (docs/layers.md)`);
const allHits = lintFiles(files);
// (the once-skipped files are judged per file against their frozen baseline; the rest against the per-rule allowances, as before)
const hits = allHits.filter((h) => !legacyFile(h.path) || h.rule === 'parse-error');
const wideHits = [];
for (const f of tracked) if (f.endsWith('.css') && f.startsWith('src/')) {
  const lines = readFileSync(join(root, f), 'utf8').split('\n');
  const ok = (/** @type {number} */ n) => [lines[n - 1], lines[n - 2]].some((l) => l != null && /lint-ok:?\s+wide-has\b/.test(l));
  for (const p of wideHasHits(lines.join('\n'))) if (!ok(p.line)) wideHits.push({ path: f, line: p.line, message: p.message });
}
// The strict rules: any hit fails. The rules in TOUCHED_RULES fail only on a line this branch adds or changes, and the long-line rule likewise (no per-file count is kept).
const { counts, over } = judge(hits.filter((h) => !TOUCHED_RULES.has(h.rule)), {});
const mine = touchedLines(root, ['src']);
if (mine.problem) problems.push(`touched lines: ${mine.problem}`);
if (mine.skipped) skipped.push('rules on lines you changed');
const textOf = (/** @type {string} */ p) => files.find((f) => f.path === p)?.text ?? '';
const touchedFails = touchedHits(hits, mine.touched, textOf, isTouched);
for (const h of wideHits) problems.push(`${h.path}:${h.line}: ${h.message}`);   // (strict: every line, 19 Dec 2026)
const longAll = longLines(files);
const longCounts = Object.fromEntries(Object.entries(longAll).filter(([p]) => !legacyFile(p)));
const longTouched = longLinesTouched(files.filter((f) => !legacyFile(f.path)), mine.touched, isTouched);
const legacyVs = versus(fk, files.filter((f) => legacyFile(f.path)), (list) => legacyCounts(lintFiles(list).filter((h) => h.rule !== 'parse-error' && !saysWhy(list, h)), longLines(list)));
const legacy = judgeLegacy(legacyVs.now, legacyVs.then);

// The shape ratchets (rules raw-radius and raw-shadow): a stylesheet may not have more px corners or hand-typed shadows than at the fork point.
const cssFiles = tracked.filter((f) => f.endsWith('.css') && f.startsWith('src/')).map((path) => ({ path, text: readFileSync(join(root, path), 'utf8') }));
const shapeVs = versus(fk, cssFiles, cssShape);
const shape = judgeCssShape(shapeVs.now, shapeVs.then);
for (const f of tracked.filter((x) => x.endsWith('.css') && x.startsWith('src/') && !x.endsWith('ui/styles/tokens.css'))) for (const h of focusRingHits(readFileSync(join(root, f), 'utf8'))) problems.push(`focus-ring: ${f}: \`${h}\` (a ring is \`var(--focus)\`, the one token)`);
// N/A in capitals (rule na-capitals, strict; owner, 17 Dec 2026): what the app ships (not the vendored engine, not the audit tools that print for an AI reader).
for (const f of tracked.filter((x) => /^(src|public|tutorial)\//.test(x) && !/^src\/(engine|debug|ui\/debug)\//.test(x) && /\.(m?[jt]sx?|css|html|json)$/.test(x))) for (const h of naSpellingHits(readFileSync(join(root, f), 'utf8'))) problems.push(`na-capitals: ${f}:${h} (write N/A in capitals: src/shared/na.ts)`);
// One chevron (rule css-chevron, strict: no allowance): a chevron is the family icon, never two rotated borders of a box (see borderChevronHits).
for (const f of tracked.filter((x) => x.endsWith('.css') && x.startsWith('src/'))) for (const h of borderChevronHits(readFileSync(join(root, f), 'utf8'))) problems.push(`css-chevron: ${f}: ${h} (draw a chevron with the family icon: <I n="chev-down" className="chev" />, docs/approved/icons.md)`);

// One row style for the Present, Patient and Histories lists (rule menu-row-one-style, strict: no allowance; Mohammad 8 Dec 2026): only the one `.um-row {` rule in app-07-floating.css sets a menu row's size, gap or family.
for (const f of tracked.filter((x) => x.endsWith('.css') && x.startsWith('src/'))) for (const [i, l] of readFileSync(join(root, f), 'utf8').split('\n').entries()) {
  if (!/^[^{]*\.um-row\b[^{]*\{/.test(l) || /\.um-sub/.test(l)) continue;
  const one = f === 'src/ui/styles/app-07-floating.css' && l.startsWith('.um-row {');
  const body = l.slice(l.indexOf('{'));
  if (one) { if (!/font-size: var\(--t-lab\)/.test(body) || !/gap: var\(--sp-2\)/.test(body)) problems.push(`menu-row-one-style: ${f}:${i + 1}: the one .um-row rule must read font-size var(--t-lab) and gap var(--sp-2) (talks-menu.md pick C)`); }
  else if (/(^|[;{\s])(font-size|font-family|gap)\s*:/.test(body)) problems.push(`menu-row-one-style: ${f}:${i + 1}: a menu row's size, gap or family is set in the one .um-row rule (app-07-floating.css), not here`);
}

// A tile's rating word is coloured by its own swapped rating (rule rating-word-own-rate, strict: no allowance; see ratingWordRateHits).
for (const f of tracked.filter((x) => x.endsWith('.css') && x.startsWith('src/'))) for (const h of ratingWordRateHits(readFileSync(join(root, f), 'utf8'))) problems.push(`rating-word-own-rate: ${f}: ${h} (colour .pzt-r by its own [data-rate], which Tile swaps under a fade with the word: surface/use-swapped.ts)`);

// A rating below the high cut-off is told in ink, never a status hue (rule rating-ink, strict: no allowance; see ratingInkHits).
for (const f of tracked.filter((x) => x.endsWith('.css') && x.startsWith('src/') && !x.includes('/css2d/'))) for (const h of ratingInkHits(readFileSync(join(root, f), 'utf8'))) problems.push(`rating-ink: ${f}: ${h} (a normal rating is var(--text-3), a departure var(--text) at 600; red only past the high cut-off: docs/HUMANIZED-DESIGN.md, Colour roles)`);

// The stylesheet ratchets (rules raw-space, type-ladder, instrument-prefix; scripts/css-ratchets.mjs) and the Reduce Motion ratchet (rule reduced-motion-jump): a stylesheet may not gain a hit against the fork point.
const ratchets = RATCHET_KEYS.map((k) => { const v = versus(fk, cssFiles, (list) => ratchetCounts(list)[k]); return { k, ...judgeRatchet(v.now, v.then) }; });
// The text ratchets (scripts/text-ratchets.mjs): raw size media queries, !important, type written in code, chosen-state paint outside the surface parts. Same rule: no more than at the fork point.
// (the comment-lines ratchet also reads the tests and scripts this branch changed: only those are read, never the whole tree)
const outsideSrc = fk.changed ? [...fk.changed.keys()].filter((p) => /^(tests|scripts)\//.test(p) && commentJudged(p) && existsSync(join(root, p))).map((path) => ({ path, text: readFileSync(join(root, path), 'utf8') })) : [];
const textRatchets = TEXT_RATCHETS.map((r) => { const v = versus(fk, [...files, ...cssFiles, ...outsideSrc], (list) => countText(r, list)); return { r, ...judgeRatchet(v.now, v.then) }; });
const rmVs = versus(fk, cssFiles, reducedMotionCounts);
const rm = judgeReducedMotion(rmVs.now, rmVs.then);

for (const o of legacy.over) {
  problems.push(`${o.rule}: ${o.path} has ${o.count}, ${o.allowed} at the fork point (a .js, .generated. or held file (tests/held-files.json) may not gain a hit; the rule's comment in scripts/lint-rules.mjs says what to do)`);
  for (const h of allHits.filter((x) => x.path === o.path && x.rule === o.rule).slice(0, 5)) problems.push(`  ${h.path}:${h.line}  ${h.text}`);
}
for (const o of shape.over) problems.push(`${o.kind === 'box-shadow' ? 'raw-shadow' : 'raw-radius'}: ${o.path} has ${o.count} raw ${o.kind} declaration(s), ${o.allowed} at the fork point (a corner is --r-control, --r-inner, --r-card or --r-pill; a shadow is a --shadow-* token, tokens.css)`);
for (const r of ratchets) for (const o of r.over) problems.push(`${RATCHET_RULE[r.k]}: ${o.path}${o.kind ? ` ${o.kind}` : ''} has ${o.count}, ${o.allowed} at the fork point (${RATCHET_HINT[r.k]})`);
// A new guard is one more case in the feature's own test file; a new test file is for a new feature and names it (scripts/test-growth.mjs).
if (fk.changed) problems.push(...newTestFileProblems([...fk.changed].filter(([, old]) => old === null).map(([p]) => p), (p) => readFileSync(join(root, p), 'utf8'), (p) => existsSync(join(root, p))));
for (const { r, over } of textRatchets) for (const o of over) problems.push(`${r.id}: ${o.path}${o.kind ? ` ${o.kind}` : ''} has ${o.count}, ${o.allowed} at the fork point (${r.hint})`);
for (const o of rm.over) problems.push(`reduced-motion-jump: ${o.path} has ${o.count} transition(s) set to none or 0s inside a reduced-motion block, ${o.allowed} at the fork point (a fade is not motion: keep its time and remove only transform, translate, scale or rotate; a11y/motion.ts)`);
for (const h of longTouched) problems.push(`long-line: ${h.path}:${h.line} is ${h.len} characters, over ${LONG_LINE} (a line you add or change: put the comment on its own line above the code, split the expression, or say \`lint-ok long-line: <why>\` on it)`);
for (const h of touchedFails) problems.push(`${h.rule}: ${h.path}:${h.line}  ${h.text} (a line you add or change; fix it, or say \`lint-ok ${h.rule}: <why>\` on it; what the rule says: the comment above it in scripts/lint-rules.mjs)`);
for (const r of over) {
  problems.push(`${r}: ${counts[r]} hits, none allowed (what the rule says: the comment above it in scripts/lint-rules.mjs)`);
  const seen = new Set();
  for (const h of hits.filter((x) => x.rule === r).slice(0, 12)) if (!seen.has(`${h.path}:${h.line}`)) { seen.add(`${h.path}:${h.line}`); problems.push(`  ${h.path}:${h.line}  ${h.text}`); }
}
if (skipped.length) console.log(`lint: PPS_SKIP_GIT=1, so these checks did not run: ${skipped.join(', ')}`);
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
const old = Object.fromEntries([...TOUCHED_RULES].map((r) => [r, hits.filter((h) => h.rule === r).length]));
console.log(`lint: ok (${files.length} files; old hits tolerated until their line is touched: ${Object.entries(old).map(([k, v]) => `${k} ${v}`).join(', ')}, long-line ${Object.values(longCounts).reduce((a, b) => a + b, 0)} in ${Object.keys(longCounts).length} files)`);
