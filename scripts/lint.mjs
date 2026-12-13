#!/usr/bin/env node
// `npm run lint`: the files nobody may hand-edit, then the project's rules over src/ (scripts/lint-rules.mjs, one pass, about a second).
// Each rule has an allowance in scripts/lint-allow.json: more hits than that fails; fewer is a prompt to lower it (`node scripts/lint.mjs --update` does).
import { readFileSync, readdirSync, existsSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { checkFrozen, skipGit } from './frozen.mjs';
import { checkDup, BASELINE as DUP_BASELINE } from './dup-blocks.mjs';
import { reachability, judge as judgeReach, readAllowed } from './reachability.mjs';
import { countAll, judgeGreps, readAllowance } from './source-grep-ratchet.mjs';
import { ratchetCounts, judgeRatchet, lowerRatchet, sortedCounts, RATCHET_FILES, RATCHET_RULE, RATCHET_HINT } from './css-ratchets.mjs';
import { legacyFile, legacyCounts, judgeLegacy, lowerLegacy, LEGACY_BASELINE, lintFiles, judge, RULES, conflictMarkers, cssProblems, longLines, judgeLongLines, LONG_LINE, cssShape, judgeCssShape, lowerCssShape, reducedMotionCounts, judgeReducedMotion, focusRingHits, borderChevronHits, ratingWordRateHits, ratingInkHits, textCloud, rootHasHits } from './lint-rules.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const problems = [];
// A check that cannot run is a problem, never a quiet pass (review 3 Dec, CH-04): each `catch` below names the check. PPS_SKIP_GIT=1 skips the git-backed checks on purpose, and says so.
const skipped = [];
const couldNotRun = (check, e) => {
  if (skipGit()) { skipped.push(check); return; }
  problems.push(`${check}: the check could not run (${String(e?.message ?? e).split('\n')[0].slice(0, 160)}); set PPS_SKIP_GIT=1 to skip the git-backed checks on purpose`);
};
const pinned = JSON.parse(readFileSync(join(root, 'src/engine/PINNED.json'), 'utf8'));
if (!pinned.engine?.commit) problems.push('src/engine/PINNED.json has no pinned commits: run npm run sync:engine');
for (const f of ['AGENTS.md', 'CLAUDE.md', 'index.html']) if (!existsSync(join(root, f))) problems.push(`missing ${f}`);

// Conflict markers anywhere in a tracked text file (never allowed, no allowance): a merge that was committed with them breaks the build.
let tracked = [];
try {
  tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\0')
    .filter((f) => /\.(m?[jt]sx?|json|css|html|md|ya?ml|glsl|vert|frag|txt)$/.test(f) && existsSync(join(root, f)));
} catch (e) { couldNotRun('tracked files (conflict markers, stylesheets)', e); }
for (const f of tracked) { const at = conflictMarkers(readFileSync(join(root, f), 'utf8')); if (at.length) problems.push(`${f}: unresolved merge conflict markers at line ${at.slice(0, 5).join(', ')}`); }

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
  for (const f of verdict.fresh) problems.push(`${f}: nothing the app loads reaches this file (src/entry.ts walks its imports; imported only by ${reach.importers.get(f).slice(0, 2).join(', ') || 'nothing'}). Wire it in, or delete it with what only it feeds. tests/unreachable-allow.json is frozen, so it is not a place to add it.`);
  if (verdict.stale.length) console.log(`lint: ${verdict.stale.length} file(s) on tests/unreachable-allow.json are reachable or gone now (${verdict.stale.slice(0, 3).join(', ')}): run node scripts/reachability.mjs --write and commit it`);
} catch (e) { couldNotRun('reachability', e); }

// Every tracked stylesheet must be well-formed: one cut off mid-rule fails the production build ("Unclosed block") although nothing else notices.
for (const f of tracked) if (f.endsWith('.css')) for (const p of cssProblems(readFileSync(join(root, f), 'utf8'))) problems.push(`${f}:${p.line}: ${p.message} (the build's CSS parser would stop here)`);
for (const f of tracked) if (f.endsWith('.css')) for (const p of textCloud(readFileSync(join(root, f), 'utf8'))) problems.push(`${f}:${p.line}: ${p.message}`);
for (const f of tracked) if (f.endsWith('.css') && f.startsWith('src/')) for (const p of rootHasHits(readFileSync(join(root, f), 'utf8'))) problems.push(`${f}:${p.line}: ${p.message}`);

