# Humanizing the learner-facing wording: handoff (15 Dec 2026)

> **History, not a to-do list.** A 15 Dec handover between two threads. The wording rules that stand are in `docs/HUMANIZED-DESIGN.md`.

The owner, 15 Dec: *"...the decompensation it makes possible includes variceal bleeding and encephalopathy as well as ascites." This kind of
language is stupid and AI. Please humanize the language in ALL THE CONTENT. This is learner facing.* A Fable thread did the first two batches and
hands the rest to an Opus thread at his request. This note is what that thread needs. Everything described as done is on the integration branch.

## 1. Where it stands

| Surface | State |
|---|---|
| The 43 talks (`src/decks/ag/*.copied.ts`, `hp/data/*.copied.ts`, `rw/copied/*.ts`, `nw/*.ts`, with `ag/ascites-amend.ts`, `ag/albumin-amend.ts`, `ag/ascites-where.ts`) | Read end to end, slide lines, notes, questions and answers. Stilted or figurative sentences rewritten. Batch 1 (the core twelve and a pattern sweep of every talk) and batch 2 (the other 31) are pushed. |
| Say lines (`src/decks/say/core.ts`) | Read line by line; figures of speech rewritten (batch 2). |
| Say lines (`src/decks/say/more.ts`, `src/decks/nw/say.ts`) | Searched for figure-of-speech words only and four lines fixed. **Not read line by line.** |
| Interactive questions in `src/decks/overlay.ts` | Read; three answers reworded. |
| Other hand-written deck text: `src/decks/interact.ts`, `study.ts`, `controls.ts`, `templates.ts`, `note-labels.ts`, `names.ts`, `lvp-albumin.ts`, `overlay/*.ts` | **Not read.** The voice rules run over the strings a talk loads, so the listed patterns are absent, but nobody has read them for tone. |
| Printed-notes replacement tables (`src/decks/say/textbook.ts`, `plain.ts`, `prose.ts`) | Only the pairs my rewording orphaned were updated or removed. The replacement sides print in the notes and **have not been read end to end.** The voice rules do run over the printed notes of every talk. |
| Interface labels, tooltips, help and About text under `src/ui` | **Not read.** The "built" subset of the voice rules runs over every string literal there and passes. |
| `src/clinical/facts.ts` wording, the tutorial (`tutorial/content.json`), the tester guides | **Not touched.** |

No drafted edits are waiting: every edit list was applied and pushed. The lists, as a record of what changed in each talk, are in
`/mnt/project-files/humanize-15dec/edits/` (one file a talk, `<<<` old `===` new `>>>` blocks).

One sentence was left alone for the owner's ruling: `/mnt/project-files/humanize-15dec/held.md` (TIPS complete, the reduce slide's card line,
"the artery gives back as much": making it plain would state a model behaviour). Ask him before changing it.

## 2. The voice

He asked that the writer use its own judgment, with his `HUMANIZER.md` (in `qaddodi/mohammad-almeqdadi-lectures`) for ideas only. What I held to:

- **The subject is a patient, an organ, a drug or the clinician, and the verb is a plain active one.** "From there a patient can decompensate
  with ascites, variceal bleeding or encephalopathy", not "the decompensation it makes possible includes...".
- **The read-aloud test.** Would a hepatologist say this sentence on rounds? If not, say what they would say.
- **Physiology takes its literal verb.** Pressure rises, falls, is transmitted, reflects. A kidney does not "answer", a sinusoid does not
  "outrun" the lymphatics, an abdomen does not "stay dry", a stent does not "trade" or "buy", a catheter does not "see".
  ("The wedged pressure reflects the sinusoids" is the house verb; keep it.)
- **Clinical words, not lay ones.** Ascites reaccumulates; a paracentesis, never "a tap"; the abdomen, never "the belly".
- **No slogans.** "A ceiling, not a target", "a screen, not a verdict", "the stakes, not the MELD, differ" became plain statements.
  Not every "X, not Y" is a slogan: "Banding treats the varix; carvedilol treats the portal pressure" is a teaching contrast and stays.
- **Short sentences that a clinician would write are left alone**, even when informal: "The evidence is too thin", "the catch is a larger
  sheath", "Kidney or sodium trouble". Most of the corpus already read well; the yield was 3 to 10 sentences a talk. Do not rewrite for its own sake.
- **Length stays close.** A card line or title that grows can page a card or wrap a title to three lines, and the notes fill pages.
- **US spelling, fixed in the talk itself**, never by a print-only replacement.

The cases still most worth a reader's eye: the newer 3D-authored text (the amend files, Same gradient, Two lesions, Ten years) is more figurative
than the copied talks, and the say lines are deliberately spoken, so judge them as speech.

## 3. The guardrails (the coordinator's brief, still in force)

- Never change clinical meaning, a number, a unit, a citation, a `{fact:key}` or `{talk:id}` token, a `{reading}` brace or a `[label](term)` link.
  Where a rewrite could shift meaning, keep the current wording and add it to `held.md` for the owner.
- Do not touch the page layout code (the page builder, notes-feather, notes-bleed, the journal layout, `handout.ts` layout): another thread owns it.
- Baveno VIII is the only guideline named on screen. No em dashes.

