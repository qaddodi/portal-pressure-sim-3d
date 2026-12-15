// An algorithm or chart set across the page at its natural width (a wide band) grows to fill the blank under it (notes-pages.ts growWide; owner, 15 Dec: "if gaps are big make the figure bigger
// to fill"). The general rule, over the talks whose pages carry such bands, on both papers: a wide picture is never grown past a third of its natural width (its words stay a figure's),
// and some are grown, so the rule is not vacuous. The model's numbers (tests/notes-model-dom.ts); the real prints were measured with a browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layTalk, type PaperName } from './notes-model-dom.ts';
import type { El } from './notes-wrap-dom.ts';

const TALKS = ['variceal-bleed', 'gastric-varices', 'next-bleed', 'outflow', 'hvpg', 'encephalopathy'];
const PAPERS: PaperName[] = ['letter', 'iphone'];
const MOST = 1.3;
const walk = (e: El, f: (x: El) => void): void => { f(e); e.children.forEach((k) => walk(k, f)); };

test('a wide algorithm is grown to fill the blank under it, never past a third larger than its natural width', { timeout: 900_000 }, async () => {
  const bad: string[] = [];
  let seen = 0, grown = 0;
  for (const id of TALKS) {
    for (const paper of PAPERS) {
      const laid = await layTalk(id, paper, true);
      laid.sheets.forEach((sheet, i) => walk(sheet, (e) => {
        if (e.tagName !== 'figure' || !e.className.split(' ').includes('wide') || e.className.split(' ').includes('row')) return;
        const svg = e.children.find((k) => k.tagName === 'svg'), natural = Number(svg?.getAttribute('data-wide')), now = Number(e.vars['--wide']);
        if (!(natural > 0) || !(now > 0)) return;
        seen++;
        if (now > natural + 0.5) grown++;
        if (now > Math.round(natural * MOST) + 0.5) bad.push(`${id} ${paper} p${i + 1}: set at ${now} px, natural ${natural}`);
      }));
    }
  }
  assert.deepEqual(bad, []);
  assert.ok(seen >= 4 && grown >= 1, `the walk is not vacuous (${seen} wide pictures, ${grown} grown)`);
});