// The tree-wide rules that need no test run (review 2 Dec, F-04): the source-grep ratchet (a test file may not add a regex over raw source text) and the frozen allowances (they may only go down, against
// the branch this one forks from). They read the tests directory and git, about half a second, so the pre-push and the build see them on every push; they were tests the pre-push never picked.
{
  const greps = judgeGreps(countAll(root), readAllowance());
  if (greps.over.length) problems.push(`source-grep ratchet: ${greps.over.length} test file(s) above tests/source-grep-allow.json (read the assembled text through tests/shader-text.ts, check the behaviour or add a lint rule; the allowance is frozen):`, ...greps.over.slice(0, 12).map((o) => `  ${o}`), ...(greps.over.length > 12 ? [`  ... and ${greps.over.length - 12} more (node scripts/source-grep-ratchet.mjs lists them all)`] : []));
  const frozen = checkFrozen(root);
  problems.push(...frozen.problems);
  if (frozen.skipped) skipped.push('frozen allowances');
  // duplicate code blocks (review 3 Dec, CH-10): a file may not gain a copied block (scripts/dup-blocks.mjs; the baseline is frozen)
  const dup = checkDup(root);
  problems.push(...dup.problems);
  if (dup.under.length) console.log(`lint: duplicated code is down in ${dup.under.length} file(s): run node scripts/dup-blocks.mjs --update and commit ${DUP_BASELINE}`);
}

// One palette (4 Dec UI review C-01): the stylesheet's generated block is printed from the look table (scripts/gen-theme.mjs). A hand edit inside it, or a table change not printed, fails.
try {
  const { printedCss } = await import('./gen-theme.mjs');
  const css = readFileSync(join(root, 'src/ui/styles/tokens.css'), 'utf8');
  if ((await printedCss(css)) !== css) problems.push('tokens.css: the generated block differs from the look table (src/ui/charts/looks2d/theme-tokens.js with looks.ts laid over it): run npm run gen:theme');
} catch (e) { problems.push(`tokens.css generator: the check could not run (${String(e?.message ?? e).split('\n')[0].slice(0, 160)})`); }

const walk = (dir) => readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => {
  const p = `${dir}/${e.name}`;
  // (every code file of the app: .ts/.tsx and, since review 3 Dec CH-01, the owned .js/.mjs too; the vendored engine is each rule's own exemption)
  return e.isDirectory() ? walk(p) : /\.(ts|tsx|js|mjs|jsx)$/.test(e.name) && !e.name.endsWith('.d.ts') ? [p] : [];
});
const files = walk('src').map((path) => ({ path, text: readFileSync(join(root, path), 'utf8') }));
const allowPath = join(root, 'scripts/lint-allow.json');
const allow = existsSync(allowPath) ? JSON.parse(readFileSync(allowPath, 'utf8')) : {};
const allHits = lintFiles(files);
// (the once-skipped files are judged per file against their frozen baseline; the rest against the per-rule allowances, as before)
const hits = allHits.filter((h) => !legacyFile(h.path) || h.rule === 'parse-error');
const { counts, over, under } = judge(hits, allow);

// The long-line ratchet (rule long-line): per-file counts of lines over LONG_LINE characters, in scripts/lint-long-lines.json. A file may not gain one; `--update` only lowers (and drops files that are clean now).
const longPath = join(root, 'scripts/lint-long-lines.json');
const longAllow = existsSync(longPath) ? JSON.parse(readFileSync(longPath, 'utf8')) : {};
const longAll = longLines(files);
const longCounts = Object.fromEntries(Object.entries(longAll).filter(([p]) => !legacyFile(p)));
const legacyPath = join(root, LEGACY_BASELINE);
const legacyHave = existsSync(legacyPath);
const legacyBase = legacyHave ? JSON.parse(readFileSync(legacyPath, 'utf8')) : {};
const legacyNow = legacyCounts(allHits.filter((h) => h.rule !== 'parse-error'), longAll);
const legacy = judgeLegacy(legacyNow, legacyBase);
const long = judgeLongLines(longCounts, longAllow);

