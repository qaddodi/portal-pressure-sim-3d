/** A card tone: block is the danger red, treat the accent, note the quiet ink; any other token is a station colour. `css` colours rings and leaders;
 *  `ink` is the same colour for words, its ink twin from the look table (scripts/contrast-pairs.mjs walks every one). */
export function toneOf(tone: string): { attr: string; css: string | null; ink: string | null } {
  if (tone === 'block') return { attr: 'danger', css: null, ink: null };
  if (tone === 'note') return { attr: 'note', css: null, ink: null };
  if (tone === 'treat' || tone === 'accent') return { attr: 'custom', css: 'var(--accent)', ink: 'var(--accent-ink)' };
  const css = tone.startsWith('--') ? `var(${tone})` : `var(--tr-${tone})`;
  return { attr: 'custom', css, ink: `var(${tone.startsWith('--') ? tone : `--tr-${tone}`}-ink, ${css})` };
}
