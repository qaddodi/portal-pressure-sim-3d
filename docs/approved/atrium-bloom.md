# Bloom outside the right atrium on a slide (Where is the resistance, case 3)

Status: **REMOVED** (Mohammad, 9 Dec 2026: "No need for liver glow anywhere", then "Yes no halos anywhere on organs"; docs/approved/organ-glow.md). Kept 25 Nov on the capture 2a54261a review, Q1: "Don't remove it"; that keep is overruled. The heart is still pinned on this slide (its outline), and takes no halo; the text below is the old look.

What it is: the pale white bloom just outside the right atrium's edge on the Where is the resistance slide for case 3 (the cardiac cause, "Right atrium 16.4 mmHg"). It is light outside a shape's edge, like the liver's on Stiffness 7 (see `organ-glow.md`), and he has chosen to keep it. The slide authors no `glow` list; it comes from the slide's "right atrial pressure" term (Source, below).

Reference: capture 2a54261a, Where is the resistance slide 4 (the atrium with its bloom, "Right atrium 16.4 mmHg" beside it).

Traits (his words): "Don't remove it."

Rejected: none. The standing rule still holds everywhere else: no glow is added unless he asks for one.

Source (proven 4 Dec 2026, UI review F-15): the slide's line names the term [right atrial pressure](ra); its target's organ is the heart, so `figurePlan` puts the heart in `organs` and `figureCalls` pins the heart's organ glow (`pins: ['heart']`). It is not the slide's `glow` list and not `site: cardiac` (the plan has no sites here). `tests/atrium-bloom.test.ts` pins it: the heart is pinned on this slide, and only because of that term.

Code: figure-plan.ts (`organs` from a term's target), figure-calls.ts (`pins`), scene/glow*.ts. Last commit before any change to this look: the commit that carries this sheet.
