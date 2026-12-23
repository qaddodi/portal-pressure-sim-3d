# notes doubtful sentences corrected

Logged: 23 Dec 2026 12:22 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his "fix all those i agree" (23 Dec) to the list of 27 doubtful sentences in the printed notes, his answers to two of them ("16. use baveno", "18 it should"), and his ask to remove "start at once" and similar robotic phrasing everywhere.
**Fix:** all 27 are corrected in `src/decks/say/learner/` (33 talks). 16: a recent partial thrombus "is considered" for anticoagulation (Baveno VIII 9.19), in the notes, the slide and Choose the treatment. 18: rebleeding falls under the same 6 months as ascites and HE. 27: propranolol alone and band ligation in its place are both given as reasonable in pregnancy ("give both choices").
12 is worded without "protein-rich", because a later section of the same talk says that the lymph in cirrhosis is protein-poor.
About 60 commands and clipped phrases ("at once", "calls for", "decides", "spares the endoscopy", "comes first") are plain sentences now. "At once" also left four slides, one question and two patient courses (baked again).
The review questions print from the deck sources, so 28 of their answers were corrected there too (`src/decks/{ag,hp/data,nw,rw/kit}`); their slides show the same corrected answers.
**What it moves:** the chart numbers of the decks whose source changed go stale until the Bake workflow has run. Page counts: bleed-72h 10 to 11, variceal-bleed 15 to 16, stiffness 13 to 14, each with a short last page (for the page-tightening thread).
**Not done:** the slides' own cards and Presenter notes keep about 20 of the old sentences; his ruling is needed there.
**To test:** `node --test tests/review-28nov.test.ts tests/notes-no-repeats.test.ts tests/clinical-facts.test.ts tests/histories.test.ts`; print Portal vein thrombosis and Recompensation.
