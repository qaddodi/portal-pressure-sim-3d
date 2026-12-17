# Compare buttons on every part of a cut slide (Claude, thread "Split slides instead of shrinking text")

Logged: 17 Dec 2026 1:23 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** a slide whose compare buttons each carry a long explanation could not be cut: the buttons stood on the last part only, and the copied deck's `compare` row kept every button's whole words there, so the last part was too tall and its words shrank. His pick (17 Dec card): "Cut each button's words too".
**Fix:** `amendSplitPages` (decks/overlay.ts) keeps the buttons on every part where every button that changes the model has words of its own (`buttonsOnEveryPart`; a button that speaks the slide's own words would stand beside a share naming another treatment, so such a row stays on the last part as before). Each part's buttons say that part's share of their words (`partWords`, `partShare`; a button with fewer sentences than parts repeats its nearest one). The beta-blocker row's own lines are shared the same way. The button pressed on one part stays pressed on the slide's other parts and is let go when the talk shows any other slide (`ui/cards/part-press.ts`). The split generator counts the compare row on every part. Root cause: the copied deck's `compare` field was never shared out (only a built `controls.compare` was).
Seen headless (no GPU, 402 x 874): Kidney 13 (terlipressin), "No terlipressin" pressed on part 1 stays pressed on part 2 with its second sentence and its 143/65.
**To test:** `node --test tests/split-parts-keep-card.test.ts tests/no-card-pages.test.ts tests/short-phone-split.test.ts`; on iPhone, Kidney injury 13: press "No terlipressin", then Next.
