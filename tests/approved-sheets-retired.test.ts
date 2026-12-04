// An approved sheet is a spec (project rule 7). A trait of a feature he removed, left in a sheet as plain spec, reads as a live order (UI review 4 Dec 2026 E-23: the tutorial sheet
// still said the iPhone bar had six tabs, Cards included; the context-menu, lite-figure and print-notes sheets each said a removed thing as a trait). The rule: a line that names a
// retired feature says it is history on the line itself, or stands under a heading that does (Update, Retired, History, Removed). Node only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

/** What has been removed, by the words a sheet would use for it. Add a row when a feature goes. */
const RETIRED: readonly [string, RegExp][] = [
  ['Lite figure switch (1 Dec)', /\bLite figure\b/],
  ['run sheet (1 Dec)', /\bRun sheet\b/],
  ['Copy figure, Save figure (1 Dec)', /\bCopy figure\b|\bSave figure\b/],
  ['Cards (2 Dec)', /\bCards (tab|sheet|gallery|switch)\b|Cards included/],
  ['card flip backs (4 Dec)', /\bflip back|settings back|card's back/],
  ['widget cards (2 Dec)', /\b(widget|pinned) cards?\b/i],
  ['rejected liver looks (4 Dec)', /\?liver\b|\bc2b\b/],
  ['shunted-blood callout (29 Nov)', /bypasses the liver|PORTAL BLOOD/],
];
const MARK = /retired|superseded|history|removed|deleted|\bgone\b|\bwent\b|rejected|never rebuild|no longer|taken out|replaced|update|\bround\b|^- No /i;

test('an approved sheet names a removed feature only as history', () => {
  const bad: string[] = [];
  for (const f of readdirSync('docs/approved').filter((x) => x.endsWith('.md'))) {
    let head = '';
    readFileSync(`docs/approved/${f}`, 'utf8').split('\n').forEach((l, i) => {
      if (/^#/.test(l) || /^> /.test(l)) { head = l; return; }
      for (const [what, r] of RETIRED) if (r.test(l) && !MARK.test(l) && !MARK.test(head)) bad.push(`${f}:${i + 1} names ${what} as a trait`);
    });
  }
  assert.deepEqual(bad, []);
});
