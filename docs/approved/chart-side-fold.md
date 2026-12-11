# Approved: the Chart's side column folds away until something happens (Mac and iPad on its side)

Owner's pick, 11 Dec 2026 ("A. Fold away, opens by itself"), from the mock `/mnt/project-files/look-fixes-outside-11dec/b2-story-column.png` (options A, B, C). It refines `docs/approved/chart-home.md`: that sheet's side column stays; it is only folded while it has nothing to say.

Traits (his pick, A):
- A desktop (not compact) Chart with nothing recorded (the course holds only its start) and no one having asked for the column has no column: the chart and its strip take the whole card (891 px becomes about 1,276 on a Mac at 1340 x 710).
- In the head, at the tools' right, **Story** and **What to graph** are two text buttons (accent words, `Button kind="text"`), then the X (the column's own head would hold it). They ease out as the column opens.
- The Story's empty sentence ("Nothing has happened yet. Change something on the figure, or jump ahead in time.") is said in the reading row, left of Beats | Mean, in the room the reading leaves; it never wraps the row and eases out as the column opens.
- The column opens by itself with the first thing recorded (a change, a jump, an event), or on a tap of either word (that pane), or when `openChart({ side })` is asked for. It then stays open: `side` in `bigtime/store.ts` is set and is not cleared by Undo.
- The column's track and the gap before it ease (`--d-surface`); the column's content keeps its open width and slides in from the card's edge; the aside fades (`fade.tsx`). Under Reduce Motion the track steps and the aside still fades.
- A phone (pages) and a bare phone held sideways keep their layout rules; the sideways phone folds too, since it shares the desktop card.
- One predicate says "nothing has happened": `storyEmpty()` in `bigtime/Story.tsx`; the fold rules are in `bigtime/side.ts`.

Rejected (11 Dec 2026): B (the column opens only by hand), C (keep the column, opening on What to graph).
Still to prove by eye (not yet seen): that the plot redraws cleanly while the width glides, that the cursor keeps its day, and that the card itself never changes size.
