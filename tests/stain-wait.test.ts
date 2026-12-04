import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stainWaiting, setStainWaiting, useStainWait } from '../src/scene/lobule/stain-wait.ts';
import { STAIN_KINDS, stepStainState, type StainKind } from '../src/scene/lobule/trichrome.ts';

// The stain pill's wait ring (Mohammad, 4 Dec 2026: "a little loading thing on the stain pill selected one while it's loading, cuz it switches but nothing changes for a bit").
// The pill marks its choice at once; the figure waits for the tissue plate in that stain's colours. The chosen drop wears the wait ring for exactly that wait, on every device
// (one pill, one stylesheet), and nothing changes size.

const src = (f: string) => readFileSync(f, 'utf8');
const has = (text: string, part: string, msg?: string): void => assert.ok(text.includes(part), msg ?? `missing: ${part}`);
const rule = (text: string, head: string): string => { const i = text.indexOf(head); assert.ok(i >= 0, `no rule: ${head}`); return text.slice(i, text.indexOf('}', i)); };

test('it waits exactly while a stain is asked that nothing on screen shows yet, for every pair of stains', () => {
  const from: (StainKind | null)[] = [null, ...STAIN_KINDS];
  for (const strands of STAIN_KINDS) for (const goal of from) {
    // the worker is painting: the strands on screen still wear another stain and no plate crosses in
    assert.equal(stainWaiting(goal, strands, null, false), goal === null || goal === strands ? null : goal, `${strands} -> ${goal}`);
    // the plate bringing the goal is crossing in: the figure is changing, the wait is over
    assert.equal(stainWaiting(goal, strands, goal, false), null, `${strands} -> ${goal} crossing`);
    // the Lobule not drawn: nothing waits
    assert.equal(stainWaiting(goal, strands, null, true), null);
  }
  // Gross never waits: the stain eases out at once
  for (const s of STAIN_KINDS) assert.equal(stainWaiting(null, s, null, false), null);
});

test('the wait is the same wait the figure holds for: the stain amount does not move while the pill shows the ring', () => {
  // (stepStainState holds k until the strands wear the goal: the same `ready` the ring reads)
  for (const strands of STAIN_KINDS) for (const goal of STAIN_KINDS) {
    const ready = (k: StainKind): boolean => k === strands;
    const st = stepStainState(goal, 0, goal, 0.1, ready);
    const moving = st.k > 0;
    assert.equal(moving, stainWaiting(goal, strands, null, false) === null, `${strands} -> ${goal}`);
  }
});

test('the store is written only when the wait changes (never per frame)', () => {
  setStainWaiting(null);
  let writes = 0;
  const off = useStainWait.subscribe(() => { writes++; });
  setStainWaiting('reticulin'); setStainWaiting('reticulin'); setStainWaiting('reticulin');
  assert.equal(useStainWait.getState().waiting, 'reticulin');
  setStainWaiting(null); setStainWaiting(null);
  off();
  assert.equal(writes, 2);
});

test('the Lobule is the one writer, from stepStain, and clears it when it goes', () => {
  const lob = src('src/scene/micro3d/lobule3d.ts');
  has(lob, 'setStainWaiting(stainWaiting(goal, this.strandStain, crossing ? to : null, unseen));');
  has(lob, 'this.disposed = true;\n    setStainWaiting(null);');
  for (const f of ['src/ui/shell/TopBar.tsx', 'src/ui/shell/figure-switch.ts', 'src/ui/shell/ShowMenu.tsx']) assert.ok(!src(f).includes('setStainWaiting('), `${f} does not write it`);
});

test('only the chosen stain wears the ring, and only while the figure waits for that stain', () => {
  const pill = src('src/ui/shell/TopBar.tsx');
  has(pill, 'const waiting = useStainWait((s) => s.waiting);');
  has(pill, 'const wait = at === id && waiting === id;');
  has(pill, "aria-busy={wait || undefined} data-wait={wait ? '' : undefined}");
  // (the ring is always laid in the drop, so it can fade in and out: shown by opacity, never by mounting)
  has(pill, '<StainTile kind={id} wait />');
  has(pill, '{wait && <span className="ns-wait"><i /></span>}');
});

test('it eases in a beat late and out, never changes the pill\'s size, and never jumps', () => {
  const css = src('src/ui/shell/shell.css');
  has(rule(css, '.ns-drop { position: relative; }'), 'position: relative');
  const ring = rule(css, '.ns-wait {');
  has(ring, 'position: absolute'); has(ring, 'opacity: 0'); has(ring, 'pointer-events: none'); has(ring, 'transition: opacity var(--d-small)');
  // (out of the flow, inside the button's padding: the smallest padding left of the drop is 3 px, the ring's reach)
  has(ring, 'inset: -3px');
  // (the drop's left padding at each width: 6, 4 and 3 px; under 320 the drops, and the ring with them, are not shown)
  for (const pad of ['padding: 0 12px 0 6px;', 'padding: 0 6px 0 4px;', 'padding: 0 6px 0 3px;']) has(css, pad);
  const spin = rule(css, '.ns-wait i {');
  has(spin, 'animation: pz-spin 1.1s linear infinite'); has(spin, 'animation-play-state: paused');
  has(rule(css, '#stainSeg button[data-wait] .ns-wait {'), 'opacity: 1'); has(rule(css, '#stainSeg button[data-wait] .ns-wait {'), 'transition-delay: .15s');
  has(rule(css, '#stainSeg button[data-wait] .ns-wait i {'), 'animation-play-state: running');
  // no glow: no shadow or filter on the ring
  for (const r of [ring, spin]) for (const bad of ['box-shadow', 'filter', 'drop-shadow']) assert.ok(!r.includes(bad), bad);
});
