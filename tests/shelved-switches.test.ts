// Always-off switches (owner's pick, card 17, 3 Dec 2026): each one kept for a look he may want back has an expiry date in scripts/shelved-switches.json. On that date it is retired (the switch
// and its off branch deleted) unless he extends it there. A new always-off switch (`export const NAME = false`) must be listed too, so nothing is shelved without a date.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { parseAst } from 'rolldown/parseAst';

type Entry = { file: string; shelved: string; expires: string; what: string };
const LIST = JSON.parse(readFileSync('scripts/shelved-switches.json', 'utf8')) as Record<string, Entry | string>;
const entries = Object.entries(LIST).filter(([k]) => !k.startsWith('_')) as Array<[string, Entry]>;

/** `export const NAME = true|false` at the top of a file, by syntax tree (never a regex over the text). */
function switchesOf(path: string): Map<string, boolean> {
  const text = readFileSync(path, 'utf8');
  const ast = parseAst(text, { lang: /\.m?js$/.test(path) ? 'jsx' : path.endsWith('x') ? 'tsx' : 'ts' }) as unknown as { body: Array<{ type: string; declaration?: { type: string; kind: string; declarations: Array<{ id: { name?: string }; init?: { type: string; value?: unknown } }> } }> };
  const out = new Map<string, boolean>();
  for (const s of ast.body) {
    const d = s.type === 'ExportNamedDeclaration' ? s.declaration : null;
    if (d?.type !== 'VariableDeclaration' || d.kind !== 'const') continue;
    for (const v of d.declarations) if (v.id.name && /^[A-Z][A-Z0-9_]*$/.test(v.id.name) && v.init?.type === 'Literal' && typeof v.init.value === 'boolean') out.set(v.id.name, v.init.value);
  }
  return out;
}

test('every shelved switch is still in its file, still off, and not past its expiry date', () => {
  const today = new Date().toISOString().slice(0, 10);
  for (const [name, e] of entries) {
    assert.equal(switchesOf(e.file).get(name), false, `${name} is an off switch in ${e.file} (retired? take it off the list)`);
    assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(e.expires), e.expires);
    assert.ok(today <= e.expires, `${name} (${e.what}) expired on ${e.expires}: retire it (delete the switch and its off branch), or the owner extends it in scripts/shelved-switches.json`);
  }
});

test('no always-off switch is kept without a date', () => {
  const files = execFileSync('git', ['ls-files', 'src'], { encoding: 'utf8' }).split('\n').filter((p) => /\.(tsx?|m?js)$/.test(p) && !p.endsWith('.d.ts') && !p.startsWith('src/engine/'));
  const listed = new Set(entries.map(([n]) => n));
  const loose: string[] = [];
  for (const f of files) for (const [name, on] of switchesOf(f)) if (!on && !listed.has(name)) loose.push(`${f}: ${name}`);
  assert.deepEqual(loose, [], 'an `export const NAME = false` switch is shelved: list it in scripts/shelved-switches.json with an expiry date, or delete it with its off branch');
});
