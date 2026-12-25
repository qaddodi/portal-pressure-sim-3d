// Reduce Motion keeps each element's own fades and nothing else (the ghost slider, 4 Dec 2026).
// Before, two blanket rules (app-03-layouts.css `*`, app-05-presenter-cards.css `.pz *`) set `transition-property: opacity, visibility !important` on every element. A
// transition-property list takes the element's own durations in order, so every element with any transition (a button's colour, a chevron's turn) was given a
// visibility timer it never had: when its card hid, that part eased the card's inherited `hidden` and stayed visible inside the hidden card for its duration, and on
// iOS that last picture of it could stay up. Now each rule that writes a transition gets, under Reduce Motion, its own property list with every moving property
// swapped for a name that is no property (`still`: a list keeps its places, and a name it does not know starts nothing), at the same place in the list: its fades (opacity), its own visibility and display steps keep their own
// durations, delays and easings, motion is dropped, and nothing gains a timer it did not have. The mirrors stand in their own layer (MIRROR_LAYER) so a Reduce Motion
// rule written by hand still wins. The one blanket left (a11y/reduced.css) is `opacity` alone, for an element whose transition is written inline.
// Keyframes the same (4 Dec M-20): each @keyframes that moves gets a twin under Reduce Motion with its transform family taken out, so a pane fades in place.
// Built by the PostCSS step (vite.config.ts); tests/closed-card-ghost.test.ts runs it over every stylesheet.

/** What Reduce Motion keeps of a transition: a fade, and the discrete steps that let a fade play out before the box goes. */
export const KEEP = new Set(['opacity', 'visibility', 'display', 'content-visibility', 'overlay']);
/** The stand-in for a property Reduce Motion drops: a name that is no property, which the browser keeps in the list and never transitions (css-transitions-1, transition-property).
 *  Each place has its own name (`still-1`, `still-2`, ...): the build's minifier folds a name that repeats in a list into one, which moved every later item onto
 *  another item's duration and easing (seen in the first full build, 4 Dec). */
export const STILL = 'still';
export const stillAt = (i) => `${STILL}-${i + 1}`;

const KEYWORDS = new Set(['ease', 'linear', 'ease-in', 'ease-out', 'ease-in-out', 'step-start', 'step-end', 'allow-discrete', 'normal', 'initial', 'inherit', 'unset']);

