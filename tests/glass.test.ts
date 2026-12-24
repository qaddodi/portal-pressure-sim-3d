import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { loadRules, resolve } from '../scripts/css-cascade.mjs';

const css = readFileSync('src/ui/glass.css', 'utf8');
const bare = css.replace(/\/\*[\s\S]*?\*\//g, '');

// Fable review 3 Dec, 7: glass belongs to the surface, not to a list in glass.css. A box that is frosted says `data-glass` itself; glass.css has one rule per state (blur, reduced
// transparency, blur off) that reads it. These are the boxes, by the class each wears and the file that draws it (the shells' own boxes, Panel, Menu and Dialog, are checked by their markup).
const SITES: readonly [cls: string, file: string][] = [
  ['tb-face', 'src/ui/shell/TopBar.tsx'], ['tb-face', 'src/ui/shell/topbar-motion.js'], ['top-right', 'src/ui/shell/TopBar.tsx'], ['zoom-pill', 'src/ui/shell/ZoomGroup.tsx'],
  ['vd-face', 'src/ui/shell/Dock.tsx'], ['vp-face', 'src/ui/shell/Dock.tsx'], ['vp-face', 'src/ui/shell/TopBar.tsx'],
  ['fcm', 'src/ui/shell/context-menu/ContextMenu.tsx'], ['um-pv', 'src/ui/menu/UMenu.tsx'], ['sh-toast', 'src/ui/shell/Toast.tsx'], ['sh-glnote', 'src/ui/shell/ErrorNote.tsx'], ['sh-glnote', 'src/scene/ContextNote.tsx'],
  ['sheet-plate', 'src/ui/treat/TreatCard.tsx'], ['ac-plate', 'src/ui/action/ActionCard.tsx'], ['t-card', 'src/ui/tests/TestsLayer.tsx'], ['cmp-banner', 'src/ui/compare/CompareUi.tsx'],
  ['dk-card', 'src/ui/cards/CardFrame.tsx'], ['dk-strip', 'src/ui/wallet/Strip.tsx'],
  ['case-bar', 'src/ui/case/CaseBar.tsx'], ['cs-card', 'src/ui/case/StopCard.tsx'], ['cs-pass', 'src/ui/case/StopCard.tsx'], ['cs-own', 'src/ui/case/CaseGuard.tsx'], ['thumb-bar', 'src/ui/shell/ThumbBar.tsx'],
  ['sh-waitcue', 'src/ui/shell/wait-cue.ts'], ['dop-vmenu', 'src/ui/tests/doppler/VesselMenu.tsx'], ['remote-join', 'src/ui/deck/remote/remote-join.tsx'],
];
/** the shells' own boxes */
const SHELLS: readonly [string, string, RegExp][] = [
  ['Panel', 'src/ui/surface/Panel.tsx', /<section ref=\{setRef\}[^>]*data-glass=\{plate \? undefined : true\}/],
  ['Menu', 'src/ui/surface/Menu.tsx', /<div ref=\{ref\} id=\{menuDomId\(id\)\} className=\{cn\} data-glass /],
  ['Dialog', 'src/ui/surface/Dialog.tsx', /<div ref=\{box\} data-glass className=\{`sf-dialog/],
];
/** what the old lists named that no source draws as a class (names that nothing renders in the 3D app): a source that draws one must give its box data-glass */
const DEAD = ['dk-jump', 'why-pop', 'pz-scales', 'pz-fk', 'tooltip', 'toast'];
const srcFiles = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? (p.includes('/debug') ? [] : srcFiles(p)) : /\.(tsx?|js)$/.test(f) && !f.endsWith('.generated.ts') ? [p] : []; });
/** the class tokens a source writes in a class attribute, assignment or classList call, with the file */
const drawnClasses = (): Map<string, Set<string>> => {
  const m = new Map<string, Set<string>>();
  for (const f of srcFiles('src')) for (const l of readFileSync(f, 'utf8').split('\n')) {
    if (!/className\s*[=:]|class=|classList\.(add|toggle)\(|\bcls\b|\bbase:/.test(l)) continue;
    for (const q of l.matchAll(/(['"`])((?:(?!\1).)*)\1/g)) for (const t of q[2]!.split(/[\s${}?:]+/)) if (t) (m.get(t) ?? m.set(t, new Set()).get(t)!).add(f);
  }
  return m;
};
/** the box's own tag, or its statement, around each `data-glass` of a file */
const glassWindows = (file: string): string[] => { const t = readFileSync(file, 'utf8'); return [...t.matchAll(/data-glass/g)].map((m) => t.slice(Math.max(t.lastIndexOf('<', m.index!), m.index! - 300), m.index! + 420)); };

