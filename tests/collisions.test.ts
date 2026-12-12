// The collision check of the audit and the captures (src/ui/debug/audit/collide.ts). The foot check alone passed Pregnancy 5 (4 px past its foot) with its treatment buttons hidden under the
// footer, and NCPH 11 with its teaching words under the navigation: the 12 Dec review of ff00674d asked for rectangle collisions against the toolbar, the footer, other cards, the safe areas and clipping ancestors,
// any hidden control a blocker. The judge is pinned with plain boxes; the page's reader runs on a small stand-in page (no browser: a DOM of boxes), the way tests/capture-card-boxes.test.ts does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { judgeCollisions, hitText, isBlocker, readCollide, safeEdges, DEPTH_PX, MAX_HITS, type CollideRead, type Part, type Obstacle } from '../src/ui/debug/audit/collide.ts';
import { cardChecks, collisionChecks } from '../src/ui/debug/stress/report.ts';
import { slideShots } from '../src/ui/debug/audit/capture-unified.ts';
import type { Box } from '../src/ui/debug/audit/judge.ts';

const part = (o: Partial<Part> & { box: Box }): Part => ({ what: 'Start', at: 'button.pz-go', role: 'control', card: 'treat', clip: null, view: null, top: null, ...o });
const read = (parts: Part[], obstacles: Obstacle[] = [], o: Partial<CollideRead> = {}): CollideRead => ({ vw: 402, vh: 760, safe: [0, 0, 0, 0], parts, obstacles, ...o });
const footer: Obstacle = { id: 'footer credit', kind: 'footer', box: [0, 732, 402, 760] };
const toolbar: Obstacle = { id: 'presenter bar', kind: 'bar', box: [0, 0, 402, 56] };

test('Pregnancy 5: a button 4 px under the footer is a blocker, though the card is only 4 px past its foot', () => {
  const hits = judgeCollisions(read([part({ box: [20, 700, 120, 736] })], [footer]));
  assert.equal(hits.length, 1);
  assert.deepEqual([hits[0]!.kind, hits[0]!.role, hits[0]!.by], ['covered', 'control', 'the footer credit']);
  assert.equal(hits[0]!.px, 4);
  assert.equal(isBlocker(hits[0]!), true);
  assert.match(hitText(hits[0]!), /^BLOCKER: control "Start" is under the footer credit by 4 px/);
});

test('NCPH 11: teaching words under the navigation and under the footer', () => {
  const lines = [part({ what: 'Portal vein', role: 'text', at: 'p.pz-t', box: [20, 40, 200, 64] }), part({ what: 'Last line', role: 'text', at: 'p.pz-t', box: [20, 722, 200, 746] })];
  const hits = judgeCollisions(read(lines, [toolbar, footer]));
  assert.deepEqual(hits.map((h) => h.by), ['the presenter bar', 'the footer credit']);
  assert.equal(hits.some(isBlocker), false, 'words are not a control: the other check');
});

test('under the depth and the share it is rounding, a shadow or a corner: no hit', () => {
  assert.equal(judgeCollisions(read([part({ box: [20, 700, 120, 733.5] })], [footer])).length, 0, `under ${DEPTH_PX} px deep`);
  assert.equal(judgeCollisions(read([part({ what: 'long', role: 'text', box: [20, 700, 400, 733] })], [{ ...footer, box: [0, 731, 40, 760] }])).length, 0, 'a corner of a long line');
  assert.equal(judgeCollisions(read([part({ box: [20, 100, 120, 140] })], [footer, toolbar])).length, 0, 'clear of every bar');
});

test('a citation cut by its container, and a control cut by its container, name what cuts them', () => {
  const hits = judgeCollisions(read([
    part({ what: 'Fig. 3, Smith 2019', role: 'cite', at: 'p.pz-cite', box: [20, 300, 300, 322], clip: [0, 0, 402, 316] }),
    part({ what: 'Next', box: [20, 300, 120, 340], clip: [0, 0, 402, 330] }),
  ]));
  assert.deepEqual(hits.map((h) => [h.kind, h.role, h.px]), [['clipped', 'cite', 6], ['clipped', 'control', 10]]);
  assert.match(hitText(hits[0]!), /^citation "Fig\. 3, Smith 2019" is cut off by its container by 6 px/);
});

