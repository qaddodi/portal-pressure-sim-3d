// The setting a slider's figure was drawn at, read back from its SVG (svg.ts writes `data-setting` and `data-setting-value`): the quantity the slider moves and the value this panel stands at.
// The group's caption names the quantity once and its first and last values (handout.ts groupHTML); a panel's own label keeps its value and key reading.
const attr = (svg: string, name: string): string | undefined => new RegExp(`^<svg [^>]*\\s${name}="([^"]*)"`).exec(svg)?.[1]
  ?.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

/** The quantity a slider panel's picture steps and its value there, or null for a picture that is no slider's. */
export function settingOf(svg: string): { name: string; value: string } | null {
  const name = attr(svg, 'data-setting'), value = attr(svg, 'data-setting-value');
  return name && value ? { name, value } : null;
}
