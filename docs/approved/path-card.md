# Path card (the guideline algorithm instrument card)

> **Widget cards deleted 2 Dec 2026** (owner: "delete it yes"). The live and merged gallery path cards went with them; the slides' path cards are unchanged, and the paths' "read the live model" branches (the `model` patient and the outcomes only it could light: no ascites, grade 1, first line, responding, no clot, not on carvedilol) were deleted with them (owner, 2 Dec 2026).

Approved 30 Nov 2026: **the card as it is today stays** (the full branching tree where it fits, the small map where it does not). Improve it a little only.

Owner's words (30 Nov 2026): "the algorithms from baveno VIII instrument cards, what is the rule between having the full one and abbreviated ones? can we rethink it?", then "need to perhaps redesign it so it fits ALL THE INFO on all sizes, and is unified for all", then, on seeing mocks with the branches taken out: "nooo i loved the algorithm... the branches".

Traits:
- The card shows the algorithm as a branching tree: a root, branches that split, the patient's path lit. This look stays on every size.
- Every word of the algorithm shows on every size, iPhone included, with every word at 12 px or larger and nothing clipped. One unified design, no full/short split by device.

The rule today (model.ts `pathLayout`): full chart if the page is not the phone layout and the card is at least 104 px per end-point wide (cards 420 px); else the small map (dots, short labels, one reading). Phones and iPads held upright always get the small map.

Rejected (30 Nov 2026), because they take the branches out:
- A, "Outline with a rail" (words on an indented list, no branching tree).
- B, "This patient first, then the rest".
- C, "Decision table", one row per end-point.
- Rule "full whenever it fits, by room not by device" (mock 1-5 in /mnt/project-files/mocks/path-card-rule/): shown but not the answer to "fit all info on all sizes".

Also rejected (30 Nov 2026, each took the tree away or changed the card too much):
- D, "Branches down a rail"; E, "The tree sideways"; F, "The branching map, then every branch in words".
- Owner (30 Nov, 1:53 AM): "no go back to what we had, can we just improve it a bit? mock variations".

Approved 30 Nov 2026, 1:57 AM: **V3, both** (mock: /mnt/project-files/mocks/path-card-rule/improve-*.png; built check: built-v3-*.png).
- V1: an iPad held upright takes the width rule like a Mac (the whole chart where the card is wide enough for its leaves). Only a phone held upright always gets the small map (`phoneLayout` in charts/path/data.ts). A phone held sideways and the Mac are unchanged.
- V2: the small map keeps today's look (dots, branches, the lit path, the reading under it) but says each node's real words under its dot: a condition its own words, an end-point its action (`mapPlaceWords` in model.ts). Where a word cannot stand whole in its room (the five-end-point first-visit path on a 344 px phone), the map keeps today's short words.
- Score, grid and ladder cards follow the same width rule (420 px), so the iPad upright gets their full form too.
Test: tests/path-card-words-and-ipad.test.ts.

- Leaving card (1 Dec): a card sliding out keeps the room (DataCap) it was let in with (frame-props `cap`), so the chart never flips to the small map on the way out (tests/leaving-card-keeps-room.test.ts).
- Kept card (1 Dec): the room a path card LANDED with picks chart or small map once (`formRoom`); a smaller room only tightens that form; the map is the last resort only when the chart at its least still stands past the room.

- Live path cards (1 Dec 2026, Fable rec 37, owner: "Everything"): the Ascites path (`ascites`) and the Portal vein clot path (`pvtocc`) are gallery cards in Decide, lit from the model. The same slide card (no new look); the other paths stay on slides (they need a history the model lacks). A card's patient carries `model: true` (catalogue.tsx); a slide's never does, so slide cards are unchanged (tests/live-path-cards.test.ts). (Deleted with the widget cards, 2 Dec 2026.)
  - Ascites (reworked 1 Dec, coordinator's clinical correction): the path starts at RECURRENT OR REFRACTORY ascites (6.3), so fluid alone never lights TIPS. By the model's grade: none (under 150 mL) lights nothing; grade 1 "no specific treatment"; grade 2 or 3 with the model's diuretics off "First line: sodium restriction and diuretics" (large-volume paracentesis with albumin for grade 3); diuretics on and the fluid falling or steady "Responding to diuretics"; diuretics on and the fluid still building (over 20 mL a day) lights the path: no TIPS lights TIPS (6.3, 6.5), a TIPS in place lights "TIPS not enough" then transplant discussion (6.10, 6.4). The model has one diuretic switch and no doses, so it cannot tell refractory ascites from ascites that needs a higher dose, and has no transplant list: both are said in the reading's words.
  - Clot: the lumen card's clot is the share of the vein's diameter it fills, so remnant lumen = 100% less that (9.3 measures the same): RL ≥50% minimal, <50% partial, 0% complete. Under 0.5% clot: nothing lit, "No clot in the model".
  - The card keeps one size over every state (patient `live`: room for every outcome).

- One Baveno VIII path card (1 Dec 2026, rec 80d of the Opus first-principles card review; owner approved every rec): the gallery's five path cards (First visit path, Ascites path, Portal vein clot path, Can carvedilol be stopped?, Hold or restart carvedilol) are one card, **Baveno VIII path** (`path`). Before the merge: commit f20dc46d. (Deleted with the widget cards, 2 Dec 2026.)
  - Face: the path the patient on screen is on (`livePathOf`, charts/path/model.ts), each path's own algorithm deciding whether it applies, in this order: (1) on carvedilol with SBP <90 or MAP <65 mmHg: Hold or restart carvedilol (4.6, the dose is reduced or stopped now, whatever else the patient has); (2) ascites (the ascites path's own state is not "none"): Ascites; (3) a portal vein clot (the clot path's own outcome is not "none", 0.5% or more): Portal vein clot; (4) on carvedilol: Stopping carvedilol (7.15 to 7.19); (5) otherwise First visit. The order was the thread's clinical choice (the rec named the paths, not their order); he approved it as built on a decision card ("Approve order", 1 Dec 2026, 5:40 PM ET, relayed by the coordinator). It is now the spec.
  - Back: Path: This patient's (the face above, the default) / First visit / Ascites / Portal vein clot / Stopping carvedilol / Holding carvedilol.
  - Size: the card stands at the tallest of the five paths at its width (`PathOpts.stand`), so a patient moving from one path to another never changes its size; a shorter path leaves its foot clear (tests/card-merge.test.ts).
  - Fixed with it: the model has no HRS-AKI (no creatinine), and the carvedilol hold path on the model took the slide default (HRS-AKI present), so it said "there is HRS-AKI" for every patient on carvedilol. The model's patient now has none; a slide's keeps its own.
  - Slides are unchanged: each names its own path (tool.of) and has no back.
