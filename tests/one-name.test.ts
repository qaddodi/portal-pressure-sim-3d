// One name per action (3 Dec 2026, learner-language review item 3): the names in src/ui/shell/action-names.ts are the only names of their actions on every card, menu, Search row,
// toast, guide and tutorial page, and the names that table retired no longer appear in any learner string.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { files, literals } from './helpers/literals.ts';
import { ACTION_NAMES } from '../src/ui/shell/action-names.ts';
import { UI } from '../src/ui/strings.generated.ts';
import { viewCommandTitle } from '../src/ui/shell/views.ts';
import { cardFor } from '../src/ui/action/cards.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

test('no learner string uses a name the table retired', () => {
  const hits: string[] = [];
  for (const f of files(join(ROOT, 'src/ui'))) {
    if (f.endsWith('shell/action-names.ts')) continue;
    for (const l of literals(f)) for (const [id, n] of Object.entries(ACTION_NAMES)) for (const r of n.retired) if (l.text.includes(r)) hits.push(`${f.slice(ROOT.length)}:${l.line} ${id}: "${l.text.slice(0, 70)}"`);
  }
  const tutorial = readFileSync(join(ROOT, 'tutorial/content.json'), 'utf8');
  for (const [id, n] of Object.entries(ACTION_NAMES)) for (const r of n.retired) if (tutorial.includes(r)) hits.push(`tutorial/content.json ${id}: "${r}"`);
  assert.deepEqual(hits, []);
});

test('Search, the cards and the menus say each action by its one name', () => {
  const search = UI.search.commands.map((r: { title: string }) => r.title);
  for (const k of ['copyLink', 'undo', 'guide', 'appearance'] as const) assert.ok(search.includes(ACTION_NAMES[k].long), `Search has no "${ACTION_NAMES[k].long}"`);
  assert.equal(viewCommandTitle('lobule'), ACTION_NAMES.lobule.long);
  assert.equal(viewCommandTitle('sinusoid'), ACTION_NAMES.sinusoid.long);
  const verbs = (type: 'edge' | 'organ', id: string) => (cardFor({ type, id } as never)?.verbs ?? []) as { label?: string; short?: string }[];
  assert.ok(verbs('organ', 'liver').some((v) => v.label === ACTION_NAMES.lobule.long && v.short === ACTION_NAMES.lobule.short));
  assert.ok(verbs('organ', 'varices').some((v) => v.label === ACTION_NAMES.endoscopy.long && v.short === ACTION_NAMES.endoscopy.short));
});
