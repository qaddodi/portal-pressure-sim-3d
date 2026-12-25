// A talk takes the top bar and the dock away by fading them; their frosted faces lost their blur on the first frame of it (the same cause as the Search sheet's blur arriving late).
// Root cause: a backdrop blur sees nothing past an ancestor with opacity < 1 (a backdrop root), and the fade was `opacity` on .topbar and .vdock, which hold every one of those faces.
// Now the wholes never fade; each glass face and each glass-free part beside one fades on its own (shell/deck-fade.ts), so the blur falls away with its face.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { FROSTED, FADERS } from '../src/ui/shell/deck-fade.ts';
import { loadRules, resolve } from '../scripts/css-cascade.mjs';

const css = readFileSync('src/ui/shell/chrome-3d.css', 'utf8');
const glass = readFileSync('src/ui/glass.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

test('no rule fades the top bar or the dock as a whole', () => {
  for (const line of css.split('\n')) {
    if (!/opacity: 0/.test(line) || line.startsWith('/*')) continue;
    const sel = line.slice(0, line.indexOf('{'));
    assert.doesNotMatch(sel.replace(/:has\([^)]*(\([^)]*\))*[^)]*\)/g, ''), /(^|,)\s*\.sh-root[^,]*:is\(\.topbar, \.vdock[^)]*\)(\[data-hidden="true"\])?\s*(,|$)/, `the whole bar or dock is faded: ${sel}`);
  }
  assert.match(css, /\.sh-root > \.app \.zoom-pill\[data-hidden="true"\], \.sh-root\[data-mode="deck"\] > \.app :is\(\.zoom-pill, \.stage-credit\) \{ opacity: 0; \}/, 'the zoom pill is glass itself and may fade whole');
});
test('the parts that fade are the ones the CSS names, and the frosted faces are the glass list\'s', () => {
  // (the sheet fades the parts deck-fade.ts marks; it never asks FADERS itself: that :has() had a subject naming nothing and restyled the whole page on any change, 12 Dec trace)
  assert.ok(css.includes('.sh-root[data-mode="deck"] > .app :is(.topbar, .vdock) :is(#viewSeg-weight, [data-fades]):is(#viewSeg-weight, [data-fades]),'), 'a talk fades the marked parts');
  assert.ok(!css.includes(`:not(:has(${FROSTED}))`), 'no rule asks the faders\' :has() of the whole page');
  for (const f of ['.tb-face', '.vd-face', '.vp-face', '.topbar .float-pill:not(.has-face):not(.tb-id)', '.topbar #viewSeg']) assert.ok(FROSTED.includes(f), f);
  // (each frosted face says data-glass itself, glass.css: the top bar's actions pill is `.top-right`; `.topbar #viewSeg` has never matched, the switch stands in the dock)
  for (const [file, cls] of [['TopBar', 'tb-face'], ['Dock', 'vd-face'], ['Dock', 'vp-face'], ['TopBar', 'top-right float-pill']] as const) assert.match(readFileSync(`src/ui/shell/${file}.tsx`, 'utf8'), new RegExp(`className="${cls}[^"]*" data-glass`), `${cls} is not frosted`);
  assert.match(FADERS, /^:is\(\.topbar, \.vdock\):has\(/);
  const shell = readFileSync('src/ui/shell/Shell.tsx', 'utf8');
  assert.match(shell, /useLayoutEffect\(\(\) => \{ if \(wasMode\.current === mode\) return;[^}]*fadeChrome\(appRef\.current, away\)/);
});

// Same cause in the other two places that fade a whole holding a frosted face: the phone's view pill (.nb-views, with .vp-face) and the top bar's figure row (.stage-bar.top, with .tb-face).
test('the phone view pill and the focus row keep their wholes opaque; their parts fade on their own timings', () => {
  const twoD = readFileSync('src/ui/styles/app-10-thumb-dock.css', 'utf8'), cards = readFileSync('src/ui/styles/app-08-cards.css', 'utf8');
  assert.match(twoD, /\.nb-views \{ opacity: 0; pointer-events: none; translate: 0 var\(--bar-sink, 0px\); transition: none; \}/, 'it still fades the whole pill; this holds the override to it');
  assert.match(cards, /\.app\.figure-focus \.topbar\.two-rows \.stage-bar\.top \{ opacity: 0; visibility: hidden;/);
  // (3 Dec 2026: the dead-class sweep took the unused .menu out of this rule; the pill still comes back opaque while a sheet or the Treat card is open)
  assert.match(css, /\.app\.thumb:is\(\.dock-open, \.menu-sheet-open\) \.vdock:not\(\.mini\) > \.nb-views, [^{]*\.vdock:not\(\.mini\) > \.nb-views \{ opacity: 1; \}/);
  assert.match(css, /\.app\.thumb \.vdock:not\(\.mini\) > \.nb-views > \* \{ transition: opacity var\(--d-small\) var\(--ease-arrive\) \.3s/);
  assert.match(css, /\.nb-views > \*, [^{]*\.nb-views > \* \{ opacity: 0; transition: none; \}/);
  assert.match(css, /:root \.app\.figure-focus \.topbar\.two-rows \.stage-bar\.top \{ opacity: 1; \}/);
  assert.match(css, /\.stage-bar\.top :is\(#viewSeg-weight, \[data-fades\]\)[^{]*\{ opacity: 0; transition: opacity var\(--d-flip\) var\(--ease-in\)/);
});

// The app-wide scan (from code): every wrapper that holds a frosted face and was found fading, transitioning opacity or promoted with `will-change: opacity` (a backdrop root) is listed here with
// the rule that now keeps it opaque. The key (.lb-key, glass) sat in .lb-key-wrap (will-change: opacity: never blurred) in .lb-key-layer (faded as a whole).
test('the figure key\'s wrap and layer are not backdrop roots: the key fades itself', () => {
  const labels = readFileSync('src/scene/labels/labels.css', 'utf8'), deck = readFileSync('src/ui/deck-ui.css', 'utf8');
  assert.match(labels, /\.lb-key-wrap \{ position: absolute;[^}]*will-change: transform; \}/);
  assert.doesNotMatch(labels, /\.lb-key-wrap[^{]*\{[^}]*will-change:[^;]*opacity/);
  assert.match(labels, /\.lb-key-layer \{ z-index: calc\(var\(--z-cards, 10\) \+ 1\); \}/);
  assert.doesNotMatch(labels, /\.lb-key-layer \{[^}]*(transition|opacity)/);
  assert.match(labels, /body\[data-jump\] \.lb-key-layer \.lb-key \{ opacity: 0; \}/);
  assert.match(deck, /body\[data-card-zoom\] \.lb-layer:not\(\.lb-key-layer\) \{ opacity: 0;/);
  assert.match(deck, /body\[data-card-zoom\] \.lb-key-layer \.lb-key \{ opacity: 0; \}/);
});
test('no stylesheet of ours promotes or fades, as a whole, a class that holds a frosted face', () => {
  // (sf-layer: the dialog shell's scrim and room, round every dialog's glass box: it eases its colour, never its opacity, surface/dialog.css)
  const HOLDERS = ['lb-key-wrap', 'lb-key-layer', 'pal-back', 'modal-back', 'sf-layer', 'nb-views', 'topbar', 'vdock', 'dk-bar'];
  const files = ['src/scene/labels/labels.css', 'src/ui/deck-ui.css', 'src/ui/shell/chrome-3d.css', 'src/ui/shell/shell.css', 'src/ui/glass.css', 'src/ui/surface/dialog.css'];
  for (const f of files) {
    // (where there is no frost the pill is one solid piece and may fade whole: a browser with no backdrop blur; html[data-noglass] is exempted below)
    const t = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@supports not \(\([^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
    for (const m of t.matchAll(/([^{}@]+)\{([^{}]*)\}/g)) {
      const subject = m[1]!.split(',').map((s) => s.trim().split(/[\s>+~]+/).pop()!);
      const fades = /will-change:[^;]*opacity|transition:[^;]*opacity|animation:[^;]*(fade|crossfade)/.test(m[2]!) && !/animation: none/.test(m[2]!);
      if (!fades) continue;
      for (const s of subject) for (const h of HOLDERS) assert.ok(!new RegExp(`^(\\.${h}|\\.sh-root)?(\\.[\\w-]+)*\\.${h}(\\[[^\\]]*\\]|\\.[\\w-]+|:[\\w-]+(\\([^)]*\\))?)*$`).test(s) || /:has\(|\.lb-key$|html\[data-noglass\]/.test(m[1]!) , `${f}: ${m[1]!.trim()} fades a holder of glass`);
    }
  }
});

// The dock's own paint: a whole that no longer fades keeps whatever it draws itself. .vdock draws the pill's shadow and hairline (box-shadow), which stayed as an empty rounded outline in a talk.
test('every holder that stays opaque in a talk has no paint of its own left: the dock\'s shadow goes with the parts', () => {
  assert.match(css, /\.sh-root\[data-mode="deck"\] > \.app \.vdock \{ box-shadow: none; \}/);
  assert.match(css, /\.sh-root > \.app \.vdock \{ transition: box-shadow var\(--d-surface\) var\(--ease-arrive\), background-color var\(--d-surface\) var\(--ease-arrive\); \}/);
  // the holders the talk fade keeps opaque, and what each paints itself (app-07-floating.css): the bar paints nothing; the dock paints a shadow, handled above; the pills that hold a face have none
  const f = readFileSync('src/ui/styles/app-07-floating.css', 'utf8');
  assert.match(f, /\.vdock \{[^}]*box-shadow: var\(--shadow-pill\)/);
  assert.match(f, /\.topbar \.tb-id \{[^}]*background: transparent; box-shadow: none;/);
  assert.match(f, /\.topbar \.sb-right\.has-face \{[^}]*background: transparent; box-shadow: none;/);
  assert.doesNotMatch(f, /^\.topbar \{[^}]*(box-shadow|background)/m);
});

// Blur effect off (html[data-noglass]) in a talk: the dock's frosted face is display: none, so the dock's own fill (a solid surface) was all that was left of it, and it did not fade with the parts:
// an empty dark rounded box at the foot of every slide (owner, 1 Dec 2026). Every whole the talk fades by its parts must clear its own paint, with blur off, in a talk.
test('blur off: the dock\'s own fill leaves with its parts in a talk, and eases there (no empty box)', () => {
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, '').split('\n');
  const find = (re: RegExp) => rules.find((l) => re.test(l));
  // (by the cascade, not by the rule's text: a heavier lifted `background: var(--surface)` beat the clearing rule and left the slab over the card, 20 Dec)
  const all = loadRules(), dock = (pre: string[]) => resolve(all, [...pre, 'main.stage-wrap', 'div.vdock.float-ui.stage-blocker'], ['background-color']) as Record<string, string | null>;
  for (const app of ['div.app.thumb', 'div.app']) {
    const o = dock(['html[data-noglass]', 'div.sh-root[data-mode=deck]', app]);
    assert.equal(o['background-color'], 'transparent', `${app}: the dock's fill goes in a talk with blur off (${o['background-color:rule']})`);
    assert.notEqual(dock(['html[data-noglass]', 'div.sh-root', app])['background-color'], 'transparent', `${app}: and stays in free play`);
  }
  assert.match(find(/^\.sh-root > \.app \.vdock \{ transition: [^}]*background-color var\(--d-surface\) var\(--ease-arrive\)/) ?? '', /background-color/, 'it eases, never pops');
  assert.ok(find(/^\.sh-root\[data-mode="deck"\] > \.app \.vdock::before \{ opacity: 0; \}/), 'the phone dock\'s ::before fill goes too, in every blur state');
  assert.ok(find(/^\.sh-root > \.app \.vdock::before \{ transition: opacity var\(--d-surface\)/), 'and eases');
  // the fills it clears are the ones the lifted sheets give the dock: if one is added elsewhere, this list must learn it
  const fills = [['src/ui/styles/app-07-floating.css', /\n\.vdock \{[^}]*background: var\(--glass\)/], ['src/ui/styles/app-10-thumb-dock.css', /\.app\.thumb \.vdock:not\(\.mini\)::before \{[^}]*background: var\(--glass\)/]] as const;
  for (const [f, re] of fills) assert.match(readFileSync(f, 'utf8'), re, `${f} still paints the dock`);
  // the top bar paints nothing of its own (its pills are the frosted parts and fade): no whole that fades by parts may keep a fill other than the dock's
  assert.doesNotMatch(readFileSync('src/ui/styles/app-07-floating.css', 'utf8'), /\n\.topbar \{[^}]*background:/);
});

// M1 (audit, 20 Dec): the dock keeps opacity 1 and fades only its parts, so a fill of its own in a talk is a blank bar over Previous and the slide count. The face fades; the dock owns no fill there.
test('a talk: the dock has no fill of its own in any blur state, a browser with no backdrop blur included, and keeps one in free play', () => {
  // (glass.css clears the dock under `html:not([data-noglass])` inside its @supports; the resolver flattens @supports, so that rule is taken out to model a browser without backdrop blur)
  const all = loadRules(), noBackdrop = all.filter((r) => !(r.file === 'ui/glass.css' && r.selector.startsWith('html:not([data-noglass]) .vdock')));
  const dock = (rules: typeof all, html: string, mode: string, app: string) => resolve(rules, [html, mode, app, 'main.stage-wrap', 'div.vdock.float-ui.stage-blocker'], ['background-color']) as Record<string, string | null>;
  for (const rules of [all, noBackdrop]) for (const html of ['html', 'html[data-noglass]']) for (const app of ['div.app.thumb', 'div.app', 'div.app.presenting', 'div.app.thumb.presenting']) {
    const o = dock(rules, html, 'div.sh-root[data-mode=deck]', app);
    assert.equal(o['background-color'], 'transparent', `${html} ${app}: no fill in a talk (${o['background-color:rule']})`);
  }
  for (const app of ['div.app.thumb', 'div.app']) assert.notEqual(dock(noBackdrop, 'html', 'div.sh-root', app)['background-color'], 'transparent', `${app}: the solid fallback stays in free play`);
});
