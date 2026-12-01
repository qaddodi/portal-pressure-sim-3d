// Gallery cards and their slide twins (Fable cards review rec 70, 1 Dec 2026): "a fix here is a fix in slides" holds by construction, not by care. Every registry row (widgets/catalogue-list.ts)
// says in `twin` which modules both its gallery picture and its slide data card render (`shares`), and where the two still part (`differs`). This test reads the source (no browser): a shared
// module must be imported by the gallery's files AND by the slide card's files, a row that shares nothing must say why, and a new card fails until its row says.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';
import { REGISTRY as ROWS, type Twin } from '../src/ui/widgets/catalogue-list.ts';

const REGISTRY = ROWS as readonly { id: string; kind: string | null; twin: Twin }[];
const SRC = new URL('../src/ui/', import.meta.url).pathname;
const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}${e.name}/`) : [`${d}${e.name}`]));
const code = (d: string) => walk(d).filter((f) => /\.(ts|tsx)$/.test(f));

/** Every module a file imports, static or dynamic, as a path under src/ui/ (type-only imports do not count: they draw nothing). */
function importsOf(files: string[]): Set<string> {
  const out = new Set<string>();
  for (const f of files) {
    const text = readFileSync(f, 'utf8');
    for (const m of text.matchAll(/(?:^|\n)\s*import\s+(?!type\b)[^'"\n]*?from\s+'([^']+)'|import\(\s*'([^']+)'\s*\)/g)) {
      const spec = m[1] ?? m[2]!;
      if (spec.startsWith('.')) out.add(relative(SRC, resolve(dirname(f), spec)));
    }
  }
  return out;
}

// The gallery's side: its own files, and the Tests loader its instruments read the panes through. The slide's side: the talk's data card and its helpers.
const WIDGET = importsOf([...code(`${SRC}widgets/`), `${SRC}tests/dock/lazy.ts`]);
const SLIDE = importsOf(code(`${SRC}talk/`));

test('every row says where its gallery card is its slide card, or how it differs', () => {
  for (const r of REGISTRY) {
    const t = r.twin as Partial<Twin> | undefined;
    assert.ok(t && Array.isArray(t.shares), `${r.id}: the registry row must say its twin (shares: [...], differs: "...")`);
    if (t.shares!.length === 0) assert.ok((t.differs ?? '').length >= 20, `${r.id}: shares nothing with a slide card, so it must say why in words`);
    if (t.differs !== undefined) assert.ok(t.differs.length >= 20, `${r.id}: "differs" is a sentence, not a tag`);
  }
});

test('a shared module is real, and both the gallery card and the slide card render it', () => {
  for (const r of REGISTRY) for (const m of r.twin.shares) {
    assert.ok(existsSync(`${SRC}${m}`), `${r.id}: ${m} does not exist`);
    const key = m;
    assert.ok(WIDGET.has(key), `${r.id}: the gallery no longer imports ${m}; it has drifted from its slide card, or the row is wrong`);
    assert.ok(SLIDE.has(key), `${r.id}: a slide's data card does not import ${m}; it has drifted from its gallery card, or the row is wrong`);
  }
});

test('a card with a slide kind shares something or says why not', () => {
  // (a gallery card's slide kind, `.pz-tool[data-kind]`, names the slide card it is the twin of: with a kind and no shared module the row must be a declared difference)
  for (const r of REGISTRY) if (r.kind !== null && r.twin.shares.length === 0) assert.ok(r.twin.differs, `${r.id}: kind ${r.kind} but no shared module and no reason`);
});

test('the declared differences stay few: a row that shares and differs names what the shared part is', () => {
  const both = REGISTRY.filter((r) => r.twin.shares.length > 0 && r.twin.differs);
  for (const r of both) assert.ok(r.twin.differs!.length < 200, `${r.id}: say it in one line`);
  // today's differences (rec 70): abdomen (shared pane, different back), HVPG, stent, Trend, Watch, Then and now (found by this test), Readouts; of rec 80 (1 Dec 2026), the ladder card
  // left the gallery, and the blood card and the Baveno VIII path card each hold on their backs the views a slide shows one at a time
  const differing = REGISTRY.filter((r) => r.twin.differs).map((r) => r.id).sort().join(' ');
  assert.equal(differing, 'abdomen around flows hvpg path readouts stent thennow trend watch');
});
