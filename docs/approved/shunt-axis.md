# Approved: the shunted share across (Mohammad, 4 Dec 2026)

**Asks, in his words:** a card pick "Plot the shunted share across" on the shunt charts (the treatment menu and the stent-width curves), then, on the mock's card
"With shunted share across, what should a menu dot's size show?", **"1. Every dot one size"** (picked 4 Dec 2026, 12:52 UTC; 7:52 AM Eastern).

**Mocks:** project files `reviews/2026-12-04-shunt-axis/` (today against the new look on iPhone 18 Pro, Pro Max, iPad and Mac; options A one size, B size = liver blood flow,
C size = shunted share). Built and compared with the old look in `reviews/2026-12-04-shunt-axis-build/`.

## The treatment menu (`src/ui/charts/menu/frame.ts`; TIPS complete "cost", Choose treatment "menu", Encephalopathy "menu")
- **Across: the shunted share of the blood, %** (the engine's fp.shunt × 100, the same number the Shunted tile prints). Up: the PPG. The ring is the patient as he stands.
- **Every dot is one size** (0.42 type sizes in radius; the ring a little larger, 0.45). **No size key**: the key row holds the PPG's name alone.
- Dot colour is still the PPG's rating (unchanged; the pressure colours do not change).
- The 12 stays among the PPG's numbers, only when a stent is on the chart (ruling Q11 A). The shunt's 30 (a large shunt) stands among the shunted share's numbers in the warning colour when the axis reaches down to it.
- Names are the placer's as before: a pair on one spot is named once together (Propranolol · Embolization at 53%; TIPS, 10 mm · Mesocaval at 84%).
- The treatment's liver blood flow is no longer drawn (it barely moves: the artery makes up the difference, so total flow is 55 to 66% whatever is done).

## The stent-width curves (`src/ui/charts/curve/`; circuit "tips", encephalopathy "relation", tips-complete "diameter": every `curve` tool over `tips.d`)
- **Across: the shunted share of the blood, %**, the lines PPG (or PSG) and liver blood flow as before; the case is the short tick up from the axis at its own share, and the what-if slider moves it.
- **Each stent width is named on its dot** ("6 mm" … "12 mm"; tool field `pointTag: 'mm'`), since the width left the axis. Names follow the curve cards' rule: clear of lines and each other, no leader across a curve; where no clean place exists, numbers and a key.

## The axis steps (every chart with an x axis printed in whole numbers)
A step of 2.5 printed 72.5, 75, 77.5, 80 as 73, 75, 78, 80 (and the menu's 55, 58, 60, 63, 65, 68). An x axis printed in whole numbers (d 0) now steps by a whole number (`wholeStep` in curve-pure.generated.js); an axis with decimals keeps its 2.5.

## Rejected / not chosen
- B, dot size = liver blood flow (sizes barely differ). C, dot size = shunted share (repeats the axis, keeps the key line).

Tests: `tests/shunt-axis.test.ts` (menu at every width and look, every curve over a stent's width in every talk, whole-number steps), `tests/menu-frame.test.ts`.

## Axis words (Mohammad, 4 Dec 2026, 2:26 PM Eastern)
Card "Shunt share: say 'of the blood' instead of 'of the portal blood'?": he picked **"Say blood, keep numbers"**. The axis reads "Shunted share of the blood, %" and every slide line
that gives {shunt} says "of the blood": the engine's share counts the arterial blood that leaves through a shunt or stent as well as the portal blood (metrics.js shuntFraction,
his 28 Nov ruling that a wider stent reads higher), so naming it portal was wrong wherever portal blood flows out of the liver (any TIPS, a large shunt: Same gradient 6).
Rejected: counting portal blood alone (every TIPS reads about 100% and the stent-width dots stack); leaving the slide words as they were.
