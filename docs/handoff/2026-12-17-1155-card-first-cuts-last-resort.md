# card-first-cuts-last-resort

Logged: 17 Dec 2026 11:55 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Albumin tap, Ascites LVP, Kidney terli, Tips-candidacy price (and Tips-complete waist, Landmark predesci) could not be cut: their card plays with the first words, so the words-first cut did not apply, and the last part (caveat, buttons) was too tall beside the card.
**Fix:** a last-resort cut tried after the row cuts and the card-apart cut: the card stays on the first part and the later parts are words alone (`cardFirst`, overlay.ts reuses the part's no-card flag). The generator's own list is now 1 slide on the short iPhone (Landmark forest, the other thread's), 0 on the 18 Pro, 0 on both Macs. Root cause: the table only knew cuts that keep the card on every part or on the last. Walk: Kidney terli stands with no zoom; Albumin tap and Ascites LVP part 1 still zoom (0.91, 0.81 on 440 x 736) because the page's words card for these procedure slides is a different shape from the model's (the page's blocks are the tab name, variable lines, the rail and the buttons; the model reads a title and a line), so the model passes a part 1 that is still too tall (not yet traced further); they stay on the zoom list, and so does Tips-candidacy price (0.975).
**To test:** `node --test tests/screen-cuts.test.ts`; Kidney slide 8 (terli) on a short iPhone.
