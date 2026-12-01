# Path card (the guideline algorithm instrument card)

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