test('another card stands over it: a part is held against every card but its own', () => {
  const other: Obstacle = { id: 'data', kind: 'card', card: 'data', box: [0, 400, 402, 700] };
  const mine: Obstacle = { id: 'treat', kind: 'card', card: 'treat', box: [0, 300, 402, 700] };
  const hits = judgeCollisions(read([part({ box: [20, 380, 120, 420] })], [mine, other]));
  assert.deepEqual(hits.map((h) => h.by), ['card data']);
  assert.equal(judgeCollisions(read([part({ box: [20, 500, 120, 540], card: 'data' })], [other])).length, 0, 'a card is no obstacle to itself');
});

test('the safe edges and the screen edge: a button in the home bar band or past the edge; a part parked wholly off screen is not cut', () => {
  const safe: [number, number, number, number] = [47, 0, 34, 0];
  assert.equal(judgeCollisions(read([part({ box: [20, 700, 120, 740] })], [], { safe })).map((h) => h.by).join(), 'the safe area');
  assert.equal(judgeCollisions(read([part({ box: [380, 300, 420, 340] })])).map((h) => h.by).join(), 'the screen edge');
  assert.equal(judgeCollisions(read([part({ box: [500, 300, 540, 340] })])).length, 0, 'wholly off screen');
  assert.equal(judgeCollisions(read([part({ box: [20, 300, 120, 340] })], [], { safe })).length, 0, 'inside the safe box');
});

test('what scrolled out of sight is not under anything; what is in view is judged', () => {
  const view: Box = [0, 100, 402, 400];
  assert.equal(judgeCollisions(read([part({ box: [20, 700, 120, 740], view })], [footer])).length, 0, 'below the fold of its scroller');
  assert.equal(judgeCollisions(read([part({ box: [20, 700, 120, 740], view: [0, 100, 402, 760] })], [footer])).length, 1);
});

test('the page\'s own answer for a control (something on top of it) is a hit when the boxes named nothing, and not counted twice when they did', () => {
  const alone = judgeCollisions(read([part({ box: [20, 300, 120, 340], top: 'div.toast "Saved"' })]));
  assert.deepEqual(alone.map((h) => h.by), ['div.toast "Saved"']);
  const twice = judgeCollisions(read([part({ box: [20, 700, 120, 736], top: 'div.stage-credit' })], [footer]));
  assert.equal(twice.length, 1);
  assert.equal(judgeCollisions(read([part({ role: 'text', box: [20, 300, 120, 340], top: 'div.toast' })])).length, 0, 'asked only of controls');
});

test('the same words under the same bar on two lines are one hit with the deeper px; the list is capped', () => {
  const two = [part({ what: 'Teaching', role: 'text', box: [20, 40, 200, 64] }), part({ what: 'Teaching', role: 'text', box: [20, 30, 200, 54] })];
  const hits = judgeCollisions(read(two, [toolbar]));
  assert.equal(hits.length, 1);
  const many = Array.from({ length: MAX_HITS + 20 }, (_, i) => part({ what: `b${i}`, box: [20, 700, 120, 736] }));
  assert.equal(judgeCollisions(read(many, [footer])).length, MAX_HITS);
});

test('the checks: a hidden control is its own failing check, named a blocker; words fail the other; a record with no hits (an older build) adds none', () => {
  const hits = judgeCollisions(read([part({ box: [20, 700, 120, 736] }), part({ what: 'Words', role: 'text', box: [20, 40, 200, 64] })], [footer, toolbar]));
  const [controls, words] = collisionChecks(hits);
  assert.deepEqual([controls!.name, controls!.ok, words!.ok], ['no control is hidden (blocker)', false, false]);
  assert.match(controls!.detail!, /BLOCKER: control "Start" is under the footer credit/);
  assert.match(words!.detail!, /words "Words" is under the presenter bar/);
  const clean = collisionChecks([]);
  assert.deepEqual(clean.map((c) => c.ok), [true, true]);
  const card = { card: 'a', box: 100, content: 100, past: 0 };
  assert.equal(cardChecks([card]).length, 1, 'no hits recorded: the foot alone, no false pass');
  assert.equal(cardChecks([card], []).length, 3);
  const mixed = cardChecks([card], hits);
  assert.deepEqual(mixed.map((c) => c.ok), [true, false, false], 'a card whose foot fits can still hide a control');
});