// The shape ratchets (rules raw-radius and raw-shadow): per-stylesheet counts of a px corner and of a hand-typed shadow, in scripts/lint-css-shape.json (frozen: scripts/frozen.mjs). A file may not gain one; `--update` only lowers.
const shapePath = join(root, 'scripts/lint-css-shape.json');
const shapeAllow = existsSync(shapePath) ? JSON.parse(readFileSync(shapePath, 'utf8')) : {};
const shapeCounts = cssShape(tracked.filter((f) => f.endsWith('.css') && f.startsWith('src/')).map((path) => ({ path, text: readFileSync(join(root, path), 'utf8') })));
const shape = judgeCssShape(shapeCounts, shapeAllow);
for (const f of tracked.filter((x) => x.endsWith('.css') && x.startsWith('src/') && !x.endsWith('ui/styles/tokens.css'))) for (const h of focusRingHits(readFileSync(join(root, f), 'utf8'))) problems.push(`focus-ring: ${f}: \`${h}\` (a ring is \`var(--focus)\`, the one token)`);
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

// The stylesheet ratchets (rules raw-space, type-ladder, instrument-prefix; scripts/css-ratchets.mjs): per-stylesheet counts that may only go down, in frozen files. `--update` lowers them (a missing file is written first).
const ratchetIn = ratchetCounts(tracked.filter((f) => f.endsWith('.css') && f.startsWith('src/')).map((path) => ({ path, text: readFileSync(join(root, path), 'utf8') })));
const ratchets = Object.keys(RATCHET_FILES).map((k) => {
  const path = join(root, RATCHET_FILES[k]);
  const have = existsSync(path);
  const allow = have ? JSON.parse(readFileSync(path, 'utf8')) : {};
  return { k, path, have, allow, counts: ratchetIn[k], ...judgeRatchet(ratchetIn[k], allow) };
});
// The Reduce Motion ratchet (rule reduced-motion-jump): per-stylesheet counts of a `transition: none` or 0s on something that is not travel inside a reduced-motion block, scripts/lint-reduced-motion.json. Only down.
const rmPath = join(root, 'scripts/lint-reduced-motion.json');
const rmAllow = existsSync(rmPath) ? JSON.parse(readFileSync(rmPath, 'utf8')) : {};
const rmCounts = reducedMotionCounts(tracked.filter((f) => f.endsWith('.css') && f.startsWith('src/')).map((path) => ({ path, text: readFileSync(join(root, path), 'utf8') })));
const rm = judgeReducedMotion(rmCounts, rmAllow);

