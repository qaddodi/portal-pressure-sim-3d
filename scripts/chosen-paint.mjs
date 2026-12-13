// The rules in a stylesheet that paint a chosen state (UI production audit, 2 Dec 2026, cause 1): "this one is chosen" is painted by the parts of src/ui/surface/ (Row, Choice, the switch, Seg), not by a
// feature's own sheet. Pure; the lint holds each sheet outside those parts to the count it had at the fork point (scripts/text-ratchets.mjs), tests/chosen-paint.test.ts pins the reading.

/** The sheets that may paint a chosen state: the parts' own. */
export const OWNERS = new Set(['src/ui/surface/row.css', 'src/ui/surface/choice.css', 'src/ui/surface/seg.css', 'src/ui/surface/button.css']);
const STATE = /\[aria-(pressed|selected|checked)=["']?true["']?\]|\[aria-current|\[data-on|\.on(?![\w-])/;
const PAINT = /(^|;|\{)\s*(background(-color)?|color|border(-color)?|box-shadow|font-weight|text-decoration(-color|-line)?|outline)\s*:/;

/** The rules in a stylesheet that paint a chosen state (comments blanked; innermost blocks, so a rule inside @media counts once). */
export function chosenPaintRules(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, ' ');
  const out = [];
  for (const m of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].trim(), body = m[2];
    if (sel.startsWith('@') || !STATE.test(sel)) continue;
    if (PAINT.test(`;${body}`)) out.push(sel.replace(/\s+/g, ' ').slice(0, 160));
  }
  return out;
}
