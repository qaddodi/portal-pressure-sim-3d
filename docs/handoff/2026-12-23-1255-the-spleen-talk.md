# the spleen talk

Logged: 23 Dec 2026 12:55 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** he approved building the spleen talk from its notes ("build the spleen one, I love it"); the app had no such talk.
**Fix:** a new talk, "The spleen in portal hypertension" (`src/decks/nw/spleen.ts`, 17 slides, under Treatment in the menu). One woman with MASH cirrhosis through spleen stiffness,
avatrombopag, embolization and splenectomy; then splenic vein thrombosis, the splenic artery after transplant, and an aneurysm before pregnancy. Seven study cards, each read against
its PubMed abstract. The printed notes are the approved text (`src/decks/say/learner/spleen.ts`). 19 doses and timings are new facts (`src/clinical/figures-newer.ts`). No engine change.
The old link alias `spleen` (it opened Stiffness) is gone: the id now names this talk.
**To test:** open the talk and step through it; or `node --test tests/spleen.test.ts`.
**Could still be wrong:** the model's HVPG falls about 4% after embolization and 7% after splenectomy; the studies report 22% and 25%. Each slide says so, and the notes' case
(14 to 11 mmHg) is not what the tiles show. The vaccine schedule is not confirmed by him. The splenic artery and the aneurysm are not drawn.
On a 736 px high phone the stiffness slide's words are set 3% small. The printed notes are 16 Letter pages with 27 blank patches and no blank-paper limit of their own
(`tests/notes-hole-ceiling.json` is frozen; that check is set aside for every talk to 4 Jan).
Also in this push: the printed notes keep the genus name Haemophilus (`US_SPELLING`), and the screen-cut table is remade (`prehepatic/untreated` was stale on the preview).
