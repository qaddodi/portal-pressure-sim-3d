// One close and 44 px controls (verified review of 3 Dec, 06 F1 and F2, 09 M14 and L4; docs/approved/tap-size.md). Read from the source and the stylesheets, no browser.
// The root cause was that the X had no size of its own (it took 28 to 40 px from wherever it was put, 44 only by an invisible ring) and that small controls in cards and menus reached
// the tap floor only by rings. The rule now: every close is CloseX, the icon Button, at --hit (36 with a mouse, 44 on touch); a place sets where it sits, never its size; no ring on these.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const read = (p: string) => readFileSync(p, 'utf8');
const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '');
const walk = (d: string, ext: RegExp): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p, ext) : ext.test(f) ? [p] : []; });
const CSS = walk('src/ui', /\.css$/).map((f) => ({ f, rules: [...strip(read(f)).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1]!.trim().replace(/\s+/g, ' '), body: m[2]! })) }));

test('the one close is the icon Button, and every X in the app is drawn by it', () => {
  const parts = read('src/ui/surface/parts.tsx');
  assert.match(parts, /export function CloseX[^]*?<Button kind="icon" icon="close" className=\{`sf-x/);
  // (the action card's X was its own button; the scope lens has no close at all since 4 Dec, tests/scope-lens-no-close.test.ts)
  assert.match(read('src/ui/action/ActionCard.tsx'), /<CloseX className="ac-x"/);
  // (every back is chev-left since the icon fixes, docs/approved/icons.md 6-7)
  assert.match(read('src/ui/action/DetailsFace.tsx'), /<Button kind="icon" icon="chev-left" className="ac-back"/);
  for (const f of walk('src/ui', /\.tsx$/).filter((p) => !p.includes('/debug/'))) assert.doesNotMatch(read(f), /<button[^>]*>\s*[×✕]\s*<\/button>/, `${f} draws a text ×`);
});

test('a close\'s place sets where it sits, never its size; the closes, the card, menu and sheet controls have no invisible ring', () => {
  const X = /\.(card-close|sf-x|um-x|pal-x|ac-x|ac-back)(?![\w-])(?![^,]*\s)/;
  const sized: string[] = [], ringed: string[] = [];
  // (the two sheet heads keep their 44 px X on every device, as before; the phone's search keeps its 44 px X)
  const KEEP = /^\.menu(\.as-sheet|-page) \.sheet-head :is\(\.ib, \.sf-x\)$|^html\.thumb-ui \.pal-x$/;
  const RING = /^(\.cmp-table-btn|\.ac-card \.ac-seg\.ac-seg button|\.sr-panel \.sr-seg button|\.pz-stent-btn|\.pz-zbtn|\.um-link|\.ac-x|\.ac-btn|\.info-i)::(before|after)$/;
  for (const { f, rules } of CSS) for (const { sel, body } of rules) {
    for (const s of sel.split(/,(?![^(]*\))/).map((x) => x.trim())) {
      if (X.test(s) && !KEEP.test(s) && /(^|;)\s*(width|height)\s*:/.test(body)) sized.push(`${f}: ${s}`);
      if (RING.test(s) && /content:\s*''/.test(body) && /position:\s*absolute/.test(body)) ringed.push(`${f}: ${s}`);
    }
  }
  assert.deepEqual(sized, [], 'a close sized by its place (its size is --hit, the Button\'s)');
  assert.deepEqual(ringed, [], 'an invisible ring never counts');
  const thumb = strip(read('src/ui/styles/app-10-thumb-dock.css'));
  for (const c of ['.card-close', '.pal-x', '.um-x', '.um-link', '.sheet-head .ib']) assert.ok(!thumb.includes(`, ${c},`) && !thumb.includes(`, ${c})`), `the phone's ring list still holds ${c}`);
});

test('the controls in cards, menus and sheets stand at --hit, the tap token, on every device', () => {
  const need: [string, RegExp][] = [
    ['src/ui/styles/app-09-tests.css', /\.pz-zbtn \{[^}]*width: calc\(var\(--hit\) \/ var\(--pz-z, 1\)\); height: calc\(var\(--hit\) \/ var\(--pz-z, 1\)\)/],
    ['src/ui/deck-ui.css', /\.pz-zbtn \{[^}]*width: calc\(var\(--hit\) \/ var\(--pz-z, 1\)\); height: calc\(var\(--hit\) \/ var\(--pz-z, 1\)\)/],
    ['src/ui/styles/app-07-floating.css', /\.um-link \{[^}]*height: var\(--hit\)/], ['src/ui/styles/app-07-floating.css', /\.um-gl \.um-link \{[^}]*height: var\(--hit\)/],
    ['src/ui/action/action.css', /\.ac-btn \{[^}]*min-height: var\(--hit\)/], ['src/ui/action/action.css', /\.ac-seg\.ac-seg button \{[^}]*min-height: var\(--hit\)[^}]*line-height: var\(--hit\)/],
    ['src/ui/action/stent/stent-editor.css', /\.sr-seg button \{[^}]*min-height: var\(--hit\)/], ['src/ui/charts/stent/stent.css', /\.pz-stent-btn \{[^}]*min-height: var\(--hit\)/],
    ['src/ui/compare/compare.css', /\.cmp-table-btn \{[^}]*height: var\(--hit\)/],
    ['src/ui/styles/app-02-controls.css', /@media \(pointer: fine\) \{\s*\.info-i \{ width: var\(--hit\); height: var\(--hit\)/],
  ];
  for (const [f, re] of need) assert.match(strip(read(f)), re, f);
  // (--hit is the one number: 36 with a mouse, 44 on touch)
  assert.match(read('src/ui/styles/tokens.css'), /--hit: 36px;[^]*@media \(pointer: coarse\) \{ :root \{ --hit: 44px; \} \}/);
});

test('a hover that is not inside a hover query never sticks on a finger: the close, Back, the name\'s chevron, the Doppler\'s vessel', () => {
  for (const f of ['src/ui/action/action.css', 'src/ui/tests/doppler/doppler-card.css']) {
    const css = strip(read(f));
    // (a :hover rule at the top level of the sheet's layer, outside any @media (hover: hover))
    const top = css.replace(/@media \(hover: hover\) \{[^{}]*(\{[^{}]*\}[^{}]*)*\}/g, '');
    assert.doesNotMatch(top, /:hover/, `${f} has a hover outside a hover query`);
  }
});

test('Why\'s formula is in Inter with even figures, not the system monospace (two families: type.md)', () => {
  assert.match(strip(read('src/ui/why/why.css')), /\.why-formula \{[^}]*font: 400 var\(--t-cap\) \/ 1\.6 var\(--ui\); font-variant-numeric: tabular-nums/);
  assert.doesNotMatch(strip(read('src/ui/why/why.css')), /monospace/);
});

test('Compare\'s two state cards carry no filled letter square: A and B are plain words beside the kicker (3 Dec review 09 M2)', () => {
  const css = read('src/ui/compare/compare.css').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!/\.cmp-card[^,{]*\.ck i\b/.test(m[1]!)) continue;
    assert.doesNotMatch(m[2]!, /background|box-shadow|border-radius/, `${m[1]!.trim()} paints a badge`);
  }
  assert.match(css, /\.cmp-card \{[^}]*border-radius: var\(--r-inner\)/, 'a state card inside the Compare panel wears the inner corner');
});

test('a bar\'s keys wear the buttons\' one corner, --r-control 6 px, and the phone pill\'s icons are 20 px (his picks of 4 Dec, K-18 and K-20)', () => {
  const corner: [string, RegExp][] = [
    ['src/ui/styles/app-07-floating.css', /\.tb-act \{[^}]*border-radius: var\(--r-control\)/], ['src/ui/styles/app-07-floating.css', /\.menu-btn \{[^}]*border-radius: var\(--r-control\)/],
    ['src/ui/styles/app-01-chrome.css', /\.lens-btn \{[^}]*border-radius: var\(--r-control\)/], ['src/ui/styles/app-01-chrome.css', /\.transport \.play \{[^}]*border-radius: var\(--r-control\)/],
    ['src/ui/styles/app-03-layouts.css', /\.timeline \.play \{[^}]*border-radius: var\(--r-control\)/], ['src/ui/styles/app-03-layouts.css', /\.tl-pin \{[^}]*border-radius: var\(--r-control\)/],
    ['src/ui/styles/app-03-layouts.css', /\.pal-btn \{[^}]*border-radius: var\(--r-control\)/], ['src/ui/base-overrides.css', /\.pz-prail-go \{[^}]*border-radius: var\(--r-control\)/],
    ['src/ui/case/case.css', /\.cb-ib \{[^}]*border-radius: var\(--r-control\)/],
    ['src/ui/styles/app-08-cards.css', /\.tl-split \.ib\.play \{ height: 100%; border-radius: var\(--r-control\)/],
  ];
  for (const [f, re] of corner) assert.match(strip(read(f)), re, f);
  // (no bar key keeps the pill's concentric 12 to 13 px; the view switch, a choice, does)
  const cards = strip(read('src/ui/styles/app-08-cards.css'));
  assert.doesNotMatch(cards, /float-pill > \.(?:ib|tb-act|menu-btn|pal-btn)[^{]*\{ border-radius: (?:max|calc)\(/);
  assert.match(read('src/scene/labels/key-dock.ts'), /phoneCell\(vp\) < 36 \? 14 : 20\)/);
});

// The bar's controls share one height and one chosen look, and every focus ring sits at one offset (19 Dec 2026 review R3 and its mocks, his pick "all recommended").
const lastCompound = (s: string) => s.trim().split(/\s+|>|~|\+/).filter(Boolean).pop() ?? '';
const BAR = /^(\.ib|\.tb-act|\.pal-btn|\.tl-pin|\.lens-btn|\.chip-btn|\.cb-ib)(?![\w-])/;
const BAR_PX_ALLOWED = /data-layout="phone[^]*\.tb-act|\.top-right|\.dk-bar|\.pz-bar|\.stage-rotate|\.tl-split|\.zoom-pill|\.chip-btn\.icon-only|\.dock-pane|\.pzb-/;

test('a bar button takes --hit for its height and width, never a number of pixels of its own place', () => {
  const bad: string[] = [];
  for (const { f, rules } of CSS) for (const { sel, body } of rules) {
    if (!sel.split(',').some((s) => BAR.test(lastCompound(s))) || BAR_PX_ALLOWED.test(sel)) continue;
    if (/(^|;)\s*(width|height|min-width|min-height)\s*:\s*[1-9]\d*px/.test(body)) bad.push(`${f}: ${sel}`);
  }
  assert.deepEqual(bad, [], 'a bar button is --hit high (36 with a mouse, 44 on touch): one rule, not a size per place');
});

test('an icon toggle that is on has one raised look, written once in surface/button.css, never an accent box', () => {
  const where: string[] = [];
  for (const { f, rules } of CSS) for (const { sel, body } of rules) {
    if (/(\.ib|\.tb-act|\.ui-b-icon)\[aria-(pressed|expanded)="true"\]\s*(,|$)/.test(sel) && /background:/.test(body) && !f.endsWith('surface/button.css')) where.push(`${f}: ${sel}`);
  }
  assert.deepEqual(where.filter((w) => !/forced-colors|Highlight/.test(w)).filter((w) => !w.includes('app-11-deck-visuals')), []);
  const on = CSS.find((c) => c.f.endsWith('surface/button.css'))!.rules.find((r) => r.sel.includes('.ui-b-icon[aria-pressed="true"]'))!;
  assert.ok(/background: var\(--surface-2\)/.test(on.body) && /box-shadow: var\(--shadow-raised\)/.test(on.body) && !/accent/.test(on.body));
});

test('a focus ring sits 2 px outside its control, or 2 px inside where there is no room: the offsets are 2px and -2px, with the listed exceptions', () => {
  const EXCEPT = /\.pz-lens-hit|\.look-tile|\.lb\.node\.atlas/;
  const off: string[] = [];
  for (const { f, rules } of CSS) for (const { sel, body } of rules) {
    for (const m of body.matchAll(/outline-offset:\s*([^;]+)/g)) if (!/^-?2px$/.test(m[1]!.trim()) && !EXCEPT.test(sel)) off.push(`${f}: ${sel} ${m[1]}`);
  }
  assert.deepEqual(off, []);
});
