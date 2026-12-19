# field-stain-looks

Logged: 19 Dec 2026 2:49 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the first nodule redraw still read as a diagram: pink discs with radial spokes under Reticulin (and faint spokes under H&E and Trichrome), and the NRH/cirrhosis difference was hard to see.
**Fix:** Reticulin now draws a fine silver fibre net inside each nodule and a dark rim, not spokes from the tract; H&E and Trichrome plate lines are much fainter; Gross (no slide uses it; reached by switching the stain off) draws domed nodules with a deep groove (NRH) or a pale fibrous band (scar). Under Trichrome the scar is the blue-violet wall; under Reticulin the band changes only pink to grey, as the slide says (reticulin does not separate them).
**Proof (headless, SwiftShader):** labelled iPhone and Mac frames for Reticulin and Trichrome, NRH and Cirrhosis, and H&E NRH, in `/mnt/project-files/nrh-field-19dec/labelled/`. Not measured on a device.
**To test:** NCPH slides "Are those nodules separated by scar?" and "Where does the collagen lie on trichrome?": press Cirrhosis and back. `node --test tests/lobule-field-dive.test.ts`.
