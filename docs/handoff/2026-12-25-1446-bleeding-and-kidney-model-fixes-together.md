# Bleeding and kidney model fixes together (engine bd7067fe)

- **What was wrong.** Three model faults he chose to fix (bleed heart rate, anemia in liver disease, the Low label), on a branch that moved the engine pin past the kidney fix already pushed. An albumin closing question about another patient also failed `words-read-model`.
- **How it was fixed.** Merged the branch onto the kidney words fix, rebuilt every engine-derived file and both tutorial PDFs at bd7067fe, and listed the other patient's albumin in `tests/words-numbers-allowed.json`.
- **How to test.** Bleed talk door slide, albumin talk, ascites talks.
- Pushed, not yet seen. Printed-notes page plans were not re-measured before the push.
