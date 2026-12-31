// The figure's right-click menu (owner, 1 Dec; docs/approved/context-menu.md): which rows a pointed-at thing carries, in every view, for every vessel; that the rows are the card's own verbs;
// that Copy and Save figure left Layers; that a finger's hold-and-lift asks for the menu and a hold-and-move still turns the figure; that the menu never changes pan or zoom.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EDGES } from '../src/engine/hales/portal/topology.js';
import { cardFor, normalizeSel } from '../src/ui/action/cards.ts';
import { CM_WORDS, LIVER_VESSELS, ROW_CHARS, flatRows, groupsFor, menuLabel, placeFloat, type CmInput, type CmKind } from '../src/ui/shell/context-menu/model.ts';
import { showRows } from '../src/ui/shell/show-rows.ts';
import { createGestures, HOLD_MS, type GestureEnv, type GestureHost } from '../src/scene/gesture/controller.ts';
import { cardKeys, focusCardVerb } from '../src/ui/action/card-keys.ts';
import { openContextMenu, closeContextMenu, useContextMenu } from '../src/ui/shell/context-menu/store.ts';

const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const VIEWS = ['anatomic', 'circuit', 'lobule', 'sinusoid'] as const;
const ids = (g: ReturnType<typeof groupsFor>) => flatRows(g).map((r) => r.id);

/** What the menu is given for an organ: its card's verbs, words, links, as the menu reads them (switches off). */
function organInput(id: string, view: string): CmInput {
  return { kind: 'organ', view, ...readCard(cardFor({ type: 'organ', id })), organ: id };
}

/** What the menu is given for a vessel, read from the card catalogue the way the menu reads it. */
function inputFor(edgeId: string, view: string, touch = false): CmInput {
  const sel = normalizeSel({ type: 'edge', id: edgeId }), card = sel ? cardFor(sel) : null;
  const kind: CmKind = !card ? 'empty' : card.sel.type === 'edge' ? 'edge' : card.sel.type === 'lobule' ? 'lobule' : 'organ';
  return { kind, view, ...readCard(card), edge: card?.edge, organ: card?.sel.type === 'organ' ? card.sel.id : undefined, touch };
}
/** A card's verbs, words and links, as the menu reads them (ContextMenu.tsx `shows`; every verb shown, switches off). */
function readCard(card: ReturnType<typeof cardFor>): Pick<CmInput, 'verbs' | 'labels' | 'links'> {
  const verbs = new Set<string>(), labels: Record<string, string> = {}, links: string[] = [];
  for (const v of card?.verbs ?? []) { if (v.type === 'link') links.push(v.label ?? ''); else if (v.id) { verbs.add(v.id); labels[v.id] ??= menuLabel(v.label ?? '', v.short); } }
  return { verbs, labels, links };
}

test('every vessel, in every view: Open card is the first row and the rows in between are the card\'s own verbs', () => {
  let vessels = 0;
  for (const e of EDGES as { id: string }[]) {
    const card = cardFor(normalizeSel({ type: 'edge', id: e.id }));
    if (!card) continue;
    vessels++;
    for (const view of VIEWS) {
      const g = groupsFor(inputFor(e.id, view)), rows = ids(g);
      assert.equal(rows[0], 'open', `${e.id}/${view}: Open card first`);
      assert.ok(!rows.includes('copy' as never) && !rows.includes('save' as never), 'no Copy or Save figure');
      const has = (id: string): boolean => card.verbs.some((v) => v.id === id);
      for (const id of ['narrow', 'clot', 'cirrhosis', 'doppler', 'ir', 'endoscope', 'band', 'shunt', 'occlude']) assert.equal(rows.includes(id as never), has(id), `${e.id}/${view}: ${id} only where the card has it`);
      assert.equal(new Set(rows).size, rows.length, 'no row twice');
    }
  }
  assert.ok(vessels > 40, `read ${vessels} vessels`);
});

