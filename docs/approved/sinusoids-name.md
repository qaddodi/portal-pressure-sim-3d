# The sinusoids are "Sinusoids"

**Ruling (Mohammad, 4 Dec 2026, his words, final on clinical wording):** "no need to say 'right sinusoids' and 'left sinusoids'.. for all intents and purposes, sinusoids are sinusoids for pressure; ONLY if we're making a distinction for some reason we should call by laterality."

- Every label, key, card, Search row, chart name and engine display name says **Sinusoids**. Never "Right sinusoids", "Left sinusoids", "Sinusoids (right)", "Sinusoids (R)" or "Sinusoids, right lobe".
- One name, one value (rule 11): the figure and the Circuit name the sinusoids once, on the station `SIN_R`, which prints the wedged pressure the bottom bar shows. The left bed (`SIN_L`) has no label of its own.
- One card: tapping either bed opens the one Sinusoids card. Its flow is both beds added (healthy 1.5 L/min, the liver's whole inflow; the right bed alone read 0.9) and its resistance is the two beds in parallel.
- Search lists one "Sinusoids" row.
- Laterality is allowed only on a slide that compares the two lobes (a segmental or lobar process). No slide does today. A slide that needs it is added to `ALLOWED` in the test with its reason.
- The two-line form "Right" over "sinusoids 7.0" (his "Yes", 25 Nov) is retired with the name: "Sinusoids" is one word (`type.ts` `TWO_LINES` is empty).
- Engine: `qaddodi/hales-engine` b01f0a2 (`SIN_RR`/`SIN_LL` label "Sinusoids", nodes "Sinusoids (inlet)"). Names only; no number moved (`npm run gen:departures` changed only the pin).
- Code: `src/scene/labels/names.copied.ts` (SHORT, ANAT_EXTRA, ANAT_PRI, CIRCUIT_PRI), `src/scene/circuit/captions.ts` (`shows`), `src/ui/action/cards.ts` (`NORM_EDGE`, `NODE_SEL`), `src/ui/action/read.ts` (`sinusoidStats`), `src/ui/strings.generated.ts`, `src/ui/action/details.generated.ts`, `src/ui/tests/profile/copied/anatomy.copied.js`.
- Test: `tests/sinusoids-one-name.test.ts` (every string in src and the tutorial; one station, one Search row, one card).

## The central veins are "Central veins" (4 Dec 2026)

**Ruling (his pick "Yes, one Central veins name"):** the central veins on the same terms as the sinusoids. Never "Right central vein", "Left central vein", "Central veins, right lobe" or "Central veins → MHV (right)".

- The Circuit names them once, "Central veins", on `CV_R`; `CV_L` has no caption. The profile chart says "Central veins".
- Search lists one "Central veins → MHV" row (it opens the middle hepatic vein's card, as both routes always did).
- Engine: `qaddodi/hales-engine` dbf89e0 (nodes `CV_R`/`CV_L` "Central veins"; `POST_R_MHV`/`POST_L_MHV` "Central veins → MHV"). Names only.
- Side allowed only on a slide that compares the two lobes; none does today. Same test.
