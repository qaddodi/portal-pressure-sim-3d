# treat-sheet-fits

Logged: 21 Dec 2026 4:39 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** on iPhone and an upright iPad the Treat sheet stood at 55% of the screen whatever it held: a blank band under the orders, the liver pushed off the top,
and the Procedures list scrolled inside the card. His pick from the 21 Dec design mocks ("out of everything only 2").
**Fix:**
- Root cause: the old sheets' `height: var(--sheet-size, 55%)` (app-07-floating.css) still applied to the Treat card; nothing sets `--sheet-size` any more. It is gone, so the
  sheet is as tall as its words up to its stop (docs/approved/sheet-stops.md) and eases between tabs.
- Every panel sheet shares the pull: one standing under its Half cap has one stop (a pull up or a grab tap changes nothing, one pull down closes it).
- Back from the Changes page the Treat sheet leaves Full.
**To test:** iPhone, Treat: Drugs, Fluids, Procedures; Changes and back; then one swipe down on the head closes it. `node --test tests/treat-sheet.test.ts`.
