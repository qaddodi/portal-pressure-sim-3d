# The earlier reading, and the view held through a comparison

Mohammad's pick on the card of 23 Dec 2026, 4:39 PM ET: "Earlier reading, view held (mocks 1+2)": vessels read "25.5 to 22.8", and colors and framing stay put through a comparison, in every talk.
Pictures: `/mnt/project-files/figure-teaching-review-23dec/` (the approved mock is `site/carv-phone.webp`).

## Why
A drug moves the portal pressure by 1 to 3 mmHg. That shifts the pressure color less than an eye can hold from one slide to the next, and more than half of the comparing slides also changed the color lens or the camera in the same step.
So the number carries the change, and nothing else moves.

## The earlier reading
- On a slide whose card counts from an earlier slide, a named vessel prints its name on one line and both readings under it: "Portal vein" over "25.5 to **22.8**". The new reading is the larger one.
- The earlier reading is taken from the same saved state the card counts from (`deltaFpAt`), by the same rule as the live one. The figure and the card cannot compare with two different patients.
- It shows while the two differ by 0.25 mmHg or more and leaves below 0.15 mmHg. A vessel whose pressure did not move prints one number.
- Every comparing slide names the portal vein while it differs. One keyed on HVPG adds the sinusoids and the right hepatic vein; on PPG or the IVC, the vena cava; on RA, the right atrium (`src/ui/deck/compared.ts`).
- Where two lines have no room, the short name takes both on one line ("PV 20.7 to **18.8**"). A label with both readings stands clear of every vessel, card and name. With no such spot, a vessel the slide names
  keeps the new reading alone, and one named for the comparison alone is left out.
- Not in free play, in Compare, in the printed notes, or in the Change lens (its labels print the change itself).

## The held view
- A comparing slide keeps its reference's color lens and framing. The slides that had their own are listed in `src/decks/overlay/comparisons.ts` (`COMPARISON_HOLDS`).
- One that must move says why in `COMPARISON_MOVES`: ascites, a new stent, the bleeding site or a shunt outside the frame before, or a lesson that is about direction or source of flow. The trial slides keep the Change lens.
- `tests/comparison-holds.test.ts` judges every comparison of every talk, on phone and Mac rooms. A new comparison that moves without a reason fails, and so does a reason nobody needs.
- The Lobule, the Sinusoid and the Circuit have their own captions and are outside this rule.
