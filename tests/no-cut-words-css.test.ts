// One text rule everywhere (owner's standing law; root-cause audit, 5 Dec 2026): words are never cut with "…" and never broken inside a word. A text that
// does not fit takes its short form, then wraps between words, then its box grows. "Never an ellipsis" had been fixed one surface at a time (the tab names,
// the patient pill, the summary rows) while the stylesheets kept the rules that cut. This walks every stylesheet under src/ and fails on any rule that cuts
// (text-overflow: ellipsis, a line clamp) or breaks inside a word (overflow-wrap anywhere or break-word, word-break, hyphens: auto) that is not below.
// KNOWN only shrinks: each entry is a rule still to be replaced by a fit (measured short forms, or a box that grows), and says why it is still here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const CUTS = ['text-overflow: ellipsis', 'overflow-wrap: anywhere', 'overflow-wrap: break-word', 'word-wrap: break-word', 'word-break: break-all',
  'word-break: break-word', 'hyphens: auto', '-webkit-line-clamp'];

const KNOWN: Record<string, string> = {
  // (the patient pill's one word longer than its two lines, the owner's E-20 exception: tests/pill-name.test.ts)
  'src/ui/styles/app-01-chrome.css | .scenario-v | overflow-wrap: break-word': 'E-20',
  // (a field holds what the person typed, which no form can shorten; an input cannot wrap)
  'src/ui/surface/button.css | .ui-field | text-overflow: ellipsis': 'typed text',
  // still to be replaced by a fit, each needs the layout check (no GPU) to show nothing spills when it goes:
  'src/ui/compare/compare.css | .cmp-card .cn | overflow-wrap: anywhere': 'to fit',
  'src/ui/compare/compare.css | .cmp-card .cd | overflow-wrap: anywhere': 'to fit',
  'src/ui/css3d-over-2d.css | .pz-prail-t[data-wrap] > .pz-prail-tx | overflow-wrap: anywhere': 'to fit',
  'src/ui/css3d-over-2d.css | .deck-ui.pz .pz-data .pz-tiles .pz-tile :is(.pzt-r, .pzt-d) | overflow-wrap: anywhere': 'to fit',
  'src/ui/deck-ui.css | .pz-table.dk-pztable.dk-fitw .tn | overflow-wrap: anywhere': 'to fit',
  'src/ui/deck-ui.css | .pz-table.dk-pztable.dk-fitw .tn | hyphens: auto': 'to fit',
  'src/ui/styles/app-01-chrome.css | .metric .k | text-overflow: ellipsis': 'to fit',
  'src/ui/styles/app-01-chrome.css | .metric .status | text-overflow: ellipsis': 'to fit',
  'src/ui/styles/app-03-layouts.css | .cmp-card .cn | overflow-wrap: anywhere': 'to fit',
  'src/ui/styles/app-03-layouts.css | .cmp-card .cd | overflow-wrap: anywhere': 'to fit',
  'src/ui/styles/app-03-layouts.css | .pal-empty b | overflow-wrap: anywhere': 'to fit',
  'src/ui/styles/app-04-presenter.css | .pzt-k | overflow-wrap: break-word': 'to fit',
  'src/ui/styles/app-04-presenter.css | .pz-lapse .pzl-t > :is(.pzv-t) | overflow-wrap: break-word': 'to fit',
  'src/ui/styles/app-05-presenter-cards.css | .pz.pz-shuf .pz-data::after, .pz-shade.pz-shuf::after | text-overflow: ellipsis': 'to fit',
  'src/ui/styles/app-06-plate.css | .instrument-workspace .dock-title .dt-l | text-overflow: ellipsis': 'to fit',
  'src/ui/styles/app-06-plate.css | .workspace-live | text-overflow: ellipsis': 'to fit',
  'src/ui/styles/app-07-floating.css | .um-t | overflow-wrap: break-word': 'to fit',
  'src/ui/styles/app-07-floating.css | .instrument-workspace .dock-title .dt-l | text-overflow: ellipsis': 'to fit',
  'src/ui/styles/app-07-floating.css | .it-t b | text-overflow: ellipsis': 'to fit',
  'src/ui/styles/app-08-cards.css | .card-head .card-title .dt-l | text-overflow: ellipsis': 'to fit',
  [['src/ui/styles/app-08-cards.css | :where(:root[data-layout="phone"], :root[data-layout="tablet-tall"]) .card-head .card-meta,',
    ':where(:root[data-layout="phone"], :root[data-layout="tablet-tall"]) .card-head .workspace-live | text-overflow: ellipsis'].join(' ')]: 'to fit',
  'src/ui/styles/app-09-tests.css | .pzt-r | hyphens: auto': 'to fit',
  'src/ui/styles/app-09-tests.css | .pzt-r | overflow-wrap: break-word': 'to fit',
  'src/ui/styles/app-09-tests.css | .pz .pz-data .pz-tiles .pzt-k.wrap | overflow-wrap: anywhere': 'to fit',
  'src/ui/styles/app-10-thumb-dock.css | .nb-l | text-overflow: ellipsis': 'to fit',
  'src/ui/styles/from-readings.css | .fr-kv dd | overflow-wrap: anywhere': 'to fit',
  'src/ui/styles/from-readings.css | .fr-why1 | -webkit-line-clamp': 'to fit',
  'src/ui/case/case.css | .cs-note1 | -webkit-line-clamp': 'to fit',
  'src/ui/styles/slider-row.css | .sl-n | overflow-wrap: break-word': 'to fit',
  'src/ui/tests/endo/endo.css | .endo-pos | text-overflow: ellipsis': 'to fit',
  'src/ui/tests/endo/endo.css | .endo-figs dt | text-overflow: ellipsis': 'to fit',
  'src/ui/tests/endo/endo.css | .endo-pr > dt | overflow-wrap: anywhere': 'to fit',
  'src/ui/why/why.css | .why-row .lab | overflow-wrap: anywhere': 'to fit',
  'src/ui/why/why.css | .why-formula | overflow-wrap: anywhere': 'to fit',
};

const sheets = (dir: string): string[] => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? (p.startsWith('src/engine') ? [] : sheets(p)) : n.endsWith('.css') && !n.includes('.generated.') ? [p] : [];
});
const blank = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
/** Every cut in the stylesheets, as "file | selector | declaration". */
function cutsIn(): string[] {
  const out = new Set<string>();
  for (const f of sheets('src')) {
    const css = blank(readFileSync(f, 'utf8'));
    for (const block of css.split('}')) {
      const open = block.lastIndexOf('{');
      if (open >= 0) {
        const sel = block.slice(0, open).split('{').pop()!.trim().replace(/\s+/g, ' ');
        const body = block.slice(open + 1).replace(/\s*:\s*/g, ': ').replace(/-webkit-hyphens/g, '');
        for (const c of CUTS) if (body.includes(c)) out.add(`${f} | ${sel} | ${c}`);
      }
    }
  }
  return [...out];
}

test('no stylesheet cuts a word with "…" or breaks one inside, beyond the known rules still to be replaced', () => {
  const found = cutsIn();
  assert.deepEqual(found.filter((k) => !(k in KNOWN)), [], 'a new cut: give the text a short form, let it wrap between words, or let its box grow');
  assert.deepEqual(Object.keys(KNOWN).filter((k) => !found.includes(k)), [], 'a known cut is gone: take its entry out (the list only shrinks)');
});
