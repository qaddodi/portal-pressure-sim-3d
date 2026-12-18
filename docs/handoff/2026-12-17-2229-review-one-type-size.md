# review-one-type-size

Logged: 17 Dec 2026 10:29 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the printed review (More questions, Check what you remember) changed type size from talk to talk: answers 8.2 pt in Ascites, Sites, Encephalopathy up to 12.1 pt in Circuit, Day p6, Doppler, First tap; Day printed one review at two sizes (final review item 5, kind T).
**Fix:** root cause was `fitEnd` (notes-end.ts) setting `--e` to the largest of 1.3 to 1.06 each sheet takes, `tailReview` (notes-pages.ts) re-laying the review at 0.88 to 1.42 to fill the last page, and `pullBack` squeezing it to 0.88. All three scale the type. The review is now one size everywhere (question 9.8 pt sans, answer the body's 10 pt Fraunces, drawing 9.3 pt, kicker micro): `--e` is gone from the review CSS in handout.ts, `tailReview`/`END_FILL`/`LAST_FILL` are removed, `fitEnd` opens only the air between questions (`--g`, at most 1.5) on a last sheet holding the review alone, `pullBack` closes only the air. Layout, not type, takes up the room.
**To test:** `node --test tests/notes-end.test.ts tests/notes-heads.test.ts`; `npm run notes-pages -- --talks day,circuit,ascites --pages last --device letter` and compare the review size.
