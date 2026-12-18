# nrh-model-limit-venule-words

Logged: 18 Dec 2026 4:47 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the NRH slides did not say the model gives NRH no liver stiffness (Bihari 2025: patients' NRH livers read stiffer than their fibrosis explains), and the venule slide's words said "a slit" and its say line said the venule is gone, where the framed tract shows a narrowed venule in a thick wall.
**Fix:** a "Model limit:" line (nrh-stiffness, no number) on the three NRH slides; the venule card says "a small opening inside a thick wall" and the say line agrees. Rendered: the venule's first beat, and the nodule slides with the Cirrhosis patient (by preset swap, not a button press).
**To test:** NCPH slides 10 to 15; `node --test tests/model-limits.test.ts tests/deck-voice.test.ts tests/card-say-agree.test.ts`.
