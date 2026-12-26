// The printed notes spell an abbreviation out where a talk first uses it (src/decks/say/glossary.ts; 15 Dec 2026, the prose audit: HVPG undefined at first use in 25 of 43 talks, TIPS in 24).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GLOSSARY, spellText } from '../src/decks/say/glossary.ts';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { textbookDeck } from '../src/decks/say/textbook.ts';

const spell = (t: string, done = new Set<string>()): string => spellText(t, done);

test('the first use is spelled out, with the right article and capital, and the second is left short', () => {
  const done = new Set<string>();
  assert.equal(spell('An HVPG of 10 mmHg is CSPH.', done), 'A hepatic venous pressure gradient (HVPG) of 10 mmHg is clinically significant portal hypertension (CSPH).');
  assert.equal(spell('The HVPG and CSPH again.', done), 'The HVPG and CSPH again.');
  assert.equal(spell('HVPG falls on carvedilol.'), 'The hepatic venous pressure gradient (HVPG) falls on carvedilol.');
  assert.equal(spell('Read SAAG and calculate HVPG, PPG'), 'Read the serum–ascites albumin gradient (SAAG) and calculate the hepatic venous pressure gradient (HVPG), portal pressure gradient (PPG)');
  assert.equal(spell('Treat CSPH; his LSM rises'), 'Treat clinically significant portal hypertension (CSPH); his liver stiffness measurement (LSM) rises');
  assert.equal(spell('She has an EGD and a TIPS and NSBBs.'), 'She has an upper endoscopy (EGD) and a transjugular intrahepatic portosystemic shunt (TIPS) and nonselective beta-blockers (NSBBs).');
});

test('a definition the talk already makes counts as the first use, and a later one is shortened', () => {
  assert.equal(spell('the hepatic venous pressure gradient (HVPG) rises'), 'the hepatic venous pressure gradient (HVPG) rises');
  assert.equal(spell('HVPG (hepatic venous pressure gradient) rises'), 'HVPG (hepatic venous pressure gradient) rises');
  assert.equal(spell('(CSPH, a gradient ≥10 mmHg)'), '(CSPH, a gradient ≥10 mmHg)');
  const done = new Set<string>();
  spell('The IVC rises.', done);
  assert.equal(spell('a hepatic venous pressure gradient (HVPG) and the inferior vena cava (IVC) here', new Set(['IVC', 'HVPG'])), 'an HVPG and the IVC here');
});

test('a compound, a brace token, a link label and an equation are left alone', () => {
  assert.equal(spell('HVPG-guided care of HRS-AKI'), 'HVPG-guided care of hepatorenal syndrome with acute kidney injury (HRS-AKI)');
  assert.equal(spell('{hvpg} and [HVPG](hvpg)'), '{hvpg} and [HVPG](hvpg)');
  assert.equal(spell('HVPG = WHVP − FHVP'), 'HVPG = WHVP − FHVP');
});

test("a learner's paragraph mark opens a sentence, and a talk's title in quotes keeps its words", () => {
  assert.equal(spell('It rises. ¶ CSPH is a gradient of 10.'), 'It rises. ¶ Clinically significant portal hypertension (CSPH) is a gradient of 10.');
  assert.equal(spell('It rises. ¶ HVPG falls.'), 'It rises. ¶ The hepatic venous pressure gradient (HVPG) falls.');
  const done = new Set<string>();
  assert.equal(spell('“MASLD and portal hypertension” explains this in MASLD.', done),
    '“MASLD and portal hypertension” explains this in metabolic dysfunction–associated steatotic liver disease (MASLD).');
});

test('every table entry is a long form of its own words, and no abbreviation of it is typed twice', () => {
  for (const [k, v] of Object.entries(GLOSSARY)) {
    assert.ok(/^[A-Z][A-Za-z-]+$/.test(k), k);
    assert.ok(v.long.length > k.length, k);
    assert.ok(!v.long.includes('('), k);
  }
});

test('in every talk each glossary abbreviation is spelled out, or defined, where the cover and the chapter first use it', async () => {
  const ids = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
  const bad: string[] = [];
  let judged = 0;
  for (const id of ids) {
    const d = textbookDeck((await loadBuiltin(id))!);
    const scopes: [string, string[]][] = [
      ['cover', [d.summary, ...d.objectives]],
      ['chapter', [...d.slides.flatMap((s) => [s.line, s.vignette, s.caveat, s.notes, s.question, s.caseQ, ...(s.ask ?? [])]), ...d.checks.flat()].filter((x): x is string => !!x)],
    ];
    for (const [name, texts] of scopes) {
      const seen = new Set<string>();
      for (const t of texts) {
        const plain = t.replace(/\{[^}]*\}|\[[^\]]*\]\([^)]*\)/g, ' ');
        if (/ = /.test(plain)) continue;
        for (const m of plain.matchAll(new RegExp(`(?<![\\w‑/-])(${Object.keys(GLOSSARY).sort((a, b) => b.length - a.length).join('|')})s?(?![\\w‑/-])`, 'g'))) {
          const k = m[1]!;
          // (a talk's title in quotes is a name: its words are defined where the prose uses them)
          if (seen.has(k) || plain.lastIndexOf('“', m.index) > plain.lastIndexOf('”', m.index)) continue;
          seen.add(k);
          judged++;
          const before = plain.slice(Math.max(0, m.index! - 120), m.index!).toLowerCase(), after = plain.slice(m.index! + m[0].length, m.index! + m[0].length + 100).toLowerCase();
          const long = GLOSSARY[k]!.long.toLowerCase().replace(/–/g, '-');
          const ok = /\($/.test(before) || before.replace(/–/g, '-').includes(long)
            || after.startsWith(` (${GLOSSARY[k]!.long.toLowerCase()}`);
          if (!ok) bad.push(`${id} ${name}: ${k} first used undefined: ${plain.slice(Math.max(0, m.index! - 40), m.index! + 40)}`);
        }
      }
    }
  }
  assert.ok(judged > 420, `${judged} first uses judged`);
  assert.deepEqual(bad.slice(0, 20), [], `${bad.length} first uses undefined`);
});
