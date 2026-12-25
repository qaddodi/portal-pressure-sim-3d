# One button system (approved by Mohammad, 2 Dec 2026: look B, "Ink")

Review and mocks: the button system review page (project files, `reviews/2026-12-02-buttons/index.html`). Mohammad asked for every button and its placement to be reviewed
across slides, the Chart, Settings, the bars, dialogs and cards on Mac, iPad and iPhone, and picked look **B, Ink** of the three looks.

## The root causes it fixes

1. **No button primitive.** The shared layer had a close and a grab bar and nothing else, so every surface drew its own: 121 button classes in 67 files, 14 heights
   (24 to 46 px), about a dozen corner radii.
2. **The look was picked by proximity.** A button took the look of what sat next to it (a card action drawn as a compare chip, Settings' actions drawn as order tiles).
3. **No shell had a place for actions.** Panel, dialog, menu and card had a head and a body, so an action landed wherever its author put it (Play the case in the
   middle of the Story's list, a phone's Chart with a 58 px foot of two buttons).
4. **Two closes.** The panel head's X beside a word "Done" on the Chart, the stent card and dialogs.
5. **Sizes by hand,** so 262 rules sat under the tap size.
6. **Copies of one control drift apart:** the two-to-four part control was built eight times.

## The system (`src/ui/surface/Button.tsx`, `Seg.tsx`, `button.css`)

One `Button` with a **kind**; the kind decides the look, the device decides the size.

| Kind | Looks like | For | Limit |
| --- | --- | --- | --- |
| primary | filled with the ink (`--text`), its words in the card's colour | the one step a surface is for: Continue, Play the case, Lock in | one per surface, or none |
| secondary | the raised fill (`--surface-2`) with a hairline | any other action that needs a button: Cancel, Open patient | |
| text | accent words; the box shows on hover and press | one item's action in a row, list or card: Show on the figure, Update now | |
| icon | a square of the button's height | close, previous and next, undo and redo, where words do not fit | named by its label |
| danger | the warning colour as a fill | a step that cannot be undone | never beside a primary |

- **One height:** `--hit`, 36 px with a mouse, 44 px on touch, visible (no invisible ring). **One radius:** `--r-control`, 6 px, the icon buttons' corner, for every kind, text buttons included (his pick on the card "Which corner does a button take?", 4 Dec 2026: "6 px"; it was `--r-inner`, 10 px, rejected; the Seg's track and a field keep `--r-inner`). **One type:** Inter 600 at the body size.
- **Moves:** colour and a small press scale on the shared tokens; nothing pops. The press scale is one token, `--press` (.97), on every button that sinks; under Reduce Motion one rule
  (`a11y/reduced.css`) drops every press scale, and every kind still answers a press in colour outside the hover query, so a finger sees it (4 Dec UI review K-08, K-09).
  A disabled button dims by one token, `--dim-off` (.45), on every surface (it was .35, .4, .45 or .5 by surface); the Seg's own dim stays as it is. `tests/button-states.test.ts`.
- **Corners in cards and menus** (4 Dec UI review K-18): the slide's compare buttons (`.pz-abb`), the build row's Copy, Reset, Treat's procedure and fluid tiles, a change row's go and the Enlarge
  key take `--r-control`. **Bar keys too** (his pick, 4 Dec 2026, "Yes, all three" on the approved-sizes card, K-18): the top bar's keys, the lens and chip buttons, the search and menu buttons, the zoom pill, the play bar's keys and pin, the case bar's keys and every One Play key wear `--r-control`, 6 px, like every button. Rejected: bars keeping 10 px or the pill's concentric 12 to 16 px. The view switch is a choice and keeps the pill's concentric corner.