/** A list split at its top-level commas (none inside parentheses). */
export function splitTop(s, sep) {
  const out = [];
  let depth = 0, cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (depth === 0 && (sep === ',' ? ch === ',' : /\s/.test(ch))) { if (cur.trim()) out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** The property one item of the `transition` shorthand names ('all' when it names none), or null when it cannot be read (a var() in its place). */
export function itemProperty(item) {
  const words = splitTop(item, ' ');
  if (words.length === 1 && /^var\(/.test(words[0])) return null;
  for (const w of words) {
    if (/^-?[a-z][\w-]*$/i.test(w) && !KEYWORDS.has(w.toLowerCase())) return w.toLowerCase();
    if (/^--[\w-]+$/.test(w)) return w;
  }
  return 'all';
}

/** The Reduce Motion property list for a `transition` (shorthand) or `transition-property` value, or null when the value cannot be read. */
export function reducedList(prop, value) {
  const v = value.replace(/\s*!important\s*$/i, '').trim();
  if (/^(none|initial|inherit|unset|revert|revert-layer)$/i.test(v)) return v.toLowerCase() === 'none' ? 'none' : null;
  const items = splitTop(v, ',');
  const props = prop === 'transition' ? items.map(itemProperty) : items.map((x) => (/^var\(/.test(x) ? null : x.toLowerCase()));
  if (props.some((p) => p == null)) return null;
  // ('all' is read as the fade only: a visibility it never named is never timed)
  return /** @type {string[]} */ (props).map((p, i) => (p === 'all' ? 'opacity' : KEEP.has(p) ? p : stillAt(i))).join(', ');
}

const reduceCtx = (node) => { for (let p = node.parent; p; p = p.parent) if (p.type === 'atrule' && (/prefers-reduced-motion/.test(p.params) || /keyframes|starting-style|font-face|property/i.test(p.name))) return true; return false; };

/** The mirror for one rule: its selector and its Reduce Motion property list, or null when the rule writes no transition (or one that cannot be read). */
export function mirrorOf(rule) {
  if (reduceCtx(rule)) return null;
  let last = /** @type {import('postcss').Declaration | null} */ (null);
  rule.each((d) => { if (d.type === 'decl' && (d.prop === 'transition' || d.prop === 'transition-property')) last = d; });
  if (!last) return null;
  const list = reducedList(last.prop, last.value);
  return list == null ? null : { selector: rule.selector, list };
}

/** The layer the mirrors stand in (styles/tokens.css names it, after numbers and before a11y): for `!important` an earlier layer wins, so a Reduce Motion rule written by
 *  hand in a sheet's own layer (a slide's cards fading, app-05-presenter-cards.css) still outranks a mirror, and a mirror outranks the inline-transition blanket in a11y. */
export const MIRROR_LAYER = 'reduce';

/** The at-rules (media, supports, container) a rule sits in, outermost first: its mirror keeps them. */
const conditions = (rule) => { const out = []; for (let p = rule.parent; p && p.type !== 'root'; p = p.parent) if (p.type === 'atrule' && /^(media|supports|container)$/i.test(p.name)) out.unshift(p); return out; };

/** What a keyframe may not move under Reduce Motion: the transform family. A keyframe's fade (opacity) and colour are kept. */
export const MOVES = new Set(['transform', 'translate', 'scale', 'rotate']);
const inReduce = (node) => { for (let p = node.parent; p; p = p.parent) if (p.type === 'atrule' && /prefers-reduced-motion/.test(p.params)) return true; return false; };
/** The names of the keyframes a sheet already writes again by hand under Reduce Motion (a pulse in place of a spin): their own twin stands, no mirror is made. */
export function handKeyframes(root) { const out = new Set(); root.walkAtRules(/keyframes$/i, (k) => { if (inReduce(k)) out.add(k.params.trim()); }); return out; }
let srcHand = null;
/** The hand-written Reduce Motion keyframes across every stylesheet under src/ (a twin may sit in another sheet than its keyframes, app-10-thumb-dock.css). */
export async function srcHandKeyframes(dir = 'src') {
  if (srcHand) return srcHand;
  const { readdirSync, readFileSync } = await import('node:fs'), { join } = await import('node:path'), postcss = (await import('postcss')).default;
  const out = new Set();
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith('.css')) for (const n of handKeyframes(postcss.parse(readFileSync(p, 'utf8')))) out.add(n);
    }
  };
  walk(dir);
  return (srcHand = out);
}
/** The Reduce Motion twin of a keyframes rule that moves (4 Dec M-20: the Tests pane still rose 6 px): the same frames with every moving declaration taken out, or null when it moves nothing. */
export function stillKeyframes(k) {
  if (inReduce(k)) return null;
  let moves = false;
  k.walkDecls((d) => { if (MOVES.has(d.prop)) moves = true; });
  if (!moves) return null;
  const twin = k.clone();
  twin.walkDecls((d) => { if (MOVES.has(d.prop)) d.remove(); });
  return twin;
}

/** The transition lists a sheet writes by hand under Reduce Motion, by selector, as written ('all' read as the fade): the Reduce Motion word for that selector. */
export function handLists(root) {
  const out = new Map();
  root.walkRules((rule) => {
    if (!inReduce(rule)) return;
    let last = /** @type {import('postcss').Declaration | null} */ (null);
    rule.each((d) => { if (d.type === 'decl' && (d.prop === 'transition' || d.prop === 'transition-property')) last = d; });
    if (!last) return;
    const v = last.value.replace(/\s*!important\s*$/i, '').trim();
    if (/^(none|initial|inherit|unset|revert|revert-layer)$/i.test(v)) return;
    const items = splitTop(v, ','), props = last.prop === 'transition' ? items.map(itemProperty) : items.map((x) => (/^var\(/.test(x) ? null : x));
    if (props.some((x) => x == null)) return;
    out.set(rule.selector, props.map((x) => (x === 'all' ? 'opacity' : x)).join(', '));
  });
  return out;
}

/** The PostCSS plugin: for each rule that writes a transition, `@layer reduce { @media (prefers-reduced-motion: reduce) { [its own media] { <its selector> {
 *  transition-property: <its list> !important } } } }` at the sheet's end, in the rules' order, so the mirrors win among themselves as the rules they mirror do. */
export function reduceMirror(opts = /** @type {{ hand?: Iterable<string> }} */ ({})) {
  return {
    postcssPlugin: 'reduce-mirror',
    async Once(root, { AtRule, Rule, Declaration }) {
      // every keyframes that moves gets its still twin right after it, in its own layer, unless a sheet writes one by hand
      const hand = new Set([...(opts.hand ?? (await srcHandKeyframes())), ...handKeyframes(root)]);
      root.walkAtRules(/keyframes$/i, (k) => {
        if (hand.has(k.params.trim())) return;
        const twin = stillKeyframes(k);
        if (!twin) return;
        const media = new AtRule({ name: 'media', params: '(prefers-reduced-motion: reduce)' });
        media.append(twin);
        k.after(media);
      });
      // a sheet's own Reduce Motion rule for the same selector is the word on it: its mirror takes that rule's list as written (a resize kept as a short reveal, the pill's
      // glass reaching for the lens key: his "yes, all four", 4 Dec M-11), never the motion-dropped list
      const own = handLists(root);
      const jobs = [];
      root.walkRules((rule) => { const m = mirrorOf(rule); if (m) jobs.push([rule, own.has(m.selector) ? { ...m, list: own.get(m.selector) } : m]); });
      if (!jobs.length) return;
      const layer = new AtRule({ name: 'layer', params: MIRROR_LAYER });
      const media = new AtRule({ name: 'media', params: '(prefers-reduced-motion: reduce)' });
      layer.append(media);
      for (const [rule, m] of jobs) {
        const r = new Rule({ selector: m.selector });
        r.append(new Declaration({ prop: 'transition-property', value: m.list, important: true }));
        let into = media;
        for (const c of conditions(rule)) { const w = new AtRule({ name: c.name, params: c.params }); into.append(w); into = w; }
        into.append(r);
      }
      root.append(layer);
    },
  };
}
reduceMirror.postcss = true;
