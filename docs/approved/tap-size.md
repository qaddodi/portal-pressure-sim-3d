# Tap size (approved 30 Nov 2026)

Reference: the mock `/mnt/project-files/reviews/2026-11-30-tap-size/mock/tap-size-before-after.png` (rendered from the app's real stylesheets on a touch page).
His pick: "Buttons, switch, tabs, marks" (decision card, 30 Nov).

- On a touch screen (`pointer: coarse`: iPhone, iPad) these are 44 px visible on their shorter side: buttons and switches (the one `Button` and `Seg`, which read `--hit`: the old `.btn` and `.ps-btn` are gone, 3 Dec 2026), Instrument tabs (`.instr-tab`), the Scope retry and the Treat HVPG button (both are the Button now).
- Reset (`.reset-btn`) and Info (`.info-i`) are 44 px boxes with the glyph at 24 px: a bigger tap box alone is not "bigger".
- A mouse screen is unchanged. An invisible ring never counts.
- Code: `src/ui/styles/tap-size.css`, last in `index.css`. The floor is `min-height`, so a per-view height cannot win.
- Known consequences: a card that holds the Switch or the tabs is about 18 px taller on touch; Advanced rows with Reset and Info are 44 px high.
- Not done (still under 44): the narrow "tight" tab in the Tests dock head is 26 px wide; about 130 other controls are listed by `tests/tap-size.test.ts`. Rejected: nothing yet.
