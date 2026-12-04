// Every viewport length in the app's stylesheets (`12vh`, `100dvh`, `.75vw`, `100vmin`) is built as `calc(N * var(--u-vh))` (4 Dec 2026, Mohammad: zoomed cards sharp on a Mac, option 1).
// tokens.css registers each --u-* as a <length> and sets it on the root to 1 of its unit, so the length is px by the time it reaches a card. A landed card zoom is laid out at its real size
// under CSS `zoom` (cards/card-zoom-settle.ts), and WebKit does not scale a viewport unit by `zoom`: a card whose sizes read vh laid out smaller zoomed than at rest. A px length it scales.
// The source keeps the plain units (they read better and the layout tests read them); the PostCSS step (vite.config.ts) rewrites each declaration's value, in the dev server and the build alike.
// tests/viewport-units.test.ts runs it over every stylesheet.
export const UNIT = /(?<![\w.#-])(\d*\.?\d+)(d|s|l)?(vh|vw|vmin|vmax)\b/g;
/** The definitions of the --u-* lengths themselves are left as they are (they are the one place a viewport unit is read). */
const OWN = /^--u-(?:d|s|l)?v(?:h|w|min|max)$/;

/** A declaration value with each viewport length written as the registered px length. */
export const rewriteValue = (v) => v.replace(UNIT, (_, n, k, u) => `calc(${n} * var(--u-${k ?? ''}${u}))`);

/** The PostCSS plugin. */
export function viewportUnits() {
  return {
    postcssPlugin: 'viewport-units',
    Declaration(decl) {
      if (OWN.test(decl.prop)) return;
      const v = rewriteValue(decl.value);
      if (v !== decl.value) decl.value = v;
    },
  };
}
viewportUnits.postcss = true;