- **A choice is not a button:** words told by weight, or the one raised control of two to four parts, `Seg` (the Tests tab strip's track and lifted part). The
  compare chips of a slide stay chips and are never an action.
- **The close is the X** (`CloseX`, `surface/parts.tsx`); no surface says "Done" beside it.

- **No box in a bar** (his pick A, 22 Dec 2026, `icons.md`): a bar's button is its icon and word on the bar, with the soft fill on hover and no outline; Play keeps its ink and a pressed Chart or Compare its own fill.

## Where buttons go (placement rules)

- **Panel or sheet:** the X at the head's right; the surface's own tools in the head left of the X (icons where words do not fit); the action row at the foot,
  at the right on a wide surface and across the full width in a column 400 px or narrower (`ActionRow`); an item's action as a text button in the item.
- **Dialog:** the foot row at the right, Cancel then the primary (or danger).
- **Menu and Settings:** rows; a row's status ends in a text action; no tiles.
- **Slide card:** the action under the words after the choices: centred at its natural width on Mac and iPad, full width on a phone.
- **A case's stop card:** Continue across the card's width at the foot, "Back to this view" as a text action.
- **Bars** (top bar, play bar, dock): placement unchanged; their keys take the one 6 px corner (4 Dec, K-18) and the one play key is `docs/approved/one-play.md` (3 Dec).

## The Chart (first surface moved, 2 Dec 2026; `docs/approved/chart-home.md`)

- Undo and Redo are icon buttons in the chart's head on every layout (they were a foot row beside the figure and a raised pair at a phone's foot).
- The side column's head is Story | What to graph (the shared `Seg`) and the X (it said Done).
- Play the case is the one primary across the side column's foot (it was a 28 px button over the list); on a phone across the card's foot.
- On a phone Story | What to graph sits under the chart with the chosen pane; the What to graph sheet raised over the chart, its Done and the two foot buttons are gone.

## Moved in the second push (2 Dec 2026)

- **Dialogs** (Reset everything, the library's dialogs, the case's guard): an action row at the right, Cancel (secondary) then the primary or danger. The guard's Leave is a
  text button in the danger ink beside Stay, the primary, as its approved screens show.
- **Settings › Advanced:** Valsalva, Rupture a varix and − 500 mL are rows (name and what it does at the left) ending in a Start text button; the tiles are gone.
- **A model patient's card** (the menu's Histories): Open as a chart is a text button on the title's row; Open patient (secondary) and Play the case (primary) are the foot's row.
- **A case's stop card:** Continue (or Leave the case at the end) is the primary across the card; Back to this view is a text button, in the shot line and on the folded card.
  The line over the play bar while a case is left ends in Back to the case, a secondary.
- **A slide question:** a question has no Show answer button (removed 8 Dec 2026, owner: the next slide is the answer). A guess's Lock in (InteractControls, `.pz-int-go`) is the card's one primary,
  centred at their natural width, across the card on a phone; "Back to ..." after a wrong answer is a text button. None is drawn as the compare chip any more.

## The X only closes (the UI audit's W5, approved 2 Dec 2026)

