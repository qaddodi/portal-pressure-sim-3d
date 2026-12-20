// The Tests card's panes are the original's own markup, so the base stylesheets (src/ui/styles) lay them out and dress them: a pane's view is `.instrument-view[data-pane]`, the child
// of the card's `.dock-pane`, with its head row (a switch) before it, as dock.js builds them. No class of ours lays a pane out, no rule of ours pads a pane (the .dock-pane has its own).
// What cannot be the same element, an original <canvas>, is a <div class="cv"> placed by the flat canvas rules copied by script.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { cvHeight } from '../src/ui/tests/cv-size.ts';
import { riseTxt } from '../src/ui/tests/abdomen/model.ts';

/** The rules of a stylesheet, [prelude, body] each, comments left out (an at-rule's body is its text). */
function rulesOf(text: string): [string, string][] {
  const rules: [string, string][] = []; let i = 0;
  while (i < text.length) {
    if (text.startsWith('/*', i)) { const e = text.indexOf('*/', i); i = e < 0 ? text.length : e + 2; continue; }
    if (/\s/.test(text[i])) { i++; continue; }
    const b = text.indexOf('{', i), semi = text.indexOf(';', i);
    if (b < 0) break;
    if (semi >= 0 && semi < b && text[i] === '@') { i = semi + 1; continue; }   // (@import, @charset: no block)
    let d = 1, j = b + 1;
    while (j < text.length && d) { if (text.startsWith('/*', j)) { const e = text.indexOf('*/', j); j = e < 0 ? text.length : e + 2; continue; } if (text[j] === '{') d++; else if (text[j] === '}') d--; j++; }
    rules.push([text.slice(i, b).trim(), text.slice(b + 1, j - 1).trim()]);
    i = j;
  }
  return rules;
}
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const baseCss = () => readdirSync(new URL('../src/ui/styles/', import.meta.url)).filter((f) => f.endsWith('.css') && f !== 'index.css').map((f) => read(`src/ui/styles/${f}`)).join('\n');

