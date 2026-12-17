// What a worker's bundle is made of, by value import (a type import costs nothing), and which modules import three.js: node scripts/worker-imports.mjs [worker.ts ...]
// Workers do no drawing, so they carry none of the library: the plain maths is src/scene/math/. Node only, no browser.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseAst } from 'rolldown/parseAst';

const root = fileURLToPath(new URL('..', import.meta.url));

/** Every file under `dir` that starts a worker: the module a `new Worker(new URL('./x.ts', import.meta.url))` names. */
export function workerEntries(dir = join(root, 'src')) {
  const out = new Set();
  const walk = (d) => {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) { if (n !== 'hales') walk(p); continue; }
      if (!/\.(ts|tsx)$/.test(n)) continue;
      const src = readFileSync(p, 'utf8');
      for (const m of src.matchAll(/new Worker\(\s*new URL\(\s*['"]([^'"]+)['"]\s*,\s*import\.meta\.url/g)) {
        const f = resolve(dirname(p), m[1]);
        if (existsSync(f)) out.add(f);
      }
    }
  };
  walk(dir);
  return [...out].sort();
}

/** The module specifiers a file brings into a bundle: value imports and re-exports, and dynamic imports (a chunk of the same worker). */
export function valueImports(file) {
  if (!/\.(m?[jt]sx?)$/.test(file)) return [];   // (data a worker reads: it imports nothing)
  const ast = parseAst(readFileSync(file, 'utf8'), { lang: file.endsWith('x') ? 'tsx' : file.endsWith('.ts') ? 'ts' : 'jsx' });
  const out = [];
  const walk = (n) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { for (const c of n) walk(c); return; }
    if (n.type === 'ImportDeclaration') {
      const sp = n.specifiers ?? [];
      if (n.importKind !== 'type' && !(sp.length > 0 && sp.every((s) => s.importKind === 'type'))) out.push(n.source.value);
      return;
    }
    if ((n.type === 'ExportNamedDeclaration' || n.type === 'ExportAllDeclaration') && n.source) { if (n.exportKind !== 'type') out.push(n.source.value); return; }
    if (n.type === 'ImportExpression' && n.source?.type === 'Literal') out.push(n.source.value);
    for (const k in n) if (k !== 'type' && k !== 'start' && k !== 'end') walk(n[k]);
  };
  walk(ast.body);
  return out;
}

const resolveLocal = (from, spec) => {
  if (!spec.startsWith('.')) return null;
  const p = resolve(dirname(from), spec);
  for (const c of [p, `${p}.ts`, `${p}.js`, `${p}.tsx`, join(p, 'index.ts')]) if (existsSync(c) && statSync(c).isFile()) return c;
  return null;
};

/** Everything `entry` pulls in. `importers`: each file in it that imports three (with the specifier), `chain(file)`: how the entry reaches it. */
export function closure(entry) {
  const parent = new Map([[entry, null]]), queue = [entry], importers = [], external = new Set();
  while (queue.length) {
    const f = queue.shift();
    for (const spec of valueImports(f)) {
      if (/^three(\/|$)/.test(spec)) importers.push({ file: f, spec });
      const t = resolveLocal(f, spec);
      if (!t) { if (!spec.startsWith('.')) external.add(spec); continue; }
      if (!parent.has(t)) { parent.set(t, f); queue.push(t); }
    }
  }
  const chain = (f) => { const c = []; for (let x = f; x; x = parent.get(x)) c.push(relative(root, x)); return c.reverse(); };
  return { files: [...parent.keys()], importers, external: [...external], chain };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2).map((a) => resolve(a));
  for (const w of args.length ? args : workerEntries()) {
    const c = closure(w);
    console.log(`${relative(root, w)}: ${c.files.length} modules, ${c.importers.length} three imports (${[...new Set(c.importers.map((i) => relative(root, i.file)))].length} files)`);
    for (const i of c.importers) console.log(`   ${relative(root, i.file)} <- ${i.spec}   via ${c.chain(i.file).slice(-3).join(' > ')}`);
  }
}
