# The clinical facts table

Every dose, duration, threshold and definition the app teaches is typed **once**, in `src/clinical/facts.ts`, with the statement it rests on. The talks, the say lines, About, the histories, the
cards and the tests read it. It is to a clinical constant what the braces (`{hvpg}`) are to a model reading: you never type one. (Review of 2 Dec 2026, roadmap #13, findings F-15, F-16, F-18.)

## Reading a fact

| Where | How |
|---|---|
| A deck's words, a say line, About | `{fact:csph.hvpg}` prints the fact as running words (`≥10 mmHg`). `{fact:csph.hvpg\|pill}` prints it as the outlined cut-off the card has always drawn (`{≥10 mmHg}`, parsed by `src/ui/text/tokens.ts`). |
| Code (a history, a card) | `factText('csph.hvpg')`, `factValue('csph.hvpg')`, `factPill('csph.hvpg')` from `src/clinical/facts.ts`. |
| Where the engine also holds the number | The fact's value **is** the engine's (it imports `pressure-cuts.js`, `lsm-cuts.js`, `ssm-cuts.js`), and its text is built from it. The words and the model cannot disagree; the engine copy is never edited. |

A token is filled in once, where the data is defined: every deck file (`src/decks/{ag,hp/data,rw/copied}`), the say tables and About keep their data constant exactly as it was (`const X_DATA = { … };`, so the
tests that read a deck's source still parse it) and export `expandFactsIn(X_DATA)` (`src/clinical/expand.ts`). So whatever reads a deck (the presenter, the baked charts, the export, a test) reads the finished
words. A token that names no fact is an error at load, never a blank.
The HVPG talk (`src/decks/hp/data/hvpg.ts`) is part of the boot entry like the others. The table's files (`facts.ts`, `figures.ts`, `expand.ts`, `source.ts`) are already in the boot entry, so it reads facts too and adds no boot file.

## What a fact carries

`text` (exactly what prints), `value` and `unit`, `means` (one plain sentence, what a reviewer signs), `source` (document, the statement as the app cites it, and `quote`: the source's own
words, or `null` until someone has copied them), `also` (sources named in speaker notes only: Baveno VIII is the only guideline named on screen), `check` and `guard`.

A fact's check is not typed in the table: `checkOf(key)` (`scripts/clinical-guard.mjs`) derives it from that fact's record in `src/clinical/signoff.json`, so the two cannot disagree (audit F-8, 20 Dec 2026).
`unchecked` (no record), `llm-source-check` (an AI model read the statement against the source text; **no person has reviewed it**), `partial`, `unsourced`, `model` (the app's own band, not a clinical claim)
and `conflict` (the app disagrees with its source; the `note` says where, and the owner rules). The test prints the tally and every conflict. The highest state is an AI source check: nothing is marked reviewed by a person.

## The two ratchets (`scripts/clinical-guard.mjs`, `tests/clinical-facts.test.ts`)

1. **Typed forms.** Each fact's `guard` is the words around its number that make it that fact (`fall of ≥10%`, `<90 mmHg`). A file under `src/` may hold at most the count in
   `tests/clinical-typed-allow.json`, which is 0 for a file not listed. A surface that has been migrated is at 0.
2. **Every other clinical quantity** on a surface that carries clinical words (the talks, the say lines, the histories, About, the handout; `WORD_SURFACES`): a number with a clinical unit that
   is not a reading's brace and not a fact token is a trial result, a patient's value in a case, or a model output a slide describes. Each is listed in
   `tests/clinical-figures-inventory.json` with the two words before it and a kind (`trial`, `case`, `model`, `teaching`). The list is **pinned**: adding, removing or changing one fails the test
   until `node scripts/clinical-guard.mjs --inventory` writes the new list, so the change shows in the diff for a reviewer. A model output that a note can read live is written with its reading
   token (`{hvpg}`, tests/notes-live-numbers.test.ts) and so is not in the list at all.

The typed-form allowances only go down. When you remove typed forms: `node scripts/clinical-guard.mjs --update`. When the test says a number is over its allowance, the fix is never to raise the allowance:
add the number to the table (with its source), then read it with `{fact:key}`. A new fact's old typed forms are its starting debt: `node scripts/clinical-guard.mjs --register` records them (nothing already allowed may grow). `node scripts/clinical-guard.mjs` lists what is over and what is under.

## Adding or changing a fact

1. Add the key to `FACTS` (lower-case words and dots: `carvedilol.hold.sbp`). Say what it means in one sentence, cite the statement the way the slides do, set `check` truthfully, and write the `guard`.
2. Replace every typed form with `{fact:key}` (or `factText` in code). Print the decks before and after (`npm run export:lectures -- all --notes`): the words must not move.
3. Lower the allowances (`node scripts/clinical-guard.mjs --update`). An unused fact fails the test, so a fact the table holds is a fact some words print.
4. **Changing a value is a clinical decision, not an edit.** It is the owner's ruling; the sign-off below shows the change as unreviewed.

## Reviewer sign-off (for the outside hepatologist and IR review, EDU-13)

`src/clinical/signoff.json` maps a key to `{ "name", "date": "YYYY-MM-DD", "hash" }`, where `hash` is the first 12 hex characters of the sha256 of the fact's number and source as the reviewer read them (`signoffHash` in `scripts/clinical-guard.mjs`: text, value, unit, source and extra sources; the plain-words `means`, the note and the check can be reworded without it going stale, his ruling 19 Dec 2026). A
sign-off for a key that is not in the table, or whose hash no longer matches, fails the test, so a changed fact shows as unreviewed until the reviewer reads it again. The test run prints the
count of unreviewed facts: that list, by key, is the reviewer's worklist.

## Citations (external review, 3 Dec 2026; `tests/clinical-citations.test.ts`)

- A Baveno ref names statements (`5.31`, `1.16b`, `RA5.10`, `Fig. 3`, `Table S1`). Baveno VIII has **no numbered Table 1 to 3**, so "Baveno VIII Table 3" names nothing: each claim is re-cited to the
  statement that says it (the NSBB response and HVPG ≥16 before surgery are earlier Baveno statements, Baveno VI and Baveno VII 1.19, that Baveno VIII leaves standing; the LVP albumin dose is
  AASLD 2021 / EASL 2018, named in the notes only). The words that still cite what the source does not say are counted in that test's `CEILING`, which only goes down.
- A fact's `means` and `guard` carry its own value; where the engine holds the number they are built from it (CH-07).
- Keys are named by meaning. A renamed key stays in `RENAMED` (facts.ts) only while a talk still reads it.
- Owner rulings: Q11 (3 Dec) the PPG 12 mmHg line is the post-TIPS target only (`psg.target`, Baveno VII 1.23); Q12 (3 Dec) the NSBB response is one rule in every talk, `{fact:nsbb.response}`
  ("a fall of 10% or more or an HVPG of 12 mmHg or less").

### Source-check records (16 Dec 2026)

A record may also carry `status`, `source`, `quote`, `evidence` and `note`: the source the fact was read against, the words read, the evidence level the source prints (LoE, SoR, agreement) and the verdict.
`status` is `llm-source-check` (was `verified` until 20 Dec 2026: the word read as a person's review, and every record was made by Claude reading the source text), `recite` (the number is right, the statement the app cites does not hold it), `partial`, `mismatch`, `unsourced` (no readable source; includes guidelines whose text could not be read) or
`model` (the app's own band or default, not a clinical claim). The test prints the tally. Records for AASLD 2021/2024 and EASL 2018 facts need those texts; read them before marking such a fact `llm-source-check`.

After 16 Dec 2026 (second pass) the AASLD 2021 and 2024 and EASL 2018 and 2016 texts were read, so most `unsourced` facts became `llm-source-check`. The AASLD and EASL copies were society-hosted PDFs of the published text, not the publisher page.
The `recite` status is no longer in use: a wrong statement number is corrected in the table (`source.ref`) and the fact becomes `llm-source-check`.
A record may also carry `files`: the names of the source PDFs in the private engine repo's `literature/pdf/` (each with a `.txt` text layer; `literature/index.md` there lists every file and the fact keys it backs). Read the text there instead of searching for the source again.
