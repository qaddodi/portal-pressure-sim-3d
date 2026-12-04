// Prints the look table into the page's stylesheet: the block of src/ui/styles/tokens.css between the BEGIN and END generated markers.
// The one place a colour that changes with the look is written is src/ui/charts/looks2d/theme-tokens.js, with the figure's own tones (Blush, the organs, the
// vessels, the pressure ramp's flat stops) laid over it by src/looks/looks.ts; this prints that table, so the stylesheet cannot hold a second value.
//   npm run gen:theme            rewrite the block
//   node scripts/gen-theme.mjs --check   exit 1 when the block differs from the table (npm run lint and tests/palette-one-source.test.ts run this)
// Node only, no browser. (C-01, 4 Dec 2026 UI review: the generator this banner named had gone missing and the stylesheet's amber had drifted from the table.)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const CSS = join(root, 'src/ui/styles/tokens.css');
export const BEGIN = '/* BEGIN generated: theme-tokens.js (do not edit between the markers: edit src/ui/charts/looks2d/theme-tokens.js, or the figure tones in src/looks/looks.ts, then npm run gen:theme) */';
export const END = '/* END generated: theme-tokens.js */';
const BEGIN_RE = /\/\* BEGIN generated: theme-tokens\.js[^*]*\*\//;

const decl = (name, value) => (name === 'color-scheme' ? `  color-scheme: ${value};` : `  --${name}: ${value};`);
const block = (sel, row) => [`${sel} {`, ...Object.entries(row).filter(([n]) => n !== 'from').map(([n, v]) => decl(n, v)), '}'];

/** The generated block's text (markers included), from the look table as the app runs it. */
export async function printBlock() {
  await import('../src/looks/looks.ts');   // (lays the figure's tones over the table, as the app does before any reader)
  const { TOKENS, CIRCUIT, LOOK_IDS, tokensOfLook } = await import('../src/ui/charts/looks2d/theme-tokens.js');
  const lines = [BEGIN];
  lines.push(...block(':root', TOKENS.light));
  lines.push(...block(':root[data-theme="dark"]', TOKENS.dark));
  lines.push('/* Soft light: warm, low-glare paper with frosted cards and softer ink. */');
  lines.push(...block(':root[data-theme="soft"]', TOKENS.soft));
  lines.push('/* Circuit view: follows the page theme (the map\'s own ground in the dark looks). */');
  lines.push(...block('.stage-wrap.cmap', CIRCUIT.light));
  lines.push(...block(':root[data-theme="dark"] .stage-wrap.cmap', CIRCUIT.dark));
  lines.push('/* Two more dark looks: palettes of Dark (data-theme="dark" plus data-palette). They come last, one step more specific than Dark\'s blocks. */');
  for (const p of ['navy', 'black']) {
    lines.push(...block(`:root[data-theme="dark"][data-palette="${p}"]`, TOKENS[p]));
    lines.push(...block(`:root[data-theme="dark"][data-palette="${p}"] .stage-wrap.cmap`, CIRCUIT[p]));
  }
  lines.push('/* The Appearance chooser\'s tiles (src/ui/look-chooser.js, .look-tile). */', ':root {');
  for (const id of LOOK_IDS) {
    const t = tokensOfLook(id);
    lines.push(`  --look-${id}-bg: ${t.bg}; --look-${id}-card: ${t.surface}; --look-${id}-ink: ${t.text}; --look-${id}-accent: ${t.accent};`);
  }
  lines.push('}', END);
  return lines.join('\n');
}

/** The stylesheet with its block replaced by the printed one. */
export async function printedCss(css = readFileSync(CSS, 'utf8')) {
  const m = BEGIN_RE.exec(css), e = css.indexOf(END);
  if (!m || e < 0) throw new Error('tokens.css: the generated markers are missing');
  return css.slice(0, m.index) + (await printBlock()) + css.slice(e + END.length);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const css = readFileSync(CSS, 'utf8'), next = await printedCss(css);
  if (process.argv.includes('--check')) {
    if (next !== css) { console.error('tokens.css: the generated block differs from the look table (theme-tokens.js + looks.ts). Run npm run gen:theme.'); process.exit(1); }
    console.log('tokens.css: the generated block matches the look table');
  } else if (next !== css) { writeFileSync(CSS, next); console.log('tokens.css: block printed'); } else console.log('tokens.css: already printed');
}