test('every surface kind renders data-glass: the shells\' boxes (Panel unless it is a plate, Menu, Dialog) and every bar, plate, card and note a component draws', () => {
  for (const [name, file, re] of SHELLS) assert.match(readFileSync(file, 'utf8'), re, `${name} does not set data-glass on its box (${file})`);
  for (const [cls, file] of SITES) assert.ok(glassWindows(file).some((w) => new RegExp(`(^|[\\s'"\`])${cls}(?![\\w-])`).test(w)), `.${cls} in ${file} has no data-glass`);
  // the card frame: every card a slide or a case draws is one dk-card, so one attribute covers pz-shade, pz-data, pz-case and pz-panel
  assert.match(readFileSync('src/ui/cards/CardFrame.tsx', 'utf8'), /<div ref=\{cardRef\} data-glass className=\{`dk-card \$\{surface\}`\}/);
  // the phone dock's tab row is glass only while a case plays (the dock's face is the glass otherwise)
  assert.match(readFileSync('src/ui/shell/ThumbBar.tsx', 'utf8'), /data-glass=\{glass \|\| undefined\}/);
  assert.match(readFileSync('src/ui/shell/Dock.tsx', 'utf8'), /<ThumbBar glass=\{caseOn\} \/>/);
});
test('no source marks a box data-glass that this test does not know, and the names the old lists carried for nothing are still drawn by nothing', () => {
  const known = new Set(['src/ui/surface/Panel.tsx', 'src/ui/surface/Menu.tsx', 'src/ui/surface/Dialog.tsx', ...SITES.map(([, f]) => f)]);
  assert.deepEqual(srcFiles('src').filter((f) => readFileSync(f, 'utf8').includes('data-glass') && !known.has(f)), [], 'a file sets data-glass that this test does not list: add it to SITES with the class it frosts');
  const drawn = drawnClasses();
  for (const d of DEAD) assert.deepEqual([...(drawn.get(d) ?? [])], [], `.${d} is drawn: give its box data-glass (the old lists named it)`);
  // `.topbar #viewSeg` never matched: #viewSeg stands in the dock (Dock.tsx), outside `.topbar` (TopBar.tsx draws only the header and, below it, ViewPills for the dock)
  const bar = readFileSync('src/ui/shell/TopBar.tsx', 'utf8');
  assert.ok(!bar.slice(bar.indexOf('<header'), bar.indexOf('</header>')).includes('<ViewPills'), 'the view pills are in the top bar: give #viewSeg data-glass');
});
test('glass.css names no surface: its three state rules read data-glass and no class of any box is in a glass rule', () => {
  const rules = [...bare.matchAll(/html(?:\[data-noglass\]|:not\(\[data-noglass\]\)) :where\(\[data-glass\]\)/g)];
  assert.equal(rules.length, 3, 'one rule per state: blur, reduced transparency, blur off (the same solid glass as reduced transparency)');
  assert.ok(!/:where\([^)]*\.(?:sh-|tb-|pz-|cs-|dk-card|t-card|menu|fcm|umenu|modal|pal\b|zoom-pill|case-bar)/.test(bare), 'a glass rule lists a surface by class');
});
test('the glass: 22 px blur, 1.15 saturation, the 66 % surface tint, with the Safari prefix, and off with Blur effect off', () => {
  assert.match(bare, /--glass-blur: 22px/); assert.match(bare, /--glass-sat: 1\.15/);
  assert.match(bare, /--glass-filter: blur\(var\(--glass-blur\)\) saturate\(var\(--glass-sat\)\)/);
  assert.ok(bare.includes('-webkit-backdrop-filter: var(--glass-filter)'), 'with the Safari prefix');
  assert.match(bare, /background: var\(--glass-tint\)/);
  assert.match(readFileSync('src/ui/styles/app-03-layouts.css', 'utf8'), /--glass-tint: color-mix\(in srgb, var\(--surface\) var\(--pz-frost, 66%\)/);
  assert.ok(bare.includes('html:not([data-noglass])'), 'the glass is gated on Blur effect');
});
test('reduced transparency is an override of the glass, never a gate on it (Safari does not know the query)', () => {
  assert.ok(!/@media\s+\(?not\s+\(prefers-reduced-transparency/.test(bare) && !/prefers-reduced-transparency:\s*no-preference/.test(bare));
  assert.match(bare, /@media \(prefers-reduced-transparency: reduce\), \(prefers-contrast: more\)/);  // Increase Contrast joins the solid glass (its edges: a11y/a11y.css)
});
test('glass is not nested: a glass holding a popover or another glass carries its frost on a face', () => {
  // the presenter pill holds the Settings sheet; the dock holds the view pill's face
  assert.match(bare, /\.dk-bar::before/); assert.match(bare, /\.dk-bar \{ isolation: isolate; background: transparent[^}]*border-color: transparent; box-shadow: none; \}/, 'the pill\'s own border and shadow ride on its face (Plan 44)');
  const dockTag = /<div className="vdock[^>]*>/.exec(readFileSync('src/ui/shell/Dock.tsx', 'utf8'))![0];
  assert.ok(!dockTag.includes('data-glass'), 'the dock and the presenter pill are not glass themselves, their faces are');
  assert.ok(!/data-glass/.test(readFileSync('src/ui/deck/PresenterBar.tsx', 'utf8')), 'the presenter pill is not glass itself');
  const dock = readFileSync('src/ui/shell/Dock.tsx', 'utf8');
  assert.ok(dock.includes('className="vd-face" data-glass'), 'the dock has its face');
});
test('no other stylesheet declares a backdrop blur: the lifted sheets declare none, and the 3D sheets leave it to glass.css', () => {
  const found: string[] = [];
  const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith('.css') && !p.endsWith('glass.css')) {
    const t = readFileSync(p, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of t.matchAll(/[^{}]*\{[^{}]*(?<![-\w])(?:-webkit-)?backdrop-filter\s*:(?!\s*none)[^;]+;/g)) found.push(`${p}: ${m[0].trim().slice(0, 80)}`);
  } } };
  walk('src');
  assert.deepEqual(found, []);
});
test('main imports the glass after the lifted sheets', () => {
  const m = readFileSync('src/main.tsx', 'utf8');
  assert.ok(m.indexOf("./ui/styles/index.css") > -1 && m.indexOf("./ui/styles/index.css") < m.indexOf("./ui/glass.css"));
});

