// The Shell re-renders when a class it puts on .app changes; every part of the app under it is kept (memo) so that re-render stays the Shell's own, and the jobs that follow fast-changing
// state (the free camera, the published layout) are leaves of their own (10 Dec: a Tests swipe landing re-rendered some 310 components because the Shell listened to the Tests card's place
// and the panels' boxes; headless page run, ?perf "tween: motion 2" 24 to 65 ms on an iPhone). A new part drawn straight in the Shell, or one of those jobs back as the Shell's hook, fails here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/ui/shell/Shell.tsx', import.meta.url), 'utf8');
const body = src.slice(src.indexOf('export function Shell()'));
const shell = body.slice(0, body.indexOf('\n}\n'));
/** What the Shell may draw unkept: the leaves that draw nothing, the case's lazy part behind its Suspense, and an error net (it only passes its child through, and the child is judged here). */
const UNKEPT_OK = new Set(['FreeCamera', 'PublishedLayout', 'Suspense', 'CaseUi', 'CardBoundary', 'SheetsNet']);

test('every component the Shell draws is kept or a leaf of its own', () => {
  const tags = [...shell.matchAll(/(?<![\w.])<([A-Z]\w*)/g)].map((m) => m[1]!);
  assert.ok(tags.length > 5, 'the Shell draws its parts');
  assert.deepEqual(tags.filter((t) => !t.startsWith('Kept') && !UNKEPT_OK.has(t)), [], 'a part drawn straight in the Shell re-renders with every class change: draw it as a Kept part (memo)');
  for (const t of tags.filter((x) => x.startsWith('Kept'))) assert.match(src, new RegExp(`const ${t} = memo\\(`), `${t} is a memo`);
});

test('the jobs that follow fast-changing state are not the Shell\'s hooks', () => {
  for (const hook of ['useFreeCamera', 'usePublishedLayout']) assert.doesNotMatch(shell, new RegExp(`\\b${hook}\\(`), `${hook} in the Shell re-renders the app on every change it reads`);
});
