# engine pin belly take-back after a tips

Logged: 24 Dec 2026 12:30 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** a month after a TIPS the model's belly was dry by day 14, where 11 of Quiroga 1995's 16 patients still had ascites at a month (0.1 to 3 L). The first cure (a brake on the kidney, engine PR 135) was reverted the same evening because it congested patients with a loaded heart. Mohammad then chose on a card (23 Dec, 8:26 PM ET) "Yes, at the belly, slides checked first".

**Fix:** engine pin ee314965 to fe743f5 (engine PR 138, local full tier 120 of 120). Root cause: the peritoneum's take-back ran at Shear 1970's MAXIMUM (930 mL/day) as its ordinary rate, 0.65 to 0.91 L/day, so once a TIPS stopped the leak the belly emptied in days. Five constants were refitted together and no law changed: `PERIT` bulk 0.3 to 0.11, bulkL 1/2000 to 5.75e-5, kIap 0.24 to 0.0075; `LYMPH` base 6 to 6.7, adaptFrac 0.55 to 0.78. Two protein faults the slower belly exposed were fixed in the same PR (the implicit volume step booked the start's overflow for the whole step; belly protein now also turns over by a gross two-way exchange, `PERIT.turn`, that moves no volume).

In the model: after a TIPS at 4.2 L the belly holds 2.7 L at a week, 0.30 L at a month, dry at two; the right atrium a week after reads 9.5 mmHg, not 10.8. The standard decompensated patient is 1.98 L (was 1.99). Ledger: 131 rows inside to 133, nothing worse.

In this repo (`npm run repin`): 84 slides move a reading over 1 %, all small. The larger ones: TIPS candidacy 11 right atrium 23.5 to 22.1 mmHg and ascites 6.33 to 6.68 L; TIPS complete 7 right atrium 16.4 to 13.1, portal vein 26.6 to 23.8, ascites 5.14 to 5.83 L; TIPS complete 8 ascites 0 to 0.68 L; Ascites talk after TIPS 0 to 0.11 L; SOS 1.19 to 0.98 L. Histories: the cardiac course's portal pressure dips to 17 two weeks into diuretics before settling at 22; the ascites course holds 1.03 L ten days after its TIPS; Budd-Chiari loses its "Hyperdynamic circulation" event and pregnancy its "Ascites forming" event. Both tutorial PDFs rebuilt.

Three things followed from the smaller take-back, because a settled patient's overflow equals it (transudation 0.67 to 0.23 mL/min, reabsorption 0.57 to 0.13 on the standard patient's Fluid card):
- The liver's dew was scaled to the old overflow and the standard patient showed 0.26 of it. `WEEP_FULL` 0.35 to 0.12 (`src/scene/disease/dew.ts`, noted in `docs/approved/lymph-dew.md`), so that patient shows all of it as before. `tests/lymph-dew.test.ts`: the overrun's engine values, and 28 slides overflow, not 29 (Landmark trials "who-tips", a day into a bleed, now makes less lymph than the lymphatics carry).
- Ascites talk, "Where does the leak beyond lymphatic capacity go?": "Peritoneal reabsorption returns most of it" was true at 63 % and is false at 29 %. It now says "returns part of it", in the deck and in the printed notes (`src/decks/say/learner/ascites.ts`); `tests/reviewer-24nov.test.ts` follows. The printed page plan does not move (recorded before and after; same file).
- Ascites talk, the lymph note on "where-sin": the decompensated liver's lymph is typed, 3.7, and the model now gives 3.76: retyped 3.8 mL/min in the deck and the printed notes (`tests/curve-points.test.ts` holds it).
- The outflow chart names its dots at 350 again: off `KEY_STILL` altogether (`tests/curve-dot-names.test.ts`, the list only goes down).

**To test:** on a device, Ascites talk: the TIPS slide shows a little ascites left (0.11 L), and the cirrhotic liver weeps as before. TIPS complete, slides 7 and 8: ascites still present after the stent. Here: `node --test tests/lymph-dew.test.ts tests/reviewer-24nov.test.ts tests/ascites-deck-agree.test.ts tests/histories.test.ts tests/engine-numbers.test.ts`. `npm run pre-push -- --full --bake`: 295 files run, the one red (`reviewer-24nov`, the reworded sentence) fixed and re-run. The five files the last pin turned red on the server, which `--full` does not reach (curve-points, curve-dot-names, deck-cath-clock, notes-chart-labels, printed-case-numbers), were run by hand after a bake, with the talks' word and number checks: green after the two fixes above.

**Could still be wrong:**
- The size of the take-back is fitted to the course after a TIPS, not sourced: Shear's average rate could not be read, Akay 2008 supports the shape, Pockros 1986 (1.2 L/day lost on rapid diuresis) reads against it. The model's belly now gives back at most about 0.3 L/day.
- A patient kept on full-dose diuretics after a TIPS is over-diuresed for the first month (output down about 7 %), because the diuretic follows the belly's volume and the belly now lags. Quiroga's three readings run on his own reduced dose in the ledger.
- With the dew scale at the standard patient's overflow, a patient on diuretics or after a tap (overflow 0.03 to 0.1) shows less dew than before, and the Ascites talk's two-month ramp reaches all of it sooner.
- `tests/fixtures/notes-golden/ascites.txt` was already out of date at the fork point (7dc9952ed), from before this work; not re-recorded here.
- `tests/learner-words.test.ts` is red at the fork point (89e428be2) on two strings this push does not touch (`src/ui/deck/remote/remote-find.ts`, `src/ui/search/ideas.ts`).
