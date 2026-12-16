// From readings, the results (option A, "scenario first", 11 Dec 2026: src/ui/readings/results-view.js). Mounted in node on a small stand-in DOM with real
// rank() results from the shipped library: the textbook cases and Mohammad's patient of 11 Dec (RA 7, FHVP 9, WHVP 14, PV velocity 67, spleen 15.4, platelets 356).
// It pins: ties stand under one rule with the tie text; every range and tick sits inside its track; the table has one row per reading entered, with the miss
// signed as the model minus you; a reading the model cannot reach is grey; and a new round of the live fit changes numbers only, never the DOM's structure.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseCss } from './css-parse.ts';

// ── a stand-in DOM: elements, text nodes, attributes, data-*, classList, style.transform, and a selector reader for `tag`, `.class` and `[attr="v"]` ──
class Txt { nodeType = 3; parentNode: El | null = null; data: string; constructor(data: string) { this.data = data; } get textContent(): string { return this.data; } }
type Kid = El | Txt;
class El {
  nodeType = 1; parentNode: El | null = null; kids: Kid[] = []; attrs = new Map<string, string>(); on = new Map<string, ((e: unknown) => void)[]>();
  style: Record<string, string> & { setProperty(k: string, v: string): void } = Object.assign(Object.create(null), { setProperty(this: Record<string, string>, k: string, v: string) { this[k] = v; } });
  tagName: string;
  constructor(tagName: string) { this.tagName = tagName; }
  get className(): string { return this.attrs.get('class') ?? ''; }
  set className(v: string) { this.attrs.set('class', v); }
  get classList() {
    const list = () => this.className.split(/\s+/).filter(Boolean), set = (l: string[]) => { this.className = l.join(' '); };
    return {
      contains: (c: string) => list().includes(c),
      add: (c: string) => { if (!list().includes(c)) set([...list(), c]); },
      remove: (c: string) => set(list().filter((x) => x !== c)),
      toggle: (c: string, on?: boolean) => { const has = list().includes(c), want = on ?? !has; set(want ? [...list().filter((x) => x !== c), c] : list().filter((x) => x !== c)); return want; },
    };
  }
  get dataset(): Record<string, string> {
    const key = (k: string) => 'data-' + k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
    return new Proxy({}, { get: (_t, k: string) => this.attrs.get(key(k)), set: (_t, k: string, v: string) => { this.attrs.set(key(k), String(v)); return true; } });
  }
  setAttribute(k: string, v: string): void { this.attrs.set(k, String(v)); }
  getAttribute(k: string): string | null { return this.attrs.get(k) ?? null; }
  addEventListener(t: string, f: (e: unknown) => void): void { (this.on.get(t) ?? this.on.set(t, []).get(t)!).push(f); }
  click(): void { for (const f of this.on.get('click') ?? []) f({ target: this }); }
  append(...n: (Kid | string)[]): void { for (const x of n) { const k = typeof x === 'string' ? new Txt(x) : x; k.parentNode = this; this.kids.push(k); } }
  replaceChildren(...n: (Kid | string)[]): void { this.kids = []; this.append(...n); }
  get firstChild(): Kid | null { return this.kids[0] ?? null; }
  get firstElementChild(): El | null { return (this.kids.find((k) => k instanceof El) as El) ?? null; }
  get children(): El[] { return this.kids.filter((k): k is El => k instanceof El); }
  get textContent(): string { return this.kids.map((k) => k.textContent).join(''); }
  set textContent(v: string) { this.replaceChildren(...(v ? [v] : [])); }
  get isConnected(): boolean { return true; }
  all(): El[] { return this.children.flatMap((c) => [c, ...c.all()]); }
  matches(sel: string): boolean {
    const m = /^([a-z]+)?((?:\.[\w-]+)*)((?:\[[\w-]+="[^"]*"\])*)$/.exec(sel); if (!m) throw new Error(`selector ${sel}`);
    if (m[1] && this.tagName !== m[1]) return false;
    for (const c of (m[2] ?? '').split('.').filter(Boolean)) if (!this.classList.contains(c)) return false;
    for (const a of (m[3] ?? '').matchAll(/\[([\w-]+)="([^"]*)"\]/g)) if (this.attrs.get(a[1]!) !== a[2]) return false;
    return true;
  }
  /** descendants matching every part of a space-separated chain */
  qa(sel: string): El[] {
    const [first, ...rest] = sel.split(/\s+/);
    let hits = this.all().filter((e) => e.matches(first!));
    for (const part of rest) hits = [...new Set(hits.flatMap((e) => e.all().filter((x) => x.matches(part))))];
    return hits;
  }
  q(sel: string): El { const e = this.qa(sel)[0]; assert.ok(e, `no ${sel}`); return e; }
}
(globalThis as Record<string, unknown>).document = { createElement: (t: string) => new El(t), createElementNS: (_n: string, t: string) => new El(t), createTextNode: (t: string) => new Txt(t) };

const { rank, pointsOf, READINGS } = await import('../src/engine/hales/portal/inverse.js');
const { LIBRARY } = await import('../src/engine/hales/portal/inverse-library.js');
const { TRY_CASES } = await import('../src/engine/hales/portal/inverse-try-cases.js');
const { resultsModel, buildResults, shapeOf, rowKeys, readingName, missText, statusText, isAfter, beforeOf } = await import('../src/ui/readings/results-view.js');
const { factsSummary } = await import('../src/engine/hales/portal/inverse.js');

type Res = ReturnType<typeof rank>;
const RD: Record<string, { kind: string; soft?: boolean; grades?: readonly string[] }> = READINGS;
type Pt = { f: string; p: Record<string, number>; r: Record<string, number> };
const LIB: Pt[] = pointsOf(LIBRARY);
const HIS = { ra: 7, fhvp: 9, whvp: 14, pvVel: 67, spleen: 15.4, plt: 356 };
const CASES = (TRY_CASES as unknown as { id: string; readings: Record<string, number> }[]);
const ctx = { status: 'done', round: 8, rounds: 8, raw: {} };
const mount = (res: Res, c: Record<string, unknown> = ctx) => {
  const view = buildResults(resultsModel(res, c), { isOpen: () => true });
  return { view, el: view.el as unknown as El };
};
/** "translateX(12.50%) scaleX(0.2500)" as [x, scale], each a fraction of the track */
const form = (t: string): [number, number] => {
  const x = /translateX\((-?[\d.]+)%\)/.exec(t), s = /scaleX\(([\d.]+)\)/.exec(t);
  assert.ok(x, `a transform: ${t}`);
  return [Number(x[1]) / 100, s ? Number(s[1]) : 0];
};

test('the scenarios the readings cannot tell apart stand under one rule, with the tie text', () => {
  const c = CASES.find((x) => x.id === 'psvd')!, res = rank(c.readings, LIB);
  assert.ok(res.fit.ok && res.play.length >= 2 && res.tieNotes.length, 'the PSVD case ties presinusoidal block with portal vein thrombosis');
  const { el } = mount(res);
  const rules = el.qa('section.frr-tie');
  assert.equal(rules.length, 1, 'one rule');
  const rule = rules[0]!;
  assert.equal(rule.children[0]!.textContent, 'Your readings cannot tell these apart');
  assert.deepEqual(rule.qa('article.frr-card').map((a) => a.getAttribute('data-f')), res.play.map((f: { id: string }) => f.id), 'every tied scenario, best first, under it');
  assert.ok(rule.qa('p.fr-fine').some((p) => p.textContent === res.tieNotes[0].text), 'the tie text under the rule');
  assert.equal(el.q('p.frr-head').textContent, 'Two scenarios match about equally');
  for (const a of el.qa('article.frr-card')) if (!rule.qa('article.frr-card').includes(a)) assert.notEqual(a.getAttribute('data-s'), 'tie', 'no tied scenario outside the rule');
  const states = rule.qa('span.frr-st').map((s) => s.textContent);
  assert.ok(states[0]!.startsWith('Closest match · ') && states.slice(1).every((s) => s.startsWith('Matches about equally · ')));
});

test('Open as patient is secondary on every scenario card, and the results carry no primary', () => {
  const c = CASES.find((x) => x.id === 'cirrhosis-rhf')!, { el } = mount(rank(c.readings, LIB));
  const opens = el.qa('button').filter((b) => b.textContent === 'Open as patient');
  assert.equal(opens.length, el.qa('article.frr-card').length);
  for (const b of opens) assert.ok(b.classList.contains('ui-b-secondary'));
  assert.equal(el.qa('button.ui-b-primary').length, 0);
  assert.ok(el.qa('div.fr-foot button').some((b) => b.textContent === 'Change a reading'), 'Change a reading at the foot');
});

test('one scenario alone stands with no rule', () => {
  const c = CASES.find((x) => x.id === 'compensated')!, res = rank(c.readings, LIB);
  const { el } = mount(res);
  assert.equal(el.qa('section.frr-tie').length, 0);
  assert.equal(el.q('p.frr-head').textContent, 'One scenario is the closest match');
});

test('every fitted range and best-fit tick sits inside its track, on every textbook case and his patient', () => {
  let n = 0;
  for (const readings of [...CASES.map((c) => c.readings), HIS]) {
    const res = rank(readings, LIB), m = resultsModel(res, ctx), { el } = mount(res);
    for (const card of m.cards) for (const t of card.tracks) {
      assert.ok(t.lo >= 0 && t.lo <= t.hi && t.hi <= 1, `${card.id} ${t.k}: ${t.lo} to ${t.hi}`);
      assert.ok(t.best >= t.lo - 1e-9 && t.best <= t.hi + 1e-9, `${card.id} ${t.k}: best ${t.best} inside ${t.lo} to ${t.hi}`);
      n++;
    }
    for (const tr of el.qa('span.frr-tr')) {
      const [bx, bs] = form(tr.q('span.frr-band').style.transform!), [tx] = form(tr.q('span.frr-at').style.transform!);
      assert.ok(bx >= 0 && bx + bs <= 1 + 1e-6, `band ${bx} + ${bs} inside the track`);
      // (to the transform's printed precision, a hundredth of a percent)
      assert.ok(tx >= bx - 2e-4 && tx <= bx + bs + 2e-4 && tx >= 0 && tx <= 1, `tick ${tx} on its band ${bx} + ${bs}`);
      for (const cut of tr.qa('i.frr-cut')) { const [cx] = form(cut.style.transform!); assert.ok(cx > 0 && cx < 1); }
    }
  }
  assert.ok(n > 20, `${n} tracks checked`);
});

test('the model gives back one row per reading entered, the miss signed as the model minus you', () => {
  for (const readings of [HIS, CASES.find((c) => c.id === 'decompensated')!.readings]) {
    const res = rank(readings, LIB), { el } = mount(res), keys = Object.keys(res.readings);
    const cards = el.qa('article.frr-card');
    assert.ok(cards.length > 0);
    for (const card of cards) {
      const f = res.families.find((x: { id: string }) => x.id === card.getAttribute('data-f'))!;
      const rows = card.qa('div.frr-r').filter((r) => r.getAttribute('data-k'));
      assert.deepEqual(rows.map((r) => r.getAttribute('data-k')).sort(), [...keys].sort(), `${f.id}: one row per reading`);
      for (const row of rows) {
        const k = row.getAttribute('data-k')!, r = RD[k]!, you = res.readings[k], model = f.best.pred[k], miss = row.q('span.frr-miss').textContent;
        if (model == null) { assert.equal(miss, ''); continue; }
        const d = r.kind === 'grade' ? r.grades!.indexOf(row.q('span.frr-mod').textContent) - you : model - you;
        if (miss === '0') continue;
        assert.equal(miss[0], d > 0 ? '+' : '−', `${f.id} ${k}: model ${model} you ${you} reads ${miss}`);
        const [at] = form(row.q('span.frr-at').style.transform!);
        assert.equal(at > 0.5, f.best.per[k] > 0, `${f.id} ${k}: the bar's tick on the side of the miss`);
      }
    }
  }
  assert.equal(missText('whvp', 14, 15.06), '+1.1');
  assert.equal(missText('plt', 356, 160.4), '−196');
  assert.equal(missText('whvp', 14, 14.01), '0');
  assert.equal(missText('whvp', 14, null), '');
});

test('a reading the model cannot reach is grey, and the note says why', () => {
  const readings = { ...CASES.find((c) => c.id === 'compensated')!.readings, haPsv: 300 };
  const res = rank(readings, LIB), { el } = mount(res);
  assert.ok(READINGS.haPsv.soft);
  let grey = 0;
  for (const row of el.qa('div.frr-r').filter((r) => r.getAttribute('data-k') === 'haPsv')) {
    const f = res.families.find((x: { id: string }) => x.id === row.parentNode!.parentNode!.parentNode!.parentNode!.getAttribute('data-f'))!;
    assert.equal(row.getAttribute('data-soft'), Math.abs(f.best.per.haPsv) > 2 ? '1' : '0');
    if (row.getAttribute('data-soft') === '1') grey++;
  }
  assert.ok(grey > 0, 'an artery peak of 300 cm/s is out of the model\'s reach for these scenarios');
  for (const row of el.qa('div.frr-r').filter((r) => r.getAttribute('data-k') && r.getAttribute('data-k') !== 'haPsv')) assert.equal(row.getAttribute('data-soft'), '0', 'a hard reading is never grey');
  assert.ok(el.qa('p.fr-fine').some((p) => p.textContent.startsWith('Grey: the model cannot reach this reading')));
  // (and grey is what the stylesheet paints: every column of a soft row in the third ink)
  const rules = parseCss('from-readings-results.css', readFileSync('src/ui/styles/from-readings-results.css', 'utf8'));
  for (const col of ['.frr-rn b', '.frr-you', '.frr-mod', '.frr-miss']) {
    const r = rules.find((x) => x.sel.split(',').map((s) => s.trim()).includes(`.frr-r[data-soft="1"] ${col}`));
    assert.ok(r && r.decls.some((d) => d.prop === 'color' && d.value === 'var(--text-3)'), `${col} is grey in a soft row`);
  }
});

test('a new round of the fit changes numbers only: the same elements, in the same places', () => {
  const c = CASES.find((x) => x.id === 'psvd')!, res1 = rank(c.readings, LIB);
  // (a round: the worker adds patients near each leader's best fit; here each leader's best point, nudged, with its readings moved a little)
  const extra = res1.play.map((f: { id: string; best: { p: Record<string, number>; pred: Record<string, number> } }) => ({
    f: f.id, p: Object.fromEntries(Object.entries(f.best.p).map(([k, v]) => [k, v + 0.013])),
    r: Object.fromEntries(Object.entries(f.best.pred).map(([k, v]) => [k, typeof v === 'number' ? v * 0.985 : v])),
  }));
  const res2 = rank(c.readings, [...LIB, ...extra]);
  const m1 = resultsModel(res1, { ...ctx, status: 'refining', round: 2 }), m2 = resultsModel(res2, { ...ctx, status: 'refining', round: 3 });
  assert.equal(shapeOf(m1), shapeOf(m2), 'the same scenarios in the same order');
  const view = buildResults(m1, { isOpen: () => true }), el = view.el as unknown as El;
  const before = el.all(), texts = before.map((e) => e.textContent);
  assert.equal(view.update(m2), true);
  const after = el.all();
  assert.equal(after.length, before.length, 'no element added or taken away');
  after.forEach((e, i) => assert.equal(e, before[i], 'the same element in the same place'));
  assert.ok(after.some((e, i) => e.textContent !== texts[i]), 'and the numbers moved');
  assert.equal(el.q('p.frr-status').textContent, 'Fitting on the model, round 4 of 8. This list will update.');
  // (a round that changes the scenarios is not written in place: the flow builds the view again under the fade)
  const other = resultsModel(rank(CASES.find((x) => x.id === 'compensated')!.readings, LIB), ctx);
  assert.equal(view.update(other), false);
});

test('the status line: fitting round n of 8, then checked on the full model', () => {
  assert.equal(statusText('refining', 0, 8), 'Fitting on the model, round 1 of 8. This list will update.');
  assert.equal(statusText('refining', 8, 8), 'Fitting on the model, round 8 of 8. This list will update.');
  assert.equal(statusText('done', 8, 8), 'Checked on the full model: what opens is what was fitted.');
});

test('the header says the readings in one line and what is known for sure', () => {
  const res = rank({ ...HIS, tips: 'yes', tipsd: 10, alb: 3 }, LIB);
  const m = resultsModel(res, ctx);
  assert.equal(m.readings, 'WHVP 14.0 · FHVP 9.0 · RA 7.0 · Spleen 15.4 · Platelets 356 · PV velocity 67');
  assert.equal(m.known, factsSummary(res.facts).held.join(' · '), 'the engine\'s own words for what is held');
  assert.ok(m.known.includes('a TIPS in place, 10 mm · albumin 3.0 g/dL'), m.known);
});

test('paired TIPS readings: an after reading is a row of its own, "<reading> after TIPS", after the before readings', () => {
  assert.ok(isAfter('whvpAfter') && !isAfter('whvp'));
  assert.equal(beforeOf('raAfter'), 'ra');
  assert.equal(readingName('whvpAfter'), 'WHVP after TIPS');
  assert.equal(readingName('whvp'), 'WHVP');
  assert.deepEqual(rowKeys({ whvp: 14, ra: 7, raAfter: 6, whvpAfter: 9 }), ['whvp', 'ra', 'whvpAfter', 'raAfter']);
});

test('From readings makes no certainty claim: no "99%+", "Fits best" or "Ruled out" in its words, and "education only" stands where the numbers are typed', () => {
  const files = ['src/ui/readings/results-view.js', 'src/ui/readings/copied/from-readings.copied.js'];
  for (const f of files) {
    const code = readFileSync(f, 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\/\*|\*)/.test(l)).join('\n');
    for (const bad of ['99%+', 'Fits best', 'fits best', 'Ruled out', 'ruled out', 'Fits about equally', 'fit about equally']) assert.ok(!code.includes(bad), `${f} says "${bad}"`);
  }
  const typed = readFileSync(files[1]!, 'utf8');
  assert.equal(typed.split('For education only.').length - 1, 2, 'on the entry steps and the review');
});
