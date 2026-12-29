// Owner, 1 Dec: "never reload the app automatically even when a new version appears". The app is never reloaded or navigated by an update event
// (new worker, build-info.txt, a failed lazy part, a failed boot). The only reloads are ones he presses (a Reload button, the pill, Settings, Reset, a crash card).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';

const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = `${d}/${n}`; return statSync(p).isDirectory() ? (n === 'engine' ? [] : walk(p)) : /\.(ts|tsx|js)$/.test(n) ? [p] : []; });
const PRESS = /\{ label: 'Reload', run: \(\) => \{ void reloadKeepingState\(\); \} \}/;   // (the note's button: an action he presses)
const strip = (t: string) => t.replace(/^import .*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

// the files that react to an update event: none may call reload or set the location at all
const UPDATE_FILES = ['src/pwa/update.ts', 'src/pwa/register.ts', 'src/pwa/update-state.ts', 'src/boot/lazy-retry.ts', 'src/entry.ts'];
test('no update-event file reloads or navigates', () => {
  for (const f of UPDATE_FILES) {
    const t = strip(readFileSync(f, 'utf8')).replaceAll(new RegExp(PRESS, 'g'), '');
    assert.doesNotMatch(t, /location\s*\.\s*(reload|replace|assign)\s*\(|location\s*\.\s*href\s*=[^=]|location\s*=[^=]|reloadKeepingState|loadNewestBuild|history\.go/, f);
  }
});

test('the worker\'s takeover and a failed preload only tell the page; the reload is behind a button he presses', () => {
  const reg = strip(readFileSync('src/pwa/register.ts', 'utf8'));
  assert.match(reg, PRESS, 'the note\'s Reload is an action he presses');
  const main = strip(readFileSync('src/main.tsx', 'utf8'));
  const h = main.slice(main.indexOf("'vite:preloadError'"), main.indexOf("async function start"));
  assert.match(h, PRESS);
  assert.doesNotMatch(h.replaceAll(new RegExp(PRESS, 'g'), ''), /\breload|location\./i);
});

test('every reload in the app is behind a press, never in an event, timer or poll', () => {
  const allowed = new Set(['src/ui/shell/send-feedback.ts', 'src/ui/shell/reset.ts', 'src/ui/shell/BootCrash.tsx', 'src/ui/shell/Pages.tsx', 'src/boot/reload.ts',
    // (Print notes leaves the app for its notes page, and the notes' Back to the app returns: both only from his press, 13 Dec 2026)
    'src/ui/talk/library.ts', 'src/ui/deck/handout.ts',
    // (the notes tab takes itself to the PDF it made, from the same press)
    'src/ui/deck/notes-pdf.ts',
    // (or to the finished PDF it kept from the last print, from the same press, 22 Dec 2026)
    'src/ui/deck/figures/notes-page.ts',
    // (the list of talks' Get notes button goes to the notes page, 29 Dec 2026)
    'src/ui/deck/notes-list/notes-list.tsx']);
  for (const f of walk('src')) {
    const t = strip(readFileSync(f, 'utf8'));
    if (!/location\s*\.\s*(reload|replace|assign)\s*\(|location\s*\.\s*href\s*=[^=]/.test(t) || allowed.has(f)) continue;
    assert.fail(`${f} navigates: add it to the allowed list only if a button he presses is its only caller`);
  }
  // boot/reload.ts's two callers on a timer are the 3 s fallback of the pill's own press (loadNewestBuild)
  const callers = walk('src').filter((f) => /reloadKeepingState|loadNewestBuild/.test(strip(readFileSync(f, 'utf8'))) && f !== 'src/boot/reload.ts');
  for (const f of callers) assert.doesNotMatch(strip(readFileSync(f, 'utf8')), /clock\.(after|every)\([^)]*(reloadKeepingState|loadNewestBuild)/, f);
});

test('the worker keeps the older copy for a tab still open, and takes no reload from the page', () => {
  const sw = readFileSync('scripts/pwa.mjs', 'utf8');
  assert.match(sw, /older = true/, 'a tab on the build before still gets its own hashed files from the older cache');
});