test('the phone dock is one glass: the opaque layers (::before, tab row face and top) come off unless blur is off', () => {
  for (const r of [
    /html:not\(\[data-noglass\]\) \.app\.thumb \.vdock:not\(\.mini\)::before \{ background: none; box-shadow: none; \}/,
    // (a case's bar keeps the glass the list gives it, so only the other bars lose their fill)
    /html:not\(\[data-noglass\]\) \.app\.thumb \.vdock:not\(\.mini\) \.thumb-bar \{ box-shadow: none; \}/,
    /html:not\(\[data-noglass\]\) \.app\.thumb:not\(\.case-on\) \.vdock:not\(\.mini\) \.thumb-bar \{ background: none; \}/,
    /html:not\(\[data-noglass\]\) \.app\.thumb \.vdock:not\(\.mini\) \.thumb-bar::before \{ background: none; box-shadow: inset 0 1px 0 var\(--hairline\); \}/,
  ]) assert.match(bare, r);
});

// "When the search menu appears, it appears without blur then the blur comes in" (owner, 20 Nov). Root cause: a backdrop-filter sees only what is painted inside the nearest ancestor with opacity < 1
// (a backdrop root), and the lifted sheets fade the wrappers .pal-back and .modal-back (crossfade) with the glass panel inside, so the panel was unblurred for the whole fade. The panel fades itself.
test('no glass sits inside a fading wrapper: no shell draws a wrapper that crossfades, the panels fade with their own blur', () => {
  const l = readFileSync('src/ui/styles/app-03-layouts.css', 'utf8'), c = readFileSync('src/ui/styles/app-02-controls.css', 'utf8');
  assert.match(l, /\.pal \{[^}]*animation: scale-settle /); assert.match(c, /\.modal \{[^}]*animation: scale-settle /);
  // the same cause anywhere: every wrapper of a glass panel that is crossfaded (.pal-back, .modal-back) is drawn by no source; the dialog shell's layer stands in their place and
  // eases only its colour (tests/dialog-shell.test.ts). A source that draws one again must neutralise its fade in glass.css first (a new one fails here).
  const wrappers = [...(l + c).matchAll(/^\.([\w-]+-back)(?:\.\w+)? *\{[^}]*animation: crossfade/gm)].map((m) => m[1]!);
  const src = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? src(p) : /\.tsx?$/.test(f) ? [p] : []; });
  const drawn = src('src').map((f) => readFileSync(f, 'utf8')).join('\n');
  for (const w of new Set(wrappers)) {
    const draws = new RegExp(`className=[^>]*\\b${w}\\b|classList\\.add\\([^)]*\\b${w}\\b`).test(drawn);
    assert.ok(!draws || bare.includes(`.${w}`), `${w} is drawn and fades a glass panel`);
  }
});

