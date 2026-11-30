# Path card (the guideline algorithm instrument card)

Approved 30 Nov 2026 as a trait, not yet as a layout: **the branching tree is loved and stays.**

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

Open: the new unified layout (options mocked 30 Nov; pick pending).
