// The built page carries no comment of its own shaders (20 Dec 2026 audit H3: about 48 kB gzipped of // notes in the boot's GLSL template strings, which the JS minifier leaves alone).
// Build only: the source keeps its comments and so does every test that reads it. A comment goes only when it ends inside the same piece of text; lines keep their numbers.
import { parseAst } from 'vite';

const GLSL = /\b(?:gl_[A-Za-z]+|uniform|varying|vec[234]|mat[234]|sampler2D|precision)\b/;
const NOT_APP = /[\\/](?:node_modules|engine[\\/]hales)[\\/]/;

/** One piece of a template literal without its comments, or the piece as it was. `closed`: the piece ends the template, so a comment at its end has no interpolation after it. */
export function stripPiece(raw, closed) {
  let out = '', i = 0;
  while (i < raw.length) {
    const two = raw.slice(i, i + 2);
    if (two === '//') {
      const nl = raw.indexOf('\n', i);
      if (nl < 0 && !closed) { out += raw.slice(i); break; }   // (an `${…}` follows on this line: the rest of it is the comment's too, and stays whole)
      out = out.replace(/[ \t]+$/, '');
      i = nl < 0 ? raw.length : nl;
    } else if (two === '/*') {
      const end = raw.indexOf('*/', i + 2);
      if (end < 0) { out += raw.slice(i); break; }
      const lines = (raw.slice(i, end).match(/\n/g) ?? []).length;
      out = lines ? out.replace(/[ \t]+$/, '') + '\n'.repeat(lines) : `${out} `;   // (a comment is a space to GLSL: `a/**/b` stays two words)
      i = end + 2;
    } else out += raw[i++];
  }
  return out;
}

/** The template literals of a parsed module, each as its text pieces (`start`, `end`, `raw`). */
function templates(node, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) { for (const n of node) templates(n, out); return out; }
  if (node.type === 'TemplateLiteral') out.push(node.quasis);
  for (const k of Object.keys(node)) if (k !== 'type' && k !== 'loc') templates(node[k], out);
  return out;
}

/** The module's code with the comments out of every GLSL-looking template literal. `lang`: 'ts', 'tsx' or 'js'. A module that does not parse comes back as it was. */
export function stripGlslComments(code, lang = /** @type {'ts' | 'tsx' | 'js'} */ ('ts')) {
  if (!GLSL.test(code) || !/\/[/*]/.test(code)) return code;
  let ast;
  try { ast = parseAst(code, { lang }); } catch { return code; }
  const edits = [];
  for (const quasis of templates(ast.body)) {
    const raws = quasis.map((q) => code.slice(q.start, q.end));
    const text = raws.join('');
    if (!GLSL.test(text) || !text.includes(';') || /\\\r?\n/.test(text)) continue;   // (a backslash-newline joins a comment to the next line: such a template is left alone)
    quasis.forEach((q, k) => { const s = stripPiece(raws[k], k === quasis.length - 1); if (s !== raws[k]) edits.push([q.start, q.end, s]); });
  }
  let out = code;
  for (const [a, b, s] of edits.sort((x, y) => y[0] - x[0])) out = out.slice(0, a) + s + out.slice(b);
  return out;
}

/** The build's plugin: every app source module (not the engine copy, not a library) goes through stripGlslComments. */
export function glslComments() {
  return {
    name: 'glsl-comments', apply: 'build', enforce: 'pre',
    transform(code, id) {
      const file = id.split('?')[0];
      const lang = /\.tsx$/.test(file) ? 'tsx' : /\.ts$/.test(file) ? 'ts' : /\.m?js$/.test(file) ? 'js' : '';
      if (!lang || !/[\\/]src[\\/]/.test(file) || NOT_APP.test(file)) return null;
      const out = stripGlslComments(code, lang);
      return out === code ? null : { code: out, map: { mappings: '' } };
    },
  };
}