## 4. The lint that keeps it from coming back

`tests/helpers/deck-voice-rules.ts` (`VOICE`) is read by `tests/deck-voice.test.ts` (4 s). Nine rules were added on 15 Dec, each with a failing
example sentence in the test:

| Rule | Catches |
|---|---|
| `voice-makes-possible` | "makes possible", "becomes possible" |
| `voice-as-well-as` | "as well as" in a list |
| `voice-that-of` | "is that of", "are those of" |
| `voice-written-connective` | thereby, thus, hence, whereas, moreover, furthermore, additionally, notably, importantly, whilst, amongst |
| `voice-hedge-stack` | stacked hedges |
| `voice-officialese` | "is shown by", "serves as", "in order to", "prior to", "utilize", "resides", "originates in" |
| `voice-figure-of-speech` | outruns, wins back, stays dry, a dry abdomen, fills with ascites, a "smaller answer" |
| `voice-lay` | belly; "the tap" for a paracentesis |
| `voice-us-spelling` | centre, colour, commonest, caesarean and the like |

The test reads three surfaces: every string of every talk and say line; the printed notes of every talk (through `handoutHTML`, over 8,000
sentences); and every string literal under `src/ui` (the "built" subset, without the lay and spelling rules, which hit code identifiers there).
When you find a new recurring pattern, add a rule and a failing example first, then fix every hit. Candidates I saw but did not make rules for,
because each has honest uses: "trades X for Y", "buys", "the price of", "sits" for where resistance lies, "lifts" for raises, "tracks" for follows.

## 5. How to work on this text without breaking the build

Small tools I used are in `/mnt/project-files/humanize-15dec/tools/` (`view.mjs` prints a deck file's strings with line numbers; `apply.mjs`
applies an edit list across `src/decks`, trying the escaped forms, and reports misses; `longs.mjs` lists changed lines over the lint's limit).

After every set of edits, in this order:

1. `node --test tests/notes-textbook.test.ts`. It fails when a replacement pair's key no longer matches a talk ("a talk was reworded: remove
   its pair") or a printed sentence now carries a banned word (card, tile, slide, talk, chart, model...). Update the pair's key and its
   replacement, or remove the pair when the talk now says the plain thing itself. Several stilted sentences had been patched for print only in
   `prose.ts` while the slide kept them; fix the talk and delete the pair.
2. `node --test tests/deck-voice.test.ts tests/say-lines.test.ts tests/clinical-facts.test.ts`. When clinical-facts reports a moved inventory
   entry, run `node scripts/clinical-guard.mjs --inventory` and read the diff: only the two context words before a number may change, never
   the number.
3. `node scripts/bake-charts.mjs` (a reworded talk's baked chart data goes stale; about 2 minutes a talk, 4 at a time; `--check` counts the
   stale ones). Until it is current, tests that read baked data bake cold and look hung. Say lines and the replacement tables do not stale it.
   After the push lands, `node scripts/bake-cache.mjs save`.
4. The wording, title and card-fit tests the gate does not run: `tools/wordtests.sh` with the `EXTRA` list in its header comment in
   `/mnt/project-files/humanize-15dec/tools/`, about 10 minutes. `learner-words.test.ts` is red on the branch from other threads' files; it is not this work.
5. `npm run typecheck`, `npm run lint`, then `npm run pre-push`.

Traps I hit, each a test that pins words:

- **A title that grows wraps to three lines** (`title-two-lines.test.ts`). Keep a reworded title within a few characters of the old one.
- **A card line may not open with the tail of its own title** (`line-not-title-tail.test.ts`).
- **A split slide's label must be words from its slide's title** (`split-then.test.ts`, `SPLIT` in `overlay.ts`): reword the title and the label together.
- **Owner rulings are pinned by exact phrase** (`clinical-citations.test.ts`, for example "for now she has carvedilol and banding"). If a
  test matches a phrase, leave the phrase.
- **`notes-no-braces.test.ts` bans print phrases** such as "leaves standing" and "earlier Baveno statement that" in a new sentence.
- **The lint's 200-character limit counts a `{fact:}` token at its printed length**, and a `.copied.` file may not gain a long line.

## 6. What is left, in the order I would do it

1. Read `src/decks/say/more.ts` and `src/decks/nw/say.ts` line by line (about 430 lines), as speech.
2. Read the replacement sides of `textbook.ts`, `plain.ts` and `prose.ts`: they are what prints. Prefer fixing the talk and deleting the pair.
3. Read the hand-written deck text listed in section 1 as not read.
4. Interface strings under `src/ui`: labels, tooltips, Settings rows, help, About, empty states. `src/ui/debug/selfcheck/rules-wording.ts` and
   `tests/learner-words.test.ts` hold the existing UI word rules. A renamed control must also be renamed in the tutorial and both tester
   guides (`tests/tutorial.test.ts`, `tests/guides.test.ts`).
5. `src/clinical/facts.ts`: wording only, never a value.
6. Ask the owner about `held.md`, and show him before-and-after sentences with each push.