const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const writeLong = (o) => writeFileSync(longPath, `${JSON.stringify(Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1))), null, 1)}\n`);
if (process.argv.includes('--rebaseline-long')) {
  // for a move (a file split in parts carries its long lines into new files): accept today's per-file counts as the allowances, but only when the total does not grow
  if (existsSync(longPath) && sum(longCounts) > sum(longAllow)) { console.error(`lint: long lines went from ${sum(longAllow)} to ${sum(longCounts)}: not rebaselined`); process.exit(1); }
  writeLong(longCounts);
  console.log(`lint: long-line allowances written (${sum(longCounts)} lines in ${Object.keys(longCounts).length} files)`);
  process.exit(0);
}
if (process.argv.includes('--update')) {
  // (a missing baseline is written from today's counts once; after that it only goes down)
  writeFileSync(legacyPath, `${JSON.stringify(legacyHave ? lowerLegacy(legacyNow, legacyBase) : Object.fromEntries(Object.entries(legacyNow).sort(([a], [b]) => (a < b ? -1 : 1))), null, 1)}\n`);
  if (legacyHave) for (const o of legacy.over) problems.push(`${o.rule}: ${o.path} has ${o.count} (baseline ${o.allowed} in ${LEGACY_BASELINE}): it was not raised`);
  for (const r of ratchets) writeFileSync(r.path, `${JSON.stringify(r.have ? lowerRatchet(r.counts, r.allow) : sortedCounts(r.counts), null, 1)}\n`);
  writeFileSync(rmPath, `${JSON.stringify(Object.fromEntries(Object.entries(rmAllow).map(([p, a]) => [p, Math.min(a, rmCounts[p] ?? 0)]).filter(([, n]) => n > 0).sort(([a], [b]) => (a < b ? -1 : 1))), null, 1)}\n`);
  writeFileSync(shapePath, `${JSON.stringify(lowerCssShape(shapeCounts, shapeAllow), null, 1)}\n`);
  for (const o of shape.over) problems.push(`${o.kind === 'box-shadow' ? 'raw-shadow' : 'raw-radius'}: ${o.path} has ${o.count} (allowance ${o.allowed}): it was not raised`);
  writeLong(Object.fromEntries(Object.entries(longCounts).filter(([p, n]) => n <= (longAllow[p] ?? 0))));
  if (long.over.length) for (const o of long.over) problems.push(`long-line: ${o.path} has ${o.count} lines over ${LONG_LINE} characters, allowance ${o.allowed}: it was not raised`);
  const next = Object.fromEntries(Object.keys(RULES).map((r) => [r, Math.min(counts[r], allow[r] ?? counts[r])]));
  writeFileSync(allowPath, `${JSON.stringify(next, null, 2)}\n`);
  console.log('lint: allowances written to scripts/lint-allow.json', next);
  process.exit(problems.length ? 1 : 0);
}
if (!legacyHave) problems.push(`${LEGACY_BASELINE} is missing: run node scripts/lint.mjs --update once to write it`);
for (const o of legacy.over) {
  problems.push(`${o.rule}: ${o.path} has ${o.count}, baseline ${o.allowed} (${LEGACY_BASELINE}: a .js, .copied. or .generated. file is held to what it had on 3 Dec and only goes down; the rule's comment in scripts/lint-rules.mjs says what to do)`);
  for (const h of allHits.filter((x) => x.path === o.path && x.rule === o.rule).slice(0, 5)) problems.push(`  ${h.path}:${h.line}  ${h.text}`);
}
for (const o of shape.over) problems.push(`${o.kind === 'box-shadow' ? 'raw-shadow' : 'raw-radius'}: ${o.path} has ${o.count} raw ${o.kind} declaration(s), allowance ${o.allowed} (a corner is --r-control, --r-inner, --r-card or --r-pill; a shadow is a --shadow-* token, tokens.css; the allowance is frozen)`);
for (const r of ratchets) for (const o of r.over) problems.push(`${RATCHET_RULE[r.k]}: ${o.path}${o.kind ? ` ${o.kind}` : ''} has ${o.count}, allowance ${o.allowed} (${RATCHET_HINT[r.k]}; the allowance is frozen)`);
for (const o of rm.over) problems.push(`reduced-motion-jump: ${o.path} has ${o.count} transition(s) set to none or 0s inside a reduced-motion block, allowance ${o.allowed} (a fade is not motion: keep its time and remove only transform, translate, scale or rotate; a11y/motion.ts)`);
for (const o of long.over) {
  problems.push(`long-line: ${o.path} has ${o.count} line(s) over ${LONG_LINE} characters, allowance ${o.allowed} (put a comment on its own line above the code, or split the line)`);
  const lines = readFileSync(join(root, o.path), 'utf8').split('\n');
  let shown = 0;
  lines.forEach((l, i) => { if (l.length > LONG_LINE && shown++ < 5) problems.push(`  ${o.path}:${i + 1}  (${l.length} chars) ${l.slice(0, 90)}...`); });
}
for (const r of over) {
  problems.push(`${r}: ${counts[r]} hits, allowance ${allow[r] ?? 0} (what the rule says: the comment above it in scripts/lint-rules.mjs)`);
  const seen = new Set(); // the hits are not tied to "the new ones", so list them all but cap the noise
  for (const h of hits.filter((x) => x.rule === r).slice(0, 12)) if (!seen.has(`${h.path}:${h.line}`)) { seen.add(`${h.path}:${h.line}`); problems.push(`  ${h.path}:${h.line}  ${h.text}`); }
}
if (skipped.length) console.log(`lint: PPS_SKIP_GIT=1, so these checks did not run: ${skipped.join(', ')}`);
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
if (legacy.under.length) console.log(`lint: ${legacy.under.length} count(s) in ${LEGACY_BASELINE} are down: run node scripts/lint.mjs --update and commit it`);
if (shape.under.length) console.log(`lint: raw corners and shadows are down in ${shape.under.length} place(s): run node scripts/lint.mjs --update and commit scripts/lint-css-shape.json`);
for (const r of ratchets) if (r.under.length) console.log(`lint: ${RATCHET_RULE[r.k]} is down in ${r.under.length} place(s): run node scripts/lint.mjs --update and commit ${RATCHET_FILES[r.k]}`);
if (long.under.length || long.gone.length) console.log(`lint: long-line allowances are higher than the code now (${long.under.length + long.gone.length} files): run node scripts/lint.mjs --update and commit scripts/lint-long-lines.json`);
for (const r of under) console.log(`lint: ${r} is down to ${counts[r]} (allowance ${allow[r] ?? 0}): run node scripts/lint.mjs --update and commit scripts/lint-allow.json`);
console.log(`lint: ok (${files.length} files, ${Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(', ')}, long-line ${Object.values(longCounts).reduce((a, b) => a + b, 0)} in ${Object.keys(longCounts).length} files)`);
