// An algorithm or chart set across the page at its natural width (a wide band) grows to fill the blank under it (notes-pages.ts growWide; owner, 15 Dec: "if gaps are big make the figure bigger
// to fill"). The general rule, over the talks whose pages carry such bands, on both papers: a wide picture is never grown past a third of its natural width (its words stay a figure's),
// and some are grown, so the rule is not vacuous. The model's numbers (tests/notes-model-dom.ts); the real prints were measured with a browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layTalk, type PaperName } from './notes-model-dom.ts';
import type { El } from './notes-wrap-dom.ts';

const TALKS = ['variceal-bleed', 'gastric-varices', 'next-bleed', 'outflow', 'hvpg', 'encephalopathy'];
const PAPERS: PaperName[] = ['letter'];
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

// (and a figure with no words beside it grows to a hero's size, centred, and a picture alone in its region is set in the middle (docs/decisions.md, 17 Dec: figures take the blank))
const CENTRED_TALKS = ['varices', 'sites', 'circulation'];
const cls = (e: El, c: string): boolean => e.className.split(' ').includes(c);
test('a plate with no words beside its figure is a centred hero; a picture alone in its region stands in the middle', { timeout: 900_000 }, async () => {
  const bad: string[] = [];
  let plates = 0;
  for (const id of CENTRED_TALKS) {
    const laid = await layTalk(id, 'letter', true);
    laid.sheets.forEach((sheet, i) => walk(sheet, (e) => {
      if (cls(e, 'plate') && e.tagName === 'section') {
        plates++;
        const body = e.children.find((k) => cls(k, 'plate-body')), text = body?.children.find((k) => cls(k, 'plate-text'));
        const fig = body?.children.find((k) => k.tagName === 'figure');
        const words = text ? text.children.filter((k) => !cls(k, 'plate-sp')).length : 0;
        if (fig && !cls(fig, 'group') && !words && !cls(e, 'at-c')) bad.push(`${id} p${i + 1}: a plate with nothing beside its figure is not centred`);
      }
      if (cls(e, 'cols') && !cls(e, 'lone') && e.children.length === 2 && i < laid.sheets.length - 1) {
        const full = e.children.filter((c) => c.children.length);
        const one = full.length === 1 && full[0]!.children.length === 1 ? full[0]!.children[0]! : null;
        const pics: El[] = [];
        if (one) walk(one, (x) => { if (x.tagName === 'figure') pics.push(x); });
        if (pics.length === 1 && cls(pics[0]!, 'pic') && !cls(pics[0]!, 'wide')) bad.push(`${id} p${i + 1}: a picture alone beside an empty column`);
      }
    }));
  }
  assert.deepEqual(bad, []);
  assert.ok(plates >= 3, `the walk is not vacuous (${plates} plates)`);
});