test('the capture\'s zip: a slide whose state file carries a hidden control gets a finding that says BLOCKER and names what covers it', async () => {
  const enc = new TextEncoder();
  const hits = judgeCollisions(read([part({ box: [20, 700, 120, 736] })], [footer]));
  const files: Record<string, unknown> = {
    'mac/01-pregnancy/01-05-a.json': { deck: 'pregnancy', deckTitle: 'Pregnancy', stop: 5, title: 'Treat', cards: [{ card: 'x', box: 300, content: 304, past: 1 }], hits }, 'mac/01-pregnancy/01-05-a.jpg': 1,
    'mac/01-pregnancy/01-06-b.json': { deck: 'pregnancy', deckTitle: 'Pregnancy', stop: 6, title: 'Old', cards: [{ card: 'x', box: 300, content: 300, past: 0 }] }, 'mac/01-pregnancy/01-06-b.jpg': 1,
  };
  const names = Object.keys(files);
  const { shots } = await slideShots(names, async (n) => (typeof files[n] === 'object' ? enc.encode(JSON.stringify(files[n])) : null), () => 'Mac');
  assert.equal(shots.length, 2);
  const bad = shots[0]!.checks.filter((c) => !c.ok);
  assert.equal(bad.length, 1);
  assert.match(bad[0]!.detail!, /BLOCKER: control "Start" is under the footer credit by 4 px/);
  assert.equal(shots[1]!.checks.length, 1, 'an older state file is judged on its foot alone');
});

// ── the page's side, on a stand-in page ──
type Spec = { tag?: string; cls?: string; attrs?: Record<string, string>; box: Box; text?: string; style?: Record<string, string>; kids?: Spec[] };
const BASE = { display: 'block', visibility: 'visible', opacity: '1', overflowX: 'visible', overflowY: 'visible', contain: 'none', pointerEvents: 'auto', position: 'static', clip: 'auto', clipPath: 'none', overflow: 'visible', width: '100px', height: '20px' };

