# Wedge routes (approved look, mock B, 8 Dec 2026)

His ask (8 Dec, 7:32 AM ET): why the wedged pressure (WHVP) approximates the portal pressure in cirrhosis, shown at the lobule level; "Mock how we can show that on the lobule level".
Three mocks were drawn in node from the app's own lobule network (`/mnt/project-files/whvp-sinusoid-mocks-8dec/`): A escape-route arrows, **B pressure spreads or stays**, C routes closing in three stages.
He said "I like B but we can revert if I don't like it", then agreed to build it as a Show switch and on two slides ("yes agree", 8 Dec 9:00 AM ET).

## The look (mock B, his exact pick)
- **Normal liver:** the wedged lobule is tinted with the slide's wedge amber; amber **thins into each neighbouring lobule from the edge it shares** (soft falloff inside the neighbour, crisp edges, no glow outside any shape).
- **Cirrhosis:** the amber **stays in its nodule**; a **rope band** (the strands' own three tones, deep edge, middle, pale lit strip) rings the wedged lobule and its six neighbours; a few **dashed links remain inside the nodule** ("intralobular, not interlobular", his words, 8 Dec).
- Nothing pops: the layer fades in over 420 ms (Reduce Motion keeps it, a fade is a change of look); the seal follows the model's septa, `sealOf(septU)` from 0.3 to 0.65 (0.64 is the 45 % picture where thin septa close the nodules), so a patient between normal and cirrhosis shows it between.
- **Neighbours as full-detail copies, not blurred** (his words, 8 Dec: "if we're labeling neighbouring lobules I think it makes sense to unblur them into a copy of the more detailed lobule"). **Not built in this push.** The neighbours are still the field's blurred 2D tile (`field.ts`: painted once per look, blurred by `neighbourBlur`, softened by the depth-of-field mip bias). A sharp tile needs a second painted tile and a crossfade between the two (the stain's `uXf` path), which cannot be judged in node: it waits for a look at a real frame. The mock showed full-detail neighbours; the build shows the amber and the bands on the quiet neighbours.

## Where it lives
- `src/scene/lobule/wedge.ts` (pure shapes + the four meshes), wired in `view.ts` (layer `wedge`), `src/scene/lobule/strands.ts` `septumTones` (the band's colours).
- Show > **Wedge routes** (after Bile, before the stain pick; `show-rows.ts`), stored as `figure.wedge` (off by default), also in the right-click Figure row. A lobule-definition row will take the last slot (other thread).
- A slide owns it (`SLIDE_OWNED_LAYERS`, like Zones): off unless the slide's `layers` names `wedge`. Two slides do: HVPG slide 5 "In cirrhosis, the wedge reads the sinusoidal pressure" (cirrhotic patient: sealed, amber boxed in) and the lobule talk's schistosomiasis slide 13 (presinusoidal patient, septa near 0: amber thins into the neighbours, the teaching that the WHVP stays normal).
- Pinned by `tests/wedge-routes.test.ts`.

## Rejected
Nothing yet. A (arrows) and C (stages) were not picked and are not built.
