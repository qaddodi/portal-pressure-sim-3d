# graft hidden until asked for

Logged: 1 Jan 2027 9:00 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his words: "Can we make it so the graft functionality is more hidden and doesn't appear in tests until we activate it from settings or choosing the patient from the list that has a live donor liver transplant?
cuz otherwise i think it's too much for learners [...] also why "this graft" is a vertical line i don't get it". The mark was a bar standing at the live reading, while both curves are worked out to rest: for 20 to 40 seconds
after a transplant the live flow is still settling, so the bar stood off its own curve (126 then 175 against 174 in a healthy recipient; 401 then 299 against 305 in the decompensated one).
**Fix:** the Graft tab and the three graft orders (ligation too, for now) show only with Settings > Figure > Model > Living-donor graft on, or for a patient with a graft; Search follows. New listed patient, Living-donor
transplant, made by the app from the decompensated preset (`src/ui/patients/catalog.ts`, the engine copy is untouched). This graft is a point on the curve of its treatment, from the same settled run, and the row under the
chart prints that number; the transplant order settles the model, so the Now tab agrees within seconds.
**To test:** `node --test tests/graft.test.ts`. Load Decompensated cirrhosis: no Graft tab, no transplant in Treat. Menu > Patients > Living-donor transplant: both are there; Tests > Graft > How much liver.
**Affects others:** a patient the list offers is read with `patientDef(id)`, not `PRESETS.find`. To offer ligation on its own, answer true in `ligationShown` (`src/ui/graft/shown.ts`).
**Could still be wrong:** with a ligated graft over 900 mL there is no clear place for the point's name on the chart, so only the row in the same blue names it.
**Found, not changed:** the menu's patient previews (`src/ui/menu/snapshots.js`) hold old numbers: Decompensated cirrhosis says HVPG 16.5 and PV 22.6, the model now gives 17.0 and 25.6. Nothing regenerates that file.