The X is the icon of closing a surface (CloseX, and the action card's own X) and nothing else, but for the pill's End talk. A change row in Treat says **Undo**;
the presenter pill ends with an **X** (End talk, Esc), in its own 44 px box on every screen: Mohammad, 2 Dec 2026, "I liked the X than the icon" -- the one departure from "the X only closes", and not words, which would widen the pill the figure's room is measured around; the case bar says **Leave the case** (Leave on a phone) with no X; Compare says **Stop comparing** with no icon; a stent's Remove has its own remove glyph and
Stop recording a stop square. Each is the shared Button (text, or secondary for Stop comparing). The lint rule close-icon (scripts/lint-rules.mjs) fails the close icon
anywhere else.

## The instruments and the menu moved (3 Dec 2026)

- **Menu:** a talk's Present, Resume, From the start, Presenter view, Share link and Print notes (`Btn` in `menu/UMenu.tsx`) are the Button: Present and Resume primary, the quiet actions text, the others secondary.
  Settings' Clear my data (`shell/Pages.tsx`) is secondary, Keep it secondary and Delete it danger.
- **Instruments:** Start HVPG, Band, Glue and the HVPG procedure buttons (Watch ...) are the Button (primary for the step the pane is for, secondary for the procedures); Work backward from readings
  is secondary; the owner note's Back to ... is a text button; the From readings wizard's own buttons (its copied markup) carry the Button's classes.
- **One Seg for every two-to-four part switch of an instrument:** Esophagus | Stomach, Measure | TIPS, the stent's lens, the sweep, Liver | Spleen, List | Forest (`.inst-seg` only keeps the Seg at its
  words' width at the head of the pane). The old `.pressure-switch` / `.ps-btn` and their glide are gone. Measure | TIPS dims its TIPS part while no stent stands (a tap says why), as it did.
- **Gone from the sheets:** `.btn` (and `.primary`, `.ghost`, `.danger`, `.danger-fill`, `.sm`, `.block`), `.pressure-switch`, `.ps-btn`, and the old toast (`.toast`, `.toast-wrap`, `.toast.note`): the one toast is `.sh-toast`
  (`shell/Toast.tsx`). The lint rule **old-button-class** fails a `className` holding `btn`, `ps-btn` or `pressure-switch`; the raw-button allowance fell from 145 to 127.
- **Sizes:** each button now takes `--hit` (a mouse's 36 px is 4 px over the old 32 and 8 over the old 28; touch is the 44 it already was). The Seg is `--hit` + 6 (the old switch was 26 + 4, 44 + 4 on touch).
  The pane-need rows are the calibrated figures and are unchanged.

## Every button is written in the shared layer (19 Dec 2026, review R3)

The element `<button>` is written only in `src/ui/surface/` (Button, Seg, CloseX, SheetGrab and `Control`). `Control` (Button.tsx) is a pressable that draws nothing itself: a bar's key, a menu row,
a tab, a pick of a choice or a stepper wears the class a sheet gives it, and it renders as it did. The lint rule raw-button is strict (no allowance, no touched-lines grace); it also catches
`createElement('button')` in a .ts/.tsx file. Moving a `Control` onto a Button kind or the Seg is a look change and goes through his mocks first (icon heights, the one chosen state, the focus ring's offset).
Still on the old looks: the `.seg`, `.ac-seg`, `.sr-seg`, `.dop-seg` copies (Compare's switch is the Seg since 19 Dec) of the two-part control, and the buttons the `.js` copies build with `h()` (from-readings).

### His 19 Dec 2026 picks, built (mocks `/mnt/project-files/codebase-review-19dec/r3r4-mocks/`, "Yes, all recommended")
- **Chosen:** an icon toggle that is on (`.ib`, `.tb-act`, `.ui-b-icon`) is the Seg's raised part (`--surface-2`, `--shadow-raised`, `--text`), written once in `surface/button.css`; no accent box.

### His 25 Dec 2026 pick, built (card "Raised key, Chart stays black"; sheet `/mnt/project-files/mocks-taps-25dec/2-one-chosen-look.png`)
- **The raised key** (`--key` face, `--shadow-raised`) is what is chosen or open: the view and stain pills, the phone's tab row, a slide's choices (soft chips, the chosen one raised) and the Appearance tiles. No accent outline, ring or grey tint.
- **An open Chart or Compare stays solid black** (his 22 Dec pick).
- In Dark, Navy and Black `--key` is lit with ink (`tokens.css`), because their surface is darker than the track: our choice, shown to him after the build.
- **One height:** a bar button is `--hit` (36 mouse, 44 touch). The top bar's own are `--bar-h` = `--hit` up to what its pill lets in (40 on a laptop or iPad, 36 under a phone's 42 px pill); a taller phone pill moves the figure's room (`shell/room.ts`), so it waits for his ruling.
- **Focus ring:** 2 px outside (`-2px` inside a Seg part, row or tab); `tests/one-close-tap.test.ts` pins the offsets.
- **Disabled text button** dims like every button; **Count** (`.tcp-n`) is accent words, no badge; **Compare** is the shared Seg.
