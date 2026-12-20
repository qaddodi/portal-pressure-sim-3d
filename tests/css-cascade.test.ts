// Plan 37 gate (c): the cascade resolver (scripts/css-cascade.mjs) decides what the stylesheets finally say, so a stronger old the original rule cannot silently place or fill a 3D element.
// Node only. stretch-allow.json lists the classes that really are full-width absolute/fixed (bars, tracks, veils); the list may only shrink.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { loadRules, resolve } from '../scripts/css-cascade.mjs';

const rules = loadRules();
const CONTEXTS: Record<string, string[]> = { rest: ['html'], stack: ['html', 'div.pz.stack'], noglass: ['html[data-noglass]'], thumb: ['html.thumb-ui', 'div.app.thumb'] };
const allow: string[] = JSON.parse(readFileSync(new URL('./stretch-allow.json', import.meta.url), 'utf8'));
const set = (v: string | null) => (v ?? '').trim();

function stretchers(): Map<string, string[]> {
  const classes = new Set<string>();
  for (const r of rules) { const last = r.selector.trim().split(/[\s>]+/).pop() as string; for (const m of last.matchAll(/\.([\w-]+)/g)) classes.add(m[1]); }
  const hits = new Map<string, string[]>();
  for (const c of classes) for (const [cn, pre] of Object.entries(CONTEXTS)) {
    const o = resolve(rules, [...pre, 'div.' + c], ['position', 'left', 'right', 'width']) as Record<string, string | null>;
    if (/^(absolute|fixed)$/.test(set(o.position)) && set(o.left) && set(o.right) && set(o.left) !== 'auto' && set(o.right) !== 'auto' && (!set(o.width) || set(o.width) === 'auto')) hits.set(c, [...(hits.get(c) ?? []), cn]);
  }
  return hits;
}

test('an absolute or fixed element with left and right both set and width auto stretches across: only the listed bars may', () => {
  const hits = stretchers();
  const extra = [...hits].filter(([c]) => !allow.includes(c)).map(([c, v]) => `${c} (${v.join(', ')})`);
  assert.deepEqual(extra, [], `a new full-width absolute element (the old Protein legend bar's class of bug): ${extra.join('; ')}`);
  const gone = allow.filter((c) => !hits.has(c));
  assert.deepEqual(gone, [], `no longer stretches, remove from stretch-allow.json: ${gone.join(', ')}`);
});

test('a choice group inside a teaching card sits in the card\'s flow (position static), on every layout', () => {
  for (const pre of [['html'], ['html', 'div.pz.stack'], ['html[data-noglass]'], ['html.thumb-ui', 'div.app.thumb']]) {
    const o = resolve(rules, [...pre, 'div.pz-text', 'div.pz-ab'], ['position']) as Record<string, string | null>;
    assert.ok(!set(o.position) || set(o.position) === 'static', `${pre.join(' ')}: ${o.position} from ${o['position:rule']}`);
  }
});

test('a `background` shorthand sets the colour too, so a clearing `background-color` must outweigh it (20 Dec: a talk\'s dock slab over the card)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cascade-'));
  writeFileSync(join(dir, 'a.css'), '@layer components {\n:root:root .dock:not(.gl) { background: var(--surface); }\n.app .dock { background-color: transparent; }\n.x { background: url(a.png) no-repeat; }\n}\n');
  const r = loadRules(pathToFileURL(dir + '/'));
  const bg = (chain: string[]) => (resolve(r, chain, ['background-color']) as Record<string, string | null>)['background-color'];
  assert.equal(bg(['html', 'div.app', 'div.dock']), 'var(--surface)', 'the heavier shorthand wins the colour');
  assert.equal(bg(['html', 'div.x']), 'transparent', 'a shorthand with no colour sets the initial one');
});
