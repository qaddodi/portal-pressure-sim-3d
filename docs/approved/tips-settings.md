# Approved: the TIPS card's three settings (T3, owner 1 Dec 2026)

**Reference:** `/mnt/project-files/mocks/2026-12-01-ir-tips-card/round-2/T3-black.png` and `T3-light.png` (the sheet `settings-black.png`, cell T3). Built from it; the pushed commit is the spec from now on.

## Traits
- Diameter, Stenosis and Waist stand **side by side in one row**, three equal columns, a hairline over the row and a short hairline between columns. Centred.
- Each column, top to bottom: the **small drawing** of what it sets (a tube with its width measured, a tube narrowing at its end, a tube pinched in the middle; stroke only, in the row's colour) beside the **name in the kicker style** (12 px, 600, caps, `--caps-ls`); the **value big** (20 px, 600) with its unit small; one small line (Whole stent, Ends clear, Uniform).
- **No scale bar, no chevron.** The open column is told by its drawing and name in the accent. Its editor opens full width under the row, indented 14 px as before.
- A narrow card (under 440 px of room): the drawing stands over the name so no name is clipped.
- Same component for the TIPS and DIPS vessel card, a custom shunt's card and Tests > IR (`src/ui/action/stent/`).

## Differences from the mock (told to him)
- Names are 12 px (the mock drew 11): the type sheet's floor. The value is 20 px (the mock drew 24): the nearest token that fits a phone's column.

## Rejected
- T1 (same, with a thin scale bar under each) and T2 (left aligned), 1 Dec.
- Round 1: S1 to S4 (icon beside name, larger pictogram, value first, centred icon on top), "none of the current mocks" (owner, 1 Dec 9:36 AM).
