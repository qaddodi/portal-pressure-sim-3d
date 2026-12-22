// The words Search ranks a slide by (src/ui/search/rank.ts), read from the decks at build time (vite.config.ts: virtual:search-index).
// phrases.json adds what a trainee might type that the slide itself does not say; it helps find, and is never shown.
import { readFileSync } from 'node:fs';

/** How much a word counts by where the slide says it. */
const FIELDS = { title: 3.5, kicker: 2.2, scene: 1.3, line: 1.6, ask: 1.4, notes: 0.45, talk: 1.2, about: 0.3, said: 1.4 };
const K1 = 1.8, B = 0.4;
/** The largest two base-36 digits hold: a weight is a share of it. */
const FULL = 1295;

/** A deck's words without their markup: a term link keeps its words, a live reading keeps its name. */
const clean = (t) => String(t || '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*/g, '').replace(/\{fact:[^}]*\}/g, ' ').replace(/\{([a-z]+)[^}\s]*\}/gi, '$1');

/** Every titled slide of every built-in talk, before any cut for the screen, with its words by place. */
export async function searchDocs() {
  const { SOURCE_IDS, loadSource } = await import('../src/decks/source.ts');
  const { UI } = await import('../src/ui/strings.generated.ts');
  const said = JSON.parse(readFileSync(new URL('../src/ui/search/phrases.json', import.meta.url), 'utf8'));
  const out = [];
  for (const id of SOURCE_IDS) {
    const talk = UI.decks.find((d) => d.id === id);
    for (const s of (await loadSource(id, false)).slides) {
      if (!s.title) continue;
      const join = (...t) => clean(t.flat().filter(Boolean).join(' '));
      out.push({ key: `${id}/${s.id}`, title: s.title, kicker: s.kicker ?? '', scene: join(s.vignette, s.question, s.caseQ), line: join(s.line, s.lineAhead, s.caveat),
        ask: join(s.ask ?? []), notes: join(s.notes), talk: talk?.title ?? '', about: talk?.summary ?? '', said: join(said[`${id}/${s.id}`] ?? []) });
    }
  }
  return out;
}

/** The index rank.ts reads: each word's slides, each with its BM25 term weight. */
export async function searchIndex(docs) {
  const { terms } = await import('../src/ui/search/rank.ts');
  const list = docs ?? (await searchDocs());
  const rows = list.map((d) => {
    const tf = {};
    for (const f in FIELDS) { const t = terms(d[f]); (tf[f] = new Map()); for (const w of t) tf[f].set(w, (tf[f].get(w) ?? 0) + 1); tf[f].len = t.length; }
    return tf;
  });
  const avg = Object.fromEntries(Object.keys(FIELDS).map((f) => [f, rows.reduce((a, r) => a + r[f].len, 0) / rows.length || 1]));
  const words = {};
  const two = (v) => v.toString(36).padStart(2, '0');
  rows.forEach((r, i) => {
    const sum = new Map();
    for (const f in FIELDS) for (const [w, c] of r[f]) sum.set(w, (sum.get(w) ?? 0) + (FIELDS[f] * c) / (1 - B + (B * r[f].len) / avg[f]));
    for (const [w, tf] of sum) words[w] = (words[w] ?? '') + two(i) + two(Math.round((FULL * tf) / (tf + K1)));
  });
  return { keys: list.map((d) => d.key), words };
}