test('the portal vein (owner, 1 Dec "all yes"): Open card, Measure (Doppler), Disease (Narrow, Clot), Treat (Add shunt); no chevrons on rows that open the card', () => {
  const g = groupsFor(inputFor('PV_TRUNK', 'anatomic'));
  assert.deepEqual(g.map((x) => x.title), [null, 'Measure', 'Disease', 'Treat']);
  assert.deepEqual(g.map((x) => x.rows.map((r) => r.label)), [['Open card'], ['Doppler'], ['Narrow', 'Clot'], ['Add shunt from here']]);
  assert.equal(g[0]!.rows[0]!.hint, 'click');
  assert.ok(g.every((x) => x.rows.every((r) => !r.chev)), 'a chevron promises a menu of its own: only Layers has one');
  const all = JSON.stringify(g);
  assert.ok(!/Name on the figure|Focus on this vessel|Put back|None|25%|50%/.test(all), 'nothing he did not ask for, and no preset steps');
});

test('a finger sees no "click" hint; a TIPS shows Test in IR and no Narrow or Clot; a liver vessel goes down to the lobule, a gut vessel does not', () => {
  assert.equal(groupsFor(inputFor('PV_TRUNK', 'anatomic', true))[0]!.rows[0]!.hint, undefined);
  const tips = ids(groupsFor(inputFor('TIPS', 'anatomic')));
  assert.ok(tips.includes('ir') && !tips.includes('narrow') && !tips.includes('clot'), tips.join());
  for (const id of LIVER_VESSELS) assert.ok(ids(groupsFor(inputFor(id, 'anatomic'))).includes('lobule') || normalizeSel({ type: 'edge', id })?.type === 'organ' || !cardFor(normalizeSel({ type: 'edge', id })), id);
  assert.ok(ids(groupsFor(inputFor('RHV_IVC', 'circuit'))).includes('lobule'));
  assert.ok(!ids(groupsFor(inputFor('SV_CONF', 'anatomic'))).includes('lobule'));
});

test('an organ, a lobule part and empty space: their own rows; empty space leads to Layers', () => {
  const liver = groupsFor(organInput('liver', 'anatomic'));
  assert.deepEqual(ids(liver), ['open', 'hvpg', 'fibroscan', 'cirrhosis', 'lobule', 'link:0']);   // (the link is the way to a living-donor graft: shown only while one is in, by the card's own showIf)
  assert.deepEqual(liver.map((g) => g.title), [null, 'Measure', 'Disease', 'Go']);
  assert.deepEqual(ids(groupsFor(organInput('spleen', 'anatomic'))), ['open', 'spleen-stiff', 'clot', 'link:0']);
  assert.equal(flatRows(groupsFor(organInput('spleen', 'anatomic'))).at(-1)!.label, 'Go to splenic vein');
  assert.deepEqual(ids(groupsFor(organInput('varices', 'anatomic'))), ['open', 'endoscope', 'band', 'balloon-gas', 'balloon', 'link:0']);
  assert.deepEqual(ids(groupsFor(organInput('gastric', 'anatomic'))), ['open', 'endoscope', 'balloon-gas', 'occlude', 'link:0']);
  assert.deepEqual(ids(groupsFor(organInput('heart', 'anatomic'))), ['open']);
  const part = groupsFor({ kind: 'lobule', view: 'lobule', verbs: new Set() });
  assert.deepEqual(ids(part), ['open', 'sinusoid', 'up']);
  assert.equal(flatRows(part).at(-1)!.label, 'Back to the anatomy');
  // (the sinusoid has no Show menu, so no Show row: show-rows.ts)
  const want: Record<string, string[]> = { anatomic: ['reset', 'show'], circuit: ['reset', 'show'], lobule: ['reset', 'show', 'up'], sinusoid: ['up'] };
  for (const view of VIEWS) {
    const empty = groupsFor({ kind: 'empty', view, verbs: new Set(), show: showRows(view, 800) });
    assert.deepEqual(ids(empty), want[view], view);
  }
  assert.equal(flatRows(groupsFor({ kind: 'empty', view: 'lobule', verbs: new Set(), show: showRows('lobule', 400) }))[1]!.label, 'Zones, Lymph, Bile, Units, Stain');   // (no stain pill under 500 px high: Stain stays in Show)
  assert.equal(flatRows(groupsFor({ kind: 'empty', view: 'lobule', verbs: new Set(), show: showRows('lobule', 800) }))[1]!.label, 'Zones, Lymph, Bile, Units', 'the pill carries the stain');
  assert.equal(flatRows(groupsFor({ kind: 'empty', view: 'anatomic', verbs: new Set() }))[1]!.label, 'Collateral routes');
});

