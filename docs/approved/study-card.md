# Study card (a paper on a slide: tool kind `study`)

Built 11 Dec 2026 from his word "for 1, 2, 3, 6 ... build and suggest using them" on the deck review's feature 5 and its mock 05 (/mnt/project-files/deck-review-11dec/mocks/05-history-predict.png, the left and middle cards).
**Not on any slide yet and no deck changed**: he picks the slides from the suggested list. This sheet records the build, not an approved look; the traits below are the mock's, and anything the mock did not draw is marked.

Code: `src/decks/study.ts` (the record and its rule), `src/ui/charts/study/` (model, frame, card; the gallery specimen is in registry.ts), `src/ui/cards/StudyAsk.tsx` and `study-of.ts` (the question card's lead-in), `InteractControls.tsx` (the reveal), `app-11-deck-visuals.css` (`.pz-study-ask`). Test: `tests/study-card.test.ts`. Author guide: "A paper on a slide" in docs/deck-authoring.md.

Traits:
- **One record, written once** on the slide's `tool`: `{ kind: 'study', authors, year, journal, who, counted, found, limit, where, pmid? }`. Every place that shows the paper reads it from there; nothing about a paper is typed twice.
- **The data card**: the year large with the journal beside it, then Who, Counted, Found, Limit, Where as labelled lines (the label in its own column, over its words on a narrow card), set in the trial card's own looks so a paper beside a trial reads as one family. The finding is a step heavier. Header: first author and year ("Garcia-Tsao 1985"). Words only: no bar, no chip, no badge, no pill.
- **The question beside it** is the existing `interact` on the same slide. The question card's kicker is the paper's year and journal (the mock's "1985 · Hepatology"), Who and Counted stand over the question, and the guess is the existing slider and Lock in. The finding, the limit and the place are not on the question card; they are on the data card one Next later.
- **The reveal**: once the room has locked in, the card says "You said 8 mmHg. The paper found 12 mmHg." (a predict with `answer`), then the study's `found` line, unless the slide wrote its own `reveal`. Before and after are drawn in one place, so the card never changes size when the room commits.
- **A guess against a paper** is a `predict` with `answer` (the paper's number) and no `reading`; a guess against the model still takes `reading`.
- **A bad record never half-draws**: `studyProblems` says in plain words what is wrong; a deck of your own that breaks it plays without the card and says why.
- **No facts from memory**: `pmid` is the PubMed number the facts were read against. The place is often missing from an abstract; write it only from the paper.

Not built (the mock drew them): the tick on the slider that shows the paper's number after Lock in (the reveal is words); the third panel "A thread of firsts" (a slide idea, not a card).
Rejected: none yet.