/** A page of boxes: just what readCollide asks of a document (selectors, parents, boxes, styles, text nodes and their rects, what stands on top at a point). */
function page(root: Spec[], vw = 402, vh = 760) {
  interface N { tagName: string; className: string; id: string; parentElement: N | null; spec: Spec; dataset: Record<string, string>; childNodes: unknown[]; order: number }
  const all: N[] = [], textsOf = new Map<N, { nodeType: 3; nodeValue: string; parentElement: N }[]>();
  const build = (s: Spec, parent: N | null): N => {
    const attrs = s.attrs ?? {};
    const el: N = { tagName: (s.tag ?? 'div').toUpperCase(), className: s.cls ?? '', id: attrs.id ?? '', parentElement: parent, spec: s, childNodes: [], order: all.length,
      dataset: Object.fromEntries(Object.entries(attrs).filter(([k]) => k.startsWith('data-')).map(([k, v]) => [k.slice(5), v])) };
    all.push(el);
    if (s.text) { const t = { nodeType: 3 as const, nodeValue: s.text, parentElement: el }; el.childNodes.push(t); textsOf.set(el, [t]); }
    for (const k of s.kids ?? []) build(k, el);
    return el;
  };
  root.forEach((r) => build(r, null));
  const classes = (n: N): string[] => n.className.split(/\s+/).filter(Boolean);
  const attrOf = (n: N, k: string): string | null => (k === 'class' ? n.className : k === 'id' ? n.id || null : (n.spec.attrs?.[k] ?? null));
  const one = (n: N, tok: string): boolean => {
    const m = /^([a-z0-9]*)((?:[.#][\w-]+)*)((?:\[[^\]]+\])*)(:not\(.*\))?$/i.exec(tok.trim());
    if (!m) return false;
    if (m[1] && m[1].toUpperCase() !== n.tagName) return false;
    for (const q of m[2]!.match(/[.#][\w-]+/g) ?? []) if (q[0] === '.' ? !classes(n).includes(q.slice(1)) : n.id !== q.slice(1)) return false;
    for (const a of m[3]!.match(/\[[^\]]+\]/g) ?? []) {
      const [, k, op, v] = /^\[([\w-]+)(?:(\*?=)"?([^"\]]*)"?)?\]$/.exec(a)!;
      const have = attrOf(n, k!);
      if (have === null) return false;
      if (op === '=' && have !== v) return false;
      if (op === '*=' && !have.includes(v!)) return false;
    }
    if (m[4] && /\[type="hidden"\]/.test(m[4]) && attrOf(n, 'type') === 'hidden') return false;
    return true;
  };
  const matches = (n: N, sel: string): boolean => sel.split(/,\s*/).some((alt) => {
    const parts = alt.trim().split(/\s+/);
    if (!one(n, parts[parts.length - 1]!)) return false;
    let at: N | null = n.parentElement;
    for (let i = parts.length - 2; i >= 0; i--) { while (at && !one(at, parts[i]!)) at = at.parentElement; if (!at) return false; at = at.parentElement; }
    return true;
  });
  const below = (n: N): N[] => all.filter((x) => { for (let p = x.parentElement; p; p = p.parentElement) if (p === n) return true; return false; });
  const rectOf = (n: N): { left: number; top: number; right: number; bottom: number; width: number; height: number } => { const [l, t, r, b] = n.spec.box; return { left: l, top: t, right: r, bottom: b, width: r - l, height: b - t }; };
  const wrap = (n: N): Record<string, unknown> => {
    const o = n as unknown as Record<string, unknown>;
    o.classList = classes(n);
    o.getAttribute = (k: string) => attrOf(n, k);
    o.hasAttribute = (k: string) => attrOf(n, k) !== null;
    o.closest = (sel: string) => { for (let p: N | null = n; p; p = p.parentElement) if (matches(p, sel)) return p; return null; };
    o.contains = (x: N) => { for (let p: N | null = x; p; p = p.parentElement) if (p === n) return true; return false; };
    o.querySelectorAll = (sel: string) => below(n).filter((x) => matches(x, sel));
    o.getBoundingClientRect = () => rectOf(n);
    o.textContent = [n, ...below(n)].map((x) => x.spec.text ?? '').join(' ');
    return o;
  };
  all.forEach(wrap);
  const rootEl = { tagName: 'HTML', className: '', id: '', spec: { box: [0, 0, 0, 0] }, parentElement: null } as unknown as N;
  all.filter((n) => !n.parentElement).forEach((n) => { n.parentElement = rootEl; });
  const styleOf = (el: unknown): CSSStyleDeclaration => { const n = el as N; return { ...BASE, ...(n.spec?.style ?? {}), getPropertyValue: (k: string) => (n.spec?.style as Record<string, string> | undefined)?.[k] ?? '' } as unknown as CSSStyleDeclaration; };
  let rangeNode: unknown = null;
  const doc = {
    documentElement: rootEl,
    querySelectorAll: (sel: string) => all.filter((n) => matches(n, sel)),
    createRange: () => ({ selectNodeContents: (n: unknown) => { rangeNode = n; }, getClientRects: () => { const at = rangeNode as unknown as N | null; return at ? [rectOf(at.spec ? at : (at as unknown as { parentElement: N }).parentElement)] : []; } }),
    createTreeWalker: (root: N) => { const list = below(root).flatMap((n) => textsOf.get(n) ?? []); let i = 0; return { nextNode: () => list[i++] ?? null }; },
    elementsFromPoint: (x: number, y: number) => all.filter((n) => { const [l, t, r, b] = n.spec.box; return x >= l && x <= r && y >= t && y <= b && n.spec.style?.pointerEvents !== 'none'; }).sort((a, b) => b.order - a.order),
  } as unknown as Document;
  return { doc, win: { innerWidth: vw, innerHeight: vh } as unknown as Window, styleOf };
}

const card = (id: string, box: Box, kids: Spec[], style: Record<string, string> = {}): Spec => ({ cls: 'dk-card pz-panel', attrs: { 'data-card': id, 'data-phase': 'in' }, box, style: { overflowX: 'hidden', overflowY: 'hidden', ...style }, kids });

test('the reader on a Pregnancy 5 page: treatment buttons under the footer credit are found, with the words above them clear', () => {
  const p = page([
    { cls: 'stage-credit', attrs: { 'aria-hidden': 'true' }, box: [0, 732, 402, 760], text: '© credit' },
    card('treat', [8, 380, 394, 736], [
      { tag: 'p', cls: 'pz-t', box: [20, 390, 380, 414], text: 'Treatment options' },
      { tag: 'button', cls: 'pz-go', box: [20, 700, 120, 736], text: 'Start' },
      { tag: 'button', cls: 'pz-go', box: [140, 640, 240, 676], text: 'Stop' },
    ]),
  ]);
  const hits = judgeCollisions(readCollide(p.doc, p.win, p.styleOf));
  assert.deepEqual(hits.map((h) => [h.role, h.what, h.kind, h.by]), [['control', 'Start', 'covered', 'the footer credit']]);
});

test('the reader skips what nobody sees: faded parts, hidden tables, aria-hidden, a card still sliding in, controls scrolled away', () => {
  const p = page([
    { cls: 'dk-bar', box: [0, 0, 402, 56] },
    { cls: 'stage-credit', box: [0, 732, 402, 760] },
    card('a', [8, 40, 394, 740], [
      { tag: 'p', box: [20, 30, 200, 54], text: 'Faded out', style: { opacity: '0' } },
      { tag: 'p', box: [20, 30, 200, 54], text: 'Shut', style: { display: 'none' } },
      { tag: 'p', box: [20, 30, 200, 54], text: 'For a reader', attrs: { 'aria-hidden': 'true' } },
      { tag: 'p', box: [20, 30, 200, 54], text: 'Rolling', cls: 'dk-roll-sizer' },
      { cls: 'pane', box: [20, 100, 380, 300], style: { overflowY: 'auto' }, kids: [{ tag: 'button', box: [20, 730, 120, 770], text: 'Below the fold' }] },
      { tag: 'p', box: [20, 200, 200, 224], text: 'Clear words' },
    ]),
    { ...card('b', [8, 40, 394, 740], [{ tag: 'p', box: [20, 30, 200, 54], text: 'Landing' }]), attrs: { 'data-card': 'b', 'data-phase': 'wait' } },
  ]);
  const r = readCollide(p.doc, p.win, p.styleOf);
  assert.deepEqual(r.parts.map((x) => x.what), ['Below the fold', 'Clear words'], 'the control is read, and the judge finds it out of sight');
  assert.deepEqual(judgeCollisions(r), []);
});

test('the reader names the card\'s own credit line as a footer and a citation as a citation; words under the credit are found', () => {
  const p = page([
    card('words', [8, 100, 394, 700], [
      { tag: 'p', cls: 'pz-cite', box: [20, 640, 300, 662], text: 'Fig. 2 after Smith' },
      { tag: 'span', cls: 'pz-cred', attrs: { 'aria-hidden': 'true' }, box: [20, 650, 120, 674], text: '© M. A.' },
    ]),
  ]);
  const hits = judgeCollisions(readCollide(p.doc, p.win, p.styleOf));
  assert.deepEqual(hits.map((h) => [h.role, h.what, h.by]), [['cite', 'Fig. 2 after Smith', 'the card credit']]);
});

test('the reader holds a card\'s words against another card, and a control against what the page stacks on top of it', () => {
  const p = page([
    card('teach', [8, 100, 394, 400], [{ tag: 'button', box: [20, 360, 120, 396], text: 'Go' }, { tag: 'button', box: [20, 150, 120, 186], text: 'Pick' }, { tag: 'p', box: [20, 220, 300, 244], text: 'Words' }]),
    card('data', [8, 380, 394, 700], [{ tag: 'p', box: [20, 400, 300, 424], text: 'Numbers' }]),
    { cls: 'toast', box: [10, 140, 320, 200], text: 'Saved' },
  ]);
  const hits = judgeCollisions(readCollide(p.doc, p.win, p.styleOf));
  assert.deepEqual(hits.map((h) => `${h.role}:${h.what}:${h.by}`).sort(), ['control:Go:card data', 'control:Pick:div.toast']);
});

test('safeEdges reads --safe-t/r/b/l, and a missing or negative one is 0', () => {
  const p = page([{ box: [0, 0, 402, 760] }]);
  const st = (v: Record<string, string>) => (() => ({ getPropertyValue: (k: string) => v[k] ?? '' })) as unknown as (el: Element) => CSSStyleDeclaration;
  assert.deepEqual(safeEdges(p.doc, st({ '--safe-t': '47px', '--safe-b': '34px', '--safe-l': '-3px' })), [47, 0, 34, 0]);
});
