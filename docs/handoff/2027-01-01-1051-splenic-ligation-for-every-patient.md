# splenic ligation for every patient

Logged: 1 Jan 2027 10:51 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his words: "can we investigate splenic artery ligation for non graft; like cirrhotics or in normal conditions; and add it as an option in the treat menu? but need to investigate it first". The investigation found the
model's tied artery was a splenectomy with the spleen left in: 1% of the spleen's flow left and no relief of the liver, where people keep about 40% through collaterals (Luca 2006, Nishida 1987, Sato 2001). His card: "Fix the model, then offer it".
**Fix:** engine PR 157 (main 3859d1f6, `SPLENIC_TIE`): the tie leaves 38 to 40% of the spleen's flow and the cirrhotic liver eases by the share of spleen no longer perfused. The pin moves to it; no slide number moves (no deck ties the artery).
In the app the order Splenic artery ligation sits after Splenectomy in Treat > Procedures for every patient (`ligationShown` is gone from `src/ui/graft/shown.ts`; the transplant and the hemiportocaval shunt stay hidden as before).
The Graft tab says a tied artery still feeds the spleen where a splenectomy takes it all, and a splenectomy is no longer on the ligated curve. The tutorial names the new row (both PDFs rebuilt).
**To test:** `node --test tests/treat-orders.test.ts tests/graft.test.ts`. Load Decompensated cirrhosis, Treat > Procedures > Splenic artery ligation: the artery is drawn tied, HVPG 16.7 to 13.5, PPG 17.6 to 14.3, portal flow 0.87 to 0.63 L/min;
press the row again and the readings come back. CSPH: HVPG 11.2 to 8.8. Seen in headless Chromium at 1440 x 900 and 402 x 874: the row fills the cell beside Paracentesis, so the sheet has no more rows than before.
**Affects others:** engine pin 82df2fe to 3859d1f6. On a graft the tie now takes 28% of portal flow where it took 45%, so the Graft tab's ligated rows and curve read higher flows than yesterday.
**Could still be wrong:** the spleen shrinks by about a third of its volume over a year with the tie on, more than imaging series report; the collaterals do not grow with time. Both are written in the engine's ledger as open misses.
No study was found of a ligation in a healthy liver with an intact circulation: the healthy patient's answer (portal flow -23%, pressure 9.3 to 9.0) is the model's own.
