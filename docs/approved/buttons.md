# One button system (approved by Mohammad, 2 Dec 2026: look B, "Ink")

Review and mocks: the button system review page (project files, `reviews/2026-12-02-buttons/index.html`). Mohammad asked for every button and its placement to be reviewed
across slides, the Chart, Settings, the bars, dialogs and cards on Mac, iPad and iPhone, and picked look **B, Ink** of the three looks.

## The root causes it fixes

1. **No button primitive.** The shared layer had a close and a grab bar and nothing else, so every surface drew its own: 121 button classes in 67 files, 14 heights
   (24 to 46 px), about a dozen corner radii.
2. **The look was picked by proximity.** A button took the look of what sat next to it (Show answer drawn as a compare chip, Settings' actions drawn as order tiles).
3. **No shell had a place for actions.** Panel, dialog, menu and card had a head and a body, so an action landed wherever its author put it (Play the case in the
   middle of the Story's list, a phone's Chart with a 58 px foot of two buttons).
4. **Two closes.** The panel head's X beside a word "Done" on the Chart, the stent card and dialogs.
5. **Sizes by hand,** so 262 rules sat under the tap size.
6. **Copies of one control drift apart:** the two-to-four part control was built eight times.

## The system (`src/ui/surface/Button.tsx`, `Seg.tsx`, `button.css`)

One `Button` with a **kind**; the kind decides the look, the device decides the size.

| Kind | Looks like | For | Limit |
| --- | --- | --- | --- |
| primary | filled with the ink (`--text`), its words in the card's colour | the one step a surface is for: Continue, Play the case, Show answer | one per surface, or none |
| secondary | the raised fill (`--surface-2`) with a hairline | any other action that needs a button: Cancel, Open patient | |
| text | accent words; the box shows on hover and press | one item's action in a row, list or card: Show on the figure, Update now | |
| icon | a square of the button's height | close, previous and next, undo and redo, where words do not fit | named by its label |
| danger | the warning colour as a fill | a step that cannot be undone | never beside a primary |

- **One height:** `--ui-b-h`, 36 px with a mouse, 44 px on touch, visible (no invisible ring). **One radius:** the card's (`--r-card`). **One type:** Inter 600 at the body size.
- **Moves:** colour and a small press scale on the shared tokens; nothing pops.
- **A choice is not a button:** words told by weight, or the one raised control of two to four parts, `Seg` (the Tests tab strip's track and lifted part). The
  compare chips of a slide stay chips and are never an action.
- **The close is the X** (`CloseX`, `surface/parts.tsx`); no surface says "Done" beside it.

## Where buttons go (placement rules)

- **Panel or sheet:** the X at the head's right; the surface's own tools in the head left of the X (icons where words do not fit); the action row at the foot,
  at the right on a wide surface and across the full width in a column 400 px or narrower (`ActionRow`); an item's action as a text button in the item.
- **Dialog:** the foot row at the right, Cancel then the primary (or danger).
- **Menu and Settings:** rows; a row's status ends in a text action; no tiles.
- **Slide card:** the action under the words after the choices: centred at its natural width on Mac and iPad, full width on a phone.
- **A case's stop card:** Continue across the card's width at the foot, "Back to this view" as a text action.
- **Bars** (top bar, play bar, dock) are unchanged.

## The Chart (first surface moved, 2 Dec 2026; `docs/approved/chart-home.md`)

- Undo and Redo are icon buttons in the chart's head on every layout (they were a foot row beside the figure and a raised pair at a phone's foot).
- The side column's head is Story | What to graph (the shared `Seg`) and the X (it said Done).
- Play the case is the one primary across the side column's foot (it was a 28 px button over the list); on a phone across the card's foot.
- On a phone Story | What to graph sits under the chart with the chosen pane; the What to graph sheet raised over the chart, its Done and the two foot buttons are gone.

## Still to move onto it

Dialogs (`.sh-btns`), Settings › Advanced (order tiles become rows), the Histories card's three buttons, the case stop card, a slide question's Show answer and
Lock in (with the Show answer work), and the other copies of the two-part control (`.seg`, `.ac-seg`, `.sr-seg`, `.cmp-seg`, `.dop-seg`).
