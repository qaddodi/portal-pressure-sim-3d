# notes phrases and stale guards

Logged: 23 Dec 2026 12:00 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the server check on 013b517c was red. Four new sentences used phrases the notes do not allow ("shown here", "leaves standing"), and `tests/walk-count-baseline.json` still listed a test that now counts what it walks. The run of all notes tests had two more: first-tap named the ascitic protein in SOS without saying that it varies, and `tests/notes-captions.test.ts` looked for the old wording of a portal vein thrombosis line. A fifth, `tests/paper-pressures-whole.test.ts`, did not know that the printed notes now type a published 5.8 to 18.3 mmHg; it reads the notes' own text now.
That run had not finished when 013b517c was handed over, so the handover said "passed" too early.
**Fix:** the sentences are reworded with the same meaning in Choose the treatment, A day in the portal vein, What tips compensated cirrhosis over, How we learned portal hypertension and The first paracentesis; the caption test asks for the line as it now prints. Page counts are the same; the five talks' real-page records were measured again.
**To test:** `node --test tests/notes-no-braces.test.ts tests/walks-have-count.test.ts tests/notes-print-leaks.test.ts tests/notes-captions.test.ts`.
