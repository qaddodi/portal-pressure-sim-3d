# short-phone-stent-forest-trial-cuts

Logged: 17 Dec 2026 12:15 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** on a 440 x 736 iPhone (Pro Max in Safari) five slides still shrank their words or card: Tips complete reduce and waist (stent card), Landmark trials forest and predesci-arms, Tips complete cost.
**Fix:** each card is cut at a row, never smaller: the stent card into its side view and its loss chart (`ToolPart` kind `stent`), the forest card two trials a part (`forest`), a trial card the words, then its labelled lines and its result on parts of their own (`trial` with `bare`), the menu card whole on a part after the words. Waist is a question slide: the question, then the side view with the first answer, then the loss chart with the buttons. `overlay.ts` gives the card to the parts that name one (cardLater) and keeps the caveat and the source under the last words; `gen-screen-cuts.mjs` judges each cut with the card's rows drawn in node. The stale card heights of Tips complete cost (299 -> 370) and the Landmark pair cards were re-walked. Root cause: a card with no row to cut was left to the zoom, and one input was stale.
**To test:** open Tips complete 15 to 17 (reduce, waist), Landmark trials forest and predesci, Tips complete cost on a 440 x 736 phone: words and card at full size on separate slides. `node --test tests/screen-cuts.test.ts`.
