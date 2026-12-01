// Mohammad, 1 Dec 2026: "In slide content we need to spell out what BRTO and BATO stand for." Every talk spells each procedure acronym out where it first meets it, and keeps
// it short after that: once on screen (the first slide whose words name it, then the quick check), once in the speaker notes, once in the say lines. The talk's menu summary
// and its objectives stand on their own (the menu, the title card), so each of those that names one spells it out too, or does without it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SOURCE_IDS, loadSource } from '../src/decks/source.ts';
import { SAY } from '../src/decks/say/index.ts';
import { UI } from '../src/ui/strings.generated.ts';

/** The acronyms a talk spells out at first use, and how. A new one is one line here. */
const SPELLED: Readonly<Record<string, string>> = {
  BRTO: 'balloon-occluded retrograde transvenous obliteration',
  BATO: 'balloon-occluded antegrade transvenous obliteration',
  PARTO: 'plug-assisted retrograde transvenous obliteration',
  CARTO: 'coil-assisted retrograde transvenous obliteration',
};

type Loose = Record<string, unknown>;
const uses = (t: string, ac: string) => new RegExp(`\\b${ac}\\b`).test(t);
const spells = (t: string, ac: string) => t.toLowerCase().includes(`${SPELLED[ac]!} (${ac.toLowerCase()})`);

/** Every string of a value but its speaker notes (what the room can read). */
function screen(v: unknown, out: string[] = []): string[] {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) for (const x of v) screen(x, out);
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (k !== 'notes') screen(x, out);
  return out;
}

const DECKS: { id: string; d: Loose & { slides: Loose[] } }[] = [];
for (const id of SOURCE_IDS) DECKS.push({ id, d: (await loadSource(id)) as unknown as Loose & { slides: Loose[] } });

/** The first unit (in the talk's order) whose text names `ac`, and whether that unit spells it out. */
function first(units: { at: string; text: string }[], ac: string): { at: string; ok: boolean } | null {
  const u = units.find((x) => uses(x.text, ac));
  return u ? { at: u.at, ok: spells(u.text, ac) } : null;
}

test('every talk spells out BRTO, BATO, PARTO and CARTO at first use: on screen, in the speaker notes and in the say lines', () => {
  assert.ok(DECKS.length >= 42, `talks (${DECKS.length})`);
  const bad: string[] = [];
  let seen = 0;
  for (const { id, d } of DECKS) {
    const onScreen = [
      ...d.slides.map((s) => ({ at: `slide ${String(s.id)}`, text: screen(s).join('\n') })),
      { at: 'quick check', text: screen(d.checks).join('\n') },
    ];
    // (a note prints under its slide's card, which may spell the acronym out: the note then does not say it again, 1 Dec "NO repetitions", tests/notes-no-repeats.test.ts)
    const notes = d.slides.map((s) => {
      const text = typeof s.notes === 'string' ? s.notes : '', card = screen(s).join('\n');
      return { at: `notes of ${String(s.id)}`, text: Object.keys(SPELLED).reduce((t, ac) => (uses(t, ac) && spells(card, ac) ? `${t}\n${SPELLED[ac]} (${ac})` : t), text) };
    });
    const say = d.slides.map((s) => ({ at: `say of ${String(s.id)}`, text: SAY[id]?.[String(s.id)] ?? '' }));
    for (const ac of Object.keys(SPELLED)) {
      for (const [where, units] of [['on screen', onScreen], ['notes', notes], ['say', say]] as const) {
        const f = first(units, ac);
        if (!f) continue;
        seen++;
        if (!f.ok) bad.push(`${id}: ${ac} first ${where} at ${f.at}, not spelled out`);
      }
    }
  }
  assert.deepEqual(bad, []);
  assert.ok(seen >= 12, `first uses looked at (${seen})`);
});

test('a talk\'s menu summary and each objective that names one of them spells it out', () => {
  const bad: string[] = [];
  const menu = (UI as unknown as { decks: { id: string; summary?: string }[] }).decks;
  for (const { id, d } of DECKS) {
    const own = [{ at: 'summary', text: String(d.summary ?? '') }, ...((d.objectives as string[] | undefined) ?? []).map((o, i) => ({ at: `objective ${i + 1}`, text: o }))];
    const m = menu.find((x) => x.id === id);
    if (m?.summary) own.push({ at: 'menu summary', text: m.summary });
    for (const { at, text } of own) for (const ac of Object.keys(SPELLED)) if (uses(text, ac) && !spells(text, ac)) bad.push(`${id} ${at}: ${ac} not spelled out`);
  }
  assert.deepEqual(bad, []);
});
