# Organ glow on a slide (a slide's `glow: ["liver"]`)

Status: **REMOVED, on every organ** (Mohammad, 9 Dec 2026, on the iPhone capture of Ascites slide 9 at cde91461, the cirrhotic liver ringed in white: "No need for liver glow anywhere"; then "But not like glow around the liver like this", then "Yes no halos anywhere on organs"). This overrides his earlier keeps: Stiffness 7's liver bloom (25 Nov, "A. Keep glow"; 4 Dec, "Keep the liver glow") and the right atrium's bloom on Where is the resistance, case 3 (docs/approved/atrium-bloom.md, 25 Nov, "Don't remove it").

What stays: an organ a slide names (`glow`, `spot`, a term, `lapseGlow`) or a learner taps still takes its outline (the pin). Only the halo outside its edge is gone, on every organ, deck, slide, free play, case, look and device size. The lymph dew's own soft green edge glow on the liver's lower edge stays (disease/weep.ts, docs/approved/lymph-dew.md): he asked for it, and he confirmed it ("keep the simple glow for lymph stuff you made").

Root and code: every organ's halo was made in one place, `OrganPins.glowOf` in src/scene/highlight.ts, behind `organTakesGlow` (src/scene/organs/glow-mask.ts). That gate now answers false for every organ (`ORGANS_TAKE_GLOW = false`; it was a list of the heart and its atrium since 25 Nov). `tests/no-organ-glow.test.ts` walks every slide of every talk and every organ and fails if any organ gets a glow mask. The mask and blur pipeline is still built, never fed.

Last commit with the organ halo: the parent of the commit that carries this line (Stiffness 7 liver, Ascites "Where the pressure is" liver, the Doppler meal slide's bowel `lapseGlow`, a tapped organ, and a spleen's glow all shared it).

Old reference (now rejected): capture 52ef8e63, `31-stiffness/07-01-lsm-and-platelets-classify-most-patients.jpg` (the liver with a white bloom).

Rejected (Mohammad, 3 Dec 2026, ruling Q14, option A): **vessel glows on a slide.** A slide's `glow` or `glowSeq` naming a vessel (circulation `inflow` and `series`, sites `overview` and `cardiac`, outflow `pulse`) and a spotlight's vessels (varices `eso`) never light a vessel with a halo. Such a vessel is called out instead (4 Dec): its station's label shows (`calloutStation` in src/ui/deck/figure-plan.ts: the vein's own station, else the station of the 2D target that owns it, the varices' point among them), a step number or a mark stands on it, and a vessel with no label of its own gets a name card. Only the slide's own `glow` and spotlight count (a term's vessel is its term's station's); a slide with numbered steps calls its vessels out by the numbers. Slides that gained labels: circulation `inflow` (LGV), sites `cardiac` (IVC, MHV, LHV), varices `collat` (LGV), outflow `pulse` (IVC, RHV, MHV, LHV, sinusoids) (src/ui/deck/figure-calls.ts; `tests/slide-no-vessel-glow.test.ts` walks every slide of every talk). (Organ glows were kept then; they are removed too, 9 Dec, above.) The last commit that lit the spotlight's vessels on a slide is the parent of the commit that carries this line.

The standing rule still holds everywhere else: no glow is added unless he asks for one (docs/approved/unasked-glows.md).

Code: scene/highlight.ts and scene/glow*.ts (`glow` list in figure-plan.ts: pins). Last commit before any change to this look: the commit that carries this sheet.
