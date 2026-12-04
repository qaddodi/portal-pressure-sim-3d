// The browser's page zoom never fires: the viewport says so, the body allows no double-tap zoom, and the document cancels Safari's pinch events, a two-finger touchmove and Ctrl + wheel.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import { installNoPageZoom, FIGURE, SELECTABLE } from '../src/ui/shell/no-page-zoom.ts';

test('the viewport allows scaling (WCAG 1.4.4), the body takes no double-tap zoom, the figure and its canvas take every touch themselves', () => {
  const html = readFileSync('index.html', 'utf8');
  const viewport = (/<meta name="viewport" content="([^"]*)"/.exec(html) ?? [])[1] ?? '';
  const parts = viewport.split(',').map((x) => x.trim().split('=')[0]);
  assert.ok(parts.includes('width') && parts.includes('initial-scale'), 'a viewport that fits the device');
  assert.ok(!parts.includes('maximum-scale') && !parts.includes('user-scalable'), `the viewport must not forbid zooming in: ${viewport}`);
  const css = readFileSync('src/ui/shell/global.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const rule = (sel: string) => [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((m) => m[1].trim() === sel).map((m) => m[2]).join(';');
  assert.ok(/touch-action:\s*manipulation/.test(rule('body') + rule('html, body') + css.slice(css.indexOf('body {'), css.indexOf('#root'))), 'the body takes no double-tap zoom');
  assert.ok(/touch-action:\s*none/.test(rule('.stage-root canvas')), 'the canvas itself takes no browser gesture (double-tap-and-slide zoom, hold-then-drag tilt, no magnifier)');
  assert.ok(readFileSync('src/scene/Stage.tsx', 'utf8').includes("touchAction: 'none'"), 'and so does its stage');
  assert.ok(readFileSync('src/main.tsx', 'utf8').includes('installNoPageZoom()'));
});

test('everywhere (the figure, a sheet, a slide card, the bars) the document cancels pinch gestures, two-finger moves, Ctrl + wheel and the browser\'s right-click menu', () => {
  const calls: Record<string, ((e: any) => void)[]> = {};
  const doc = { addEventListener: (t: string, f: (e: any) => void) => { (calls[t] ??= []).push(f); }, removeEventListener: (t: string, f: (e: any) => void) => { calls[t] = (calls[t] ?? []).filter((x) => x !== f); } } as unknown as Document;
  const off = installNoPageZoom(doc);
  const fire = (t: string, e: Record<string, unknown>) => { let stopped = false; for (const f of calls[t] ?? []) f({ cancelable: true, preventDefault: () => { stopped = true; }, ...e }); return stopped; };
  const el = (...on: string[]) => ({ closest: (sel: string) => (sel.split(',').map((x) => x.trim()).some((x) => on.includes(x)) ? {} : null) });
  const hosts = { figure: el(FIGURE), sheet: el('.treat-card'), slide: el('.pz-data'), bar: el() };
  for (const [name, target] of Object.entries(hosts)) {
    for (const t of ['gesturestart', 'gesturechange', 'gestureend']) assert.ok(fire(t, { target }), `${t} on ${name}`);
    assert.ok(fire('touchmove', { touches: [1, 2], target }), `two fingers on ${name}`);
    assert.ok(!fire('touchmove', { touches: [1], target }), `one finger on ${name} scrolls and drags`);
    assert.ok(fire('wheel', { ctrlKey: true, target }), `a trackpad pinch on ${name}`);
    assert.ok(!fire('wheel', { ctrlKey: false, target }), `a plain scroll on ${name}`);
    assert.ok(fire('contextmenu', { target }), `no browser right-click menu on ${name}`);
  }
  assert.ok(!fire('contextmenu', { target: { closest: (q: string) => (q === SELECTABLE ? {} : null) } }), 'a typing field keeps its own menu (paste)');
  const sel = (target: unknown) => fire('selectstart', { target });
  const only = (on: string) => ({ closest: (q: string) => (q === SELECTABLE && on === 'field' ? {} : null) });
  assert.ok(sel(only('plain')), 'a label on the figure, a bar or a card never starts a selection');
  assert.ok(!sel(only('field')), 'a field still may');
  off();
  assert.equal((calls.wheel ?? []).length, 0);
});

// Owner, 4 Dec 2026: "when I double tap I'm able to zoom in slides", then "No control of screen in slides".
// Root cause one (the page): touch-action is not inherited; a touch may do what every element from it up to its nearest scroll box allows (Pointer Events), so
// `manipulation` on the body ended at each scroll box (sheets, menus, a card's list) and a double tap inside one zoomed the page on iOS. Every element now carries it.
// Root cause two (the figure): a talk let pinch, the wheel, the trackpad and a double tap zoom the figure (camera audit F3); a talk now holds it as a held camera does.
const cssFiles = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
  const p = `${dir}/${d.name}`;
  return d.isDirectory() ? cssFiles(p) : /\.(css|tsx|ts|html)$/.test(d.name) ? [p] : [];
});

test('no double tap zooms the page from any element: every element takes manipulation at zero weight, and no stylesheet, inline style or first paint gives a touch back to the browser', () => {
  const css = readFileSync('src/ui/shell/global.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const all = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((m) => m[1].trim() === '*, *::before, *::after' && /touch-action:\s*manipulation/.test(m[2]));
  assert.equal(all.length, 1, 'one zero-weight rule gives every element touch-action: manipulation (so a scroll box never hands a double tap back to the browser)');
  const files = [...cssFiles('src'), 'index.html'];
  const auto: string[] = [];
  let named = 0;
  for (const f of files) {
    const s = readFileSync(f, 'utf8');
    for (const m of s.matchAll(/touch-?action["']?\s*:\s*["']?([a-z-]+(?:\s+[a-z-]+)*)/gi)) {
      named++;
      // `auto` is the one value that allows a double tap's zoom (and `inherit`/`unset`/`revert`/`initial` can bring it back)
      if (/^(auto|inherit|unset|revert|revert-layer|initial)\b/.test(m[1])) auto.push(`${f}: ${m[0]}`);
    }
  }
  assert.ok(named > 10, `the sweep read the touch-action rules (${named})`);
  assert.deepEqual(auto, [], 'no element gives the double tap back to the browser');
});

// (the figure's hold in a talk is checked by behaviour, on every gesture, in tests/camera-look-closer.test.ts and tests/gesture-share.test.ts)
