# response-rule-on-a-ruler

Logged: 21 Dec 2026 10:57 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** The PREDESCI card said its response rule in a sentence of numbers (11.1 to 9.5, 14%), so the rule and where the patient stands on it were not seen.
**Fix:** A ruler under the words (mock 53, 67): HVPG before and now, the fall, and a scale with the cut-off and the patient's fall marked, gliding on a button press. Built on the six slides whose words state the rule; their numbers left the sentences. The card waits for its slide's state, the baseline reading is declared, a cut slide shows it on its last part, and the cut table has its height.
**To test:** `node --test tests/responder-ruler.test.ts`; on the preview, Landmark trials 3, Carvedilol 4, Next bleed 12: press None, Usual, Strong.