// plan 21, the root of the dark step discs: `:is()` weighs its most specific argument (`.topbar #viewSeg` holds an id), so every glass in the list weighed (1,2,1) and no class-only override could win,
// not even with !important. `:where()` weighs nothing: the glass rule is (0,1,1) and a deliberate !important override beats it.
test('the glass rules weigh nothing (:where), so an !important override of a glass wins', () => {
  assert.ok(!/html:not\(\[data-noglass\]\) :is\(\[data-glass/.test(bare), 'a glass rule written with :is() takes the weight of its most specific argument');
  assert.equal((bare.match(/html:not\(\[data-noglass\]\) :where\(\[data-glass\]\)/g) ?? []).length, 2, 'both rules (the glass and its reduced-transparency twin) are :where');
});
/** (ids, classes+attrs+pseudo-classes, types) of a selector without :is/:where/:not bodies counted past their own weight */
function weigh(sel: string): [number, number, number] {
  const s = sel.replace(/:where\([^)]*\)/g, '').replace(/::?[a-z-]+\(([^()]*)\)/g, (m, inner) => (/^:not|^:is|^:has/.test(m) ? ' ' + inner + ' ' : m));
  return [(s.match(/#[\w-]+/g) ?? []).length, (s.match(/\.[\w-]+|\[[^\]]*\]|:(?!:)[a-z-]+/g) ?? []).length, (s.match(/(^|[\s>+~])[a-z][\w-]*/g) ?? []).length];
}
const higher = (a: [number, number, number], b: [number, number, number]) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
test('the glass weigher sees an id', () => {
  const glass: [number, number, number] = [0, 1, 1];   // html:not([data-noglass]) :where(...)
  assert.ok(higher(weigh('.topbar #viewSeg'), glass) > 0, 'the weigher sees an id');
});

// The root of "the blur is messed up" (owner, 26 Nov, playing a case on the iPhone): a new panel over the figure painted its own solid fill and never joined the list, and nothing said so.
// Now every panel a stylesheet floats over the figure (placed absolutely, with a surface or glass fill and the sheet's or a card's corners) is in the glass list, or named here with why not.
const NOT_GLASS: readonly [RegExp, string][] = [
  [/^\.vdock$/, 'the dock: its face (.vdock > .vd-face) is its glass, so the view pill above it is not nested in a glass'],
  [/^\.treat-card$/, 'Treat: its sheet plate (.tr-card > .sheet-plate) is the glass, so its height can glide'],
  [/^\.action-card$/, 'the action card: its plate (.ac-card > .ac-plate) is the glass'],
  [/^\.um-pv$/, 'the menu row preview: glass when it is on (data-glass while .um-pv.on)'],
  [/^\.tool-card$/, "the tool card: no 3D component renders it"],
  [/^\.rm-sheet$/, "the iPhone remote's slide list: its page has no figure behind it"],
  [/^\.ir-menu$/, "IR's TIPS views menu: it opens inside the Tests card, which is the glass, so it is not nested in a glass (its corner became --r-inner when ir.css took it, 3 Dec 2026, which is how this test first saw it)"],
];
/** the classes of every box that says data-glass: the sites above, the shells' boxes (Panel's .sh-sheet, Dialog's .sh-dialog, .modal and .pal, Menu's three skins) and the one card frame's faces */
const GLASS_CLASSES = new Set([...SITES.map(([c]) => c), ...DEAD, 'sh-sheet', 'sh-dialog', 'modal', 'pal', 'menu', 'umenu', 'pz-jump', 'sf-dialog', 'sf-panel', 'sf-menu', 'pz-shade', 'pz-data', 'pz-case', 'pz-panel', 'tr-card']);
test('every panel floated over the figure wears the one glass, or says why not', () => {
  const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : p.endsWith('.css') && !p.endsWith('glass.css') ? [p] : []; });
  const strays: string[] = [];
  for (const f of files('src/ui')) {
    const t = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of t.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const b = m[2]!;
      if (!/position:\s*(absolute|fixed)/.test(b) || !/background(-color)?:\s*var\(--(surface|glass|glass-tint)\)/.test(b) || !/border-radius:\s*var\(--r-(card|inner)\)/.test(b)) continue;
      for (const sel of m[1]!.split(',').map((x) => x.trim().replace(/\s+/g, ' '))) {
        const last = sel.split(/\s*[\s>+~]\s*/).pop()!;
        const glassed = [...last.matchAll(/\.([\w-]+)/g)].some((c) => GLASS_CLASSES.has(c[1]!));
        if (!glassed && !NOT_GLASS.some(([re]) => re.test(sel))) strays.push(`${f}: ${sel}`);
      }
    }
  }
  assert.deepEqual(strays, [], 'a panel over the figure with a solid fill: give its box data-glass (and list it in SITES above), or say here why it is not glass');
});
test('playing a case: on a phone the tab row keeps the glass while the dock\'s face steps aside for the case bar', () => {
  const caseCss = readFileSync('src/ui/case/case.css', 'utf8');
  assert.match(caseCss, /\.app\.thumb\.case-on \.vdock:not\(\.mini\) > :is\(\.vd-face/, 'the face steps aside');
  assert.match(readFileSync('src/ui/shell/Shell.tsx', 'utf8'), /<(Kept)?Dock thumb=\{thumb\} caseOn=\{caseOn\} \/>/, 'the tab row wears the glass while a case plays (the same flag as .case-on on .app)');
  assert.doesNotMatch(caseCss.replace(/\/\*[\s\S]*?\*\//g, ''), /\.cs-passing\[data-on="true"\] \{[^}]*opacity/, 'the notes\' wrapper never fades (the notes fade themselves)');
});

test('blur off is the solid glass (owner, 20 Dec): every data-glass surface and the slide pill\'s face resolve to the opaque surface, in a talk or not, with no blur', () => {
  const rules = loadRules(), boxes = [...SITES.map(([c]) => c), 'sf-panel', 'sf-menu', 'sf-dialog', 'menu', 'umenu', 'pal', 'modal'];
  for (const c of boxes) for (const pre of [['html[data-noglass]'], ['html[data-noglass]', 'div.deck-ui.pz.stack'], ['html.thumb-ui[data-noglass]', 'div.app.thumb', 'div.vdock']]) {
    const o = resolve(rules, [...pre, `div.${c}[data-glass]`], ['background-color']) as Record<string, string | null>;
    assert.equal(o['background-color'], 'var(--surface)', `${pre.join(' ')} .${c}: ${o['background-color']} from ${o['background-color:rule']}`);
  }
  assert.match(bare, /\nhtml\[data-noglass\] :where\(\[data-glass\]\), html\[data-noglass\] \.dk-bar::before \{ background: var\(--surface\); \}/, 'the slide pill\'s face too');
  assert.ok(!/html\[data-noglass\][^{]*\{[^}]*backdrop-filter: (var|blur)/.test(bare), 'blur off draws no blur');
});

// Fable rec 22: the Doppler's Vessel list has no lifted sheet's solid fill of its own, so its own sheet gives it the solid surface (a browser with no backdrop blur keeps it); the one glass paints its frost
// over that by layer, and reduced transparency gives the same surface by the one reduced-transparency rule, so the list needs no rule of its own in glass.css.
test('the Doppler\'s Vessel list wears the solid surface under the glass, and glass.css has no rule of its own for it', () => {
  assert.match(readFileSync('src/ui/tests/doppler/doppler-card.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''), /\.dop-vmenu \{[^}]*background: var\(--surface\)/);
  assert.ok(!bare.includes('dop-vmenu'), 'the vessel list is not named in glass.css');
});

// Owner's choice, 5 Dec 2026 ("Lighter blur on phones"): on an iPhone the glass was about half the slow frames on the Tests screens (?perf at 2cb2d38a, p95 25 ms on, 13 ms off).
test('a phone draws a lighter glass (less blur, no saturation pass) with the same tint; a tablet and a Mac keep the full glass', async () => {
  const m = bare.match(/:root:is\(\[data-layout="phone"\], \[data-layout="phone-side"\]\) \{ --glass-blur: (\d+)px; --glass-sat: ([\d.]+); --glass-filter: blur\(var\(--glass-blur\)\); \}/);
  assert.ok(m, 'the phone layouts set the two glass numbers, and a filter with no saturate() in it (saturate(1) was still a pass)');
  const [, blur, sat] = m!.map(Number);
  assert.ok(blur! < 22 && blur! > 0, 'less blur than the 22 px, and still glass'); assert.equal(sat, 1, 'no saturation pass');
  // (every iPhone is one of the two phone classes, no iPad is: the one screen table, ui/layout/card-rules.ts)
  const { layoutClassOf } = await import('../src/ui/layout/card-rules.ts');
  for (const [w, h] of [[375, 667], [440, 956], [956, 440], [667, 375]] as const) assert.match(layoutClassOf(w, h), /^phone/);
  for (const [w, h] of [[744, 1133], [1133, 744], [1024, 1366]] as const) assert.doesNotMatch(layoutClassOf(w, h), /^phone/);
});

test('a glass nobody can see declares no blur, cut as its fade ends: a box marked unseen, the faces a talk fades out, the Tests layer a talk puts away', () => {
  const rules = loadRules().filter((r: { file: string }) => r.file === 'ui/glass.css');
  const off = (sel: string) => rules.find((r: { selector: string; decls: Map<string, { value: string }> }) => r.selector === `html:not([data-noglass]) ${sel}` && r.decls.get('backdrop-filter')?.value === 'none');
  for (const [sel, fade] of [['[data-glass][data-unseen]', '--d-small'], ['.sh-root[data-mode="deck"] > .app :is(.topbar, .vdock) [data-glass][data-fades]', '--d-surface'], ['[data-away="true"] [data-glass]', '']] as const) {
    const r = off(sel);
    assert.ok(r, `${sel} keeps its blur`);
    if (fade) assert.ok(r.decls.get('transition')!.value.endsWith(`backdrop-filter 0s linear var(${fade})`), `${sel} cuts the blur before its fade ends`);
  }
});

// His phone redrew two large cards' blur for every frame the figure moved under them (?perf 24 Dec, spleen talk).
test('a phone talk card is solid with no blur while the figure moves; at rest, and on a tablet, that rule does not reach it', () => {
  // (the helper reads media queries as always on, so the winner is told by its rule, not by the value it paints)
  const rules = loadRules(), paint = (root: string) => resolve(rules, [root, 'div.dk-card[data-glass]'], ['background-color', 'backdrop-filter']) as Record<string, string | null>;
  const byMoving = (o: Record<string, string | null>) => o['backdrop-filter:rule']!.includes('data-figure-moving');
  for (const layout of ['phone', 'phone-side']) {
    const moving = paint(`html[data-layout=${layout}][data-figure-moving]`);
    assert.deepEqual([moving['background-color'], moving['backdrop-filter']], ['var(--surface)', 'none'], layout);
    assert.equal(byMoving(moving), true, layout);
    assert.equal(byMoving(paint(`html[data-layout=${layout}]`)), false, `${layout}, at rest`);
  }
  assert.equal(byMoving(paint('html[data-layout=tablet][data-figure-moving]')), false, 'tablet');
});