test('the card puts a pane\'s parts straight into .dock-pane: no wrapper between the pane and its view, so the original\'s child rules (.dock-pane > .instrument-view) reach it', () => {
  const layer = read('src/ui/tests/TestsLayer.tsx');
  assert.match(layer, /<PaneHost\.Provider value="dock">\{body\(/, 'a context provider renders no element');
  assert.doesNotMatch(layer, /display: 'contents'/);
  // the base sheets do lean on that child relation
  assert.ok((baseCss().match(/\.dock-pane(\[[^\]]*\])*(\.active)? > \.instrument-view/g) ?? []).length > 0);
});

test('every pane\'s view is the original\'s .instrument-view with its data-pane, and its switch is the one Seg, before the view', () => {
  const views: [string, RegExp[]][] = [
    // (IR is built in the one instrument layout, its own root in the host's view: docs/approved/instrument-layout.md, tests/instrument-own-sheet.test.ts)
    ['src/ui/tests/ir/IrPane.tsx', [/className=\{host\.view\} data-pane="hvpg"/, /className="ir-pane" data-view=\{view\}/, /className="ir-head"/, /<Seg label="IR view"/]],
    ['src/ui/tests/fibro/FibroPane.tsx', [/<Seg className="inst-seg fibroscan-organ" label="Organ"/, /className=\{`\$\{host\.view\} fibroscan-view`\} data-pane="fibroscan"/, /className="chart-box fibroscan-box" data-box="fibroscan"/]],
    ['src/ui/tests/endo/EndoPane.tsx', [/<Seg className="inst-seg" label=\{W\.switchAria\}/, /className=\{host\.view( \+ \(ghost \? ' endo-ghost' : ''\))?\} data-pane="endoscopy"/, /className="endo-stage"/, /className="endo-disc"/, /<Button kind="primary"/]],
    ['src/ui/tests/abdomen/AbdomenPane.tsx', [/className="ab" data-pane="abdomen"/, /className="ab ab-slide" data-pane="abdomen"/, /className="ab-belly"/, /className="ab-belly-fill" style=\{\(v\) => \(\{ translate: riseTxt\(v\.fill\) \}\)\}/, /className="ab-big"/, /className="ab-rate" attrs=\{\(v\) => \(\{ 'data-dir': v\.rateDir \}\)\}/, /role="switch" aria-checked=\{diuretics\}/, /role="switch" aria-checked=\{alb\}/, /<Button kind="primary"/]],
    ['src/ui/tests/profile/ProfilePane.tsx', [/className=\{host\.view\} data-pane="profile"/]],
    ['src/ui/tests/doppler/DopplerPane.tsx', [/className=\{`dop instrument-view \$\{p\.slide \? 'dop-slide' : 'dop-tests'\}`\} data-pane="doppler"/, /className="chart-box dark dop-box"/]],
    ['src/ui/trials/TrialsPane.tsx', [/className="instrument-view trials-view" data-pane="trials" data-mode=\{mode\}/, /<Seg<'list' \| 'forest'> className="inst-seg" label="Trials view"/, /className="trials-body"/]],
  ];
  for (const [file, res] of views) { const src = read(file); for (const re of res) assert.match(src, re, `${file}: ${re}`); }
  // the view's class on a slide's card is the original's .pz-inst (presenter-tools.js), in the Tests card .instrument-view
  assert.match(read('src/ui/tests/Cv.tsx'), /view: slide \? 'pz-inst' : 'instrument-view'/);
  assert.match(read('src/ui/tests/Cv.tsx'), /createContext<'dock' \| 'slide'>\('slide'\)/, 'only the Tests card is the dock: a card anywhere else keeps the height it is handed');
});

test('no pane carries a class or a stylesheet of ours for its layout: the invented rules are gone', () => {
  // (an instrument that owns its look has its one sheet in its folder, docs/approved/instruments-own-look.md: Endoscopy's endo.css, Ascites' abdomen.css and FibroScan's fibro.css since 3 Dec, tests/endo-own-look.test.ts, tests/abdomen-own-look.test.ts, tests/fibro-trials-layout.test.ts)
  for (const gone of ['src/ui/tests/endo/wall.copied.css', 'src/ui/tests/doppler/doppler.css']) assert.ok(!existsSync(new URL(`../${gone}`, import.meta.url)), `${gone} is gone`);
  const tsx = ['ir/IrPane.tsx', 'ir/TipsView.tsx', 'ir/CurvesView.tsx', 'ir/CompareView.tsx', 'ir/Monitor.tsx', 'ir/HandOver.tsx', 'fibro/FibroPane.tsx', 'endo/EndoPane.tsx', 'endo/GastricView.tsx', 'endo/EusPpg.tsx', 'abdomen/AbdomenPane.tsx', 'profile/ProfilePane.tsx', 'doppler/DopplerPane.tsx']
    .map((f) => [f, read(`src/ui/tests/${f}`)] as const);
  const OURS = /\b(t-seg|fs-pane|fs-box|fs-bar|ir-side|pt-tab|pt-stack|en-view|en-wall|en-stage|en-pic|en-side|en-band|ir-stent-line)\b|className="en"/;
  for (const [f, src] of tsx) assert.doesNotMatch(src, OURS, `${f} has a class of ours`);
  // a pane never nests a second .dock-pane (a size container: it collapsed), and never sets the card's padding itself
  for (const [f, src] of tsx) { assert.doesNotMatch(src, /className="dock-pane"/, `${f} nests a .dock-pane`); assert.doesNotMatch(src, /padding/i, `${f} sets a padding`); }
  // (an instrument that owns its look, docs/approved/instruments-own-look.md, lays itself out in its one sheet: IR's is src/ui/tests/ir/ir.css, judged by tests/instrument-own-sheet.test.ts)
  assert.doesNotMatch(read('src/ui/tests/tests.css'), /\.t-seg/);
  assert.doesNotMatch(read('src/ui/trials/trials.css'), /\.tr-pane|\.tr-sw/, 'the Trials pane has no .tr-pane (the Treat card has one of its own: the two rules met)');
});

test('the chart\'s place in its box is the original\'s canvas rules with `canvas` rewritten to `.cv`, copied by script', () => {
  const css = read('src/ui/tests/kit/cv.css');
  assert.match(css, /\.chart-box \.cv \{ position: absolute; inset: 0; width: 100%; height: 100%; \}/);
  // (the Doppler places its own: doppler-card.css `.dop-box > .cv`, review R4; IR its monitor's: ir.css; FibroScan's box is named by its hook)
  assert.match(css, /\.instrument-workspace \[data-box="fibroscan"\] > \.cv \{ inset: auto; left: var\(--cv-l\); top: var\(--cv-t\); margin: 0; width: var\(--cv-w\); height: var\(--cv-h\);/);
  assert.doesNotMatch(css.split('\n').slice(2).join('\n'), /\bcanvas\b|\.pz\b|\.pz-/);   // (line 1 is the @layer, line 2 the header)
  // each instrument's box holds a .cv, and the chart is drawn at the height the stylesheet gave it (the handed height only until the box has one)
  for (const f of ['ir/Monitor.tsx', 'fibro/FibroPane.tsx', 'endo/EndoPane.tsx', 'endo/GastricView.tsx', 'profile/ProfilePane.tsx', 'doppler/DopplerPane.tsx']) assert.match(read(`src/ui/tests/${f}`), /<Cv at=\{cv\.ref\}>/, `${f} draws into a .cv`);
  assert.equal(cvHeight(0, 212.4), 212); assert.equal(cvHeight(263, 212), 263);
  // in the Tests card no box is handed a height inline (original sizes it: a share of the card, a shape); only a slide's card, which has no base wrapper yet, keeps the handed one
  for (const f of ['ir/Monitor.tsx', 'fibro/FibroPane.tsx', 'profile/ProfilePane.tsx', 'doppler/DopplerPane.tsx']) assert.doesNotMatch(read(`src/ui/tests/${f}`), /style=\{\{ height: h \}\}/, `${f} sets its box's height inline`);
});

test('every container the panes\' original container queries ask for is on the original\'s own element in the card', () => {
  const all = baseCss();
  // the named ones: ws is the card, tpane the pane; the unnamed ones resolve against the nearest (the pane, .endo-stage, a tile, .ab-belly, .ir-tips, .ir-keys, the boxes)
  assert.match(all, /\.instrument-workspace\.float-ui \{ container-name: ws; container-type: inline-size;/);
  assert.match(all, /\.instrument-workspace \.dock-pane \{ container-type: size; container-name: tpane; \}/);
  const named = new Set([...all.matchAll(/@container ([a-z][\w-]*) \(/g)].map((m) => m[1]!));
  const have = new Set([...all.matchAll(/container-name: ([\w-]+)/g), ...all.matchAll(/container: ([\w-]+) \//g)].map((m) => m[1]!));
  for (const n of named) assert.ok(have.has(n), `@container ${n}: no element is named ${n}`);
  const layer = read('src/ui/tests/TestsLayer.tsx');
  assert.match(layer, /instrument-workspace float-ui/); assert.match(layer, /className=\{`dock-pane \$\{cls\}`\} data-pane=\{id\} id=\{leaver == null \? `pane-\$\{id\}` : undefined\}/);
  // the side card says one column the way the original does (.instrument-workspace.side { --one-col: 1 }), and the card hands the original's two sizes to its panes
  assert.match(layer, /side \? ' side' : ''/); assert.match(layer, /--plot-h/); assert.match(layer, /--square-size/);
  // nothing of ours overrides a container on the card or the pane
  // (an instrument that owns its look is a container of its own, its root: ir.css, readouts.css)
  for (const f of ['src/ui/tests/tests.css']) assert.doesNotMatch(read(f), /container(-type|-name)?\s*:/, `${f} sets a container`);
});

test('the belly\'s fluid and the pressure bar are written as the original writes them (translate only)', () => {
  assert.equal(riseTxt(0.5), '0px 50%');
});
