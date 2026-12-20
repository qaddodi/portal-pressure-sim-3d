// The tutorial (docs/tutorial.md): its words name only controls the app still has, its numbers are the model's own, and the two PDFs are built from the
// sources in the repo as they stand. Node only; the facts check re-runs the engine on every patient (about 20 s).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { facts, content, tutorialReadings } from '../scripts/tutorial/data.mjs';
import { sourceHash } from '../scripts/tutorial/build.mjs';
import { AUTHOR, CREDIT } from '../src/ui/shell/words.ts';
import { tutorialHref, TUTORIAL_FILES } from '../src/ui/shell/tutorial-link.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');
const C = content();
const D = JSON.parse(read('tutorial/data.json'));
const ALL = JSON.stringify(C);

/** Every string in the content, with where it sits. */
function strings(v: unknown, at = '', out: [string, string][] = []): [string, string][] {
  if (typeof v === 'string') out.push([at, v]);
  else if (Array.isArray(v)) v.forEach((x, i) => strings(x, `${at}[${i}]`, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) strings(x, at ? `${at}.${k}` : k, out);
  return out;
}

test('every number placeholder resolves to a reading of the model', () => {
  for (const [at, s] of strings(C)) {
    for (const m of s.matchAll(/\{([a-z0-9-]+)\.([a-zA-Z]+)\}/g)) {
      const row = m[1] === 'limits' || m[1] === 'decks' ? D[m[1]] : D.numbers[m[1]];
      if (at.includes('.see.rows') && m[2] === 'hvpg' && row?.hvpgSev === null && s === m[0]) continue;
      const v = row?.[m[2]];
      assert.ok(Number.isFinite(v), `${at}: {${m[1]}.${m[2]}} has no value in tutorial/data.json`);
    }
  }
});

test('tutorial tables keep unavailable gradients out and rate the displayed gradient with the app', () => {
  const base = { hvpg: 8, whvp: 13, fhvp: 5, ppg: 10.4 };
  for (const n of [tutorialReadings({ ...base, hvpgValid: false }, {}), D.numbers['budd-chiari']]) {
    assert.equal(n.hvpgWord, 'Not measurable');
    assert.equal(n.hvpgSev, null);
    for (const key of ['hvpg', 'whvp', 'fhvp']) assert.ok(!(key in n));
  }
  for (const n of [tutorialReadings(base, { tips: { on: true } }), tutorialReadings(base, { dips: { on: true } }), D.numbers['cirr-decomp-tips']]) {
    assert.equal(n.stented, true);
    assert.ok(!('hvpg' in n));
    assert.equal(n.ppgSev, n.ppg < D.limits.psgTarget ? 'ok' : 'danger');
  }
  assert.partialDeepStrictEqual(tutorialReadings({ ...base, hvpg: 0 }, {}), { hvpg: 0 });
  assert.equal(tutorialReadings(base, {}).hvpgSev, 'caution');
  assert.equal(tutorialReadings(base, {}).ppgSev, 'danger');
  assert.equal(tutorialReadings({ ...base, ppg: 5.3 }, {}).ppgSev, 'caution');
  assert.equal(D.limits.patients, D.presets.length);
  for (const [, s] of strings(C)) assert.ok(!s.startsWith('!{'), 'colors follow the patient, never a hand-marked table cell');
});

test('every control the steps name in bold is the label of a control the app shows, read from the table that places it', async () => {
  // (root cause, 3 Dec 2026: this checked that the word was in src/ somewhere, so "More talks" passed after the menu was renamed. The table of labels is tests/helpers/control-labels.ts.)
  const { controlLabels } = await import('./helpers/control-labels.ts');
  const { all } = controlLabels();
  const missing = new Set<string>();
  for (const [, s] of strings(C)) {
    for (const m of s.matchAll(/\*\*(.+?)\*\*/g)) {
      const w = m[1].replace(/\{[^}]+\}/g, '');
      if (!all.has(w)) missing.add(w);
    }
  }
  assert.deepEqual([...missing], [], 'bold words in tutorial/content.json that no control, menu, tab, talk, patient or lens is called (rename them there, then npm run tutorial)');
});

test('the tutorial names no menu the app has retired', () => {
  for (const gone of ['More talks', 'Foundations', 'Blood menu', 'Layers']) assert.ok(!ALL.includes(gone), `tutorial/content.json still says "${gone}"`);
});

