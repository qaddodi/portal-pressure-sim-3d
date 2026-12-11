# Study card (a paper on a slide: tool kind `study`)

Built 11 Dec 2026 from his word "for 1, 2, 3, 6 ... build and suggest using them" on the deck review's feature 5 and its mock 05 (/mnt/project-files/deck-review-11dec/mocks/05-history-predict.png, the left and middle cards).
His six slides (11 Dec): Garcia-Tsao, Feu, Villanueva, Sort, Ginès, Bureau; the deck threads wire them. **Redesigned 11 Dec, his pick A ("the numbers lead", mock /mnt/project-files/paper-card-11dec/2-paper-card-looks.png) after his words "The literature card can look better ... easier to read for learners, emphasize stuff"**: the card below is that look. The question card and the reveal follow it.

Code: `src/decks/study.ts` (the record and its rule), `src/ui/charts/study/` (model, frame, card; the gallery specimen is in registry.ts), `src/ui/cards/StudyAsk.tsx` and `study-of.ts` (the question card's lead-in), `InteractControls.tsx` (the reveal), `app-11-deck-visuals.css` (`.pz-study-ask`). Test: `tests/study-card.test.ts`. Author guide: "A paper on a slide" in docs/deck-authoring.md.

Traits:
- **One record, written once** on the slide's `tool`: `{ kind: 'study', authors, year, journal, who, counted, found, limit, where?, result?, pmid? }`. Every place that shows the paper reads it from there; nothing about a paper is typed twice.
- **The data card** (pick A): one quiet top line, AUTHOR · JOURNAL · YEAR (the year once). With a `result` (`{ what, numbers: [{ value, label }] }`, two or three numbers): what was counted, then the numbers at about 3.4 times the card's size side by side, the first one in the accent, the others in the second text colour, each with its words under it; a hairline; Who and Limit under small capital labels. With no `result`: Who, Counted, Found (large, in words), Limit. `where` only when the paper gives a place. Numbers that do not fit a column each stand one under another. Header: first author and year. Set in the trial card's looks (`study.*` in chart-looks/trial.js). No bar, no chip, no badge, no pill.
- **The question beside it** is the existing `interact` on the same slide. The question card's kicker is the paper's year and journal, Who and Counted stand over the question as one quiet paragraph, and the ask is the deck's own: for a learner a `choose` of four rows (his words, 11 Dec: "make it multiple choice, not slider"), a slider only where a number on a scale is the point. The finding, the limit and the place are not on the question card; they are on the data card one Next later.
- **The reveal**: once the room has answered, the card shows the paper's `result` large (the same look as the data card), or with no `result` the study's `found` line, unless the slide wrote its own `reveal` (a predict with `answer` also says "You said 8 mmHg. The paper found 12 mmHg."). Before and after are drawn in one place, so the card never changes size when the room commits.
- **A guess against a paper** is a `predict` with `answer` (the paper's number) and no `reading`; a guess against the model still takes `reading`.
- **A bad record never half-draws**: `studyProblems` says in plain words what is wrong; a deck of your own that breaks it plays without the card and says why.
- **No facts from memory**: `pmid` is the PubMed number the facts were read against. The place is often missing from an abstract; write it only from the paper.

Not built (the mock drew them): the tick on the slider that shows the paper's number after Lock in (the reveal is words); the third panel "A thread of firsts" (a slide idea, not a card).
Rejected: none yet.
