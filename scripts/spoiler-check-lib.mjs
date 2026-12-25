// The slide spoiler check's logic (editorial report for a human pass, never a gate; deck review 11 Dec, feature 9). Pure functions over decks as data, no I/O: scripts/spoiler-check.mjs
// loads the talks and prints the report, tests/spoiler-check.test.ts pins the behaviour.
// A title spoils when it states what the slide is about to reveal. The check: the title's key words (its content words, each weighted by how rare it is across all slides, so "portal" and
// "pressure" count for little and "thrombosis" for a lot) against the slide's reveal text: the answer to its question for the room (`ask[1]`), an `interact` reveal, and its teaching line.
// A title is listed when most of its weight, and at least two distinctive words, or a two-word phrase, sit inside that text. It reads nothing from the engine and changes no slide.

const STOP = new Set(('a an the and or but nor so yet of in on at to for from by with without within into onto over under up down out off as is are was were be been being am do does did done has have had having '
  + 'it its this that these those there here he she they them his her their him we us you your i my our not no than then when while where which who whom whose what how why if else also only just can could '
  + 'may might must shall should will would about after before between during per via vs each every both either neither more most less least much many some any all one two three four five six '
  + 'case year years day days week weeks month months slide patient patients model models figure shows show shown read reads reading readings').split(/\s+/));

// Short forms and their spelled-out words, so "PVT" in a title meets "portal vein thrombosis" in the answer.
const ALIAS = { pvt: ['portal', 'vein', 'thrombosis'], he: ['encephalopathy'], hrs: ['hepatorenal'], sbp: ['peritonitis'], gav: ['gastric', 'varices'], ivc: ['cava'], svc: ['cava'] };