test('every view, every thing: Open card first, Measure before Disease before Treat before Go, a chevron only on Layers, no row twice; HVPG on the hepatic veins and the liver only', () => {
  const ORDER = [null, 'Measure', 'Disease', 'Treat', 'Go'];
  const inputs: CmInput[] = [];
  for (const view of VIEWS) {
    for (const e of EDGES as { id: string }[]) if (cardFor(normalizeSel({ type: 'edge', id: e.id }))) inputs.push(inputFor(e.id, view));
    for (const o of ['liver', 'spleen', 'heart', 'varices', 'gastric']) inputs.push(organInput(o, view));
  }
  for (const i of inputs) {
    const g = groupsFor(i), t = g.map((x) => x.title);
    assert.deepEqual(t, ORDER.filter((x) => t.includes(x)), `${i.edge ?? i.organ}/${i.view}: ${t.join()}`);
    const rows = ids(g);
    assert.equal(new Set(rows).size, rows.length);
    assert.ok(flatRows(g).every((r) => !r.chev));
    for (const r of flatRows(g)) assert.ok(r.label.length <= ROW_CHARS, `${r.label}: longer than the menu holds`);
    assert.equal(rows.includes('hvpg'), (i.kind === 'edge' && ['RHV_IVC', 'MHV_IVC', 'LHV_IVC'].includes(i.edge ?? '')) || (i.kind === 'organ' && i.organ === 'liver'), `${i.edge ?? i.organ}`);
  }
  assert.ok(inputs.length > 150);
  // the sinusoid view: anywhere on it is the lobule's Sinusoid, with Back to the lobule; never an empty menu
  const stage = src('src/scene/Stage.tsx');
  assert.match(stage, /if \(cel\.view === 'sinusoid'\) \{\s+const sel: Sel = \{ type: 'lobule', part: 'sin' \};\s+openContextMenu/);
  const sin = cardFor({ type: 'lobule', part: 'sin' })!;
  const g = groupsFor({ kind: 'lobule', view: 'sinusoid', verbs: new Set(sin.verbs.flatMap((v) => (v.id ? [v.id] : []))) });
  assert.deepEqual(ids(g), ['open', 'cirrhosis', 'fibrosis', 'up']);
  assert.equal(flatRows(g).at(-1)!.label, 'Back to the lobule');
});

test('Copy figure and Save figure are in no menu: not Layers or Blood, not the figure\'s menu (owner, 1 Dec: "those figure options aren\'t necessary"; Settings > Capture screen covers them)', () => {
  for (const f of ['src/ui/shell/ShowMenu.tsx', 'src/ui/shell/context-menu/ContextMenu.tsx', 'src/ui/shell/context-menu/model.ts']) assert.ok(!/copyFigure|saveFigure|FIGURE_IMAGE|Copy figure|Save figure/.test(src(f)), f);
  assert.match(src('src/ui/shell/Sheets.tsx'), /<ContextMenu \/>/, 'the menu is mounted with the sheets, in every view');
  assert.match(src('src/ui/settings/SettingsSheet.tsx'), /CAPTURE\.row/, 'Capture screen stays in Settings');
});

test('a floating menu stands at the pointer and is moved back inside the room, never past an edge', () => {
  const room = { left: 8, top: 60, right: 992, bottom: 692 };
  assert.deepEqual(placeFloat(300, 200, 236, 400, room), { x: 302, y: 202, maxH: 0 });
  const edge = placeFloat(990, 690, 236, 400, room);
  assert.ok(edge.x + 236 <= room.right && edge.y + 400 <= room.bottom && edge.x >= room.left && edge.y >= room.top, JSON.stringify(edge));
  const tall = placeFloat(300, 200, 236, 900, room);
  assert.equal(tall.maxH, 632, 'taller than the room: cut to it'); assert.equal(tall.y, 60);
});

test('the menu is a ruled list in the app\'s tokens: no icons, pills, dots or underlines, rows 36 px (44 px as a sheet), small headings, a soft lift only', () => {
  const css = src('src/ui/shell/context-menu/context-menu.css');
  assert.ok(!/underline|border-radius:\s*(999|50%)|::before|::after/.test(css.replace(/\/\*[\s\S]*?\*\//g, '')), 'no underline, pill, dot');
  assert.match(css, /\.fcm-row \{[^}]*height: 36px/); assert.match(css, /\.fcm\[data-mode="sheet"\] \.fcm-row \{ height: 44px/);
  assert.match(css, /font: 600 17px\/1\.25 var\(--font-display\)/);
  assert.ok(!/(^|[^-])#[0-9a-fA-F]{3,6}\b/.test(css.replace(/\/\*[\s\S]*?\*\//g, '')), 'colours are tokens');
  assert.match(css, /animation: fcm-in var\(--d-small\)/); assert.match(css, /transition: opacity var\(--d-flip\)/);
  assert.match(src('src/ui/shell/context-menu/ContextMenu.tsx'), /<div ref=\{ref\} data-glass className=\{`fcm/, 'it wears the one glass (data-glass, glass.css)');
  const tsx = src('src/ui/shell/context-menu/ContextMenu.tsx');
  assert.ok(!/<Icon|<I /.test(tsx), 'words only');
  assert.ok(!/setHand|setOrbit|sceneApi\.(zoom|pan|camera)/.test(tsx), 'the menu never touches pan or zoom');
  assert.equal([...tsx.matchAll(/refitFigure\(\)/g)].length, 1, 'only its Reset the view row (owner, 1 Dec "all yes") brings the view home');
  assert.match(tsx, /if \(id === 'reset'\) \{ refitFigure\(\); return; \}/);
});

// ── the gesture: a finger that holds and lifts asks for the menu; a hold that moves still turns; a click still opens the card ──
type Fn = (e: never) => void;
class Target {
  l = new Map<string, Set<Fn>>();
  addEventListener(t: string, f: Fn) { (this.l.get(t) ?? this.l.set(t, new Set()).get(t)!).add(f); }
  removeEventListener(t: string, f: Fn) { this.l.get(t)?.delete(f); }
  emit(t: string, e: object) { for (const f of [...(this.l.get(t) ?? [])]) f({ preventDefault() {}, isTrusted: true, ctrlKey: false, metaKey: false, shiftKey: false, button: 0, ...e } as never); }
}
function rig(locked = false) {
  let t = 1000, id = 0, hand = { k: 1, x: 0, y: 0 }, orbit = 0;
  const timers = new Map<number, { at: number; fn: () => void }>(), asks = new Map<number, (n: number) => void>();
  const taps: [number, number][] = [], ctx: [number, number, boolean | undefined][] = [];
  const env: GestureEnv = { now: () => t, ask: (cb) => { asks.set(++id, cb); return id; }, cancel: (i) => { asks.delete(i); }, timer: (fn, ms) => { timers.set(++id, { at: t + ms, fn }); return id; }, clearTimer: (i) => { timers.delete(i); }, reduceMotion: () => false, viewport: () => ({ w: 800, h: 600 }), locked: () => locked };
  const host: GestureHost = {
    hand: () => hand, setHand: (v) => { hand = { ...v }; }, holdHand: () => {}, centre: () => ({ x: 400, y: 300 }), fitRect: () => ({ x0: 100, y0: 50, x1: 700, y1: 550 }),
    orbit: () => orbit, setOrbit: (r) => { const c = r !== orbit; orbit = r; return c; }, tap: (x, y) => { taps.push([x, y]); }, picked: () => null, setPicked: () => {},
    context: (x, y, touch) => { ctx.push([x, y, touch]); },
  };
  const el = new Target(), win = new Target();
  createGestures(el, host, env, win);
  const advance = (ms: number) => { t += ms; const q = [...asks]; asks.clear(); for (const [, cb] of q) cb(t); for (const [i, x] of [...timers]) if (x.at <= t) { timers.delete(i); x.fn(); } };
  const ptr = (type: string, x: number, y: number, pointerType = 'touch', button = 0, ctrlKey = false) => { const e = { type, pointerId: 1, pointerType, isPrimary: true, clientX: x, clientY: y, button, ctrlKey }; win.emit(type, e); el.emit(type, e); };
  return { el, win, ptr, advance, taps, ctx, get hand() { return hand; }, get orbit() { return orbit; } };
}

test('a finger held still and lifted without moving asks for the menu at that point, picks nothing, and leaves pan, zoom and turn exactly as they were', () => {
  const r = rig(), hand0 = { ...r.hand };
  r.ptr('pointerdown', 300, 200);
  r.advance(HOLD_MS + 20);
  r.ptr('pointerup', 300, 200);
  r.advance(1000);
  assert.deepEqual(r.ctx, [[300, 200, true]]);
  assert.deepEqual(r.taps, [], 'no pick');
  assert.deepEqual(r.hand, hand0); assert.equal(r.orbit, 0);
});

test('a finger that held and then moved pans the figure and asks for no menu; a quick tap still picks; a mouse click still picks', () => {
  const r = rig();
  r.ptr('pointerdown', 300, 200); r.advance(HOLD_MS + 20);
  r.ptr('pointermove', 330, 200); r.advance(16); r.ptr('pointermove', 360, 200); r.ptr('pointerup', 360, 200); r.advance(1000);
  assert.deepEqual(r.ctx, []); assert.equal(r.orbit, 0); assert.ok(r.hand.x > 0, 'the hold became a pan');
  const q = rig();
  q.ptr('pointerdown', 300, 200); q.advance(60); q.ptr('pointerup', 300, 200); q.advance(1000);
  assert.deepEqual(q.taps, [[300, 200]]); assert.deepEqual(q.ctx, []);
  const m = rig();
  m.ptr('pointerdown', 300, 200, 'mouse'); m.advance(HOLD_MS + 20); m.ptr('pointerup', 300, 200, 'mouse'); m.advance(1000);
  assert.deepEqual(m.taps, [[300, 200]], 'a slow mouse click is still a click'); assert.deepEqual(m.ctx, []);
});

test('a right click asks for the menu (the context-menu event); a touch\'s own context-menu event is ignored (the hold path owns it, so it never opens twice)', () => {
  const r = rig();
  r.el.emit('contextmenu', { clientX: 300, clientY: 200, pointerType: 'mouse' });
  r.el.emit('contextmenu', { clientX: 300, clientY: 200, pointerType: 'touch' });
  assert.deepEqual(r.ctx, [[300, 200, false]]);
  r.ptr('pointerdown', 300, 200, 'mouse', 2); r.el.emit('contextmenu', { clientX: 300, clientY: 200, pointerType: 'mouse' }); r.ptr('pointerup', 300, 200, 'mouse', 2); r.advance(1000);
  assert.deepEqual(r.taps, [], 'a right press never picks');
});

test('the scene opens the menu instead of the card, and a click or tap still opens the card', () => {
  const stage = src('src/scene/Stage.tsx');
  assert.match(stage, /context: \(x, y, touch\) => \{[\s\S]*?openContextMenu\(/);
  assert.ok(!/right click and long press open the card/.test(stage));
  assert.match(stage, /tap: \(x, y, touch\) => \{[\s\S]*?tapSelect\(/, 'a click still opens the card');
});

// ── the store and the card's slider focus ──
test('the store holds where it opened and what was pointed at; opening again is a new opening; closing clears it', () => {
  closeContextMenu();
  assert.equal(useContextMenu.getState().at, null);
  const n0 = useContextMenu.getState().n;
  openContextMenu(10, 20, false, { sel: { type: 'edge', id: 'PV_TRUNK' }, open: () => {} });
  openContextMenu(30, 40, true, { sel: null, open: () => {} });
  const s = useContextMenu.getState();
  assert.deepEqual(s.at, { x: 30, y: 40, touch: true }); assert.equal(s.n, n0 + 2);
  closeContextMenu();
  assert.equal(useContextMenu.getState().at, null);
});

test('Narrow and Clot open the card on that slider: the request waits for the card, goes to the card it names only, and is done once', () => {
  const got: string[] = [];
  focusCardVerb('e:PV_TRUNK', 'narrow');                       // asked before the card is up
  cardKeys.setFocuser((card, verb) => { if (card !== 'e:PV_TRUNK') return false; got.push(verb); return true; });
  assert.deepEqual(got, ['narrow'], 'the waiting request lands when the card is up');
  cardKeys.setFocuser(null);
  cardKeys.setFocuser((card, verb) => { got.push(`again ${card}${verb}`); return true; });
  assert.deepEqual(got, ['narrow'], 'and is not asked twice');
  cardKeys.setFocuser(null);
  focusCardVerb('e:SV_CONF', 'clot');
  cardKeys.setFocuser((card) => card === 'e:PV_TRUNK');          // another vessel's card is up: not it
  assert.deepEqual(got, ['narrow']);
  cardKeys.setFocuser(null);
  const card = src('src/ui/action/ActionCard.tsx');
  assert.match(card, /preventScroll: true/, 'the card takes the focus with no scroll');
});

test('the menu\'s rows are the card\'s verbs: Narrow and Clot ask for the card\'s slider, the rest run the card\'s own button', () => {
  const tsx = src('src/ui/shell/context-menu/ContextMenu.tsx');
  assert.match(tsx, /focusCardVerb\(c\.key, id\)/); assert.match(tsx, /v\.run\(appAct\)/);
  assert.match(tsx, /t\.open\(\);/, 'what was pointed at is selected as a click would select it first');
  const rows = groupsFor(inputFor('PV_TRUNK', 'anatomic')); const card = cardFor(normalizeSel({ type: 'edge', id: 'PV_TRUNK' }))!;
  for (const id of ['narrow', 'clot']) assert.ok(card.verbs.some((v) => v.type === 'slider' && v.id === id), `${id} is a slider of the card`);
  for (const id of ['shunt', 'doppler']) assert.ok(card.verbs.some((v) => v.type === 'button' && v.id === id), `${id} is a button of the card`);
  assert.ok(rows.length);
});

test('every way of right-clicking on a Mac or a PC opens the menu once, on the press, and picks nothing: right button, trackpad two-finger click, Control-click, with or without the contextmenu event', () => {
  // right button / two-finger click: a press with button 2, then the browser's contextmenu event (Windows sends it after the release)
  const a = rig();
  a.ptr('pointerdown', 300, 200, 'mouse', 2); a.el.emit('contextmenu', { clientX: 300, clientY: 200, pointerType: 'mouse' }); a.ptr('pointerup', 300, 200, 'mouse', 2); a.advance(1000);
  assert.deepEqual(a.ctx, [[300, 200, false]], 'once'); assert.deepEqual(a.taps, []);
  const w = rig();
  w.ptr('pointerdown', 300, 200, 'mouse', 2); w.ptr('pointerup', 300, 200, 'mouse', 2); w.el.emit('contextmenu', { clientX: 300, clientY: 200 }); w.advance(1000);
  assert.deepEqual(w.ctx, [[300, 200, false]], 'once, the event after the release');
  // no contextmenu event at all (a browser that never sends it): the press opens it
  const n = rig();
  n.ptr('pointerdown', 300, 200, 'mouse', 2); n.ptr('pointerup', 300, 200, 'mouse', 2); n.advance(1000);
  assert.deepEqual(n.ctx, [[300, 200, false]]);
  // Control-click: a left press with Control, then the contextmenu event, then the release; it never picks or opens the card
  const c = rig();
  c.ptr('pointerdown', 300, 200, 'mouse', 0, true); c.el.emit('contextmenu', { clientX: 300, clientY: 200 }); c.ptr('pointerup', 300, 200, 'mouse', 0, true); c.advance(1000);
  assert.deepEqual(c.ctx, [[300, 200, false]]); assert.deepEqual(c.taps, [], 'no pick');
  // a second right click somewhere else opens again; the figure never moved
  a.ptr('pointerdown', 500, 300, 'mouse', 2); a.ptr('pointerup', 500, 300, 'mouse', 2); a.advance(1000);
  assert.equal(a.ctx.length, 2); assert.deepEqual(a.hand, { k: 1, x: 0, y: 0 }); assert.equal(a.orbit, 0);
  // a plain left click still picks
  const l = rig(); l.ptr('pointerdown', 300, 200, 'mouse'); l.ptr('pointerup', 300, 200, 'mouse'); l.advance(1000);
  assert.deepEqual(l.taps, [[300, 200]]); assert.deepEqual(l.ctx, []);
});

test('in a talk the gestures still ask the host (which opens no menu there) and a right press or held finger picks nothing', () => {
  const m = rig(true);
  m.ptr('pointerdown', 300, 200, 'mouse', 2); m.ptr('pointerup', 300, 200, 'mouse', 2); m.advance(1000);
  assert.deepEqual(m.ctx, [[300, 200, false]]); assert.deepEqual(m.taps, []);
  const t = rig(true);
  t.ptr('pointerdown', 300, 200); t.advance(HOLD_MS + 20); t.ptr('pointerup', 300, 200); t.advance(1000);
  assert.deepEqual(t.ctx, [[300, 200, true]]);
  const q = rig(true);
  q.ptr('pointerdown', 300, 200); q.advance(60); q.ptr('pointerup', 300, 200); q.advance(1000);
  assert.deepEqual(q.ctx, []); assert.deepEqual(q.taps, [[300, 200]], 'a quick tap in a talk is still the explain tap');
  assert.deepEqual(ids(groupsFor({ kind: 'empty', view: 'anatomic', verbs: new Set(), talk: true })), [], 'a talk has no menu rows');
  assert.match(src('src/scene/Stage.tsx'), /if \(talkOn\(\)\) return;\s+\/\/ \(a talk's figure has no menu/);
});

test('the menu\'s class names are its own: no other stylesheet declares one (".cm" was the figure\'s chevron-mark label, hidden at 0 by 0, and swallowed the menu: found 1 Dec in a real page, height 0, text hidden)', async () => {
  const { readdirSync, statSync } = await import('node:fs');
  const walk = (d: string, out: string[] = []): string[] => { for (const n of readdirSync(d)) { const p = `${d}/${n}`; if (statSync(p).isDirectory()) walk(p, out); else if (p.endsWith('.css')) out.push(p); } return out; };
  const mine = 'src/ui/shell/context-menu/context-menu.css';
  const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '');
  const classes = new Set([...strip(readFileSync(mine, 'utf8')).matchAll(/\.([a-z][\w-]*)/g)].map((m) => m[1]!).filter((c) => /^fcm/.test(c)));
  assert.ok(classes.size >= 8);
  const tsx = readFileSync('src/ui/shell/context-menu/ContextMenu.tsx', 'utf8');
  for (const c of tsx.matchAll(/(?:className=\{?[`"'])([^`"'{$]*)/g)) for (const w of c[1]!.split(/\s+/).filter(Boolean)) assert.ok(/^fcm|^leaving$|^out$/.test(w), `${w} is not a prefixed class`);   // (its switch is the one Switch, Switch, surface/Row.tsx, 2 Dec 2026)
  for (const f of walk('src').filter((p) => p !== mine && p !== 'src/ui/glass.css')) {
    const css = strip(readFileSync(f, 'utf8'));
    for (const c of [...classes, 'cm']) if (new RegExp(`\\.${c}(?![\\w-])`).test(css) && c !== 'cm') assert.fail(`${f} declares .${c}`);
  }
  // and the old name is not in use by the menu
  assert.ok(!/className="cm|className=\{`cm/.test(tsx));
});

test('on the thumb dock the sheet rests above the dock and its view switch, as every menu sheet does, and is held to the room under the top bar (it stood at the screen\'s foot, under the switcher)', () => {
  const css = src('src/ui/shell/context-menu/context-menu.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const rule = /html\.thumb-ui \.fcm\[data-mode="sheet"\] \{([^}]*)\}/.exec(css)?.[1] ?? '';
  assert.match(rule, /--thumb-bot: max\(var\(--thumb-occ, 0px\), calc\(var\(--safe-b\) \+ 6px\)\)/);
  assert.match(rule, /bottom: var\(--thumb-bot\)/);
  assert.match(rule, /max-height: calc\(100dvh - var\(--thumb-bot\) - max\(72px, var\(--thumb-top, 0px\) \+ 8px\)\)/);
  const dock = src('src/ui/styles/app-10-thumb-dock.css');
  assert.ok(dock.includes('--thumb-bot: max(var(--thumb-occ, 0px), calc(var(--safe-b) + 6px)); bottom: var(--thumb-bot); max-height: calc(100dvh - var(--thumb-bot) - max(72px, var(--thumb-top, 0px) + 8px))'), 'the same numbers as the menu sheets');
  // the rows scroll inside it when the room is short (a menu, not a card)
  assert.match(css, /\.fcm-list \{[^}]*overflow-y: auto/);
  // and the glass is never its own scroller: a scrolling glass draws no blur (owner, 1 Dec: "right click menu should be glass/blur too"); it stands as the Search menu does
  const menu = /\.fcm \{([^}]*)\}/.exec(css)?.[1] ?? '';
  assert.match(menu, /overflow: hidden/); assert.ok(!/overflow-y: (auto|scroll)/.test(menu), 'the glass itself does not scroll');
  assert.match(src('src/ui/surface/Menu.tsx'), /className=\{cn\} data-glass /, 'it wears the one glass, as every menu does (data-glass on the shell\'s box and on the context menu\'s)');
});

test('a phone has no menu: the long press opens the card as before; Mac and iPad keep the menu', () => {
  const stage = src('src/scene/Stage.tsx');
  const ctx = stage.slice(stage.indexOf('context: (x, y, touch) => {'));
  const phone = ctx.indexOf('phoneDevice(useUi.getState().device)'), menu = ctx.indexOf('openContextMenu(');
  assert.ok(phone > 0 && phone < menu, 'the phone branch comes before any menu');
  assert.match(ctx.slice(phone, menu), /tapSelect\(hit, \{[^}]*\}, false\)/, 'it opens the card');
  const dev = src('src/shared/layout/device.ts');   // (moved from src/ui/layout on 13 Dec; the old address re-exports)
  assert.match(dev, /isPhone = \(c: DeviceClass\) => c === 'phone-portrait' \|\| c === 'phone-landscape'/, 'a tablet is not a phone');
});
