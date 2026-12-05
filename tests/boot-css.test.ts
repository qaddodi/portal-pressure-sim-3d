// A part of the boot entry styles itself from the boot sheets (found from the 5 Dec capture of the Contractility band: the bar's HVPG read "2.32.3" for most of a minute). Roll's rules
// lived in deck-ui.css, which comes with the talk's chunk; the bar and a patient switch roll numbers before that chunk is read, so the old number had no `position: absolute` and no
// animation, sat beside the new one, and never sent the animationend that clears it. The rule for every part: a class a boot-entry component writes, where any sheet styles it, is styled
// by a sheet the boot entry reads (its static imports and their @imports), so the first picture never waits for a chunk to look right.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve, dirname } from 'node:path';
import { staticGraph } from '../scripts/boot-graph.mjs';

const root = resolve(import.meta.dirname, '..');
const rel = (f: string) => relative(root, f).split('\\').join('/');
const boot = [...(staticGraph('src/main.tsx', root) as Map<string, string | null>).keys()].map(rel);

const bootCss = new Set<string>();
const addCss = (f: string): void => {
  if (bootCss.has(f)) return;
  bootCss.add(f);
  for (const m of readFileSync(join(root, f), 'utf8').matchAll(/@import\s+["']([^"']+)["']/g)) addCss(rel(resolve(root, dirname(f), m[1]!)));
};
boot.filter((f) => f.endsWith('.css')).forEach(addCss);

const sheets: string[] = [];
const walk = (d: string): void => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith('.css')) sheets.push(rel(p)); } };
walk(join(root, 'src'));
const styledIn = new Map<string, Set<string>>();
for (const f of sheets) for (const m of readFileSync(join(root, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/\.([a-zA-Z][\w-]*)/g)) {
  if (!styledIn.has(m[1]!)) styledIn.set(m[1]!, new Set());
  styledIn.get(m[1]!)!.add(f);
}

/** The class names a component writes literally: className="a b", and every quoted word inside className={...} (a ternary, a template's fixed parts). */
export function classesWritten(src: string): string[] {
  const out: string[] = [];
  for (const m of src.matchAll(/className=(?:"([^"]*)"|\{([^\n]*?)\}(?=[\s/>]))/g)) {
    if (m[1] != null) out.push(...m[1].split(/\s+/));
    else {
      for (const q of m[2]!.matchAll(/'([^']*)'|"([^"]*)"/g)) out.push(...(q[1] ?? q[2] ?? '').split(/\s+/));
      for (const q of m[2]!.matchAll(/`([^`]*)`/g)) out.push(...q[1]!.replace(/\$\{[^}]*\}/g, ' ').split(/\s+/));
    }
  }
  return out.filter((c) => /^[a-zA-Z][\w-]*$/.test(c));
}

test('the boot entry reads the base sheets, the shell\'s sheet and Roll\'s rules', () => {
  assert.ok(bootCss.has('src/ui/styles/app-01-chrome.css'));
  assert.ok(bootCss.has('src/ui/shell/global.css'));
  assert.ok(!bootCss.has('src/ui/deck-ui.css'), 'deck-ui.css is the talk chunk\'s sheet');
  assert.ok(boot.includes('src/ui/cards/Roll.tsx') && boot.includes('src/ui/shell/PlayBar.tsx'), 'the bar rolls its numbers at boot');
});

test('classesWritten reads plain, ternary and template class names', () => {
  assert.deepEqual(classesWritten(`<span className="a b"><i className={x ? 'c' : 'd'} /><b className={\`e\${y ? ' f' : ''}\`}>`).sort(), ['a', 'b', 'c', 'd', 'e', 'f']);
});

/** A state class a boot component sets only while a chunk's part is up: its rules come with that chunk, which is in by then. Each says when it is set. */
const WITH_ITS_CHUNK: Readonly<Record<string, string>> = {
  'bt-up': 'Shell sets it only while the chart (bigtime) is open, so bigtime.css is in',
};

test('every class a boot-entry component writes is styled by a sheet the boot entry reads, wherever a sheet styles it at all', () => {
  const missing: string[] = [];
  for (const f of boot.filter((x) => x.endsWith('.tsx'))) {
    for (const c of new Set(classesWritten(readFileSync(join(root, f), 'utf8')))) {
      const at = styledIn.get(c);
      if (at && !(c in WITH_ITS_CHUNK) && ![...at].some((s) => bootCss.has(s))) missing.push(`${f}: .${c} is styled only in ${[...at].join(', ')}`);
    }
  }
  assert.deepEqual(missing, [], 'move the rules to a boot sheet (shell/global.css or styles/), or load the component with its chunk');
});
