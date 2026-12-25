import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { ABOUT, PRIVACY, type Node } from '../src/ui/shell/about.ts';
import { draw } from '../src/ui/shell/draw.ts';
import { resetUrl } from '../src/ui/shell/reset.ts';
import { clearData, DATABASES, type ClearEnv } from '../src/ui/shell/clear-data.ts';
import { policy } from '../scripts/csp.mjs';

const texts = (n: Node | string): string[] => (typeof n === 'string' ? [n] : (n.k ?? []).flatMap(texts));
const all = (p: { body: Node }) => texts(p.body).join('\n');
const find = (n: Node | string, f: (n: Node) => boolean): Node[] => (typeof n === 'string' ? [] : [...(f(n) ? [n] : []), ...(n.k ?? []).flatMap((c) => find(c, f))]);

test('About the model is its own page: author, model, validation targets, status colours, references, licences', () => {
  assert.equal(ABOUT.title, 'About the model');
  const t = all(ABOUT);
  for (const w of ['Created by', 'The model', 'Validation targets', 'Status colors', 'Reference review', 'Clinical review', 'References', 'Licenses', 'Educational simulation']) assert.ok(t.includes(w), w);
  assert.ok(/Baveno VIII/.test(t) && !/Baveno VII[^I]/.test(t), 'Baveno VIII only');
  assert.equal(find(ABOUT.body, (n) => n.t === 'ol' && n.p?.class === 'refs').length, 2, 'the validation list and the references');
  assert.ok(find(ABOUT.body, (n) => n.p?.['data-sec'] === 'refs').length === 1, 'References has its anchor');
  assert.ok(find(ABOUT.body, (n) => n.t === 'table').length === 1, 'the status-colour table');
  assert.ok(find(ABOUT.body, (n) => n.t === 'a' && /pubmed/.test(String(n.p?.href))).length >= 3, 'PubMed links');
});
test('Privacy is its own page, saying what Copy feedback report puts on the clipboard, with the clear button left to the app', () => {
  assert.equal(PRIVACY.title, 'Privacy');
  assert.match(all(PRIVACY), /Copy feedback report \(in Settings\) puts a report on your clipboard[^]*Nothing is sent by the app/);
  assert.doesNotMatch(all(PRIVACY), /email|draft/i);
  assert.equal(find(PRIVACY.body, (n) => n.t === 'clear-row').length, 1);
  assert.ok(/no analytics, no trackers/.test(all(PRIVACY)));
});
test('drawn on its class names, with the feedback paragraph in it', () => {
  const html = renderToStaticMarkup(draw(PRIVACY.body, 0, (t) => (t === 'clear-row' ? 'CLEAR' : createElement('p', { className: 'sub' }, 'STORED'))) as never);
  assert.ok(html.includes('CLEAR') && html.includes('<p class="sub">STORED</p>'));
  assert.ok(html.includes('Copy feedback report (in Settings)'));
  const a = renderToStaticMarkup(draw(ABOUT.body) as never);
  assert.ok(a.includes('class="cut-table"') && a.includes('data-sec="refs"') && a.includes('class="disclaimer"'));
});
test('clearing the device reloads on the healthy patient with no talk', () => {
  assert.equal(resetUrl('https://x.test/preview/?script=a#b'), 'https://x.test/preview/?preset=healthy');
});

test('Privacy says whether anything is stored, from the storage itself (audit 10 Dec: it always said nothing was); the PubMed and notice links open beside the app', async () => {
  const { storedAnything } = await import('../src/ui/shell/stored.ts');
  const store = (keys: string[]) => ({ length: keys.length, key: (i: number) => keys[i] ?? null });
  assert.equal(storedAnything([store([]), store(['other.x'])]), false);
  assert.equal(storedAnything([store(['other.x', 'pps3d.figure.v1'])]), true);
  assert.equal(storedAnything([null, store(['pps3d.resume'])]), true);
  assert.equal(storedAnything([{ get length(): number { throw new Error('denied'); }, key: () => null }]), false);
  assert.equal(find(PRIVACY.body, (n) => n.t === 'stored-line').length, 1);
  assert.ok(!all(PRIVACY).includes('Nothing is stored on this device yet.'), 'the line is the app\'s, not typed in the page');
  const links = find(ABOUT.body, (n) => n.t === 'a' && /pubmed|third-party-notices/.test(String(n.p?.href)));
  assert.ok(links.length >= 5);
  for (const a of links) assert.ok(a.p?.target === '_blank' && /noopener/.test(String(a.p?.rel)), String(a.p?.href));
  assert.ok(/MIT License/.test(all(ABOUT)) && /three\.js/.test(all(ABOUT)) && /Zustand/.test(all(ABOUT)), 'the MIT libraries are named');
});

test('Privacy names every other site the page is allowed to reach, and the remote\'s second one', () => {
  const others = [...policy([]).matchAll(/(?:https|wss):\/\/([^\s;]+)/g)].map((m) => m[1]!);
  assert.ok(others.length >= 1);
  for (const host of [...others, 'stun.l.google.com']) assert.ok(all(PRIVACY).includes(host), host);
  assert.doesNotMatch(all(PRIVACY), /no requests to any other site/);
});

test('Clear my data takes every name the app saves under, also outside its prefix, and nothing of another site on the origin', async () => {
  const bag = (keys: string[]) => {
    const m = new Set(keys);
    return { m, get length() { return m.size; }, key: (i: number) => [...m][i] ?? null, removeItem: (k: string) => { m.delete(k); } };
  };
  const local = bag(['pps3d@app.settings.v1', 'pps3d@app.scripts', 'pps-remote-phone', 'pps-remote-timer', 'pps3d@app-preview.resume', 'other.site']);
  const session = bag(['pps3d.session', 'pps3d.errors', 'pps:chunk-gone-from', 'pps-remote', 'pps-remote-wanted', 'theirs']);
  const dbs: string[] = [], caches: string[] = [];
  const databases = { deleteDatabase: (n: string) => { dbs.push(n); const r = {} as IDBOpenDBRequest; queueMicrotask(() => r.onsuccess!.call(r, {} as Event)); return r; } };
  const env: ClearEnv = { prefix: 'pps3d@app.', scope: 'https://x.test/app/', local, session, databases, caches: { delete: async (n) => (caches.push(n), true) } };
  await clearData(env);
  assert.deepEqual([...local.m], ['pps3d@app-preview.resume', 'other.site']);
  assert.deepEqual([...session.m], ['theirs']);
  assert.deepEqual(dbs, [...DATABASES]);
  assert.deepEqual(caches, ['pps3d-notes@/app/']);
});