/** A slide's words as a plain sentence: live-reading braces, link brackets and bold marks removed. */
export function plain(text) {
  return String(text ?? '')
    .replace(/\{[^}]*\}/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\*\*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The crude stem the match uses: plurals, -ing, -ed, -ly. Enough to meet "raises" and "raised"; not a linguist. */
export function stem(w) {
  let s = w;
  if (s.length > 5 && s.endsWith('ies')) s = `${s.slice(0, -3)}y`;
  else if (s.length > 4 && s.endsWith('sses')) s = s.slice(0, -2);
  else if (s.length > 4 && /(ses|xes|zes|ches|shes)$/.test(s)) s = s.slice(0, -2);
  else if (s.length > 3 && s.endsWith('s') && !/(ss|us|is)$/.test(s)) s = s.slice(0, -1);
  if (s.length > 6 && s.endsWith('ing')) s = s.slice(0, -3);
  else if (s.length > 5 && s.endsWith('ed')) s = s.slice(0, -2);
  else if (s.length > 5 && s.endsWith('ly')) s = s.slice(0, -2);
  else if (s.length > 8 && s.endsWith('al')) s = s.slice(0, -2);
  if (s.length > 4 && s.endsWith('e')) s = s.slice(0, -1);
  return s;
}

/** The content words of a text, in order, as stems (stop words and bare numbers out, short forms spelled out). */
export function words(text) {
  const out = [];
  for (const raw of plain(text).toLowerCase().replace(/[^a-z0-9µ≥≤<>+\-/' ]/g, ' ').split(/\s+/)) {
    const w = raw.replace(/^[-/'+]+|[-/'+]+$/g, '');
    if (!w || /^[\d.,≥≤<>+\-/]+$/.test(w)) continue;
    const parts = ALIAS[w] ?? [w];
    for (const p of parts) if (p.length > 1 && !STOP.has(p)) out.push(stem(p));
  }
  return out;
}

/** The words of a text as written, by stem, so a report can say "frailty alone" and not "frailty alon". */
export function surface(text) {
  const m = new Map();
  for (const raw of plain(text).toLowerCase().replace(/[^a-z0-9µ≥≤<>+\-/' ]/g, ' ').split(/\s+/)) {
    const w = raw.replace(/^[-/'+]+|[-/'+]+$/g, '');
    if (w && !ALIAS[w] && !STOP.has(w)) m.set(stem(w), w);
  }
  return m;
}

/** What a title is NOT counted against: its own kicker's and talk's words (a title naming its section is not an answer). */
const ordinal = /^(case|year|day|week|month|hour|step|part|slide)\s*\d+\s*[:.\-]?\s*/i;
export const titleBody = (title) => plain(title).replace(ordinal, '');

/** How rare each stem is: log(N / slides that hold it). Built once over every slide's title, line, answer and case. */
export function idfOf(slides) {
  const df = new Map();
  for (const s of slides) for (const w of new Set(words(`${s.title} ${s.line} ${s.answer} ${s.case}`))) df.set(w, (df.get(w) ?? 0) + 1);
  const n = Math.max(1, slides.length);
  return (w) => Math.log(n / (df.get(w) ?? 1));
}

const GAP = 1.1;   // weight a shared word must carry to count as distinctive ("portal" sits near 1; "thrombosis" near 3)

/** The longest run of consecutive title words, two or more, that also runs consecutively in the text (a shared noun phrase). */
function sharedPhrase(tw, xw, idf) {
  let best = [];
  for (let i = 0; i < tw.length; i++) {
    for (let j = 0; j < xw.length; j++) {
      let k = 0;
      while (i + k < tw.length && j + k < xw.length && tw[i + k] === xw[j + k]) k++;
      if (k >= 2 && k > best.length && tw.slice(i, i + k).some((w) => idf(w) >= GAP)) best = tw.slice(i, i + k);
    }
  }
  return best;
}

/** A title that states a result: a verb that reports what something does or is (raises, lowers, causes, rules out, stays, does not, is normal, brings down, leaves...), not a question. */
const CLAIM = /\b(rais(?:e|es|ed|ing)|lower(?:s|ed|ing)?|caus(?:e|es|ed)|rules? (?:in|out)|ruled (?:in|out)|do(?:es)? not|did not|stays?|stayed|starts?|begins?|lies|sits?|remains?|remained|(?:is|are|was|were) (?:normal|high|low|raised|lowered|higher|lower|absent|safe|unsafe|enough|not)|falls?|fell|drops?|rises?|rose|reduc(?:e|es|ed)|increas(?:e|es|ed)|prevent(?:s|ed)?|predicts?|brings? (?:down|up)|leaves?|cures?|improv(?:e|es|ed)|worsens?|shortens?|abolish(?:es|ed)?|shifts?|decid(?:e|es)|point(?:s|ed)? to|protects?|stops?|mean(?:s)?|proves?|confirms?|explains?|congests?|obliterates?|plugs?|coils?|dilates?)\b/i;

export const isClaim = (title) => { const b = titleBody(title); return !/\?\s*$/.test(b) && CLAIM.test(b); };

/** Score one title against its reveal texts. `reveals` is [[label, text], ...]. Returns null when it does not spoil. */
export function scoreTitle(title, reveals, idf) {
  const body = titleBody(title);
  const tw = words(body);
  const uniq = [...new Set(tw)];
  const written = surface(body);
  const show = (w) => written.get(w) ?? w;
  const total = uniq.reduce((a, w) => a + idf(w), 0);
  if (uniq.length < 2 || total <= 0) return null;
  let best = null;
  for (const [label, text] of reveals) {
    if (!text) continue;
    const xw = words(text);
    const xs = new Set(xw);
    const shared = uniq.filter((w) => xs.has(w));
    const weight = shared.reduce((a, w) => a + idf(w), 0) / total;
    const distinct = shared.filter((w) => idf(w) >= GAP);
    const phrase = sharedPhrase(tw, xw, idf);
    const hit = (distinct.length >= 2 && weight >= 0.6) || (phrase.length >= 2 && weight >= 0.45) || (distinct.length >= 3 && weight >= 0.5);
    if (!hit) continue;
    const score = weight + (phrase.length >= 2 ? 0.15 : 0) + (CLAIM.test(body) ? 0.1 : 0);
    if (!best || score > best.score) best = { label, weight: +weight.toFixed(2), shared: shared.map(show), phrase: phrase.map(show), score: +score.toFixed(2) };
  }
  if (!best || /\?\s*$/.test(body)) return null;   // a title that already asks is what the report wants
  return best;
}

/** The plain-words flatten a slide gives the check. `slide` is a deck slide (decks/schema.ts). */
export function slideFacts(slide) {
  const asksOnCard = !!(slide.caseQ || slide.question || slide.interact);
  const aloud = Array.isArray(slide.ask) && slide.ask.length === 2 ? slide.ask : null;
  const reveal = slide.interact?.reveal ?? slide.interact?.answer ?? '';
  return {
    id: slide.id,
    title: slide.title ?? '',
    line: plain(slide.line ?? ''),
    answer: plain(aloud?.[1] ?? ''),
    room: plain(aloud?.[0] ?? ''),
    case: plain([slide.vignette, slide.question, slide.caseQ].filter(Boolean).join(' ')),
    reveal: plain(typeof reveal === 'string' ? reveal : ''),
    asksOnCard,
    asksAloud: !!aloud,
    caseQ: plain(slide.caseQ ?? slide.question ?? ''),
  };
}

/** Tier A: the question is on the card and the title is up while it is asked. Tier B: the question is put aloud from the notes. Anything else is a plain statement slide and is not listed. */
export function tierOf(f) { return f.asksOnCard ? 'A' : f.asksAloud ? 'B' : null; }

/** A draft asking title: the question the room is asked, when it is short and a question; else null (the human pass writes one). */
export function draftTitle(f) {
  for (const q of [f.caseQ, f.room]) {
    const last = q ? (q.match(/[^.?!]+[?]/g) ?? []).pop()?.trim() : null;   // a case that ends on its question: the question alone
    if (last && last.length <= 64 && last.length >= 15 && /^[A-Z]/.test(last) && last.split(/\s+/).length >= 4) return last;   // a real question, not "Why?" or "What next?"
  }
  return null;
}

/** A summary slide states its point by design (the talk ends on it): it is counted and not listed. */
export const isSummary = (slide) => /^summary$/i.test(String(slide.kicker ?? '').trim());

/** How strongly a row asks for a human look: the title is up while the card asks (A), it matched the answer itself and not only the teaching line, it states a result, it shares a phrase. */
export function strengthOf(row) {
  const s = (row.hit ? row.score : 0.6) + (row.tier === 'A' ? 0.5 : 0) + (row.hit && row.matched !== 'its teaching line' ? 0.3 : 0) + (row.claim ? 0.2 : 0);
  return +s.toFixed(2);
}
export const bandOf = (strength) => (strength >= 1.6 ? 'strong' : strength >= 1.15 ? 'likely' : 'weak');

/** Check every slide of every deck. `decks` is [{ id, title, slides }]. A row is a title that shares its key words with its own reveal (kind `overlap`) or states a result in a slide that asks (kind `claim`).
 *  Rows come back strongest first. */
export function checkDecks(decks) {
  const all = decks.flatMap((d) => d.slides.map((s) => slideFacts(s)));
  const idf = idfOf(all);
  const rows = [];
  const counted = { slides: all.length, asking: 0, overlap: 0, claim: 0, plain: 0, summary: 0 };
  for (const d of decks) {
    d.slides.forEach((s, i) => {
      const f = slideFacts(s);
      const tier = tierOf(f);
      if (isSummary(s)) { counted.summary++; return; }
      if (!tier) { counted.plain++; return; }
      counted.asking++;
      const reveals = [['the answer to its question', f.answer], ['its reveal', f.reveal], ['its teaching line', f.line]];
      const hit = scoreTitle(f.title, reveals, idf);
      const claim = isClaim(f.title);
      if (!hit && !claim) return;
      const row = { deck: d.id, deckTitle: d.title, n: i + 1, id: s.id, tier, kind: hit ? 'overlap' : 'claim', title: plain(f.title), question: f.caseQ || f.room, answer: f.answer || f.line, matched: hit?.label ?? null, shared: hit?.shared ?? [], phrase: hit?.phrase.join(' ') ?? '', weight: hit?.weight ?? 0, score: hit?.score ?? 0, hit: !!hit, claim, draft: draftTitle(f) };
      const scored = /** @type {typeof row & { strength: number, band: string }} */ (row);
      scored.strength = strengthOf(row); scored.band = bandOf(scored.strength);
      counted[row.kind]++;
      rows.push(row);
    });
  }
  rows.sort((a, b) => b.strength - a.strength || (a.deck < b.deck ? -1 : a.deck > b.deck ? 1 : a.n - b.n));
  return { rows, counted };
}
