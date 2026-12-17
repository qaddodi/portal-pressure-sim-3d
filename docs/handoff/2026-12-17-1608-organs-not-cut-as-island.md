# organs-not-cut-as-island

Logged: 17 Dec 2026 4:08 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "what happened to the organs": in the printed Ascites notes (Fig. 4b, 11, 19 and the other abdomen figures with an ascites pool) the stomach, spleen and bowel were wiped out, the liver and gut ghosted, with the veins floating over them and names on nothing.
**Fix:** Root cause: `islandSoft` (wrap.ts) judged "is this picture one drawing on the ground" by strong ink plus the tan collar hue, since c18bb85f2. A scene's tan bowel and ascites pool have the collar's hue (strong share 0.42 to 0.44, whole 0.6 to 0.85), so the organ scene passed as an island and was cut to its dark vessels and liver. The island test is strong ink alone again (real lobules 0.6 to 0.84); the collar only widens the shape of a picture that is already an island. Test added in `tests/figure-ground.test.ts` (fails on the old code); the collar test's picture was given a smaller shading band so its strong share is a real lobule's.
**To test:** `node --test tests/figure-ground.test.ts`; `npm run notes-pages -- --talks ascites --pages 3,7,11 --fresh` (headless, software GL): Fig. 4b shows stomach, spleen, bowel. Names the first panel already has (liver, esophagus, right atrium in 4b) stay left off by the no-repeat rule, by design. Pushed, not yet seen.
