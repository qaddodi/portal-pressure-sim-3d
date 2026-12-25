// The version a tester or a bug report can name (production review 21 Nov, P0-5): package.json's version is stamped as VITE_RELEASE, About and the feedback draft carry it,
// and the feedback address is a build variable only (P0-4): it is never in the repository.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { commitOf, releaseLine, feedbackBuild, builtOnWords, aboutLine, datedCredit } from '../src/boot/release.ts';
import { ABOUT } from '../src/ui/shell/about.ts';
import * as words from '../src/ui/shell/words.ts';
import { feedbackBase } from '../src/ui/shell/feedback.ts';
import { APP_VARS, bundleEnv, scanDist, strayAddresses } from '../scripts/dist-addresses.mjs';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';

test('the release line names the version and the build, whichever the build has', () => {
  assert.equal(releaseLine('1.0.0-beta.1', 'claude/x@7e5d6f99'), 'Version 1.0.0-beta.1 · build 7e5d6f99');
  assert.equal(releaseLine('1.0.0', 'main@abc12345'), 'Version 1.0.0 · build abc12345');
  assert.equal(releaseLine(undefined, 'dev'), 'source');
  assert.equal(releaseLine('1.0.0', undefined), 'Version 1.0.0');
  assert.equal(commitOf('local'), '');
});

test('About\'s "Updated" date is the build\'s own commit date, never typed (audit F-10)', () => {
  assert.equal(builtOnWords('2026-12-20'), 'December 20, 2026');
  assert.equal(builtOnWords('2027-01-05'), 'January 5, 2027');
  assert.equal(builtOnWords(undefined), '');
  assert.equal(builtOnWords(''), '');
  assert.equal(aboutLine('2026-12-20', '1.0.0', 'main@abc12345'), 'Updated December 20, 2026 · Version 1.0.0 · build abc12345');
  assert.equal(aboutLine(undefined, '1.0.0', 'main@abc12345'), 'Version 1.0.0 · build abc12345', 'a build with no date says none rather than a stale one');
  assert.equal(ABOUT.sub, null, 'the page holds no hand-written date; Pages.tsx draws the line from the stamps');
});

test('the printed notes\' foot gives the version\'s date after the credit, and the credit alone with no date', () => {
  assert.equal(datedCredit(words.CREDIT, '2026-12-25'), `${words.CREDIT} · Updated December 25, 2026`);
  assert.equal(datedCredit(words.CREDIT, ''), words.CREDIT);
});

test('the feedback report carries the version, PREVIEW only on the preview copy', () => {
  assert.equal(feedbackBuild('1.0.0-beta.1', 'b@7e5d6f99', 'preview'), 'v1.0.0-beta.1 · PREVIEW · 7e5d6f99');
  assert.equal(feedbackBuild('1.0.0-beta.1', 'main@7e5d6f99', 'live'), 'v1.0.0-beta.1 · 7e5d6f99');
  const body = feedbackBase({ build: feedbackBuild('1.0.0-beta.1', 'main@7e5d6f99', 'live'), device: 'd', screen: 's', view: 'v' });
  assert.match(body, /Build: v1\.0\.0-beta\.1 · 7e5d6f99/);
});

test('the build stamps package.json\'s version, and the workflow hands no build a feedback address', () => {
  const b = readFileSync('scripts/build.mjs', 'utf8');
  assert.match(b, /VITE_RELEASE: release/);
  assert.match(b, /readFileSync\(`\$\{root\}package\.json`/);
  assert.match(JSON.parse(readFileSync('package.json', 'utf8')).version, /^\d+\.\d+\.\d+/);
  const wf = readFileSync('.github/workflows/pages.yml', 'utf8');
  assert.ok(!/FEEDBACK_EMAIL/.test(wf), 'neither build (preview or live) is given the address');
});

/** No email address in the shipped sources: no build is given a feedback address. (@example and @b.test style placeholders in tests are fine: tests/ is not scanned.) */
test('no email address is committed under src, scripts, public or index.html', () => {
  const hits: string[] = [];
  // (any address, not only consumer mail: an institution's address slipped past the old list of gmail, icloud and the like; audit 10 Dec, 7.3. The reserved test names (RFC 2606:
  // example.*, .invalid, .test, .example, .localhost) are placeholders, never a person)
  const re = /[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})/g;
  const placeholder = (d: string) => /^example\.|\.(?:invalid|test|example|localhost)$/i.test(d);
  const hasAddress = (t: string) => [...t.matchAll(re)].some((m) => !placeholder(m[1]!));
  const walk = (p: string) => {
    const st = statSync(p);
    if (st.isDirectory()) { for (const n of readdirSync(p)) walk(join(p, n)); return; }
    if (!/\.(ts|tsx|js|mjs|json|html|md|css|webmanifest|svg|txt|yml|yaml)$/.test(p)) return;
    if (hasAddress(readFileSync(p, 'utf8'))) hits.push(p);
  };
  for (const d of ['src', 'scripts', 'public', 'index.html', '.github']) walk(d);
  assert.deepEqual(hits, []);
});

test('no email address ships: the app reads no feedback address, and a built file holding one stops the build (audit C1, 20 Dec)', () => {
  assert.equal(typeof (words as Record<string, unknown>).feedbackEmail, 'undefined', 'the page has no address to read');
  assert.deepEqual(strayAddresses('a@b.test c@example.com d@x.invalid'), [], 'reserved test names are placeholders');
  assert.deepEqual(strayAddresses('someone@gmail.com'), ['someone@gmail.com']);
  const dir = mkdtempSync(join(tmpdir(), 'dist-')); mkdirSync(join(dir, 'assets'));
  try {
    writeFileSync(join(dir, 'assets', 'a.js'), 'const b="x@example.invalid";');
    assert.deepEqual(scanDist(dir), []);
    writeFileSync(join(dir, 'assets', 'b.js'), 'const a="someone@gmail.com";');
    assert.deepEqual(scanDist(dir), [{ file: 'assets/b.js', address: '***@gmail.com' }], 'found, and masked so the log never holds the person');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the bundler gets only the VITE_ variables the page reads: a feedback secret in the build environment never ships (20 Dec, preview builds failed from 5:23 AM)', () => {
  const env = bundleEnv({ PATH: '/bin', VITE_FEEDBACK_EMAIL: 'someone@gmail.com', VITE_CHANNEL: 'preview', VITE_SOMETHING_NEW: 'x' });
  assert.deepEqual(env, { PATH: '/bin', VITE_CHANNEL: 'preview' });
  const read = new Set<string>();
  const walk = (p: string) => { const st = statSync(p); if (st.isDirectory()) { for (const n of readdirSync(p)) walk(join(p, n)); return; } if (/\.(ts|tsx|js|mjs)$/.test(p)) for (const m of readFileSync(p, 'utf8').matchAll(/import\.meta[^;\n]*?\.?(VITE_[A-Z_]+)|\benv\??\.(VITE_[A-Z_]+)/g)) read.add(m[1] ?? m[2]); };
  walk('src');
  assert.deepEqual([...read].filter((v) => !APP_VARS.includes(v)), [], 'a variable the page reads is in APP_VARS, or the build would drop it');
  assert.match(readFileSync('scripts/build.mjs', 'utf8'), /env: \{ \.\.\.bundleEnv\(process\.env\)/, 'build.mjs hands the bundler bundleEnv, never process.env whole');
});
