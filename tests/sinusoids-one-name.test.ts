// The sinusoids are "Sinusoids" and the central veins "Central veins" (his pick on the same terms, 4 Dec, "Yes, one Central veins name") (Mohammad, 4 Dec 2026: "no need to say 'right sinusoids' and 'left sinusoids'.. for all intents and purposes, sinusoids are sinusoids for
// pressure; ONLY if we're making a distinction for some reason we should call by laterality"; docs/approved/key-station-labels.md). Two checks:
//  1. No text the app shows names the sinusoids by side: every string literal in src (the vendored engine too), every JSON and Markdown file there, and the tutorial's words.
//     Comments are history and are not read. A slide that truly teaches a left-versus-right sinusoidal difference goes in ALLOWED with its reason.
//  2. The figure, the circuit, Search and the cards name them once: one station, one Go to row, one card for both lobes' beds, reading one value.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
/** Side-named sinusoids, every way the app has written them: "Right sinusoids", "Sinusoids (left)", "Sinusoids (R)", "Sinusoids, right lobe". */
export const SIDED = /\b(right|left)\s+(lobe\s+)?(sinusoids?|central\s+veins?)\b|\b(sinusoids?|central\s+veins?)\b[^"'`\n]{0,12}\(\s*(right|left|r|l)\s*\)|\b(sinusoids?|central\s+veins?),\s*(right|left)\s+lobe\b/i;
/** Files allowed to name the sinusoids by side, each with the slide's reason (a segmental or lobar process that compares the two). None today. */
const ALLOWED: Readonly<Record<string, string>> = {};

function walk(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (n === 'node_modules' || n.startsWith('.')) continue;
    if (statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

/** Every string literal and template text in a code file (a small scanner: the typescript package here has no JavaScript API). Comments and regular expressions are skipped. */
export function stringsOf(src: string): string[] {
  const out: string[] = [];
  const stack: number[] = [];   // (brace depth inside each open template's ${ })
  let i = 0, prev = '';
  const n = src.length;
  const readTemplate = (): void => {
    let buf = '';
    while (i < n) {
      const c = src[i]!;
      if (c === '\\') { buf += src[i + 1] ?? ''; i += 2; continue; }
      if (c === '`') { i++; out.push(buf); return; }
      if (c === '$' && src[i + 1] === '{') { i += 2; out.push(buf); stack.push(0); return; }
      buf += c; i++;
    }
    out.push(buf);
  };
  while (i < n) {
    const c = src[i]!;
    if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; continue; }
    if (c === '/' && (prev === '' || '(,=:[!&|?{};+-*%<>~^'.includes(prev) || /\breturn$|\btypeof$/.test(src.slice(Math.max(0, i - 8), i).trimEnd()))) {
      i++; let cls = false;
      while (i < n && src[i] !== '\n') { const d = src[i]!; if (d === '\\') { i += 2; continue; } if (d === '[') cls = true; else if (d === ']') cls = false; else if (d === '/' && !cls) break; i++; }
      i++; prev = ')'; continue;
    }
    if (c === '"' || c === "'") {
      let buf = ''; i++;
      while (i < n && src[i] !== c && src[i] !== '\n') { if (src[i] === '\\') { buf += src[i + 1] ?? ''; i += 2; continue; } buf += src[i]; i++; }
      i++; out.push(buf); prev = ')'; continue;
    }
    if (c === '`') { i++; readTemplate(); prev = ')'; continue; }
    if (stack.length && c === '{') stack[stack.length - 1]!++;
    if (stack.length && c === '}') {
      if (stack[stack.length - 1] === 0) { stack.pop(); i++; readTemplate(); prev = ')'; continue; }
      stack[stack.length - 1]!--;
    }
    if (!/\s/.test(c)) prev = c;
    i++;
  }
  return out;
}

test('no text the app shows calls the sinusoids right or left (Mohammad, 4 Dec), outside the allowed slides', () => {
  const files = [...walk(join(ROOT, 'src')), ...(existsSync(join(ROOT, 'tutorial')) ? walk(join(ROOT, 'tutorial')) : [])];
  const hits: string[] = [];
  for (const f of files) {
    const rel = relative(ROOT, f);
    if (ALLOWED[rel]) continue;
    const text = readFileSync(f, 'utf8');
    if (!SIDED.test(text)) continue;
    if (/\.(ts|tsx|js|mjs|cjs|jsx)$/.test(f)) { for (const s of stringsOf(text)) if (SIDED.test(s)) hits.push(`${rel}: "${s.slice(0, 80)}"`); }
    else if (/\.(json|md|txt|html|css)$/.test(f)) hits.push(`${rel}: ${SIDED.exec(text)![0]}`);
  }
  assert.deepEqual(hits, [], 'say "Sinusoids"; name a side only where a slide compares the two lobes (add it to ALLOWED with its reason)');
});

test('the scanner reads strings and template text, never comments', () => {
  const s = stringsOf("// Right sinusoids\nconst a = 'Left sinusoids', r = /it's/, b = `x ${a} Sinusoids (right) ${`in`} y`; /* Sinusoids (L) */");
  assert.ok(s.some((t) => t === 'Left sinusoids') && s.some((t) => t.includes('Sinusoids (right)')));
  assert.ok(!s.some((t) => t.includes('Right sinusoids') || t.includes('(L)')));
  assert.ok(SIDED.test('Left central vein') && SIDED.test('Central veins → MHV (right)') && SIDED.test('Central veins, left lobe'));
  assert.ok(SIDED.test('Sinusoids (R)') && SIDED.test('Sinusoids, right lobe (inlet)') && !SIDED.test('With normal sinusoids, right atrial pressure'));
});

test('one name, one place: the figure has one Sinusoids station, Search one row, the engine one label, and either bed opens the one card', async () => {
  const { STATIONS } = await import('../src/scene/labels/stations.ts');
  const sin = STATIONS.filter((s) => /sinusoid/i.test(s.name));
  assert.deepEqual(sin.map((s) => [s.id, s.name]), [['SIN_R', 'Sinusoids']], 'one station, named once');
  const { EDGES, NODES } = await import('../src/engine/hales/portal/topology.js') as unknown as { EDGES: { id: string; label?: string }[]; NODES: { id: string; label: string }[] };
  assert.deepEqual(EDGES.filter((e) => e.id === 'SIN_RR' || e.id === 'SIN_LL').map((e) => e.label), ['Sinusoids', 'Sinusoids']);
  assert.ok(NODES.filter((n) => n.id === 'SIN_R' || n.id === 'SIN_L').every((n) => n.label === 'Sinusoids (inlet)'));
  // (the central veins on the same terms, his pick 4 Dec: "Yes, one Central veins name")
  const { LABEL_NAMES } = await import('../src/scene/labels/names.copied.ts');
  const short = LABEL_NAMES.SHORT as Record<string, string>;
  assert.equal(short.CV_R, 'Central veins'); assert.equal(short.CV_L, undefined, 'the Circuit names the central veins once');
  assert.ok(NODES.filter((n) => n.id === 'CV_R' || n.id === 'CV_L').every((n) => n.label === 'Central veins'));
  assert.deepEqual(EDGES.filter((e) => e.id === 'POST_R_MHV' || e.id === 'POST_L_MHV').map((e) => e.label), ['Central veins → MHV', 'Central veins → MHV']);
  const { GO_TO } = await import('../src/ui/search/goto.ts');
  assert.deepEqual([...GO_TO.keys()].filter((k) => /sinusoid/i.test(k)), ['Sinusoids']);
  const { UI } = await import('../src/ui/strings.generated.ts');
  const rows = JSON.stringify(UI).match(/"title":"Sinusoids[^"]*"/g) ?? [];
  assert.deepEqual(rows, ['"title":"Sinusoids"']);
  const { normalizeSel } = await import('../src/ui/action/cards.ts');
  assert.deepEqual(normalizeSel({ type: 'edge', id: 'SIN_LL' }), { type: 'edge', id: 'SIN_RR' }, 'the left bed opens the Sinusoids card');
  assert.deepEqual(normalizeSel({ type: 'node', id: 'SIN_L' }), { type: 'edge', id: 'SIN_RR' });
});
