// The Tests card's Esophagus | Stomach switch never plays a fade twice (Mohammad, 4 Dec 2026: "changing from scope esophagus to stomach after the switch is done the whole test card flickers").
// Cause: the new view's body had its plain fade (`.endo-body { animation: crossfade }`, opacity 0 -> 1) taken off by the switch's own mark (`.endo-views[data-swap] .endo-body { animation: none }`).
// When the old view left (FLY_MS + 40 = 680 ms) the mark went, the fade came back on, and a CSS animation whose name changes from none to a name starts again: the whole pane (screen, figures,
// buttons) went to opacity 0 and back over 240 ms. The fix: each view of the blur (old and new) carries its own mark (data-blur) from the frame it lands until it leaves.
// This test runs the stylesheet's cascade for every part of the live view, in every phase of a switch, for both sites, and fails if any part's animation changes while the part stays on screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync('src/ui/tests/endo/endo.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const pane = readFileSync('src/ui/tests/endo/EndoPane.tsx', 'utf8');
const gastric = readFileSync('src/ui/tests/endo/GastricView.tsx', 'utf8');

/** flat rules (inside the @layer; @keyframes and @container skipped): selector list, declarations, order */
function rules(src: string): { sel: string; body: string }[] {
  const out: { sel: string; body: string }[] = [];
  let depth = 0, start = 0, sel = '';
  for (let i = 0; i < src.length; i++) {
    if (src[i] === '{') { if (depth === 0) { sel = src.slice(start, i).trim(); start = i + 1; } depth++; }
    else if (src[i] === '}') {
      depth--;
      if (depth === 0) { const body = src.slice(start, i).trim(); if (sel.startsWith('@layer')) out.push(...rules(body)); else if (!sel.startsWith('@')) out.push({ sel, body }); start = i + 1; }
    }
  }
  return out;
}
interface El { cls: string[]; attrs: Record<string, string>; parent: El | null }
const el = (parent: El | null, cls: string[], attrs: Record<string, string> = {}): El => ({ cls, attrs, parent });
/** split at top-level commas / spaces */
function split(s: string, ch: string): string[] {
  const out: string[] = []; let d = 0, cur = '';
  for (const c of s) { if (c === '(' || c === '[') d++; if (c === ')' || c === ']') d--; if (c === ch && d === 0) { if (cur.trim()) out.push(cur.trim()); cur = ''; } else cur += c; }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
/** one compound (.a.b[x][y="v"]:is(...)): does it match, and its specificity in classes/attributes/pseudo-classes (the only kind used here) */
function compound(c: string, e: El): { ok: boolean; spec: number } {
  let spec = 0, ok = true, i = 0;
  while (i < c.length) {
    if (c[i] === '.') { const m = /^\.([\w-]+)/.exec(c.slice(i))!; ok &&= e.cls.includes(m[1]); spec++; i += m[0].length; }
    else if (c[i] === '[') { const m = /^\[([\w-]+)(?:="([^"]*)")?\]/.exec(c.slice(i))!; ok &&= m[1] in e.attrs && (m[2] === undefined || e.attrs[m[1]] === m[2]); spec++; i += m[0].length; }
    else if (c.startsWith(':is(', i)) {
      let d = 0, j = i + 3; for (; j < c.length; j++) { if (c[j] === '(') d++; if (c[j] === ')' && --d === 0) break; }
      const alts = split(c.slice(i + 4, j), ',').map((a) => compound(a, e));
      ok &&= alts.some((a) => a.ok); spec += Math.max(...alts.map((a) => a.spec)); i = j + 1;
    } else if (c[i] === '>' || c[i] === '*') { i++; }
    else throw new Error(`selector part not modelled: ${c.slice(i)}`);
  }
  return { ok, spec };
}
function matches(sel: string, e: El): number | null {
  const parts = split(sel, ' ').filter((p) => p !== '>');
  const last = compound(parts[parts.length - 1], e);
  if (!last.ok) return null;
  let spec = last.spec, at: El | null = e.parent;
  for (let k = parts.length - 2; k >= 0; k--) {
    while (at && !compound(parts[k], at).ok) at = at.parent;
    if (!at) return null;
    spec += compound(parts[k], at).spec; at = at.parent;
  }
  return spec;
}
const R = rules(css);
/** the cascaded `animation` of an element (and the custom property --words it inherits) */
function animation(e: El): string {
  const val = (prop: string, x: El | null): string | null => {
    if (!x) return null;
    let best: { spec: number; order: number; v: string } | null = null;
    R.forEach((r, order) => {
      const d = new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`).exec(r.body);
      if (!d) return;
      for (const s of split(r.sel, ',')) {
        const spec = matches(s, x);
        if (spec !== null && (!best || spec > best.spec || (spec === best.spec && order >= best.order))) best = { spec, order, v: d[1].trim() };
      }
    });
    return (best as { v: string } | null)?.v ?? null;
  };
  const words = (x: El | null): string | null => (x ? (val('--words', x) ?? words(x.parent)) : null);
  const a = val('animation', e) ?? 'none';
  return a.replace('var(--words, crossfade)', words(e) ?? 'crossfade');
}

/** the live view's parts in one phase of a switch */
function liveParts(phase: 'swap' | 'after', site: 'eso' | 'gas'): Record<string, El> {
  const views = el(el(null, ['endo'], { 'data-site': site }), ['endo-views'], phase === 'swap' ? { 'data-swap': '' } : {});
  if (phase === 'swap') el(views, ['endo-body', 'endo-ghost'], { 'data-blur': '' });   // (the old view, beside it)
  const body = el(views, ['endo-body'], { 'data-blur': '', ...(site === 'gas' ? { 'data-site': 'gas' } : {}) });
  const screen = el(body, ['endo-screen']);
  return { body, screen, top: el(screen, ['endo-top']), disc: el(screen, ['endo-disc'], { 'data-figure': '' }), pos: el(screen, ['endo-pos']), figs: el(body, ['endo-figs']), act: el(body, ['endo-act']) };
}

test('no part of the new view starts an animation again when the old view leaves (both sites)', () => {
  for (const site of ['eso', 'gas'] as const) {
    const during = liveParts('swap', site), after = liveParts('after', site);
    for (const k of Object.keys(during)) assert.equal(animation(after[k]), animation(during[k]), `${site} ${k}: its animation changes when the old view leaves, so it plays again`);
    assert.equal(animation(during.body), 'none', `${site}: the new view's body (screen panel, figures, buttons) never fades during the switch`);
    for (const k of ['top', 'pos', 'figs', 'act']) assert.ok(animation(during[k]).startsWith('crossfade '), `${site} ${k}: the words still swap by the word fade`);
  }
});

test('the old view still fades its words out and keeps its body on (the approved blur in place, docs/approved/scope-switch.md)', () => {
  const views = el(el(null, ['endo']), ['endo-views'], { 'data-swap': '' });
  const ghost = el(views, ['endo-body', 'endo-ghost'], { 'data-blur': '' });
  assert.equal(animation(ghost), 'none');
  assert.ok(animation(el(el(ghost, ['endo-screen']), ['endo-top'])).startsWith('crossfade-out '));
  assert.ok(animation(el(ghost, ['endo-figs'])).startsWith('crossfade-out '));
});

test('Reduce Motion keeps the plain fade: no view wears the blur mark, the old body fades out and the new one in, once, and its words do not fade a second time', () => {
  const views = el(el(null, ['endo']), ['endo-views']);
  const ghost = el(views, ['endo-body', 'endo-ghost']), live = el(views, ['endo-body']);
  assert.ok(animation(ghost).startsWith('crossfade-out ') && animation(live).startsWith('crossfade '));
  assert.equal(animation(el(live, ['endo-figs'])), 'none');
  assert.equal(animation(el(ghost, ['endo-figs'])), 'none');
});

test('a view that comes in by the switch carries its mark from the frame it lands until it leaves; the mark is never the switch\'s', () => {
  assert.ok(pane.includes('setOut(was.current); was.current = site; setFlown(still() ? null : site);'), 'the mark is set in the same layout pass as the swap, before the first paint');
  assert.ok(!/setFlown\(null\)/.test(pane.replace('setFlown(still() ? null : site)', '')), 'nothing clears the mark while the view is on screen (only the next switch moves it)');
  assert.ok(pane.includes("<ScopeView key=\"scope\" square={sq} opt={opt} slide={false} blur={flown === 'eso'} />"));
  assert.ok(pane.includes("<GastricView key=\"gas\" square={sq} blur={flown === 'gas'} />"));
  assert.ok(pane.includes('<ScopeView key="scope-out" ghost square={sq} opt={opt} slide={false} blur={flown !== null} />'));
  assert.ok(pane.includes('<GastricView key="gas-out" ghost square={sq} blur={flown !== null} />'));
  assert.ok(pane.includes("data-blur={blur || undefined}") && gastric.includes('data-blur={blur || undefined}'));
  // the only rules that silence the body's fade name the view's own mark or the old view, never the live view through the switch's data-swap
  for (const r of R) if (/animation:\s*none/.test(r.body)) for (const s of split(r.sel, ',')) assert.ok(!/\[data-swap\]\s+\.endo-body$/.test(s), `${s}: a mark taken off when the old view leaves plays the fade again`);
});

test('with the old rule (the switch\'s mark on the live body) the model sees the replay: the test can fail', () => {
  const old = { sel: '.endo-views[data-swap] .endo-body', body: 'animation: none;' };
  R.splice(0, R.length, ...rules(css.replace('.endo-body[data-blur] { animation: none; }', '')), old);
  const during = liveParts('swap', 'eso'), after = liveParts('after', 'eso');
  assert.equal(animation(during.body), 'none');
  assert.ok(animation(after.body).startsWith('crossfade '), 'the old rule gave the body its fade back when the switch ended');
  R.splice(0, R.length, ...rules(css));
});