test('the equations the pages print add up', () => {
  for (const id of ['healthy', 'csph']) {
    const n = D.numbers[id];
    assert.ok(Math.abs(n.whvp - n.fhvp - n.hvpg) <= 0.15, `${id}: WHVP − FHVP ≠ HVPG`);
    assert.ok(Math.abs(n.pv - n.ivc - n.ppg) <= 0.15, `${id}: PV − IVC ≠ PPG`);
  }
});

test('the pages carry the author and the copyright, and no email address', () => {
  assert.equal(D.author, AUTHOR);
  assert.equal(D.credit, CREDIT);
  const render = read('scripts/tutorial/render.py');
  assert.equal(render.match(/content: "\{D\["credit"\]\}"/g)?.length, 2, 'the credit is in the foot of every page of both sizes');
  assert.match(render, /D\["author"\]/);
  for (const f of ['tutorial/content.json', 'tutorial/data.json', 'scripts/tutorial/render.py', 'scripts/tutorial/draw.py']) {
    assert.doesNotMatch(read(f), /[\w.+-]+@[\w-]+\.[\w.]+/, `${f} has an email address`);
  }
});

test('the two PDFs are built from the sources as they stand', () => {
  for (const f of Object.values(TUTORIAL_FILES)) assert.ok(existsSync(join(ROOT, 'public', f)), `public/${f} is missing: npm run tutorial`);
  assert.equal(JSON.parse(read('tutorial/build.json')).sources, sourceHash(), 'the tutorial sources changed since the PDFs were built: npm run tutorial');
});

test('Help leads a phone to the iPhone tutorial and everything else to Letter', () => {
  assert.equal(tutorialHref(390, 844, '/x/'), `/x/${TUTORIAL_FILES.phone}`);
  assert.equal(tutorialHref(1440, 900, '/x/'), `/x/${TUTORIAL_FILES.letter}`);
  assert.match(read('src/ui/shell/HelpSheets.tsx'), /label="Tutorial"/);
});

test('the numbers in tutorial/data.json are what the model gives now', async () => {
  const now = await facts(C);
  assert.deepEqual(now.numbers, D.numbers, 'the model moved: npm run tutorial');
  assert.equal(now.engine, D.engine);
  assert.deepEqual(now.limits, D.limits);
  assert.ok(ALL.length > 0);
});

// Leftover (4 Dec 2026 bug hunt L-1): both tutorial PDFs drew a Cards tab and a Chart button in the bars two days after Cards was deleted, because draw.py typed the bars' words
// by hand. The rule: the drawings take every bar control from the app's one bar table (shell/features.ts barControls) through data.json, and draw.py types none.
test('the tutorial draws the bars from the app\'s bar table, and draw.py types no bar control of its own', async () => {
  const { barControls } = await import('../src/ui/shell/features.ts');
  const { bars } = await import('../scripts/tutorial/data.mjs');
  assert.deepEqual(D.bar, bars(), 'tutorial/data.json holds old bars: npm run tutorial');
  assert.deepEqual(D.bar.top.map((c: { id: string }) => c.id), barControls('top', 'wide').map((c) => c.id));
  assert.deepEqual(D.bar.thumb.map((c: { word: string }) => c.word), barControls('thumb', 'phone').map((c) => c.word));
  const draw = read('scripts/tutorial/draw.py');
  const chrome = draw.slice(draw.indexOf('def chrome('), draw.indexOf('# ----', draw.indexOf('def phone_chrome(')));
  assert.ok(chrome.length > 500, 'draw.py chrome() and phone_chrome() are read');
  // (the lens control's face is the lens in use, a drawing's own choice; every other control's word is the table's)
  for (const c of [...barControls('top', 'wide'), ...barControls('thumb', 'phone')].filter((x) => x.id !== 'lens')) {
    assert.ok(!chrome.includes(`'${c.word}'`), `draw.py types the bar word "${c.word}"; read it from BAR_TOP / BAR_THUMB`);
  }
  assert.match(chrome, /BAR_TOP/); assert.match(chrome, /BAR_THUMB/);
  assert.doesNotMatch(draw, /\bCards\b|kind == 'cards'|panel_gallery|'Pin'/, 'draw.py still holds the deleted Cards gallery drawing');
});

test('the Settings table says Copy feedback report, which copies and sends nothing (owner, 20 Dec: no address ships)', () => {
  const c = readFileSync(new URL('../tutorial/content.json', import.meta.url), 'utf8');
  assert.match(c, /"Copy feedback report"/);
  assert.doesNotMatch(c, /Send feedback|An email to the author/);
});
