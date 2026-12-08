# Share link (Copy link)

Approved 8 Dec 2026 by Mohammad ("sure", on the coordinator's question 1).

- A link made by the app carries the whole settings tree and replaces the patient's own settings (settings laid over the model's defaults); a partial link is still a patch on the patient it names.
- A pick keeps its lobe, zone and lobule part; vessel and node picks carry.
- In a talk, Copy link is the talk's slide link plus `#s=` with the learner's settings (`?script=&slide=&slideId=#s=`). On opening, once the slide has landed, the settings go back on if they differ from the slide's. The talk keeps the patient, view and camera. `cleanAddress` drops the `#s=` when the talk ends.
- Test: tests/share-roundtrip.test.ts.
