# Organ glow on a slide (a slide's `glow: ["liver"]`)

Status: KEPT (Mohammad, 25 Nov 2026, on the capture 52ef8e63 review, Stiffness 7: "A. Keep glow").
Kept again (Mohammad, 4 Dec 2026, Stiffness "Case 3: Baveno VIII leaves him indeterminate" on iPhone, card question "keep it or remove organ glows everywhere?": "Keep the liver glow").

What it is: the pale bloom just outside a pinned organ's edge, drawn when a slide names the organ in its `glow` list (the liver on Stiffness 7, "LSM and platelets classify most patients at a first visit"). It is a glow by his own word (light outside a shape's edge) and he has chosen to keep it, so it is the one place where a glow outside an edge is approved.

Reference: capture 52ef8e63, `31-stiffness/07-01-lsm-and-platelets-classify-most-patients.jpg` (the liver with a white bloom, the vessels over it).

Traits (his words): "Keep glow."

Rejected (Mohammad, 3 Dec 2026, ruling Q14, option A): **vessel glows on a slide.** A slide's `glow` or `glowSeq` naming a vessel (circulation `inflow` and `series`, sites `overview` and `cardiac`, outflow `pulse`) and a spotlight's vessels (varices `eso`) never light a vessel with a halo. Such a vessel is called out instead (4 Dec): its station's label shows (`calloutStation` in src/ui/deck/figure-plan.ts: the vein's own station, else the station of the 2D target that owns it, the varices' point among them), a step number or a mark stands on it, and a vessel with no label of its own gets a name card. Only the slide's own `glow` and spotlight count (a term's vessel is its term's station's); a slide with numbered steps calls its vessels out by the numbers. Slides that gained labels: circulation `inflow` (LGV), sites `cardiac` (IVC, MHV, LHV), varices `collat` (LGV), outflow `pulse` (IVC, RHV, MHV, LHV, sinusoids) (src/ui/deck/figure-calls.ts; `tests/slide-no-vessel-glow.test.ts` walks every slide of every talk). The organ glow stays: an organ in `glow`, and the Doppler meal slide's `lapseGlow`, which names the bowel (an organ), keep this approved look. The last commit that lit the spotlight's vessels on a slide is the parent of the commit that carries this line.

The standing rule still holds everywhere else: no glow is added unless he asks for one (docs/approved/unasked-glows.md).

Code: scene/highlight.ts and scene/glow*.ts (`glow` list in figure-plan.ts: pins). Last commit before any change to this look: the commit that carries this sheet.
