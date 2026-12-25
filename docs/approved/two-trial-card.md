# Two-trial card (tool kind `trialpair`, 11 Dec 2026; results first 21 Dec)

**21 Dec (his pick, mock 46 / 66 of the design-kit round): the results lead.** Each trial's shares large (the treatment arm in the accent, the other arm in the second text colour) with the arm's name in lower case under it, then the result in bold plain words; below, one hairline across both columns between rows, each label (Who, Treatment, Counted) over its row, never beside it. The column head is the short name, then journal, year and how many patients (on a second line where they do not fit). Two shares stand side by side where they fit their column, else one under the other (text never shrinks). A trial with no result per arm (MACHT) puts its big words where the shares are. This replaces the Patients / Treatment / Outcome / Result rows below; the rest (height, words, nothing under 12 px, no chips or serif) stands.

Built from mock 06 of the 11 Dec deck review (/mnt/project-files/deck-review-11dec/mocks/06-two-albumin-trials.png), at Mohammad's ask ("for 1, 2, 3, 6 ... build and suggest using them"). **No slide uses it yet**: he picks the slides from the list in the build report. Not yet seen by him.

What it is: two trials in two columns with the same rows, so the difference is read straight across. A slide writes `tool: { kind: 'trialpair', ids: ['answer', 'attire'] }`; optional `ask` (the question for the room, in the card's title weight under the rows) and `rows: [{ label, a, b }]` (rows the slide adds, plain words, after the four every pair has).

Traits:
- Column heads: each trial's short name, then its journal and year. The card's own header names both ("ANSWER and ATTIRE"; a phone says "Two trials").
- Rows, in the single card's own labels (docs/approved/trial-card.md): **Patients** (how many, then who), **Treatment**, **Outcome**, **Result** (each arm's share and name, then the result in plain words; a trial with no result per arm says its big words, e.g. "No difference"). Every word and share is the trial's own record, so a result is typed once.
- Hairline between rows. The label column stands beside the two columns where each keeps 12 em, else each label is over its row's words (the single card's rule). Words wrap, never cut; nothing under 12 px; no chips, badges, pills or serif. An unchecked record says so under its own column.
- Height: no taller than the tallest single trial card (516 px at 372 wide; the pair of ANSWER and ATTIRE is 468).

Differences from mock 06 (reported at the push): labels are Patients, Treatment, Outcome, Result (the approved single card's words) in place of Who, Albumin, Counted, Found; "Where" and "Today" are not in the trial records, so they are rows a slide adds; arm shares are bold with their arm's name. Not built: a Found row held back until the room has answered (it needs the slide's choose/predict reveal; see the suggestions).

Code: src/ui/charts/trial/pair.ts (layout), frame.ts `pairFrame`, TrialCard.tsx `TrialPairCard`, ToolCardBody `case 'trialpair'`, tool-title.ts. Tests: tests/charts-trialpair.test.ts (every pair fits 300 to 520 px on every look and device; the card mounts). Pictures: /mnt/project-files/two-trial-card-11dec/.
