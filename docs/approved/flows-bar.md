# Approved: the flows bar's words (Mohammad, 4 Dec 2026)

**Ask:** capture review 94f3447 item 6, Same gradient 6: "Sinusoids 18.1" stood above "Portal vein 17.6" while the bar still sent 18% of portal flow to the liver, and the bar's
"Liver 18%" sat under "Healthy: liver 100%" while the words said liver blood flow was 60% of healthy. He picked "investigate, then fix both" (card, 4 Dec 2:11 PM), then
"Say blood, keep numbers" (card, 4 Dec 2:26 PM Eastern).

**Cause (numbers, Same gradient 6):** the engine is right. The portal venules run out of the liver (PRE_R −4.33, PRE_L −3.01 mL/s), the sinusoids are fed by the hepatic artery
alone (14.75 mL/s), so they sit above the portal vein (18.17 against 17.82 at the hilum). The bar's liver part is 100 − the engine's shunted share (shunted ÷ (shunted + sinusoidal
outflow), 82%), and that 18% is arterial blood crossing the sinusoids; the card's heading "% of portal flow" and the part's name "Liver" said it was portal blood.

**Traits (built):**
- Card heading "Through the liver or around it, %" (phone: "Liver or around"); the chart's spoken label the same (`FLOWS_TITLE`, `src/ui/charts/flows/parts.ts`).
- The liver's part is named "Through the liver"; the Healthy bracket reads "Healthy: 100% through the liver".
- The number is unchanged: 100 − round(fp.shunt × 100), the one source {shunt} and the shunt axis read.
- No colour, size or place rule changed.

**Rejected:** a liver part named "Liver" under "% of portal flow"; counting portal blood alone.

Tests: `tests/flow-downhill.test.ts` (every slide of every talk), `tests/charts-flows.test.ts`.
