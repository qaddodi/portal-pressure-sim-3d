# walk leftovers

Logged: 22 Dec 2026 10:09 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** on an iPhone the "Preparing the lobule" note stood over the slide's title (Lowering portal pressure, stop 7). The rest of the walk's leftovers were the walk misreading a sound page.
**Fix:** the note takes the middle of the figure's free room (`noteRoom().cy`, `--note-dy`), as it already did sideways, and eases there. The walk now measures a callout column by what it draws,
a button with no paint by its words (the Chart's "10 s"), a trial card's lines at their approved size, and does not read a row scrolled out of its list as words over the menu's foot.
**Left as is:** The first paracentesis, "Fluid 5": the kept chart card glides about 11 px as the next words come in (Mac, iPad). A repair touches how every data card is sized.
**To test:** iPhone, Lowering portal pressure, slide 7: the note is in the figure, clear of the title. `node --test tests/pill-room-one-number.test.ts tests/wait-cue.test.ts tests/debug-audit.test.ts`
