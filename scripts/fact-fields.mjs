// The built page reads only a fact's text, value and unit (src/clinical/facts.ts): what a reviewer and the tests read stays in the source.
// Build only, on the parsed module, so the source files stay whole.
import { parseAst } from 'vite';

export const BUILD_DROPS = ['means', 'source', 'also', 'note', 'guard', 'guardedBy', 'scope'];
const FACT_FILE = /[\\/]src[\\/]clinical[\\/](?:facts|figures|figures-newer|figures-share)\.ts$/;
const keyOf = (p) => (p.type === 'Property' && !p.computed ? p.key.name ?? p.key.value : undefined);

/** The properties to cut: the BUILD_DROPS of every object literal that has a fact's text, value and unit. */
function cuts(node, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) { for (const n of node) cuts(n, out); return out; }
  if (node.type === 'ObjectExpression') {
    const keys = node.properties.map(keyOf);
    if (['text', 'value', 'unit'].every((k) => keys.includes(k))) {
      out.push(...node.properties.filter((p) => BUILD_DROPS.includes(keyOf(p))));
      return out;
    }
  }
  for (const k of Object.keys(node)) if (k !== 'type') cuts(node[k], out);
  return out;
}

/** A module of facts without the fields the page never reads. */
export function stripFactFields(code) {
  let out = code;
  for (const p of cuts(parseAst(code, { lang: 'ts' }).body).sort((a, b) => b.start - a.start)) {
    const comma = /^\s*,/.exec(out.slice(p.end));
    out = out.slice(0, p.start) + out.slice(p.end + (comma ? comma[0].length : 0));
  }
  return out;
}

export function factFields() {
  return {
    name: 'fact-fields', apply: 'build', enforce: 'pre',
    /** @this {{ error: (message: string) => never }} */
    transform(code, id) {
      const file = id.split('?')[0];
      if (!FACT_FILE.test(file)) return null;
      const out = stripFactFields(code);
      // (a fact table that loses nothing has changed shape: say so, not ship it whole in silence)
      if (out === code) this.error(`fact-fields: no fact found in ${file}`);
      return { code: out, map: { mappings: '' } };
    },
  };
}
