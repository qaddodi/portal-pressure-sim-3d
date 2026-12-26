// The project's rules that do not bend, as one pass over the syntax tree (scripts/lint.mjs runs it, tests/lint-rules.test.ts proves each rule).
// The parser is rolldown's (oxc: it ships with Vite, so nothing new to install, and parses TS/TSX in milliseconds); typescript 7 has no JS syntax-tree API.
// A rule is { applies(path), visit(node) }; a hit is { rule, path, line, text }. A rule whose old hits are still tolerated is in TOUCHED_RULES (a hit on a line you add or change fails); every other rule allows none.
import { readFileSync } from 'node:fs';
import { parseAst } from 'rolldown/parseAst';
import { JUNCTION_PIECES } from '../src/engine/hales/portal/topology.js';
import { FACTS, factKeyOf } from '../src/clinical/facts.ts';
import { knownName } from '../src/shared/debug/flags.ts';

const under = (p, ...dirs) => dirs.some((d) => p === d || p.startsWith(`${d}/`));
// the copied engine and its worker host are not this app's code (and the host has no animation frames)
const vendored = (p) => under(p, 'src/engine');
/** a CSS colour written out: #hex (3, 4, 6 or 8 digits, standing alone or in a style text), or an rgb/rgba/hsl/hsla call with numbers in it */
const RAW_COLOUR = /(^|[\s:,(])#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})(?![0-9a-z_-])|\b(?:rgba?|hsla?)\(\s*[\d.]/i;

/** The surfaces that live outside src/ui/surface/ in one file each (the rest are their own folders: treat, history, compare, why). */
const SURFACE_FILES = new Set(['src/ui/tests/TestsLayer.tsx', 'src/ui/action/ActionCard.tsx', 'src/ui/menu/UMenu.tsx', 'src/ui/search/SearchSheet.tsx', 'src/ui/shell/Pages.tsx',
  'src/ui/bigtime/TimelineSheet.tsx']);

/** The shells' components (src/ui/surface/): a role passed to one is a prop the shell writes on its own box. */
const SHELLS = new Set(['Dialog', 'DialogPage', 'Menu', 'Panel', 'ShellPanel']);

const unwrap = (n) => { while (n && (n.type === 'ParenthesizedExpression' || n.type === 'TSNonNullExpression' || n.type === 'ChainExpression')) n = n.expression; return n; };
/** a number written out: 3, -1.5, +2 */
const numeric = (n) => { n = unwrap(n); return n?.type === 'Literal' && typeof n.value === 'number' || n?.type === 'UnaryExpression' && ['-', '+'].includes(n.operator) && numeric(n.argument); };
/** a.b.c -> 'a.b.c' (this -> 'this'); '' for anything computed */
const dotted = (n) => !n ? '' : n.type === 'Identifier' ? n.name : n.type === 'ThisExpression' ? 'this' : n.type === 'MemberExpression' && !n.computed ? `${dotted(n.object)}.${n.property.name}` : '';
/** the called name: foo() -> 'foo', a.b.foo() -> 'foo' */
const callName = (n) => { n = unwrap(n); if (n?.type !== 'CallExpression') return ''; const c = unwrap(n.callee); return c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' && !c.computed ? c.property.name : ''; };

/** The piece ids the engine's junction table makes (topology.js JUNCTION_PIECES): every id of a split host but the host's own (`IVC_IS_1`, `PVH_L_2`: which stretch of the vein it is
 *  changes whenever a row is added to the table). */
export const NON_HOST_PIECES = new Set(Object.entries(JUNCTION_PIECES).flatMap(([host, ids]) => ids.filter((id) => id !== host)));

/** the source reaches the scene: an import from a scene/ module (the procedures' name table moves nothing), or a call on sceneApi or cel */
const PURE_SCENE = /scene\/procedures\/kit\/procedure-names\.js$/;
const sceneMemo = new Map();
export const reachesScene = (text) => {
  let v = sceneMemo.get(text);
  if (v === undefined) {
    v = [...text.matchAll(/from '([^']+)'/g)].some((m) => /(^|\/)scene\//.test(m[1]) && !PURE_SCENE.test(m[1])) || /\b(sceneApi|cel)\./.test(text);
    if (sceneMemo.size > 64) sceneMemo.clear();
    sceneMemo.set(text, v);
  }
  return v;
};

/** Whether the line at `pos`, or the line above it, says `lint-ok <rule>` (for a strict rule: the rule itself looks, `lintOkAt` below serves the touched ones). */
const lintOkIn = (text, pos, rule) => {
  const a = text.lastIndexOf('\n', pos - 1), b = a < 0 ? -1 : text.lastIndexOf('\n', a - 1), e = text.indexOf('\n', pos);
  return new RegExp(`lint-ok:?\\s+${rule}\\b`).test(text.slice(b + 1, e < 0 ? undefined : e));
};

/** an element's laid-out size or place (reading one forces a layout after a write) */
const LAYOUT_PROP = /^(offset|client|scroll)(Width|Height|Left|Top)$/;

/** the calls that answer "is Reduce Motion on" */
const REDUCED_ASKS = new Set(['reduced', 'reduceMotion', 'reducedMotion', 'lensMotionReduced']);
/** A test that asks whether motion is reduced: a call of one of REDUCED_ASKS, or a flag named for it (`reduce`, `this.reduceMotion`). */
const readsReduce = (x) => REDUCED_ASKS.has(callName(x)) || x.type === 'Identifier' && /^(reduce|reduced|reduceMotion|reducedMotion)$/.test(x.name)
  || x.type === 'MemberExpression' && !x.computed && /^(reduce|reduced|reduceMotion|reducedMotion)$/.test(x.property?.name ?? '');
/** The Reduce Motion branch of a ternary lands the change at once: a step's whole dt (1e6), a whole fraction (1) where the other branch is a step, or 0 ms where the other is a time.
 *  (A 0 that stands for no carry, no slope or no swing is not a jump and is left alone.) */
const valueOf = (n) => { n = unwrap(n); return n.type === 'Literal' ? n.value : n.type === 'UnaryExpression' ? -valueOf(n.argument) : NaN; };
const TIME_NAME = /(^ms$|Ms$|MS$|_MS$|^dur$|Dur$|duration)/;
const landsAtOnce = (c, alt) => {
  if (!numeric(c)) return false;
  const v = Math.abs(valueOf(c));
  if (v === 1e6) return true;
  if (v === 1) return !numeric(alt);
  const top = unwrap(alt), name = (x) => (x.type === 'Identifier' ? x.name : x.type === 'MemberExpression' && !x.computed ? x.property?.name ?? '' : '');
  // (the other branch is itself a time: a name or a call named for one, `ZOOM_MS`, `this.changeMs(to)`, or one times such a name)
  const timed = (x) => TIME_NAME.test(name(x)) || x.type === 'CallExpression' && TIME_NAME.test(callName(x) ?? '') || x.type === 'BinaryExpression' && (timed(unwrap(x.left)) || timed(unwrap(x.right)));
  return v === 0 && timed(top);
};
/** whether `node` or a node under it passes `pred` (not looking inside a node `stop` passes: a function defined in the branch is not the branch) */
const has = (node, pred, stop = /** @type {(node: { type: string }) => boolean} */ (() => false)) => {
  if (!node || typeof node !== 'object') return false;
  if (Array.isArray(node)) return node.some((c) => has(c, pred, stop));
  if (typeof node.type === 'string') { if (pred(node)) return true; if (stop(node)) return false; }
  for (const k of Object.keys(node)) if (k !== 'parent' && node[k] && typeof node[k] === 'object') if (has(node[k], pred, stop)) return true;
  return false;
};

/** Where a custom property may be written on <html> (rule `root-custom-property`): the looks, the boot, the screen's own numbers, the `?safe=` edges. */
const ROOT_VAR_HOMES = ['src/looks', 'src/boot', 'src/entry.ts', 'src/ui/debug/safe-edges.ts'];
const rootMemo = new Map();
/** The names a file binds to the page's root (`const root = document.documentElement`, `root: HTMLElement = document.documentElement`) and to its style (`const st = document.documentElement.style`). */
const rootBindings = (text) => {
  let v = rootMemo.get(text);
  if (!v) {
    v = { roots: new Set(), styles: new Set() };
    for (const m of text.matchAll(/([A-Za-z_$][\w$]*)\s*(?::\s*[\w.<>|]+\s*)?=\s*(?:[\w$]+\.)*documentElement(\.style)?(?![\w$.])/g)) (m[2] ? v.styles : v.roots).add(m[1]);
    for (const m of text.matchAll(/([A-Za-z_$][\w$]*)\s*=\s*(?:[\w$]+\.)*documentElement\.style(?![\w$])/g)) v.styles.add(m[1]);
    if (rootMemo.size > 64) rootMemo.clear();
    rootMemo.set(text, v);
  }
  return v;
};

/** The module a source names in an import, an `export ... from` or a dynamic `import()`: the address as the file writes it, or ''. */
const importedFrom = (n) => {
  const s = n.type === 'ImportDeclaration' || n.type === 'ExportAllDeclaration' || n.type === 'ExportNamedDeclaration' || n.type === 'ImportExpression' ? n.source : null;
  return s?.type === 'Literal' && typeof s.value === 'string' ? s.value : '';
};
/** Where an import goes, as a path from the repository's root (`src/ui/motion.ts` for `../ui/motion.ts` written in src/scene/x.ts), or '' for a package. */
/** A file from before the cut (tests/held-files.json, once named `.copied.`): held per file at its fork-point hits, never judged as new writing. */
const HELD = new Set(JSON.parse(readFileSync(new URL('../tests/held-files.json', import.meta.url), 'utf8')).files);
export const held = (p) => HELD.has(p);
const importTarget = (path, spec) => {
  if (!spec.startsWith('.')) return '';
  const parts = path.split('/').slice(0, -1);
  for (const p of spec.split('/')) { if (p === '..') parts.pop(); else if (p !== '.') parts.push(p); }
  return parts.join('/');
};

/** A module's tier (docs/layers.md): the engine 0; the clock and shared leaves 1; settings, talk state and looks 2; clinical facts 3; boot and offline helpers 4; the scene 5; the decks 6
 *  (a talk is written against the figure's stations and shots); the screen 7; the debug tools and the entry files 8. A file imports from its own tier or below (rule `layer-order`). */
const LAYERS = [['src/engine', 0], ['src/clock', 1], ['src/shared', 1], ['src/state', 2], ['src/looks', 2], ['src/clinical', 3], ['src/boot', 4], ['src/pwa', 4], ['src/scene', 5],
  ['src/decks', 6], ['src/ui/debug', 8], ['src/ui', 7], ['src/debug', 8]];
export const layerOf = (p) => { for (const [d, n] of LAYERS) if (under(p, d) || p.startsWith(`${d}.`)) return n; return 8; };

/** The stores that still have a generic `set(patch)` (rule `store-patch-set`). */
const PATCH_DOORS = new Set(['useBig', 'useLabels', 'useFigure']);

/** The folders and files whose cards follow the model or the case (rule `live-surface`, tests/live-panes.test.ts). */
export const LIVE_SURFACES = ['src/ui/tests/', 'src/ui/compare/', 'src/ui/case/CaseBar.tsx', 'src/ui/case/StopCard.tsx'];
const STORE_HOOKS = new Set(['useCase', 'useEngine', 'useCompare', 'useShell', 'useTests']);

export const RULES = {
  /** No piece id written by hand (27 Nov: "the flow lens, pressure, flow direction and everything else must know where vessel junctions really are"). The engine cuts a vein into
   *  pieces wherever its junction table puts a take-off, so a
   *   literal `PVH_L_1` or `IVC_IS_1` says "the second piece" or "the last piece" of a vein that has one more piece the day a row is added. Name the HOST (`PVH_L`) and ask
    *  scene/anatomy/whole-pieces.ts for its pieces (piecesOf,
   *  firstPieceOf, lastPieceOf, pieceEndingAt). The copied tables (`.copied.`, `.generated.`) are data from before the cut: their hits are held per file against the fork point (fork-counts.mjs). */
  'piece-id-literal': {
    applies: (p) => !vendored(p),
    visit: (n) => n.type === 'Literal' && typeof n.value === 'string' && NON_HOST_PIECES.has(n.value.split('~')[0]),
  },
  /** No custom property written on <html> for anything but the looks and the boot (13 Dec 2026, audit-to-app item 1). A custom property is inherited: one written on the root changes the computed style of
   *  every element under it (about 1,500 on a slide, 97 to 143 ms a restyle on SwiftShader in the audit), so a value that follows content (a card's height, the view, a talk's note room) goes on the few elements
   *  that read it (ui/shell/foot-note.ts publishReaderVar, useReaderVars). A hit: `setProperty` on `document.documentElement.style`, on a name bound to the root
   *  (`const root = document.documentElement`, a parameter that defaults to it) or to its style, for a name that starts with `--` or is not written out. The looks (src/looks), the boot (src/boot, src/entry.ts),
   *  and the `?safe=` edges are the places that may, and so is one line that says `(the screen's own numbers)` (ui/shell/viewport-watch.ts publishScreenVars: what follows the screen, never content). */
  'root-custom-property': {
    applies: (p) => !vendored(p) && !under(p, ...ROOT_VAR_HOMES) && !ROOT_VAR_HOMES.includes(p),
    visit: (n, text) => {
      if (n.type !== 'CallExpression') return false;
      const c = unwrap(n.callee);
      if (c?.type !== 'MemberExpression' || c.computed || c.property?.name !== 'setProperty') return false;
      const name = unwrap(n.arguments[0]);
      if (name?.type === 'Literal' && typeof name.value === 'string' && !name.value.startsWith('--')) return false;
      const o = unwrap(c.object), { roots, styles } = rootBindings(text), d = dotted(o);
      const from = text.lastIndexOf('\n', n.start) + 1, to = text.indexOf('\n', n.start);
      if (text.slice(from, to < 0 ? text.length : to).includes("(the screen's own numbers")) return false;
      return /(^|\.)documentElement\.style$/.test(d) || (o?.type === 'Identifier' && styles.has(o.name)) || (o?.type === 'MemberExpression' && !o.computed && o.property?.name === 'style' && unwrap(o.object)?.type === 'Identifier' && roots.has(unwrap(o.object).name));
    },
  },
  /** One owner per store (13 Dec 2026, review recs 8; docs/store-owners.md). `useX.setState(...)` is the store's own door: only the file that makes the store (`const useX = create(...)`) calls it.
   *  Every other file asks the store for a named change (an action on the store, or a function the store's file exports: `useShell.getState().clearOverlays()`, `setPresetId(id)`), so what may
   *  change a fact is read in one file and a new writer cannot appear at the other end of the tree. A test may still set the state it is checking (the rule reads src/ only). */
  'store-set-state': {
    applies: (p) => !vendored(p),
    visit: (n, text) => {
      if (n.type !== 'CallExpression') return false;
      const c = unwrap(n.callee);
      if (c?.type !== 'MemberExpression' || c.computed || c.property?.name !== 'setState') return false;
      const o = unwrap(c.object);
      return o?.type === 'Identifier' && /^use[A-Z]/.test(o.name) && !new RegExp(`\\b(?:const|let|var)\\s+${o.name}\\s*=\\s*create\\b`).test(text);
    },
  },
  /** Layers (13 Dec 2026, docs/layers.md): the figure (src/scene) is below the screen (src/ui). Nothing in src/scene imports from src/ui: what both need lives in src/shared (pure helpers) or in a store
   *  the scene owns, and the screen reads it from there. 125 imports stood on 13 Dec (docs/layers.md lists what is left); the old ones stand until the line is touched (TOUCHED_RULES), a new one fails. */
  'scene-imports-ui': {
    applies: (p) => under(p, 'src/scene'),
    visit: (n, text, path) => /^src\/ui(\/|$)/.test(importTarget(path, importedFrom(n))),
  },
  /** Debug code stays out of the build's own chunks (20 Dec 2026, docs/layers.md): outside src/debug and src/ui/debug a file names them only by a dynamic `import()` (a chunk fetched on a flag
   *  or a tap) or `import type`; what the app runs on every page lives elsewhere (scene/gl, shared/debug, shared/caught.ts). Strict; tests/boot-entry.test.ts checks the boot entry too. */
  'debug-import': {
    applies: (p) => under(p, 'src') && !under(p, 'src/debug', 'src/ui/debug') && !vendored(p),
    visit: (n, text, path) => {
      if (n.type === 'ImportExpression' || n.importKind === 'type' || n.exportKind === 'type') return false;
      if (n.type === 'ImportDeclaration' && n.specifiers?.length && n.specifiers.every((s) => s.importKind === 'type')) return false;
      return /^src\/(ui\/)?debug(\/|$)/.test(importTarget(path, importedFrom(n)));
    },
  },
  /** The layer order (20 Dec 2026, docs/layers.md): a module imports its own tier or a lower one (`layerOf`). The scene above the screen is `scene-imports-ui`'s; every other upward import
   *  is this one. Old ones stand until their line is touched (TOUCHED_RULES); `import type` and `import()` are not counted. */
  'layer-order': {
    applies: (p) => under(p, 'src') && !vendored(p),
    visit: (n, text, path) => {
      if (n.type === 'ImportExpression' || n.importKind === 'type' || n.exportKind === 'type') return false;
      if (n.type === 'ImportDeclaration' && n.specifiers?.length && n.specifiers.every((s) => s.importKind === 'type')) return false;
      const to = importTarget(path, importedFrom(n));
      if (!to.startsWith('src/') || (under(path, 'src/scene') && under(to, 'src/ui') && !under(to, 'src/ui/debug'))) return false;
      return layerOf(to) > layerOf(path);
    },
  },
  /** The vendored engine is reached through src/engine only (25 Dec review, F1): src/engine/model/<name>.ts carries each of its modules, so a move inside the engine is mended in one file.
   *  Old imports stand until their line is touched (TOUCHED_RULES); `import type` is not counted. */
  'engine-through-facade': {
    applies: (p) => under(p, 'src') && !vendored(p),
    visit: (n, text, path) => n.importKind !== 'type' && n.exportKind !== 'type' && importTarget(path, importedFrom(n)).startsWith('src/engine/hales/'),
  },
  /** src/shared is below the scene and the screen: it imports from neither (strict). */
  'shared-imports-up': {
    applies: (p) => under(p, 'src/shared'),
    visit: (n, text, path) => /^src\/(ui|scene|decks|debug)(\/|$)/.test(importTarget(path, importedFrom(n))),
  },
  /** The patch door (13 Dec 2026, docs/store-owners.md): `useBig`, `useLabels` and `useFigure` (scene/labels) each keep a generic `set(patch)` that does what `setState` does under another name, so a file
   *  that is not the store's own can still write any field. Old callers stand (TOUCHED_RULES: a line you add or change fails); a new write is a named action on the store, like the rest. The rule sees
   *  `useBig.getState().set(...)` and the alias `const set = useBig.getState().set`; a file that makes the store itself is exempt. */
  'store-patch-set': {
    applies: (p) => !vendored(p),
    visit: (n, text) => {
      if (n.type !== 'MemberExpression' || n.computed || n.property?.name !== 'set') return false;
      const g = unwrap(n.object);
      if (g?.type !== 'CallExpression') return false;
      const m = unwrap(g.callee);
      if (m?.type !== 'MemberExpression' || m.computed || m.property?.name !== 'getState') return false;
      const o = unwrap(m.object);
      return o?.type === 'Identifier' && PATCH_DOORS.has(o.name) && !new RegExp(`\\b(?:const|let|var)\\s+${o.name}\\s*=\\s*create\\b`).test(text);
    },
  },
  /** One owner of Esc (16 Dec, review INT-01): a thing that opens over the page asks the layer stack (`openLayer`, src/ui/surface/layers.ts) for Esc; it does not compare a key with 'Escape' in a listener of its own.
   *  A listener added when a popup opens runs after the talk's, so Esc went to the talk (and ended it) or to the card under it, by registration order. The old tests of 'Escape' stand until the line is touched (TOUCHED_RULES);
   *  the pure key tables (keys/keymap.ts, deck/clicker.ts, context-menu/model.ts) and the stack itself are the rule's own ground. */
  'escape-outside-layers': {
    applies: (p) => under(p, 'src/ui') && !under(p, 'src/ui/debug') && !['src/ui/surface/layers.ts', 'src/ui/keys/keymap.ts', 'src/ui/deck/clicker.ts', 'src/ui/shell/context-menu/model.ts'].includes(p),
    visit: (n) => {
      const esc = (x) => { x = unwrap(x); return x?.type === 'Literal' && x.value === 'Escape'; };
      if (n.type === 'BinaryExpression' && ['===', '==', '!==', '!='].includes(n.operator)) return esc(n.left) || esc(n.right);
      return n.type === 'SwitchCase' && esc(n.test);
    },
  },
  /** A held import never keeps a failure: `x ??= import(..).then(..)` caches a rejected promise for the session (From readings stayed dead after one failed load, 19 Dec review D-2). Use `lazyPart` (boot/lazy-part.ts). */
  'cached-import-no-reset': {
    applies: (p) => !vendored(p) && under(p, 'src'),
    visit: (n) => {
      if (n.type !== 'AssignmentExpression' || n.operator !== '??=') return false;
      let c = unwrap(n.right);
      while (c?.type === 'CallExpression') { const f = unwrap(c.callee); c = f?.type === 'MemberExpression' ? unwrap(f.object) : null; }
      return c?.type === 'ImportExpression';
    },
  },
  /** A number's text takes its minus from the one rounding rule (charts/fmt.ts `fmt`): `x.toFixed(1).replace('-', '−')` printed "−0.0" for a value that rounds to zero (19 Dec review D-3). */
  'minus-after-tofixed': {
    applies: (p) => !vendored(p) && under(p, 'src'),
    visit: (n) => {
      if (n.type !== 'CallExpression') return false;
      const f = unwrap(n.callee), a0 = unwrap(n.arguments[0]);
      if (f?.type !== 'MemberExpression' || f.computed || f.property?.name !== 'replace' || a0?.type !== 'Literal' || a0.value !== '-') return false;
      return callName(f.object) === 'toFixed';
    },
  },
  /** The scene draws from `figureMetricsOf(frame)` (engine/figure-frame.ts), never `frame.metrics`: a morph holds that at the last settled patient's so no number a person reads is a blend of two.
   *  A read of a number a person reads says `lint-ok scene-reads-held-metrics: <why>`; the procedure kit and lobule/model.ts (its caller chooses) are not judged. */
  'scene-reads-held-metrics': {
    applies: (p) => under(p, 'src/scene') && !under(p, 'src/scene/procedures/kit') && p !== 'src/scene/lobule/model.ts',
    visit: (n, text) => {
      const isMetrics = (k) => k?.type === 'Identifier' && k.name === 'metrics';
      const reads = (n.type === 'MemberExpression' && (n.computed ? n.property?.type === 'Literal' && n.property.value === 'metrics' : isMetrics(n.property)))
        || (n.type === 'ObjectPattern' && n.properties.some((q) => q.type === 'Property' && !q.computed && isMetrics(q.key)));
      return reads && !lintOkIn(text, n.start, 'scene-reads-held-metrics');
    },
  },
  /** The other side: `figureMetrics` is the live blend for the figure, so a card, pane, chart or deck may never read it. */
  'readable-reads-figure-metrics': {
    applies: (p) => under(p, 'src/ui', 'src/decks'),
    visit: (n) => n.type === 'Identifier' && (n.name === 'figureMetrics' || n.name === 'figureMetricsOf'),
  },
  /** One clock: requestAnimationFrame / cancelAnimationFrame only in src/clock/frame.ts (draw through clock.hold / clock.invalidate / Ease). */
  'raf-outside-clock': {
    applies: (p) => !vendored(p) && p !== 'src/clock/frame.ts',
    visit: (n) => n.type === 'Identifier' && (n.name === 'requestAnimationFrame' || n.name === 'cancelAnimationFrame'),
  },
  /** A name dropped into a sentence goes through the one helper, lcFirst (engine/hales/portal/lc-first.js): a bare `charAt(0).toLowerCase()` made "hVPG at the start" of the study question's
   *  "HVPG at the start" (owner's snapshot review, 12 Dec) and would make "iVC" of a place or "tIPS" of a lens. The helper keeps an acronym or a word with a capital inside as it is. */
  'lower-first-letter': {
    applies: (p) => !vendored(p) && under(p, 'src'),
    visit: (n) => {
      if (n.type !== 'CallExpression' || n.arguments.length) return false;
      const c = unwrap(n.callee);
      if (c?.type !== 'MemberExpression' || c.computed || c.property?.name !== 'toLowerCase') return false;
      const o = unwrap(c.object);
      if (o?.type !== 'CallExpression') return false;
      const f = unwrap(o.callee), a = o.arguments;
      if (f?.type !== 'MemberExpression' || f.computed) return false;
      const zero = (x) => numeric(x) && valueOf(x) === 0, one = (x) => numeric(x) && valueOf(x) === 1;
      return (f.property?.name === 'charAt' && a.length === 1 && zero(a[0])) || (['slice', 'substring', 'substr'].includes(f.property?.name) && a.length === 2 && zero(a[0]) && one(a[1]));
    },
  },
  /** Every frame system says who it is: `clock.on(phase, fn, order, { name })`, so a slow frame in ?perf names the system its time went to (iPhone ?perf, 3 Dec: "most in tween (45 ms)" named none of thirty). */
  'unnamed-system': {
    applies: (p) => !vendored(p) && under(p, 'src'),
    visit: (n) => n.type === 'CallExpression' && dotted(unwrap(n.callee)) === 'clock.on' && n.arguments.length >= 2
      && !(n.arguments[3]?.type === 'ObjectExpression' && n.arguments[3].properties.some((q) => q.key?.name === 'name')),
  },
  /** No `a() || step()`: a step on the right of `||` is skipped when the left is already true, so a system silently stops running (scene/any-moving.ts). (`ready && update()` is a guard, not this bug.) */
  'chained-step': {
    applies: (p) => !vendored(p),
    visit: (n) => n.type === 'LogicalExpression' && n.operator === '||' && /^(step|sync|update)([A-Z0-9]|$)/.test(callName(n.right)),
  },
  /** A stalled frame's motion is capped by the clock's ONE stall rule (`f.motionDt`, or `clock.hitchCap(ms)` for a step that reads the time itself), never by a number typed beside a
   *  time difference: `Math.min(100, now - this.last)` holds a step to 100 ms of page time a frame, so at the page's fast speed (the snapshot's 100x, the audit's 20x) every ease took
   *  speed-times the frames (12 Dec: the disease ease kept the snapshot waiting 293 ms after the slide stood still). Hits: `Math.min` with a typed number and a `now... - x` difference. */
  'fixed-stall-cap': {
    applies: (p) => !vendored(p) && !under(p, 'src/clock') && !held(p),
    visit: (n) => {
      if (n.type !== 'CallExpression' || dotted(unwrap(n.callee)) !== 'Math.min' || !n.arguments.some(numeric)) return false;
      const nowDiff = (x) => {
        x = unwrap(x);
        if (!x || typeof x !== 'object') return false;
        if (x.type === 'BinaryExpression' && x.operator === '-' && /(^|\.)(now|nowMs|wallNow)$/i.test(dotted(unwrap(x.left)))) return true;
        // (a frame's delta by its usual name, `dt` or `dtMs`: the ascites slosh's `Math.min(0.1, Math.max(0, dt))` held the pool to 0.1 s a frame at 100x, 12 Dec)
        if (x.type === 'Identifier' && /^dt(Ms)?$/.test(x.name)) return true;
        if (x.type === 'BinaryExpression' || x.type === 'LogicalExpression') return nowDiff(x.left) || nowDiff(x.right);
        if (x.type === 'CallExpression' && dotted(unwrap(x.callee)) === 'Math.max') return x.arguments.some(nowDiff);
        return false;
      };
      // (a fraction of a timed move, `Math.min(1, (now - t0) / ms)`, is not a stall cap: a cap of 0 or 1 counts only on a time in seconds, divided by 1000)
      const lit = n.arguments.find(numeric), v = unwrap(lit)?.value;
      const perSecond = (x) => { x = unwrap(x); return x?.type === 'BinaryExpression' && x.operator === '/' && unwrap(x.right)?.value === 1000
        || x?.type === 'CallExpression' && x.arguments.some(perSecond); };
      if ((v === 1 || v === 0) && !n.arguments.some(perSecond)) return false;
      return n.arguments.some((x) => !numeric(x) && nowDiff(x));
    },
  },
  /** Time comes from the clock: no performance.now, Date.now, setTimeout or setInterval outside src/clock (the allowance falls with the one-source-of-time work). */
  /** A printed number is rounded once, from the model's own value (design lead, 15 Dec 2026, NUMBERS: the words read 9 where a chart read 10, because 9.46 printed "9.5" on the card and
   *  `paperWhole` rounded that tenth again). `paperWhole` rewrites numbers already in a text, so it may only stand where the raw value is gone; a chart or a figure that has the model's
   *  number prints it with `paperOnce(v, paper, screenText)` (ui/text/tokens.ts). Held on the charts, which always have the model's number; a figure's name text read off the 3D label
   *  (deck/figures/svg.ts) carries its own once-rounded reading (`lab.whole`). A use where no raw value exists says `lint-ok paper-round-twice: <why>`. */
  'paper-round-twice': {
    applies: (p) => !vendored(p) && under(p, 'src/ui/charts'),
    visit: (n) => n.type === 'CallExpression' && unwrap(n.callee)?.type === 'Identifier' && unwrap(n.callee).name === 'paperWhole',
  },
  /** Every name read from the page's address is a row of FLAGS (src/shared/debug/flags.ts): an unlisted one is shut on the released app and reads as a tracking tag at boot (25 Dec review F4, F6). */
  'unknown-flag': {
    applies: (p) => !vendored(p) && under(p, 'src'),
    visit: (n) => {
      if (n.type !== 'CallExpression') return false;
      const c = unwrap(n.callee), a = n.arguments[0];
      if (a?.type !== 'Literal' || typeof a.value !== 'string') return false;
      const raw = c.type === 'MemberExpression' && !c.computed && ['get', 'has'].includes(c.property.name)
        && unwrap(c.object).type === 'NewExpression' && unwrap(c.object).callee.name === 'URLSearchParams';
      return (raw || ['flagValue', 'flagOn', 'flagNumber'].includes(callName(n))) && !knownName(a.value);
    },
  },
  'raw-time': {
    applies: (p) => !vendored(p) && !under(p, 'src/clock'),
    visit: (n) => n.type === 'CallExpression' && ['performance.now', 'Date.now', 'setTimeout', 'setInterval', 'window.setTimeout', 'window.setInterval', 'globalThis.setTimeout', 'globalThis.setInterval'].includes(dotted(unwrap(n.callee))),
  },
  /** One timing table for the camera (camera audit D1 and D4, 3 Dec): a move's time is asked of the rig by kind (sceneApi.goToSlide, goTo's default, rig.moveMs, cameraMsLeft), never typed.
   *  A typed copy went stale twice: the procedure link waited 1250 ms for a 1.5 s dive, and every procedure step glided a fixed 1100 ms whatever its reach. Hits: a number given to
   *  `sceneApi.goTo` as its time, and a `DIVE_MS`, `SHOT_MS`, `CAM_MS` or `CAMERA_MS` written out as a number outside src/scene/camera. */
  'camera-time-copy': {
    applies: (p) => !vendored(p) && !under(p, 'src/scene/camera'),
    visit: (n) => (n.type === 'CallExpression' && dotted(unwrap(n.callee)) === 'sceneApi.goTo' && n.arguments.length >= 3 && numeric(n.arguments[2]))
      || (n.type === 'VariableDeclarator' && n.id?.type === 'Identifier' && /^(DIVE|SHOT|CAM|CAMERA)_MS$/.test(n.id.name) && numeric(n.init)),
  },
  /**
   * A page-only file asks for page-only frames (12-prong review P10-02, 3 Dec): a file under src/ui that does not reach the scene cannot move the figure, so every frame it asks for is for the page
   * (`clock.hold(tag, DOM)`, `clock.invalidate(tag, DOM)`, `clock.frameFor(tag, ms, DOM)`, `new Ease(v, tag, onChange, clock, DOM)`). The default ask redraws the 3D: the scope view during a bleed redrew it
   * at the display's rate. A file that reaches the scene (imports from scene/ or calls sceneApi or cel) keeps the figure ask where the figure moves (the HVPG card's ride); the name table is not the scene.
   */
  'page-ask-without-dom': {
    applies: (p) => under(p, 'src/ui') && !held(p),
    visit: (n, text) => {
      const ask = n.type === 'CallExpression' && ['clock.hold', 'clock.invalidate', 'clock.frameFor'].includes(dotted(unwrap(n.callee)));
      const tween = n.type === 'NewExpression' && n.callee.type === 'Identifier' && n.callee.name === 'Ease';
      if (!ask && !tween) return false;
      if (reachesScene(text)) return false;
      const k = tween ? 4 : dotted(unwrap(n.callee)) === 'clock.frameFor' ? 2 : 1, o = n.arguments[k];
      if (!o) return true;
      if (o.type === 'Identifier') return o.name !== 'DOM';
      if (o.type === 'ObjectExpression') return !o.properties.some((q) => q.key?.name === 'draws' || q.type === 'SpreadElement' && q.argument?.type === 'Identifier' && q.argument.name === 'DOM');
      return false;   // (an options value passed through: its caller chose)
    },
  },
  /** Layout reads go through src/ui/layout-snap.ts (the allowance falls as reads move there). A read is a box (getBoundingClientRect), a computed style, or an offset, client or scroll
   *  size or place (12-prong review P10-11: client* and scroll* were not counted, nor the readBox copies in two other files, which now re-export the one in layout-snap.ts). */
  'layout-read': {
    applies: (p) => !vendored(p) && p !== 'src/ui/layout-snap.ts',
    visit: (n) => (n.type === 'CallExpression' && (callName(n) === 'getBoundingClientRect' || callName(n) === 'getComputedStyle'))
      || (n.type === 'MemberExpression' && !n.computed && LAYOUT_PROP.test(n.property.name)),
  },
  /** No layout read inside a frame system (12-prong review P10-10/11, 3 Dec): a read in a `clock.on(phase, fn)` callback, after the frame's own writes, forces a layout in the frame (the sinusoid's
   *  captions forced one a caption). Read outside the frame, or write all then read all once. The reads through layout-snap.ts (readBox, readRect, readStyle, readMetric) count too. */
  'layout-read-in-frame': {
    applies: (p) => !vendored(p) && under(p, 'src'),
    visit: (n) => {
      if (n.type !== 'CallExpression' || dotted(unwrap(n.callee)) !== 'clock.on' || n.arguments.length < 2) return [];
      const out = [];
      const walk = (x) => {
        if (!x || typeof x !== 'object') return;
        if (Array.isArray(x)) { for (const y of x) walk(y); return; }
        if (x.type === 'CallExpression' && ['getBoundingClientRect', 'getComputedStyle', 'readBox', 'readRect', 'readStyle', 'readMetric'].includes(callName(x))) out.push(x);
        else if (x.type === 'MemberExpression' && !x.computed && LAYOUT_PROP.test(x.property?.name ?? '')) out.push(x);
        for (const k of Object.keys(x)) if (k !== 'type' && k !== 'start' && k !== 'end') walk(x[k]);
      };
      walk(n.arguments[1]);
      return out;
    },
  },
  /** Reduce Motion is read in one place (3 Dec review MOT-02): the media query only in src/ui/a11y/motion.ts (`reduced()`, `reducedOn(win)`, `reducedMql()`). A second read drifts (28 files had their own,
   *  each with its own idea of what to skip). The query string, as a literal or a template, outside src/shared/a11y/ (and its old address src/ui/a11y/) is the hit. */
  'reduced-motion-read': {
    applies: (p) => !vendored(p) && !under(p, 'src/ui/a11y', 'src/shared/a11y'),
    visit: (n) => (n.type === 'Literal' && typeof n.value === 'string' && /^\s*\(\s*prefers-reduced-motion/i.test(n.value))
      || (n.type === 'TemplateElement' && /^\s*\(\s*prefers-reduced-motion/i.test(n.value?.cooked ?? '')),
  },
  /** Reduce Motion is a policy, never a skip (review A8-01, 3 Dec): an `if` whose test asks `reduced()` (or a `reduceMotion()` of the same answer) and whose branch returns, `snap(`s, `apply(1)`s
   *  or `setHand(`s puts a change in place in one frame. Ask src/ui/a11y/motion.ts `motionFor(kind, ms)` and run the change in its Reduce Motion form instead. A ratchet: the allowance only goes down. */
  'reduced-motion-skip': {
    applies: (p) => !vendored(p) && !under(p, 'src/ui/a11y') && !/\.generated\./.test(p) && !held(p),
    visit: (n) => n.type === 'IfStatement' && has(n.test, (x) => REDUCED_ASKS.has(callName(x))) && has(n.consequent, (x) => x.type === 'ReturnStatement'
      || ['snap', 'setHand'].includes(callName(x)) || callName(x) === 'apply' && numeric(x.arguments?.[0]) && x.arguments[0].value === 1, (x) => /Function|ArrowFunction/.test(x.type))
      // (and the ternary form, review 4 Dec M-02: `reduce ? 1e6 : dt`, `reduced() ? 1 : k`, `this.reduceMotion ? 0 : ms` land a change in one frame)
      || n.type === 'ConditionalExpression' && has(n.test, readsReduce) && landsAtOnce(n.consequent, n.alternate),
  },
  /** No new `as never` / `as unknown as` / `as any` / `type X = any`: a cast that hides a type error hides the next one too. */
  'unsafe-cast': {
    applies: (p) => !vendored(p),
    visit: (n) => n.type === 'TSTypeAliasDeclaration' && n.typeAnnotation.type === 'TSAnyKeyword'
      || n.type === 'TSAsExpression' && (['TSNeverKeyword', 'TSAnyKeyword'].includes(n.typeAnnotation.type) || unwrap(n.expression).type === 'TSAsExpression' && unwrap(n.expression).typeAnnotation.type === 'TSUnknownKeyword'),
  },
  /** The figure's draw order and stencil bits are declared once, in src/scene/compositor.ts (GFX-01, GFX-11): no bare number assigned to a `renderOrder`, and none to a stencil ref or mask
   *  (a stencil bit with two owners leaks from one pass into the next; a render order written where it is used is the 51 numbers that nobody owned). Use ORDER / organOrder / STENCIL. */
  'render-order-literal': {
    applies: (p) => !vendored(p) && p !== 'src/scene/compositor.ts',
    visit: (n) => n.type === 'AssignmentExpression' && n.operator === '=' && n.left.type === 'MemberExpression' && !n.left.computed && n.left.property.name === 'renderOrder' && numeric(n.right),
  },
  'stencil-bit-literal': {
    applies: (p) => !vendored(p) && p !== 'src/scene/compositor.ts',
    visit: (n) => n.type === 'AssignmentExpression' && n.operator === '=' && n.left.type === 'MemberExpression' && !n.left.computed
      && ['stencilRef', 'stencilFuncMask', 'stencilWriteMask'].includes(n.left.property.name) && numeric(n.right) && !(n.right.type === 'Literal' && n.right.value === 0),
  },
  /** The labels are over every device, always (owner, 2 Dec 2026: "the scope is on TOP of the labels; WRONG"). The label layer is DOM above the figure's canvas, so nothing in the scene can draw over it; the one way a device ever
   *  did was a clip-path cut into the label layer along the device's outline (the old labels/probe-cover.ts). No code under src/scene/labels sets a `clipPath`: a device that is in the way is a claim the labels keep clear of
   *  (devices/probes/cover.ts ringsClaims), never a hole in the text. */
  'label-layer-clip': {
    applies: (p) => under(p, 'src/scene/labels'),
    visit: (n) => n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && !n.left.computed && n.left.property.name === 'clipPath',
  },
  /** One background slot: requestIdleCallback / cancelIdleCallback only in src/clock/idle.ts (ask for background time with whenQuiet: it never runs while anything moves or a finger is down). */
  'raw-idle': {
    applies: (p) => !vendored(p) && p !== 'src/clock/idle.ts',
    visit: (n) => n.type === 'Identifier' && (n.name === 'requestIdleCallback' || n.name === 'cancelIdleCallback'),
  },
  /** A card's readiness waits (its stand-still, the crash net) are on the page's REAL work (a layout, a measure, a font), so the layer never waits or reads time on the scaled page clock: the audit's speed mode shrank
   *  the 120 ms stand-still to 2 ms and let cards in half-measured. Use clock.afterReal / clock.nowReal (tests/card-readiness-real-time.test.ts). */
  'card-wait-page-time': {
    applies: (p) => p === 'src/ui/cards/CardLayer.tsx',
    visit: (n) => n.type === 'CallExpression' && ['clock.after', 'clock.now', 'clock.every'].includes(dotted(unwrap(n.callee))),
  },
  /** A timeout raced against outside work is REAL time. `Promise.race([work, new Promise(r => clock.after(r, ms))])` bounds work the page does not drive (the network, a decode, the fonts, the second engine), and
   *  `clock.after` is page time, which the audit's speed mode runs N times faster: the bound fires N times early and a capture reports a picture "did not load" for a file the site serves (capture 414a0ce2, MASLD 3).
   *  Use clock.afterReal; a race between the page's OWN tweens (both legs page time) keeps `// (page time: why)` on the line above or the same line. (tests/outside-waits-real.test.ts lists the known sites.) */
  'race-page-time': {
    applies: (p) => !vendored(p) && !under(p, 'src/clock'),
    visit: (n, text) => {
      if (n.type !== 'CallExpression' || dotted(unwrap(n.callee)) !== 'Promise.race') return [];
      const lineStart = text.lastIndexOf('\n', n.start - 1) + 1, prevStart = text.lastIndexOf('\n', Math.max(0, lineStart - 2)) + 1;
      const end = text.indexOf('\n', n.end), nearby = text.slice(prevStart, end < 0 ? text.length : end);
      if (nearby.includes('(page time')) return [];
      const out = [];
      const walk = (x) => {
        if (!x || typeof x !== 'object') return;
        if (Array.isArray(x)) { for (const y of x) walk(y); return; }
        if (x.type === 'CallExpression' && dotted(unwrap(x.callee)) === 'clock.after') out.push(x);
        for (const k of Object.keys(x)) if (k !== 'type' && k !== 'start' && k !== 'end') walk(x[k]);
      };
      walk(n.arguments);
      return out;
    },
  },
  /** A GLSL tanh takes a clamped argument (14 Dec): tanh of a large number overflows to NaN on SwiftShader and some drivers (exp(2x) / exp(2x) is inf / inf), so the Blood origin lanes drew every
   *  mixed vein black in the printed notes. Write `tanh(clamp(x, lo, hi))`; past 10 the answer is 1 to float precision. */
  'glsl-tanh-unclamped': {
    applies: (p) => !vendored(p),
    visit: (n) => n.type === 'TemplateElement' && /(^|[^.\w])tanh\((?!\s*clamp\()/.test(n.value.raw),
  },
  /** Every shader material is named: the late-program row of ?perf and the audit name a program by `material.name` (three.js WebGLPrograms), so an unnamed one shows only as "program" and cannot be traced to its owner. */
  'unnamed-shader': {
    applies: (p) => !vendored(p),
    visit: (n) => n.type === 'NewExpression' && n.callee.type === 'Identifier' && (n.callee.name === 'ShaderMaterial' || n.callee.name === 'RawShaderMaterial')
      && !(n.arguments[0]?.type === 'ObjectExpression' && n.arguments[0].properties.some((q) => q.type === 'Property' && !q.computed && (q.key.name === 'name' || q.key.value === 'name'))),
  },
  /** One way to change the patient's parameters: src/engine/params-send.ts (sendParams). A raw `{ type: 'setParams' }` message reaches the worker but not the page's copy the figure draws from. */
  'raw-setparams': {
    applies: (p) => !under(p, 'src/engine/hales') && p !== 'src/engine/params-send.ts',
    visit: (n) => n.type === 'Property' && !n.computed && (n.key.name === 'type' || n.key.value === 'type') && n.value.type === 'Literal' && n.value.value === 'setParams',
  },
  /** A message to the engine is never dropped (review 3 Dec, CH-17): `try { engine().send(m) } catch {}` threw the message away while the worker was still booting, after the caller had
   *  marked it sent, so a talk opened by a link could show the wrong patient under its slide. Send with `sendEngine(m)` (engine/boot.ts): it holds the message until the engine is up. */
  'swallowed-engine-send': {
    applies: (p) => !under(p, 'src/engine'),
    // (a try whose only job is the send; a try around requests that may fail, with a send among them, is a different thing and is left alone)
    visit: (n) => {
      if (n.type !== 'TryStatement' || !n.handler || n.block.body.length !== 1) return false;
      const st = n.block.body[0], c = st.type === 'ExpressionStatement' ? unwrap(st.expression) : null;
      if (c?.type !== 'CallExpression') return false;
      const f = unwrap(c.callee);
      return f?.type === 'MemberExpression' && !f.computed && f.property.name === 'send' && callName(f.object) === 'engine';
    },
  },
  /** Rules of hooks, the part that breaks silently (16 Dec review, PROC-08): the project has no ESLint installed, so `react-hooks/rules-of-hooks` never ran and 130 `eslint-disable` comments guarded nothing. A hook (`use…`) called after
   *  an early `return` of its component or hook changes the number of hooks between renders (React throws, or reads another hook's slot): Chart.tsx called `useMemo` after its paper-branch return. Hit: a `use[A-Z]…(` call, not inside a closure,
   *  that follows (at the function's top level) a statement that can return. Only functions named like a component (Capital) or a hook (`use…`). */
  'hook-after-return': {
    applies: (p) => !vendored(p) && /\.(tsx?|jsx?)$/.test(p),
    visit: (n) => {
      let name = '', fn = null;
      if (n.type === 'FunctionDeclaration') { name = n.id?.name ?? ''; fn = n; }
      else if (n.type === 'VariableDeclarator' && n.id?.type === 'Identifier') { const f = unwrap(n.init); if (f && (f.type === 'ArrowFunctionExpression' || f.type === 'FunctionExpression')) { name = n.id.name; fn = f; } }
      if (!fn || !/^([A-Z]|use[A-Z])/.test(name) || fn.body?.type !== 'BlockStatement') return null;
      const isFn = (x) => x.type === 'FunctionDeclaration' || x.type === 'FunctionExpression' || x.type === 'ArrowFunctionExpression';
      const returns = (x) => { if (!x || typeof x.type !== 'string' || isFn(x)) return false; if (x.type === 'ReturnStatement') return true; for (const k in x) { const v = x[k]; if (Array.isArray(v) ? v.some((c) => c && returns(c)) : v && typeof v.type === 'string' && returns(v)) return true; } return false; };
      const hooks = (x, out) => { if (!x || typeof x.type !== 'string' || isFn(x)) return out; if (x.type === 'CallExpression' && /^use[A-Z]/.test(callName(x))) out.push(x); for (const k in x) { const v = x[k]; if (Array.isArray(v)) v.forEach((c) => hooks(c, out)); else if (v && typeof v.type === 'string') hooks(v, out); } return out; };
      const body = fn.body.body, first = body.findIndex((st) => returns(st));
      if (first < 0) return null;
      // (a hook inside the statement that returns runs on every render up to its return; only the statements after it can be skipped)
      const later = body.slice(first + 1).flatMap((st) => hooks(st, []));
      return later.length ? later : null;
    },
  },
  /** Plan 38 G6: a subscription made inside a function must be kept to be removed. A `.subscribe(`, `onFrame(`, `clock.on(`, `lookGlide.watch(` or `onParamsChange(` call used as a statement inside a function body
   *  throws its remover away; mark the ones that live for the page with `// (lives for the page)` on the line. A useEffect that adds an event listener and returns nothing never removes it. */
  'discarded-unsubscribe': {
    applies: (p) => !vendored(p),
    visit: (n, text) => {
      const out = [];
      const lineEnd = (pos) => { const e = text.indexOf('\n', pos); return e < 0 ? text.length : e; };
      const marked = (st) => text.slice(st.start, lineEnd(st.end)).includes('(lives for the page)');
      const fn = n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression' || n.type === 'ArrowFunctionExpression';
      if (fn && n.body?.type === 'BlockStatement') {
        for (const st of n.body.body) {
          if (st.type !== 'ExpressionStatement') continue;
          const e = unwrap(st.expression);
          if (e?.type === 'CallExpression' && ['subscribe', 'onFrame', 'onParamsChange', 'watch'].includes(callName(e)) && (callName(e) !== 'onFrame' || unwrap(e.callee).type === 'Identifier') && (callName(e) !== 'watch' || dotted(unwrap(e.callee)) === 'lookGlide.watch') && !marked(st)) out.push(st);
          else if (e?.type === 'CallExpression' && dotted(unwrap(e.callee)) === 'clock.on' && !marked(st)) out.push(st);
        }
      }
      if (n.type === 'CallExpression' && ['useEffect', 'useLayoutEffect'].includes(callName(n))) {
        const cb = unwrap(n.arguments[0]);
        if (cb && (cb.type === 'ArrowFunctionExpression' || cb.type === 'FunctionExpression') && cb.body?.type === 'BlockStatement') {
          const adds = cb.body.body.find((st) => st.type === 'ExpressionStatement' && callName(st.expression) === 'addEventListener');
          if (adds && !cb.body.body.some((st) => st.type === 'ReturnStatement') && !marked(adds)) out.push(adds);
        }
      }
      return out;
    },
  },
  /** A block never calls one of its own functions before a `const` or `let` that function reads has run (4 Dec: the Sinusoid's captions' effect called `putVars()`, which cleared
   *  `sizes`, 75 lines above `const sizes`: "Cannot access 'sizes' before initialization" on every mount, and the crash net round the label layers dropped every figure name in the app).
   *  The typecheck cannot see it, the read is inside a closure. Hit: a call at a block's top level (not inside a closure of its own) to a function of that block whose body reads, itself
   *  or through another function of the block it calls, a name declared by a later `const`/`let` of the same block. */
  'use-before-declare': {
    applies: (p) => !vendored(p),
    visit: (n) => {
      const body = n.type === 'BlockStatement' || n.type === 'Program' ? n.body : null;
      if (!body) return null;
      const lexAt = new Map(), fns = new Map();
      body.forEach((st, i) => {
        const d0 = st.type === 'ExportNamedDeclaration' ? st.declaration : st;
        if (d0?.type === 'VariableDeclaration' && (d0.kind === 'const' || d0.kind === 'let')) {
          for (const d of d0.declarations) {
            if (d.id?.type !== 'Identifier') continue;
            if (!lexAt.has(d.id.name)) lexAt.set(d.id.name, i);
            const init = unwrap(d.init);
            if (init && (init.type === 'ArrowFunctionExpression' || init.type === 'FunctionExpression')) fns.set(d.id.name, init);
          }
        } else if (d0?.type === 'FunctionDeclaration' && d0.id) fns.set(d0.id.name, d0);
      });
      if (!fns.size) return null;
      const readsOf = (root) => {
        const out = new Set();
        const go = (x, parent, key) => {
          if (!x || typeof x.type !== 'string' || x.type.startsWith('TS')) return;
          if (x.type === 'Identifier') {
            const prop = parent && ((parent.type === 'MemberExpression' && key === 'property' && !parent.computed) || (parent.type === 'Property' && key === 'key' && !parent.computed && !parent.shorthand));
            if (!prop) out.add(x.name);
          }
          for (const k in x) { if (k === 'typeAnnotation' || k === 'returnType' || k === 'typeParameters') continue; const v = x[k]; if (Array.isArray(v)) { for (const c of v) go(c, x, k); } else if (v && typeof v.type === 'string') go(v, x, k); }
        };
        go(root, null, '');
        // (a name the function binds itself, a parameter or a local of its own anywhere inside it, is not the block's later name)
        const own = new Set();
        const bind = (pat) => {
          if (!pat) return;
          if (pat.type === 'Identifier') own.add(pat.name);
          else if (pat.type === 'ObjectPattern') for (const q of pat.properties) bind(q.type === 'RestElement' ? q.argument : q.value);
          else if (pat.type === 'ArrayPattern') for (const q of pat.elements) bind(q);
          else if (pat.type === 'AssignmentPattern') bind(pat.left);
          else if (pat.type === 'RestElement') bind(pat.argument);
        };
        const binds = (x) => {
          if (!x || typeof x.type !== 'string' || x.type.startsWith('TS')) return;
          if (x.type === 'VariableDeclarator') bind(x.id);
          if (x.type === 'FunctionDeclaration' && x.id) own.add(x.id.name);
          if ((x.type === 'ArrowFunctionExpression' || x.type === 'FunctionExpression' || x.type === 'FunctionDeclaration')) for (const q of x.params) bind(q);
          if (x.type === 'CatchClause') bind(x.param);
          for (const k in x) { const v = x[k]; if (Array.isArray(v)) { for (const c of v) binds(c); } else if (v && typeof v.type === 'string') binds(v); }
        };
        binds(root);
        for (const o of own) out.delete(o);
        return out;
      };
      const memo = new Map();
      const deep = (name, seen = new Set()) => {
        if (memo.has(name)) return memo.get(name);
        const out = new Set();
        if (seen.has(name)) return out;
        seen.add(name);
        for (const r of readsOf(fns.get(name))) { out.add(r); if (fns.has(r) && r !== name) for (const x of deep(r, seen)) out.add(x); }
        memo.set(name, out);
        return out;
      };
      const hits = [];
      body.forEach((st, i) => {
        const calls = [];
        // (a nested block that declares a function of the same name calls its own, not the outer one)
        const declaredIn = (b) => new Set(b.body.flatMap((q) => q.type === 'VariableDeclaration' ? q.declarations.map((d) => d.id?.name).filter(Boolean) : q.type === 'FunctionDeclaration' && q.id ? [q.id.name] : []));
        const find = (x, shadow) => {
          if (!x || typeof x.type !== 'string') return;
          if (['ArrowFunctionExpression', 'FunctionExpression', 'FunctionDeclaration', 'ClassDeclaration', 'ClassExpression'].includes(x.type)) return;
          if (x.type === 'BlockStatement') shadow = new Set([...shadow, ...declaredIn(x)]);
          if (x.type === 'CallExpression') { const c = unwrap(x.callee); if (c?.type === 'Identifier' && fns.has(c.name) && !shadow.has(c.name)) calls.push(c.name); }
          for (const k in x) { const v = x[k]; if (Array.isArray(v)) { for (const c of v) find(c, shadow); } else if (v && typeof v.type === 'string') find(v, shadow); }
        };
        find(st, new Set());
        if (calls.some((c) => [...deep(c)].some((r) => (lexAt.get(r) ?? -1) > i))) hits.push(st);
      });
      return hits;
    },
  },
  /** An R3F <Canvas> never runs its own loop: frameloop="never" and the clock's bridge inside it. */
  'canvas-own-loop': {
    applies: (p) => !vendored(p) && p.endsWith('.tsx'),
    visit: (n) => n.type === 'JSXOpeningElement' && n.name.type === 'JSXIdentifier' && n.name.name === 'Canvas'
      && !n.attributes.some((a) => a.type === 'JSXAttribute' && a.name.name === 'frameloop' && a.value?.type === 'Literal' && a.value.value === 'never'),
  },
  /** A slider keeps its element for the whole drag: a range input (or a component named Slider / Range / SliderCtl) is never keyed by a computed value (`key={c.id + d}`, a template). The key changes when
   *  the value does, React remounts the input under the finger, and the browser drops the drag (TIPS Diameter, 26 Nov 2026: the user had to grab it again at every step). Key by a stable id or the list index only. */
  'slider-key-by-value': {
    applies: (p) => !vendored(p) && p.endsWith('.tsx'),
    visit: (n) => {
      if (n.type !== 'JSXOpeningElement' || n.name.type !== 'JSXIdentifier') return [];
      const range = n.name.name === 'input' && n.attributes.some((a) => a.type === 'JSXAttribute' && a.name.name === 'type' && a.value?.value === 'range');
      if (!range && !/(Slider|Range)/.test(n.name.name)) return [];
      return n.attributes.filter((a) => a.type === 'JSXAttribute' && a.name.name === 'key' && a.value?.type === 'JSXExpressionContainer'
        && ['BinaryExpression', 'TemplateLiteral', 'CallExpression', 'ConditionalExpression', 'LogicalExpression'].includes(unwrap(a.value.expression).type));
    },
  },
  /** One door to the anatomy (anatomy integration plan, phase 1, 24 Nov 2026): where organs and vessels are is read from src/scene/anatomy/source.ts only, so the new placement replaces the
   *  data in one place. No file outside src/scene/anatomy imports the copied courses (vessels/paths.ts) or the decks' region boxes (regions.generated.ts, regions.ts). */
  'anatomy-through-source': {
    applies: (p) => !vendored(p) && under(p, 'src') && !under(p, 'src/scene/anatomy'),
    visit: (n, text, path) => (n.type === 'ImportDeclaration' || n.type === 'ExportNamedDeclaration' || n.type === 'ExportAllDeclaration' || n.type === 'ImportExpression')
      && typeof n.source?.value === 'string' && /^src\/(scene\/vessels\/paths|decks\/(hp\/regions|ag\/regions\.generated))(\.ts)?$/.test(importTarget(path, n.source.value)),
  },
  /** One map between the figure and the scene (27 Nov audit): src/scene/figure-frame.ts owns the origin (700, 556), scale (300). The origin's y, 556, is written nowhere else, in a number or in a
   *  shader string: a second copy of the map is how a plate point ends up laid on the 3D one by a moved map (spleen caliper, marks). Import x3, y3, xPlane, yPlane, ORIGIN_PLANE. */
  'plate-map-literal': {
    applies: (p) => !vendored(p) && under(p, 'src') && p !== 'src/scene/figure-frame.ts',
    visit: (n) => (n.type === 'Literal' && (n.value === 556 || (typeof n.value === 'string' && /(^|[^\d.])556(\.0)?($|[^\d])/.test(n.value))))
      || (n.type === 'TemplateElement' && /(^|[^\d.])556(\.0)?($|[^\d])/.test(n.value?.raw ?? '')),
  },
  /** The ENGINE decides "this patient's HVPG is not measurable" (6 Dec 2026, hales-engine PR 35: metrics and fingerprints hvpgValid, hvpgReason), and every surface asks src/engine/hv-flag.ts
   *  hvpgNotMeasurable of the record it holds. No file of the app decides it from the parameters: none imports or calls the engine's parameter rules `hvBlocked` (the right vein's clot at 0.8)
   *  or `hvMeasure`, which the engine's own reading no longer follows (it reads the middle vein when the right one is shut). The TIPS route's check of the right vein its tract is made
   *  through (proc-anim.js rhvShut) is another question and the one file allowed hvMeasure. tests/hvpg-engine-validity.test.ts holds the engine side. */
  /** One gap helper (bug hunt 4 Dec, S-5): a gradient the screen prints (the PPG or PSG, portal vein minus the IVC; the HVPG, wedged minus free) is the difference of the two readings at a tenth
   *  each (text/line.ts tenthGap), so it never differs by a tenth from the two numbers printed beside it. A raw `pv - ivc` in the UI (the Chart's TIPS row printed 4.5 where its pin line said 4.4)
   *  is caught: a subtraction whose right side reads the IVC or the free hepatic pressure and whose left side does not read the same one (`now.fhvp - was.fhvp` is a change, not a gradient). */
  'raw-gap': {
    applies: (p) => under(p, 'src/ui') && !under(p, 'src/ui/debug'),
    visit: (n, text) => {
      if (n.type !== 'BinaryExpression' || n.operator !== '-') return false;
      const r = /\b(ivc|fhvp)\b/i.exec(text.slice(n.right.start, n.right.end));
      return !!r && !new RegExp(`\\b${r[1]}\\b`, 'i').test(text.slice(n.left.start, n.left.end));
    },
  },
  'hv-blocked-direct': {
    // (src/engine/ too, but for the pinned engine copy itself: hv-flag.ts and the store are where a guess would hide)
    applies: (p) => under(p, 'src') && !under(p, 'src/engine/hales'),
    visit: (n, _text, p) => {
      const banned = (name) => name === 'hvBlocked' || (name === 'hvMeasure' && !String(p ?? '').endsWith('src/scene/procedures/kit/proc-anim.js'));
      if (n.type === 'ImportDeclaration' && /pressure-cuts(\.js)?$/.test(String(n.source?.value))) return n.specifiers.some((s) => s.type === 'ImportSpecifier' && banned(s.imported?.name ?? s.imported?.value));
      return n.type === 'CallExpression' && n.callee?.type === 'MemberExpression' && !n.callee.computed && banned(n.callee.property?.name);
    },
  },
  /** One shell per kind of surface (menu unification, reports/menu-unification.md section 5): a dialog's or a menu's role, `aria-modal` and the sheet's grab bar (`sh-grabbar`) are written only
   *  in src/ui/surface/ (Menu.tsx, Panel.tsx and usePanelShell, Dialog.tsx, parts.tsx GrabBar), so a new menu, panel or dialog cannot be hand-built again: it renders through its kind's shell.
   *  A selector that only reads a role (`'[role="dialog"]'` in a closest()) is not one. The exceptions, each with its reason:
   *    src/ui/tests/ir/TipsView.tsx  role="menu": the TIPS views menu is a small inline menu inside its Tests pane (SURFACES 'tips-views'), closed by the shared outside press;
   *    src/ui/shell/context-menu/ContextMenu.tsx  role="menu": the figure's right-click menu stands at the pointer, not at an opener the shell can place it by (Menu.tsx places by a button); it is closed by the shared outside press, a scrim (a finger's sheet) and Esc;
   *    src/ui/debug/                 the debug tools' own pages (the feedback packet sheet) are not the app's surfaces and never ship in a lesson. */
  'surface-outside-shell': {
    applies: (p) => under(p, 'src/ui') && !under(p, 'src/ui/surface') && !under(p, 'src/ui/debug'),
    visit: (n, _text, p) => {
      const roles = p === 'src/ui/tests/ir/TipsView.tsx' || p === 'src/ui/shell/context-menu/ContextMenu.tsx' ? ['dialog', 'alertdialog'] : ['dialog', 'alertdialog', 'menu'];
      const lit = (v) => {
        v = unwrap(v?.type === 'JSXExpressionContainer' ? v.expression : v);
        return v?.type === 'Literal' ? v.value : v?.type === 'TemplateLiteral' ? v.quasis.map((q) => q.value.raw).join(' ') : null;
      };
      if (n.type === 'JSXOpeningElement') {
        // (a role handed to a shell, `<Dialog role="alertdialog">`, is the shell's to write)
        const toShell = n.name.type === 'JSXIdentifier' && SHELLS.has(n.name.name);
        return n.attributes.filter((a) => {
          if (a.type !== 'JSXAttribute' || a.name.type !== 'JSXIdentifier') return false;
          const name = a.name.name, v = lit(a.value);
          if (name === 'role') return !toShell && roles.includes(v);
          if (name === 'aria-modal') return true;
          return name === 'className' && typeof v === 'string' && /(^|\s)sh-grabbar(\s|$)/.test(v);
        });
      }
      // (a role written by hand outside JSX: an element's setAttribute, or an object of attributes to spread)
      if (n.type === 'CallExpression' && callName(n) === 'setAttribute') {
        const [k, v] = n.arguments.map(lit);
        return k === 'aria-modal' || (k === 'role' && roles.includes(v));
      }
      return n.type === 'Property' && !n.computed && (n.key.name === 'role' || n.key.value === 'role') && roles.includes(lit(n.value));
    },
  },
  /** One way to say "this control opens a surface" (UI production audit W7, 2 Dec 2026): `data-opens`, `aria-haspopup`, `aria-expanded` and `aria-controls` are written by `opener(surface, open)`
   *  (src/ui/surface/kinds.ts) and nowhere else, so a menu opener on the top bar, the thumb bar, the presenter pill or the timeline never says it its own way. A `data-opens` typed in JSX is flagged,
   *  and so is a literal `aria-haspopup` of menu, dialog or true (every shell box is `role="dialog"`: a control that promises "menu" lies about it). A listbox is not a surface of the shell, and the
   *  TIPS views list (src/ui/tests/ir/TipsView.tsx) is its own inline menu: both keep their own. */
  'opener-literal': {
    applies: (p) => under(p, 'src/ui') && !under(p, 'src/ui/debug'),
    visit: (n, _text, p) => {
      if (n.type !== 'JSXOpeningElement') return [];
      return n.attributes.filter((a) => {
        if (a.type !== 'JSXAttribute' || a.name.type !== 'JSXIdentifier') return false;
        if (a.name.name === 'data-opens') return true;
        if (a.name.name !== 'aria-haspopup') return false;
        const v = unwrap(a.value?.type === 'JSXExpressionContainer' ? a.value.expression : a.value);
        const lit = v?.type === 'Literal' ? v.value : null;
        return ['menu', 'dialog', 'true'].includes(lit) && !(lit === 'menu' && p === 'src/ui/tests/ir/TipsView.tsx');
      });
    },
  },
  /** One answer to "is this surface a sheet?" (menu unification stage 0, surface/mode.ts): a file that renders a surface (it imports the menu, panel or dialog shell, the panel head or
   *  usePanelShell, or it is in src/ui/surface/) never imports the five old rules that disagreed on a phone held sideways (STACK_MQ, THUMB_MQ / isThumb / useThumb, usesBottomBar, onPhone,
   *  frameIsSheet). It asks sheetMode(), surfaceModeNow() or useSurfaceMode(). A file that decides something else (the top bar's layout, the dock, the figure's room) and renders no surface
   *  may still read the bars' layout (shell/room.ts, shell/thumb.ts). */
  'one-sheet-rule': {
    applies: (p) => under(p, 'src/ui') && p !== 'src/ui/surface/mode.ts',
    visit: (n, _text, p) => {
      if (n.type !== 'Program') return [];
      const imps = n.body.filter((x) => x.type === 'ImportDeclaration');
      const shell = (x) => /(^|\/)surface\/(Panel|Menu|Dialog|PanelHead)(\.tsx)?$/.test(x.source.value)
        || (/(^|\/)surface\/wire(\.ts)?$/.test(x.source.value) && x.specifiers.some((q) => (q.imported?.name ?? q.imported?.value) === 'usePanelShell'));
      if (!under(p, 'src/ui/surface') && !imps.some(shell)) return [];
      const OLD = ['STACK_MQ', 'THUMB_MQ', 'isThumb', 'useThumb', 'usesBottomBar', 'onPhone', 'frameIsSheet'];
      return imps.flatMap((x) => x.specifiers.filter((q) => q.type === 'ImportSpecifier' && OLD.includes(q.imported?.name ?? q.imported?.value)));
    },
  },
  /** One motion set (menu unification, section 3.2): a surface's times come from ui/motion.ts (D_FLIP, D_SMALL, D_SURFACE, LEAVE_SLACK_MS) or surface/motion.ts (leaveMs, leaveCss and the
   *  surfaces' named own-pace times), never a millisecond count written where it is used. In src/ui/surface/ and the surface files (Treat, the Tests layer, History, Compare, Why, the
   *  action card, the main menu, Search, the pages, the timeline chart) no number of milliseconds is passed to clock.after, usePresence or an animate() duration, or given to a `*_MS`
   *  const. A token scaled by a factor (`D_SMALL * 0.6`) is a token; a token with ms added (`D_SMALL + 40`) is not. 0 (the next turn) is no duration. The copied files keep theirs. */
  'surface-motion-tokens': {
    applies: (p) => p !== 'src/ui/surface/motion.ts' && p !== 'src/ui/surface/gesture.ts'
      && (under(p, 'src/ui/surface', 'src/ui/treat', 'src/ui/history', 'src/ui/compare', 'src/ui/why') || SURFACE_FILES.has(p)),
    visit: (n) => {
      const ms = (e) => {
        e = unwrap(e);
        if (!e) return false;
        if (e.type === 'Literal') return typeof e.value === 'number' && e.value !== 0;
        if (e.type === 'BinaryExpression' && (e.operator === '+' || e.operator === '-')) return ms(e.left) || ms(e.right);
        return e.type === 'ConditionalExpression' ? ms(e.consequent) || ms(e.alternate) : false;
      };
      if (n.type === 'VariableDeclarator') return n.id.type === 'Identifier' && /_MS$/.test(n.id.name) && ms(n.init);
      if (n.type !== 'CallExpression') return false;
      const name = callName(n), at = n.arguments[1];
      if (dotted(unwrap(n.callee)) === 'clock.after' || name === 'usePresence') return ms(at);
      if (name !== 'animate') return false;
      const o = unwrap(at);
      return ms(o) || (o?.type === 'ObjectExpression' && o.properties.some((q) => q.type === 'Property' && !q.computed && q.key.name === 'duration' && ms(q.value)));
    },
  },
  /** A timed glide reads the one stall rule's time line, `clock.motionAt()` or `f.motionDt` (19 Dec review A-1): `(clock.now() - t0) / ms` jumps the picture on a stalled frame.
   *  A wait that is not a glide says `lint-ok raw-glide-time: <why>`. */
  'raw-glide-time': {
    applies: (p) => !vendored(p) && !under(p, 'src/clock', 'src/debug', 'src/ui/debug'),
    visit: (n) => {
      if (n.type !== 'BinaryExpression' || n.operator !== '/') return false;
      const l = unwrap(n.left);
      return l?.type === 'BinaryExpression' && l.operator === '-' && unwrap(l.left)?.type === 'CallExpression' && dotted(unwrap(unwrap(l.left).callee)) === 'clock.now';
    },
  },
  /** One motion vocabulary (19 Dec review R1): a motion time, curve or stall cap is built from src/shared/motion.ts and MOTION_HITCH_MS, never typed beside the code that moves.
   *  Old hits stand until the line is touched (TOUCHED_RULES); a deliberate own pace says `lint-ok motion-literal: own pace, <why>`. */
  'motion-literal': {
    applies: (p) => !vendored(p) && p !== 'src/shared/motion.ts' && !under(p, 'src/clock', 'src/debug', 'src/ui/debug') && !held(p),
    visit: (n) => {
      if ((n.type === 'Literal' && typeof n.value === 'string' && n.value.includes('cubic-bezier(')) || (n.type === 'TemplateElement' && n.value?.raw?.includes('cubic-bezier('))) return true;
      if (n.type === 'VariableDeclarator') return n.id?.type === 'Identifier' && /^[A-Z_]*(FADE|GLIDE|EASE|SLIDE|ZOOM|SHUT|SHEET|DOCK|EXIT|DIP|SWAP|LEAVE|ARRIVE|ENTER|OPEN|CLOSE)[A-Z_]*_MS$/.test(n.id.name) && numeric(n.init);
      if (n.type !== 'CallExpression') return false;
      const d = dotted(unwrap(n.callee)), name = callName(n);
      if (d === 'clock.hitchCap') return numeric(n.arguments[0]);
      if (name === 'fadeRate') return numeric(n.arguments[0]);
      if (name === 'motionFor') return numeric(n.arguments[1]);
      const timed = (o, key) => { o = unwrap(o); return o?.type === 'ObjectExpression' && o.properties.some((q) => q.type === 'Property' && !q.computed && q.key?.name === key && numeric(q.value)); };
      if (name === 'to' && unwrap(n.callee)?.type === 'MemberExpression') return timed(n.arguments[1], 'ms');
      if (name === 'animate') return numeric(n.arguments[1]) || timed(n.arguments[1], 'duration');
      return false;
    },
  },
  /** One button (owner's pick B "Ink", 2 Dec 2026; docs/approved/buttons.md): every pressable thing in src/ui is a Button of a kind, a Seg part or a Control (surface/Button.tsx, the one place the
   *  `<button>` element is written), a close is CloseX. A raw `<button>` (JSX, or `createElement('button')` in a .ts/.tsx file) outside src/ui/surface/ is a look picked by proximity again.
   *  Strict since 19 Dec 2026 (review R3: the 98 old ones moved onto Control, same look). The debug tools, the ?perf overlay and the .js copies (they build buttons with `h()`) are not counted. */
  'raw-button': {
    applies: (p) => under(p, 'src/ui') && !under(p, 'src/ui/surface', 'src/ui/debug', 'src/ui/perf'),
    visit: (n) => n.type === 'JSXOpeningElement' && n.name.type === 'JSXIdentifier' && n.name.name === 'button'
      || n.type === 'CallExpression' && callName(n) === 'createElement' && n.arguments[0]?.type === 'Literal' && n.arguments[0].value === 'button',
  },
  /** A live surface writes only numbers (src/ui/live; review 19 Dec D-4, E-16, E-20): no `JSON.stringify` / `JSON.parse` snapshot, and no store hook called with no selector (`useCase()`).
   *  Select what changes the layout (useLiveSel), put numbers in a Live slot; a new live surface adds its path to LIVE_SURFACES. */
  'live-surface': {
    applies: (p) => p.endsWith('.tsx') && LIVE_SURFACES.some((d) => p.startsWith(d)),
    visit: (n) => n.type === 'CallExpression' && (['JSON.stringify', 'JSON.parse'].includes(dotted(unwrap(n.callee))) || (STORE_HOOKS.has(callName(n)) && n.arguments.length === 0)),
  },
  /** The old button and switch classes are gone (the one-button push, 3 Dec 2026; docs/approved/buttons.md): a `className` holding `btn`, `ps-btn` or `pressure-switch` draws a control the Button or the Seg
   *  already is, a look picked by proximity again. A pressable thing is `<Button kind=...>` (surface/Button.tsx), a two-to-four part choice is `<Seg>` (surface/Seg.tsx). `btn-row` and the like are other words. */
  'old-button-class': {
    applies: (p) => p.endsWith('.tsx') && under(p, 'src/ui') && !under(p, 'src/ui/debug'),
    visit: (n) => {
      if (n.type !== 'JSXAttribute' || n.name?.name !== 'className' || !n.value) return false;
      const words = [];
      const walk = (e) => {
        if (!e || typeof e.type !== 'string') return;
        if (e.type === 'Literal' && typeof e.value === 'string') words.push(...e.value.split(/\s+/));
        else if (e.type === 'TemplateElement') words.push(...(e.value.cooked ?? '').split(/\s+/));
        else for (const k of Object.keys(e)) { if (k === 'parent' || k === 'loc' || k === 'range') continue; const v = e[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') walk(v); }
      };
      walk(n.value);
      return words.some((w) => w === 'btn' || w === 'ps-btn' || w === 'pressure-switch');
    },
  },
  /** One answer to "is this touch mine" (controls review, 2 Dec 2026, rec 1): a selector list that names two or more kinds of control (`input`, `textarea`, `select`, `button`,
   *  `a[href]`, editable text, a slider, a separator, `.range-wrap`) is written only in the gesture table, src/ui/surface/gesture.ts. Before it, 18 recognisers kept 12 such lists and
   *  disagreed (a press just off a slide's slider zoomed the card). Ask the table: ownsDrag, isControl, above, keyTarget, or compose its exported lists. */
  'touch-owner-list': {
    applies: (p) => (under(p, 'src/ui') || under(p, 'src/scene')) && p !== 'src/ui/surface/gesture.ts' && !under(p, 'src/ui/debug'),
    visit: (n) => {
      const texts = n.type === 'Literal' && typeof n.value === 'string' ? [n.value] : n.type === 'TemplateLiteral' ? n.quasis.map((q) => q.value.cooked ?? '') : [];
      const kind = /^(input|textarea|select|button|a\[href\]|\[contenteditable|\[role="(slider|separator)"\]|\.range-wrap)(?![\w-])/;
      return texts.some((t) => t.split(',').filter((part) => kind.test(part.trim())).length >= 2);
    },
  },
  /** One way to take a pointer (review 16 Dec, INT-07: nine recognisers each captured and released their own way, with the guard and without). `setPointerCapture` and `releasePointerCapture` are called
   *  in one place, src/shared/gesture.ts (`capturePointer`, `uncapturePointer`); everything else asks it. */
  'pointer-capture-through-gesture': {
    applies: (p) => (under(p, 'src/ui') || under(p, 'src/scene')) && !under(p, 'src/ui/debug') && !under(p, 'src/engine'),
    visit: (n) => n.type === 'CallExpression' && ['setPointerCapture', 'releasePointerCapture'].includes(callName(n)),
  },
  /** A track a finger or the arrows move (`role="slider"` or `role="separator"` on an element) takes its press and its keys from surface/gesture.ts (useScrub's ref) and nowhere else
   *  (controls review M3 and C3, 2 Dec 2026): it carries a ref and no press or key handler of its own. Before it the Chart's strip took focus and no key moved it, the plot read a
   *  cancelled touch as a tap, and a second finger's let-go ended the first one's drag. */
  'track-through-scrub': {
    applies: (p) => p.endsWith('.tsx') && under(p, 'src/ui') && !under(p, 'src/ui/debug'),
    visit: (n) => {
      if (n.type !== 'JSXOpeningElement') return false;
      const attr = (name) => n.attributes.some((a) => a.type === 'JSXAttribute' && a.name.name === name);
      if (!n.attributes.some((a) => a.type === 'JSXAttribute' && a.name.name === 'role' && ['slider', 'separator'].includes(a.value?.value))) return false;
      return !attr('ref') || ['onPointerDown', 'onPointerMove', 'onPointerUp', 'onPointerCancel', 'onLostPointerCapture', 'onKeyDown'].some(attr);
    },
  },
  /** The X only closes (the UI audit's W5, owner 2 Dec 2026; docs/approved/buttons.md). The close icon is drawn by a surface's close and nothing else: CloseX (surface/parts.tsx)
   *  and the presenter pill's End talk (the bar table, shell/features.ts: Mohammad 2 Dec, "I liked the X"). Undoing a change, ending a talk, leaving a case, stopping a comparison, removing a stent or stopping a
   *  recording say so in words or with their own icon. A hit is `n="close"` or `icon="close"` in JSX, `icon: 'close'` in an object, 'close' as a branch of an icon prop, or a text
   *  close (a JSX text or string child that is only "×" or "✕"): the scope lens drew one at 28 px (3 Dec review 06 B-03, T-02). */
  'close-icon': {
    applies: (p) => under(p, 'src/ui') && !under(p, 'src/ui/debug') && p !== 'src/ui/surface/parts.tsx' && p !== 'src/ui/shell/features.ts',
    visit: (n) => {
      const isClose = (e) => { e = unwrap(e?.type === 'JSXExpressionContainer' ? e.expression : e); return e?.type === 'Literal' && e.value === 'close'
        || e?.type === 'ConditionalExpression' && (isClose(e.consequent) || isClose(e.alternate)); };
      if (n.type === 'JSXText') return /^\s*[×✕✖]\s*$/.test(n.value);
      if (n.type === 'JSXExpressionContainer' && n.parent?.type === 'JSXElement') { const e = unwrap(n.expression); return e?.type === 'Literal' && typeof e.value === 'string' && /^\s*[×✕✖]\s*$/.test(e.value); }
      if (n.type === 'JSXAttribute') return (n.name?.name === 'n' || n.name?.name === 'icon') && isClose(n.value);
      return n.type === 'Property' && !n.computed && (n.key?.name === 'icon' || n.key?.value === 'icon') && isClose(n.value);
    },
  },
  /** Over time left the Tests card (owner, 2 Dec: the stay over time is the Chart's, src/ui/bigtime). No source names the Tests pane `scope` (a look's `tool: 'scope'`, `show('scope')`, `data-pane="scope"`),
   *  its store `useTrace`, its pane or its switch (`OverTimePane`, `PressureTab`, `PRESSURE_VIEWS`). A slide tool of kind 'scope' is the endoscope's and is not this. */
  'over-time-pane': {
    applies: (p) => !vendored(p),
    visit: (n) => {
      if (n.type === 'Identifier') return ['useTrace', 'OverTimePane', 'PressureTab', 'PRESSURE_VIEWS'].includes(n.name);
      const isScope = (e) => { e = unwrap(e); return e?.type === 'Literal' && e.value === 'scope'; };
      if (n.type === 'Property') { const k = n.key, name = k?.type === 'Identifier' ? k.name : k?.type === 'Literal' ? k.value : ''; return name === 'tool' && isScope(n.value); }
      if (n.type === 'CallExpression') return ['show', 'pickSecond', 'tabOf'].includes(callName(n)) && isScope(n.arguments[0]);
      if (n.type === 'JSXAttribute') return n.name?.name === 'data-pane' && isScope(n.value);
      return false;
    },
  },
  /** A chart word's width is measured, never guessed (treatment card review, 2 Dec): `String(t).length * f * 0.56` planned the key's columns, the dots' names and the cut-off tags
   *  narrower or wider than Inter draws them, so gaps went ragged and words landed off their planned spots. Plan with measure() (src/ui/charts/measure.ts, Inter's own advances). */
  /** A label's number goes through the roll (4 Dec UI review M-08): the Circuit's captions and the probe's screen wrote their readings straight into the box, so a new number jumped while
   *  the Anatomy's labels rolled theirs. Hits: `<x>.val.textContent = …` or `sv.textContent = …` in the label and caption code. Fix: put the number in a `.lb-roll > .lb-cur` and write it with
   *  showNumber (labels/roll.ts), or crossfade it with restyle. */
  'label-number-raw': {
    applies: (p) => under(p, 'src/scene/labels', 'src/scene/circuit') && /\.tsx?$/.test(p) && !/\.generated\./.test(p) && !held(p),
    visit: (n) => {
      if (n.type !== 'AssignmentExpression' || n.left?.type !== 'MemberExpression' || n.left.computed || n.left.property?.name !== 'textContent') return false;
      const o = unwrap(n.left.object);
      const name = o?.type === 'Identifier' ? o.name : o?.type === 'MemberExpression' && !o.computed ? o.property?.name : '';
      return name === 'val' || name === 'sv';
    },
  },
  'guessed-text-width': {
    applies: (p) => under(p, 'src/ui'),
    visit: (n) => n.type === 'BinaryExpression' && n.operator === '*' && [n.left, n.right].some((e) => {
      e = unwrap(e);
      return e?.type === 'MemberExpression' && !e.computed && e.property.name === 'length' && callName(e.object) === 'String';
    }),
  },
  /** One palette (4 Dec UI review C-01, C-15): a colour the app paints is a look token (theme-tokens.js, read through paletteOf, LOOKS or var(--x)), never typed in UI code. Hits: a string that
   *  is a CSS colour (#hex, rgb(), rgba(), hsl()) or holds one inside a style text, and a channel typed as `0xNN / 255`. The debug tools (src/ui/debug) draw their own overlays and the copied
   *  chart looks (looks2d) are judged per file; the .copied. and .generated. files keep their own baseline. Fix: add the colour to theme-tokens.js and read it, or use a token that has it. */
  'raw-colour': {
    applies: (p) => under(p, 'src/ui') && /\.tsx?$/.test(p) && !/\.generated\./.test(p) && !held(p) && !under(p, 'src/ui/debug', 'src/ui/charts/kit'),
    visit: (n) => {
      if (n.type === 'Literal' && typeof n.value === 'string') return RAW_COLOUR.test(n.value);
      if (n.type === 'TemplateElement') return RAW_COLOUR.test(n.value?.cooked ?? '');
      return n.type === 'BinaryExpression' && n.operator === '/' && numeric(n.right) && unwrap(n.right).value === 255 && /^0x/i.test(unwrap(n.left)?.raw ?? '');
    },
  },
};

/** Lint source texts: files is [{ path, text }] with repo-relative '/' paths. Returns every hit. */
export function lintFiles(files) {
  const hits = [];
  for (const { path, text } of files) {
    const active = Object.entries(RULES).filter(([, r]) => r.applies(path));
    if (!active.length) continue; let ast;
    try { ast = parseAst(text, { lang: /\.m?js$/.test(path) ? 'jsx' : path.endsWith('x') ? 'tsx' : 'ts' }); } catch (/** @type {any} */ e) { hits.push({ rule: 'parse-error', path, line: 1,
      text: String(e.message ?? e).split('\n')[0] }); continue; }
    const lineOf = (pos) => { let l = 1; for (let i = text.indexOf('\n'); i !== -1 && i < pos; i = text.indexOf('\n', i + 1)) l++; return l; };
    const walk = (n) => {
      for (const [rule, r] of active) {
        const h = r.visit(n, text, path);
        if (!h || (Array.isArray(h) && !h.length)) continue;
        for (const t of Array.isArray(h) ? h : [n]) hits.push({ rule, path, line: lineOf(t.start), text: text.slice(t.start, t.end).split('\n')[0].slice(0, 100) });
      }
      for (const k in n) { const v = n[k]; if (Array.isArray(v)) { for (const c of v) if (c && typeof c.type === 'string') walk(c); } else if (v && typeof v.type === 'string') walk(v); }
    };
    walk(ast);
  }
  return hits;
}

/** The files the lint once skipped (review 3 Dec, CH-01: 208 owned `.js` files and the `.copied.`/`.generated.` ones sat outside every rule, and two real rule breaks hid there). They are this app's
 *  code now and every rule applies; what they broke on the day they came in is no longer kept in a file (13 Dec): a file may not gain a hit against its version at the fork point (scripts/fork-counts.mjs), and a new file starts clean. The rest of src is judged per rule: strict, or touched-lines (TOUCHED_RULES). */
export const legacyFile = (p) => /\.m?jsx?$/.test(p) || /\.generated\./.test(p) || held(p);
/** Per-file counts of `hits` (and of long lines, as rule 'long-line'), for the legacy files: { path: { rule: n } }. */
export function legacyCounts(hits, long = {}) {
  const out = {};
  for (const h of hits) { if (!legacyFile(h.path)) continue; (out[h.path] ??= {})[h.rule] = (out[h.path][h.rule] ?? 0) + 1; }
  for (const [p, n] of Object.entries(long)) if (legacyFile(p) && n) (out[p] ??= {})['long-line'] = n;
  return out;
}
/** Compare legacy per-file counts with the baseline: `over` [{ path, rule, count, allowed }], `under` the same for a count below its allowance (a prompt to lower). */
export function judgeLegacy(counts, baseline) {
  const over = [], under = [];
  for (const [p, rules] of Object.entries(counts)) for (const [r, n] of Object.entries(rules)) { const a = baseline[p]?.[r] ?? 0; if (n > a) over.push({ path: p, rule: r, count: n, allowed: a }); }
  for (const [p, rules] of Object.entries(baseline)) for (const [r, a] of Object.entries(rules)) { const n = counts[p]?.[r] ?? 0; if (n < a) under.push({ path: p, rule: r, count: n, allowed: a }); }
  return { over, under };
}

/** Import cycles among the app's own modules (20 Dec 2026, docs/layers.md): each loop of static value imports (`import type` and `import()` excepted), as a list of paths, none when the graph is a tree.
 *  A loop means neither side can be read or tested alone; break it by moving what both need into a leaf. `files`: [{ path, text }] under src/, the vendored engine left out. */
export function importCycles(files) {
  const STATIC = /^[ \t]*(?:import|export)\s+(?!type\b)(?:[^'"()]*?\sfrom\s*)?['"](\.[^'"]+)['"]/gm;
  const known = new Set(files.map((f) => f.path)), edges = new Map();
  for (const f of files) {
    if (vendored(f.path)) continue;
    const out = [];
    for (const m of f.text.matchAll(STATIC)) { const t = importTarget(f.path, m[1].split('?')[0]); if (known.has(t) && !vendored(t)) out.push(t); }
    edges.set(f.path, out);
  }
  let n = 0;
  const index = new Map(), low = new Map(), stack = [], on = new Set(), loops = [];
  const visit = (v) => {
    index.set(v, n); low.set(v, n); n++; stack.push(v); on.add(v);
    for (const w of edges.get(v) ?? []) {
      if (!index.has(w)) { visit(w); low.set(v, Math.min(low.get(v), low.get(w))); } else if (on.has(w)) low.set(v, Math.min(low.get(v), index.get(w)));
    }
    if (low.get(v) !== index.get(v)) return;
    const c = [];
    let w;
    do { w = stack.pop(); on.delete(w); c.push(w); } while (w !== v);
    if (c.length > 1) loops.push(c.sort());
  };
  for (const v of edges.keys()) if (!index.has(v)) visit(v);
  return loops;
}

/** Rules whose old hits are still in the code (13 Dec 2026: counts on 5 Dec to 13 Dec were raw-time 18, layout-read 252, reduced-motion-skip 5, unsafe-cast 307, raw-button 98 (strict since 19 Dec), raw-colour 28).
 *  They are not counted in a file any more. A hit fails when it sits on a line the branch adds or changes (scripts/touched-lines.mjs), unless the line says `lint-ok <rule>: <why>`; the old hits
 *  stand until someone touches that line. Every other rule is strict: one hit fails. A new rule is strict unless it is added here, and a rule that reaches no hits is deleted from here. */

export const TOUCHED_RULES = new Set(['motion-literal', 'raw-time', 'layout-read', 'reduced-motion-skip', 'unsafe-cast', 'raw-colour', 'store-patch-set', 'scene-imports-ui', 'escape-outside-layers', 'layer-order', 'engine-through-facade']);

/** The hits of TOUCHED_RULES that fail: on a touched line, and not marked `lint-ok <rule>`. `touched` is touchedLines().touched (null: not known, nothing fails here: the caller reports that). `textOf(path)` is the file's text. */
export function touchedHits(hits, touched, textOf, isTouched) {
  if (!touched) return [];
  const cache = new Map();
  const lines = (p) => { if (!cache.has(p)) cache.set(p, textOf(p).split('\n')); return cache.get(p); };
  return hits.filter((h) => TOUCHED_RULES.has(h.rule) && isTouched(touched, h.path, h.line) && !lintOkAt(lines(h.path), h.line, h.rule));
}
/** Whether the hit's own line (or the one above) says `lint-ok <rule>: <why>`: a held file's reasoned line is not counted against it either. */
export const saysWhy = (files, h) => { const f = files.find((x) => x.path === h.path); return !!f && lintOkAt(f.text.split('\n'), h.line, h.rule); };
const lintOkAt = (lines, n, rule) => { const re = new RegExp(`lint-ok:?\\s+${rule}\\b`); return [lines[n - 1], lines[n - 2]].some((l) => l != null && re.test(l)); };

/** Lines over LONG_LINE characters on touched lines (rule `long-line`): [{ path, line, len }]. Vendored files are exempt; so is a line (or the line above it) that says `lint-ok long-line: <why>`. */
export function longLinesTouched(files, touched, isTouched) {
  const out = [];
  if (!touched) return out;
  for (const { path, text } of files) {
    if (longLineExempt(path) || !touched.has(path)) continue;
    const lines = text.split('\n');
    lines.forEach((l, i) => { const len = printedLine(l).length; if (len > LONG_LINE && isTouched(touched, path, i + 1) && !lintOkAt(lines, i + 1, 'long-line')) out.push({ path, line: i + 1, len }); });
  }
  return out;
}

/** Compare the hits with the allowances: which rules are over, which are under (to lower), and every rule's count. A file that does not parse always fails. `allow` is {} for the strict rules (none allowed). */
export function judge(hits, allow) {
  const counts = Object.fromEntries(Object.keys(RULES).map((r) => [r, 0]));
  for (const h of hits) counts[h.rule] = (counts[h.rule] ?? 0) + 1;
  const over = [], under = [];
  for (const r of Object.keys(counts)) { const a = allow[r] ?? 0; if (counts[r] > a) over.push(r); else if (counts[r] < a) under.push(r); }
  return { counts, over, under };
}

/** Unresolved merge conflict markers (a line that is only `<<<<<<< x`, `=======` or `>>>>>>> x`): the line numbers, or []. A merge left them in scripts/build.mjs once and the deploy failed. */
/** The stores a source file makes (`const useX = create(...)`, with or without type arguments): [{ name, path }]. */
export function storesMade(path, text) {
  if (!/\bcreate\b/.test(text) || !/\buse[A-Z]/.test(text)) return [];
  const out = [];
  const seek = (n) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { for (const c of n) seek(c); return; }
    if (n.type === 'VariableDeclarator' && n.id?.type === 'Identifier' && /^use[A-Z]/.test(n.id.name)) {
      const i = unwrap(n.init);
      if (i?.type === 'CallExpression' && unwrap(i.callee)?.type === 'Identifier' && unwrap(i.callee).name === 'create') out.push({ name: n.id.name, path });
    }
    for (const k in n) if (k !== 'parent' && n[k] && typeof n[k] === 'object') seek(n[k]);
  };
  try { seek(parseAst(text, { lang: path.endsWith('x') ? 'tsx' : 'ts' })); } catch { /* the parse-error rule says so */ }
  return out;
}

/** docs/store-owners.md names every store and where it is made: a store made and not listed, or listed and gone, or listed under another file, is a problem (one owner per fact). */
export function storeTableProblems(made, doc) {
  const rows = [...doc.matchAll(/^\|\s*`(use[A-Z]\w*)`\s*\|\s*`([^`]+)`\s*\|/gm)].map((m) => `${m[1]} ${m[2]}`);
  const have = new Set(made.map((s) => `${s.name} ${s.path}`)), listed = new Set(rows);
  const problems = [];
  for (const k of have) if (!listed.has(k)) problems.push(`docs/store-owners.md: the store ${k.split(' ')[0]} made in ${k.split(' ')[1]} has no row (one owner per fact: say what fact it owns)`);
  for (const k of listed) if (!have.has(k)) problems.push(`docs/store-owners.md: the row ${k.split(' ')[0]} in ${k.split(' ')[1]} names a store that is not made there (moved or gone: fix the row)`);
  if (rows.length !== listed.size) problems.push('docs/store-owners.md: a store is listed twice');
  return problems;
}

/** `@ts-ignore` and `@ts-nocheck` hide every error of a line or a file, a renamed engine export among them. Returns the lines holding one as a directive.
 *  `@ts-expect-error` is the way: it fails as soon as there is nothing left to hide. */
export function typeSilencers(text) {
  const out = [];
  text.split('\n').forEach((l, i) => { if (/(?<![`'"])(?:\/\/|\/\*+)\s*@ts-(?:ignore|nocheck)\b/.test(l)) out.push(i + 1); });
  return out;
}

/** A directive for a linter this project does not run (16 Dec review PROC-08): there is no ESLint (no dependency, no config), so `eslint-disable` comments guard nothing and make a check look done that never ran.
 *  Returns the lines holding one as a directive (a `//` or `/*` comment that begins with it, or trails code). A rule is a real lint rule here (scripts/lint-rules.mjs), silenced with `lint-ok <rule>: <why>`. */
export function deadLintDirectives(text) {
  const out = [];
  text.split('\n').forEach((l, i) => { if (/(?:\/\/|\/\*)\s*eslint-(?:disable|enable)\b/.test(l)) out.push(i + 1); });
  return out;
}

export function conflictMarkers(text) {
  const out = [];
  text.split('\n').forEach((l, i) => { if (/^(<{7}|>{7})( .*)?$/.test(l) || /^={7}$/.test(l)) out.push(i + 1); });
  return out;
}

/** Brackets in a stylesheet that do not close (or close without opening): a file cut off mid-rule (a merge or an edit that lost its tail) fails the production build with "Unclosed block" while every test, the typecheck and the lint still pass.
 *  Comments and quoted strings are skipped. Returns [{ line, message }] (empty for a well-formed file); the build's own parser is postcss, this needs no dependency so it runs before `npm install`. */
export function cssProblems(text) {
  const out = [], stack = [], pair = { '}': '{', ')': '(', ']': '[' };
  let line = 1, i = 0;
  while (i < text.length) {
    const c = text[i], two = text.slice(i, i + 2);
    if (two === '/*') { const e = text.indexOf('*/', i + 2); if (e < 0) { out.push({ line, message: 'a comment that is never closed' }); return out; } line += text.slice(i, e).split('\n').length - 1; i = e + 2; continue; }
    if (c === '"' || c === "'") { let j = i + 1; while (j < text.length && text[j] !== c && text[j] !== '\n') j += text[j] === '\\' ? 2 : 1; if (text[j] !== c) out.push({ line, message: 'a string that is never closed' }); i = j + 1; continue; }
    if (c === '\n') line++;
    else if (c === '{' || c === '(' || c === '[') stack.push({ c, line });
    else if (pair[c]) { const top = stack.pop(); if (!top || top.c !== pair[c]) out.push({ line, message: `a stray '${c}'` }); }
    i++;
  }
  for (const s of stack) out.push({ line: s.line, message: `a '${s.c}' that is never closed` });
  return out;
}

/** Rule `root-has` (13 Dec 2026, audit-to-app item 1): no `:has()` anchored on `html`, `body` or `:root`, whether that compound is the selector's subject (`body:has(.x)`) or an ancestor of it
 *  (`html.thumb-ui:has(.sh-toast) .stage-credit`). The browser then asks the page's root a question after every change anywhere under it, and the whole page restyles (the audit measured 97 to 143 ms a time
 *  on SwiftShader, 4 to 12 times a slide). Mark the element that matters (a class or a data attribute its component writes) and select on that. Every compound of each selector in a rule's list is looked at
 *  (a `:has()` written inside `:where()` or `:is()` on the root counts too). Returns [{ line, message }]. */
export const rootHasHits = (text) => hasAnchoredHits(text, (c) => /^(html|body)(?![\w-])/.test(c) || /(^|[^\w-]):root(?![\w-])/.test(c),
  (t) => `root-has: \`${t.slice(0, 80)}\` asks the page's root a question after every change under it, and the whole page restyles (mark the element and select on the mark: audit-to-app item 1, 13 Dec 2026)`);
/** Rule `wide-has` (stylesheets, fails on touched lines only: scripts/lint.mjs; 19 Dec 2026): the same question asked of a container that holds a whole layer (#app/.app, .sh-root, .deck-ui). The motion review measured
 *  `.app.thumb:has(#treatCard:not([hidden]))` restyling 16,000 elements over one typed search, 3,800 without it: every fade anywhere asked it. Returns [{ line, message }]. */
export const WIDE_HAS = /^(#app|\.app|\.sh-root|\.deck-ui)(?![\w-])/;
/** Also a :has() that asks about a fade (`[data-fade]`, or `:not([hidden])`, which scripts/fade-hidden.mjs turns into one): every fade in the page asks it (the stain pill's alone, 2,800). */
export const FADE_IN_HAS = /:has\([^{]*(\[data-fade|:not\(\[hidden\]\))/;
export const wideHasHits = (text) => hasAnchoredHits(text, (c, raw) => WIDE_HAS.test(c) || FADE_IN_HAS.test(raw),
  (t) => `wide-has: \`${t.slice(0, 80)}\` asks a whole layer, or every fade, a :has() question after each change (mark the element and select on the mark, as .treat-up)`);
function hasAnchoredHits(text, anchored, message) {
  const out = [], bare = text.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
  const flat = (s) => { let t = s, p; do { p = t; t = t.replace(/\([^()]*\)/g, ''); } while (t !== p); return t; };
  for (const m of bare.matchAll(/([^{};]+)\{/g)) {
    const prelude = m[1].trim();
    if (prelude.startsWith('@') || !prelude.includes(':has(')) continue;
    const parts = []; let depth = 0, cur = '';
    for (const ch of prelude) { if (ch === '(' || ch === '[') depth++; else if (ch === ')' || ch === ']') depth--; if (ch === ',' && depth === 0) { parts.push(cur); cur = ''; } else cur += ch; }
    parts.push(cur);
    for (const sel of parts) {
      const compounds = []; let d = 0, from = 0;
      const t = sel.trim();
      for (let i = 0; i < t.length; i++) { const ch = t[i]; if (ch === '(' || ch === '[') d++; else if (ch === ')' || ch === ']') d--; else if (d === 0 && /[\s>+~]/.test(ch)) { compounds.push(t.slice(from, i)); from = i + 1; } }
      compounds.push(t.slice(from));
      if (compounds.some((c) => c.includes(':has(') && anchored(flat(c), c))) out.push({ line: bare.slice(0, m.index + m[1].length - m[1].trimStart().length).split('\n').length, message: message(t) });
    }
  }
  return out;
}

/** Rule `text-cloud` (owner ruling Q13, 3 Dec 2026, docs/approved/unasked-glows.md): no soft cloud behind the teaching words. A stylesheet rule whose selector list names the teaching
 *  card's words (`.pz-text`, `.pz-data`) may not carry a `text-shadow`. Returns [{ line, message }]. */
export const TEXT_CLOUD_SEL = ['.pz-text', '.pz-data'];
export function textCloud(text) {
  const out = [], bare = text.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
  for (const m of bare.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].split(',').map((x) => x.trim());
    if (!sel.some((x) => TEXT_CLOUD_SEL.includes(x)) || !/(^|[;\s])text-shadow\s*:/.test(m[2])) continue;
    out.push({ line: bare.slice(0, m.index + m[1].length).split('\n').length, message: `text-cloud: ${m[1].trim()} carries a text-shadow behind the teaching words (owner ruling Q13, 3 Dec)` });
  }
  return out;
}

/** Rule `long-line` (touched lines, scripts/touched-lines.mjs; the per-file count file is gone): no source line you add or change over LONG_LINE characters. The review (F16) counted 1,169 lines over 300, mostly code with a long comment after it, which makes diffs and reviews hard to read.
 *  The existing long lines are not failed until the line is touched. A comment goes on its own line, above the code.
 *  The copied engine, copies (`.copied.`) and generated data (`.generated.`) are not counted. `files` is [{ path, text }]; returns { [path]: lines over } for the files with any. */
export const LONG_LINE = 200;
/** A line as the reader will see it: a clinical fact's token ({fact:key}, src/clinical/facts.ts) counts as the words it prints, so moving a number into the table never lengthens a line. */
export const printedLine = (l) => l.replace(/\{fact:([\w.-]+)(\|pill)?\}/g, (m, k, pill) => { const f = FACTS[factKeyOf(k)]; return f ? f.text + (pill ? '{}' : '') : m; });
export const longLineExempt = (p) => vendored(p);
export function longLines(files) {
  const out = {};
  for (const { path, text } of files) {
    if (longLineExempt(path)) continue;
    let n = 0;
    for (const l of text.split('\n')) if (printedLine(l).length > LONG_LINE) n++;
    if (n) out[path] = n;
  }
  return out;
}

/** Compare per-file long-line counts with the allowances: `over` names each file that has more than its allowance (0 when unlisted), `under` each file that has fewer (a prompt to lower it), `gone` allowances for files that no longer exist or have no long line left. */
export function judgeLongLines(counts, allow) {
  const over = [], under = [], gone = [];
  for (const [p, n] of Object.entries(counts)) { const a = allow[p] ?? 0; if (n > a) over.push({ path: p, count: n, allowed: a }); else if (n < a) under.push({ path: p, count: n, allowed: a }); }
  for (const p of Object.keys(allow)) if (!counts[p]) gone.push(p);
  return { over, under, gone };
}

/** Rules `raw-radius` and `raw-shadow` (ratchets, scripts/lint-css-shape.json; W4 of the UI production audit, 2 Dec): corners and shadows are tokens. A `border-radius` (any corner) whose value states a
 *  length in px with no token in it (`var(--r-inner)`, `calc(var(--r-card) - 8px)` are fine; `7px` and `0 0 6px 6px` are raw), and a `box-shadow` that is more than tokens and `none`
 *  (`var(--shadow-2)`, `var(--shadow-raised)`, `none`; a ring or a drop typed out is raw), are counted per stylesheet. A file may not gain one and a new file may have none; `node scripts/lint.mjs --update` only lowers.
 *  The prompt for a hit: use `--r-control`, `--r-inner`, `--r-card`, `--r-pill`, or a `--shadow-*` token (tokens.css), or add the token. */
/** One focus ring (review 3 Dec): an `outline` that draws a ring is `var(--focus)`, never --accent or a colour of its own (two tokens differed in Soft). none, 0, Highlight (forced colours) and a colour-less outline-style/offset are fine. Returns the offending declarations. */
export function focusRingHits(text) {
  const out = [];
  for (const m of text.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(?:^|[;{\s])outline(-color)?\s*:\s*([^;}]+)/g)) {
    const v = m[2].trim();
    if (/^(none|0|inherit|initial|unset|revert)\b/.test(v) || /^Highlight$/.test(v) || /^(\d+px )?(solid )?Highlight$/.test(v) || /^\d+(px)? solid Highlight$/.test(v)) continue;
    if (!/var\(--focus\)/.test(v) || /--accent|#[0-9a-f]{3}|rgb|hsl/i.test(v)) out.push(`outline${m[1] ?? ''}: ${v}`);
  }
  return out;
}
/** Rule `na-capitals` (strict; owner, 17 Dec 2026): "not applicable" is written N/A (src/shared/na.ts), never n/a, N/a or n/A. Returns one description per bad spelling (line, text). */
export function naSpellingHits(text) {
  const out = [];
  text.split('\n').forEach((l, i) => { for (const m of l.matchAll(/(?<![\w./:@#%-])[nN]\/[aA](?![\w/-])/g)) if (m[0] !== 'N/A') out.push(`${i + 1}: "${m[0]}"`); });
  return out;
}

/** Rule `css-chevron` (strict, no allowance; 5 Dec, chevron diagnosis): a chevron is the family's icon (`chev-down`, `chev-right`, ... drawn by `<I n=...>`/`<Icon n=...>`: the 24 grid, 1.8 stroke, round caps), never a corner of a CSS box.
 *  A rule that gives a box exactly two ADJACENT drawn borders (`border-width: 0 2px 2px 0`, or `border-right` with `border-bottom`) and also turns it to a diagonal, an odd multiple of 45 degrees (`rotate: 45deg`, `transform: rotate(-135deg)`),
 *  is that corner chevron: it has square ends, a different weight on a 2x and a 3x screen, and a pivot that had to be nudged by hand (the quick-check hint, 4 Dec). Returns one description per offending rule. */
export function borderChevronHits(text) {
  const out = [];
  const css = text.replace(/\/\*[\s\S]*?\*\//g, '');
  const SIDE = { top: 0, right: 1, bottom: 2, left: 3, 'block-start': 0, 'inline-end': 1, 'block-end': 2, 'inline-start': 3 };
  // 1 to 4 values as top, right, bottom, left (the CSS box shorthand)
  const box = (v) => { const a = v.trim().split(/\s+/); return [a[0], a[1] ?? a[0], a[2] ?? a[0], a[3] ?? a[1] ?? a[0]]; };
  const off = (v) => /^(0|0px|0em|0rem|none|hidden)$/.test(v);
  const hasZeroWidth = (v) => v.split(/\s+/).some((w) => /^0(px|em|rem)?$/.test(w));
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const style = [false, false, false, false], width = [true, true, true, true];
    let turn = null;
    for (const d of m[2].split(';')) {
      const k = d.indexOf(':');
      if (k < 0) continue;
      const name = d.slice(0, k).trim().toLowerCase(), value = d.slice(k + 1).replace(/!important\s*$/i, '').trim();
      if (name === 'border') { const on = !off(value) && !/\bnone\b|\bhidden\b/.test(value); for (let i = 0; i < 4; i++) { style[i] = on; width[i] = !hasZeroWidth(value); } }
      else if (name === 'border-style') box(value).forEach((v, i) => { style[i] = !off(v); });
      else if (name === 'border-width') box(value).forEach((v, i) => { width[i] = !off(v); });
      else if (/^border-(top|right|bottom|left|block-start|block-end|inline-start|inline-end)$/.test(name)) { const i = SIDE[name.slice(7)]; style[i] = !off(value) && !/\bnone\b|\bhidden\b/.test(value); width[i] = !hasZeroWidth(value); }
      else if (/^border-(top|right|bottom|left|block-start|block-end|inline-start|inline-end)-width$/.test(name)) width[SIDE[name.slice(7, -6)]] = !off(value);
      else if (/^border-(top|right|bottom|left|block-start|block-end|inline-start|inline-end)-style$/.test(name)) style[SIDE[name.slice(7, -6)]] = !off(value);
      else if (name === 'rotate' || name === 'transform') {
        for (const r of value.matchAll(/(?:^|[\s(])(-?\d*\.?\d+)deg\b/g)) { const a = ((parseFloat(r[1]) % 90) + 90) % 90; if (a === 45) turn = parseFloat(r[1]); }
      }
    }
    const on = [0, 1, 2, 3].filter((i) => style[i] && width[i]);
    const adjacent = on.length === 2 && (on[1] - on[0] === 1 || (on[0] === 0 && on[1] === 3));
    if (adjacent && turn !== null) out.push(`${m[1].trim().replace(/\s+/g, ' ')} { two adjacent borders, turned ${turn}deg }`);
  }
  return out;
}
/** Rule `rating-word-own-rate` (strict, no allowance; UI critique 5 Dec, item 3): a data tile's rating word (`.pzt-r`) wears the colour of its OWN `data-rate`, which the tile swaps under
 *  one fade together with the word (surface/use-swapped.ts). A rule that colours it through an ancestor's `[data-rate]` (`.pz-tile[data-rate="hi"] .pzt-r`) turns the word's colour in the frame the
 *  rating changes, before its words have faded. Returns one description per offending selector. */
export function ratingWordRateHits(text) {
  const out = [];
  const css = text.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of css.matchAll(/([^{}]+)\{[^{}]*\}/g)) {
    for (const sel of m[1].split(',').map((x) => x.trim().replace(/\s+/g, ' ')).filter(Boolean)) {
      const parts = sel.split(/\s*[ >+~]\s*/).filter(Boolean);
      const last = parts.at(-1) ?? '';
      if (!/\.pzt-r(?![\w-])/.test(last)) continue;
      if (parts.slice(0, -1).some((p) => /\[data-rate/.test(p))) out.push(sel);
    }
  }
  return out;
}
/** Rule `rating-ink` (strict, no allowance; owner's picks 1 and 2 of the 5 Dec UI critique): hue tells identity (a vessel, a reading's series), never a rating. A word or number
 *  keyed on a rating below the high cut-off (`[data-rate|sev|tone="ok"|"lo"|"mid"|"caution"]`) takes its colour from the inks: normal is the quiet third ink, a departure is the ink at 600,
 *  and red (danger, critical) stays for past the high cut-off. Bands, bars, dots and fills keep the status hues: a band is a place on a scale, not a word. Returns the selector and value. */
export function ratingInkHits(text) {
  const out = [];
  const css = text.replace(/\/\*[\s\S]*?\*\//g, '');
  // (and a reading flagged out of its usual range, data-out="true": the Doppler card painted it amber until 10 Dec, pick 1A)
  const ATTR = /\[data-(?:rate|sev|tone)="?(?:ok|lo|mid|caution)"?\]|\[data-out="?true"?\]/;
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!ATTR.test(m[1])) continue;
    for (const d of m[2].matchAll(/(?:^|;)\s*color\s*:\s*([^;]+)/g)) if (/var\(--(?:ok|caution)(?:-ink)?\)/.test(d[1])) out.push(`${m[1].trim().replace(/\s+/g, ' ')} { color: ${d[1].trim()} }`);
  }
  return out;
}
export const CSS_SHAPE_KINDS = ['border-radius', 'box-shadow'];
export const cssShapeExempt = (p) => vendored(p) || held(p) || p.endsWith('ui/styles/tokens.css');
/** the raw hits of one stylesheet's text: { 'border-radius': n, 'box-shadow': n } (a kind with no hit is absent) */
export function cssShapeOf(text) {
  const out = {};
  const css = text.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of css.matchAll(/(?:^|[;{}\s])(border(?:-(?:top|bottom|start|end)-(?:left|right|start|end))?-radius|box-shadow)\s*:\s*([^;{}]+)/g)) {
    const value = m[2].replace(/!important\s*$/i, '').trim();
    let raw;
    if (m[1] === 'box-shadow') raw = value.replace(/var\(--shadow-[\w-]+\)/g, '').replace(/[\s,]|\b(none|inherit|initial|unset|revert)\b/g, '') !== '';
    else raw = !/var\(/.test(value) && /(?:^|[\s(,])-?(?:\d*\.\d+|[1-9]\d*)px\b/.test(value);
    if (raw) { const k = m[1] === 'box-shadow' ? 'box-shadow' : 'border-radius'; out[k] = (out[k] ?? 0) + 1; }
  }
  return out;
}
export function cssShape(files) {
  const out = {};
  for (const { path, text } of files) { if (cssShapeExempt(path)) continue; const c = cssShapeOf(text); if (Object.keys(c).length) out[path] = c; }
  return out;
}
/** Compare per-file counts with the allowances: `over` names each file and kind with more than its allowance (0 when unlisted), `under` each with fewer (a prompt to lower it). */
export function judgeCssShape(counts, allow) {
  const over = [], under = [];
  for (const [p, c] of Object.entries(counts)) for (const k of CSS_SHAPE_KINDS) { const n = c[k] ?? 0, a = allow[p]?.[k] ?? 0; if (n > a) over.push({ path: p, kind: k, count: n, allowed: a }); }
  for (const [p, c] of Object.entries(allow)) for (const k of CSS_SHAPE_KINDS) { const a = c[k] ?? 0, n = counts[p]?.[k] ?? 0; if (n < a) under.push({ path: p, kind: k, count: n, allowed: a }); }
  return { over, under };
}

/** Rule reduced-motion-jump (CSS, 3 Dec review MOT-02): under Reduce Motion a fade is not motion, so it keeps its time (a11y/motion.ts). Inside a `prefers-reduced-motion: reduce` block a transition may not be
 *  `none` or last 0s unless it names only what travels (transform, translate, scale, rotate): `transition: none`, `transition-property: none`, `transition-duration: 0s` (with a `transition-property` that
 *  is not travel-only), or a comma part of `transition` with a 0s time and a property that is not travel-only. A delay of 0s is not a jump. Returns [{ line, text }]. */
const TRAVEL = new Set(['transform', 'translate', 'scale', 'rotate']);
const travelOnly = (props) => props.length > 0 && props.every((p) => TRAVEL.has(p));
/** a time token under 0.1 s (`.01s`, `0s`, `50ms`): a blink, not a fade */
const blink = (t) => { const m = /^(\d*\.?\d+)(m?s)$/.exec(t); return !!m && (m[2] === 'ms' ? +m[1] : +m[1] * 1000) < 100; };
const zeroTime = (t) => /^(?:0|0?\.0+|0+(?:\.0+)?)(?:m?s)?$/.test(t);
const EASES = /^(ease|linear|ease-in|ease-out|ease-in-out|step-start|step-end|allow-discrete|normal)$/i;
const topLevel = (v) => { const out = []; let d = 0, cur = ''; for (const c of v) { if (c === '(') d++; if (c === ')') d--; if (c === ',' && d === 0) { out.push(cur.trim()); cur = ''; } else cur += c; } if (cur.trim()) out.push(cur.trim()); return out; };
export function reducedMotionJumps(text) {
  const css = text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  const hits = [];
  const re = /@media[^{]*prefers-reduced-motion\s*:\s*reduce[^{]*\{/g;
  let m;
  while ((m = re.exec(css))) {
    let i = re.lastIndex, d = 1;
    while (d && i < css.length) { if (css[i] === '{') d++; else if (css[i] === '}') d--; i++; }
    const body = css.slice(re.lastIndex, i - 1), base = re.lastIndex;
    // each `selector { declarations }` (keyframes are skipped: their steps hold no transition)
    for (const r of body.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
      if (/@(-webkit-)?keyframes/.test(r[1])) continue;
      const decls = [...r[2].matchAll(/([\w-]+)\s*:\s*([^;]+)/g)].map((x) => ({ prop: x[1].toLowerCase(), value: x[2].replace(/!important\s*$/i, '').trim(), at: x.index }));
      const propDecl = decls.find((x) => x.prop === 'transition-property');
      const props = propDecl ? topLevel(propDecl.value).map((s) => s.toLowerCase()) : [];
      const lineOf = (x) => css.slice(0, base + r.index + r[1].length + 1 + x.at).split('\n').length;
      for (const x of decls) {
        let bad = false;
        if (x.prop === 'transition') {
          if (/^none$/i.test(x.value)) bad = true;
          else for (const part of topLevel(x.value)) {
            const toks = part.split(/\s+(?![^(]*\))/);
            const name = toks.find((t) => /^[a-z-]+$/i.test(t) && !EASES.test(t));
            if (toks.some(zeroTime) && !(name && TRAVEL.has(name.toLowerCase()))) bad = true;
          }
        } else if (x.prop === 'animation') {
          // (review A8-07: an animation switched off, or run in a blink, is a jump too: `animation: none` or a time under a tenth of a second)
          if (/^none$/i.test(x.value)) bad = true;
          else for (const part of topLevel(x.value)) if (part.split(/\s+(?![^(]*\))/).some(blink)) bad = true;
        } else if (x.prop === 'animation-name') bad = /^none$/i.test(x.value);
        else if (x.prop === 'animation-duration') bad = topLevel(x.value).some(blink);
        else if (x.prop === 'transition-property') bad = /^none$/i.test(x.value);
        else if (x.prop === 'transition-duration') bad = topLevel(x.value).some(zeroTime) && !travelOnly(props);
        if (bad) hits.push({ line: lineOf(x), text: `${x.prop}: ${x.value}` });
      }
    }
  }
  return hits;
}
/** per-stylesheet counts of reduced-motion-jump hits (a file with none is absent), judged like the shape ratchet: scripts/lint-reduced-motion.json, only down */
export function reducedMotionCounts(files) {
  const out = {};
  for (const { path, text } of files) { if (vendored(path)) continue; const n = reducedMotionJumps(text).length; if (n) out[path] = n; }
  return out;
}
export function judgeReducedMotion(counts, allow) {
  const over = [], under = [];
  for (const [p, n] of Object.entries(counts)) if (n > (allow[p] ?? 0)) over.push({ path: p, count: n, allowed: allow[p] ?? 0 });
  for (const [p, a] of Object.entries(allow)) if ((counts[p] ?? 0) < a) under.push({ path: p, count: counts[p] ?? 0, allowed: a });
  return { over, under };
}
