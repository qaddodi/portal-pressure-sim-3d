# Figure for a paper

His pick, 23 Dec 2026 (card: "All three styles", from `paper-figure-mocks-23dec`). Settings, under Capture screen.

- The figure alone on white (lit, colored and veiled as in the app, pressure colors, no flow darts, no lymph droplets), the whole figure framed the same for both panels.
- Width: one column (90 mm) or two (190 mm), 600 dpi. Panels: this patient, or beside a healthy adult (A healthy, B this patient).
- Labels: names, numbers with a key below, model pressures (with HVPG, PPG and the pressure scale; a patient with a stent gets PSG and no HVPG in either panel, a blocked hepatic vein reads "not measurable"), or none. Inter 7 pt; dots only on areas (liver, spleen, ascites, sinusoids).
- File: PNG or TIFF (LZW). Share sheet on iPhone and iPad, download elsewhere. The toast offers Copy legend, which says the values come from a mathematical model, not a patient.
- Code: `src/ui/paper/`; drawn in a second scene (`scene/twin`) with the stage's renderer (`figureShot.borrow`), so the page's figure does not change.
- The file carries its sRGB colour profile (25 Dec, review F13): TIFF tag 34675, PNG sRGB chunk. No pixel changes.
