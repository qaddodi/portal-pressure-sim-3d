# Scope card (the endoscope's data card on a slide)

Approved 28 Nov 2026: option A, "disc fills the card" (mock: /mnt/project-files/scope-card-mocks/scope-card-options.png).

Owner's words: "the scope instrument card sucks. Needs to use the whole space for the render please. Why so many numbers and buttons wtf". He chose A: the round picture fills the card's width; the grade ("Large", in its colour) and the red signs ("Red wale", red; "None" quiet) are the only words, in the card's top corners.

Traits: no "Endoscopy" title row, no HVPG tile, no zoom button, no readings grid, no Band button, no EUS-PPG button on the slide card (they stay in the Tests card). A slide with `readings` (Insufflation 5) keeps its three pressures in one row under the picture, because the slide teaches them.
Code: `ScopeView fill` (src/ui/tests/endo/EndoPane.tsx), `scopeFills` (CardLayer.tsx), asked at the card's width in ToolCardBody `Instrument`. Test: tests/scope-fills-card.test.ts.
Rejected: B full bleed (needs the shader drawn square), C disc with a ruled line (not chosen).
