# The living-donor graft (Treat, the Liver graft card, Tests > Graft, 31 Dec 2026)

A teaching view of a living-donor liver transplant (LDLT) in a recipient with portal hypertension: how much portal flow a small graft takes, and what surgeons do to lower it.
He picked layout A, "Treat and Tests, the talk after" (31 Dec 2026, 12:48 PM ET). Mocks: `/mnt/project-files/ldlt-graft-mocks-31dec/` (the `A-` pictures).
His two rulings the same day (2:56 PM ET, cards): the graft-to-spleen line is **0.70** (Yao 2026); the recipient's weight **starts at 70 kg, with a slider**.

Traits (keep every one):
- **Treat > Procedures**, after Paracentesis: Living-donor transplant, Hemiportocaval shunt. Splenic artery ligation sits with the spleen's other two orders, for every patient (his card, 1 Jan 2027). The transplant sets a healthy liver of 600 mL in the recipient; the spleen, collaterals,
  portal trunk, ascites and albumin stay. The shunt is made on a graft only (6 mm); in a patient's own liver the same tract is a DIPS, and each row says so when asked for the wrong one.
- **The Liver graft card**: volume (300 to 1,200 mL), three ratios, recipient weight (40 to 130 kg), one line saying what the figure draws and what the model changes, the way to Tests, Remove (the patient's own liver back).
  The liver's own card links to it while a graft is in.
- **Tests > Graft**, three views at one height. **Now** is one table (his pick "A" of the 1 Jan 2027 mocks, "easier to read"): a line saying how many targets are missed; Before (after an inflow change), Now and
  **Target** (his word for it, not "Limit": "What's a limit?") for the four readings, a missed one marked High, Small or Low (red only past a high target); then PV minus IVC, hepatic artery flow and the share
  shunted under "No published target". **Options**: seven ways to lower the inflow, each worked out on this patient; a row pressed is done. He kept this table as it was ("keep treatment as table don't change").
  **How much liver**: the two smallest grafts as large numbers over the chart they are read from.
- The four targets are facts (`src/clinical/facts.ts`, `graft.*`): portal flow 250 mL/min/100 g, portal pressure 15 mmHg, graft-to-recipient weight ratio 0.8%, graft-to-spleen volume ratio 0.70.
- **Said on screen**: size alone (belly closed, no graft injury), a hepatic artery that reads about twice the published flow, and that a tied splenic
  artery still feeds the spleen by collaterals where a splenectomy takes it all (engine `SPLENIC_TIE`, 1 Jan 2027).
- **The figure** (his words, 31 Dec, 9:57 PM ET: "it's not showing a visual of the graft"): a right lobe with a cut face, sized by the cube root of its volume (900 mL is the lobe's own size), named Graft. The left and
  middle hepatic veins, the left portal vein and the left hepatic artery go with the left lobe, and the paraumbilical vein is tied off with the old liver. The Circuit keeps the model's two lobes.
- **Splenic artery ligation is drawn** (his words: "not visualized"): the artery in red from the celiac trunk to the spleen, a tie round it, thinner and fainter past the tie, and the name "Splenic artery ligated".
- **Undo** (his words: "there has to be a way to undo placing the graft"): a row in place wears the remove mark and pressing it again takes that order out (transplant, ligation, shunt); the note after placing has Undo too;
  the card keeps Remove. The liver that comes back is the one the patient had just before the transplant.
- **Hidden until asked for** (his words, 1 Jan 2027, 8:36 AM ET: "more hidden and doesn't appear in tests until we activate it from settings or choosing the patient from the list"): no Graft tab, no transplant
  or hemiportocaval shunt in Treat, and neither in Search, unless Settings > Figure > Model > Living-donor graft is on (off by default), or the patient has a graft or came with one. One rule: `src/ui/graft/shown.ts`.
  Splenic artery ligation is not hidden: looked into and offered to every patient (1 Jan 2027, his card "Fix the model, then offer it").
- **Menu > Patients > Transplant > Living-donor transplant**: the decompensated patient with a 600 mL graft in. The app makes it from the engine's preset (`src/ui/patients/catalog.ts`); Remove the graft gives the recipient's own cirrhotic liver.
- **How much liver** (his pick "do cleaner chart", 1 Jan 2027): no answer paragraph, no row under the chart, no names on the curves and no lines dropped to the axis (their two volumes printed over each other).
  Over the chart, the smallest graft with nothing done and with the splenic artery ligated, each beside its curve's stroke. On it, the part over 250 shaded and named "Too much flow", a dot where each curve crosses,
  and this graft as **a point on its curve** (his words, 1 Jan: "why 'this graft' is a vertical line i don't get it") named with its flow, worked out to rest as the curves are, never the live reading; the name is
  placed clear of the curves and the words (`point-name.ts`). A treatment on neither curve (a shunt, an embolization, a splenectomy) has its own run.
- The weight is the app's own number: the model has none. It is not saved and not in History.
- On a graft the direct shunt is named Hemiportocaval shunt on its card, in Changes and on the figure, and IR shows its width in place of the TIPS target.
- A phone on its side: every view stands in two columns and nothing scrolls.

Left out, and why: the mock's Lobe choice (the model shrinks both lobes together, so it would change no reading). Not built: the spleen talk's graft slides, a one-lobe model, graft injury.

Studies behind the readings: Troisi 2003, Emond 2017 (A2ALL), Cheng 2006, Botha 2010, Yao 2026; the engine's ledger judges the model against them (`ldlt.*` rows).

Built: `src/scene/organs/graft-cut.ts`, `src/scene/vessels/graft-vessels.ts`, `src/scene/disease/splenic-tie.ts`, `src/ui/graft/` (transplant.ts, own-liver.ts, recipient.ts, was.ts), `src/ui/tests/graft/`, `src/ui/treat/orders.ts`, `src/ui/action/cards.ts`. Tests: `tests/graft.test.ts`, `tests/b11-orders.test.ts`, `tests/action-cards.test.ts`,
`tests/sheet-content-fits.test.ts`.
