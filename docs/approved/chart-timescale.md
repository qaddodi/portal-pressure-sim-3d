# The Chart draws every time scale (approved 2 Dec 2026; mock `1-zoom-ladder-mac.png`)

One axis, one record: the Chart picks how much detail to draw from how much time its window holds, from the whole stay down to a single beat. Written as built (WS3a); the gestures, presets and Now are WS3b's, the Story column WS5's.

## What the plot shows at each scale (mock 1)

1. **Whole stay.** Days paced by their events as before (o2: a busy stretch opens, a quiet one folds). Each stay at the bedside is **a tinted piece of its own** (the accent at 11 % on Light, 18 % on Dark), never a sub-pixel sliver: at least 36 px wide on the whole stay at any width, wider when its own length asks. Its length stands under the axis in the accent's ink ("5 min", "12 min"; "Day 64 · 12 min at the bedside" when the piece is 170 px or wider). Between visits a line is the day points; inside a visit the pressures are a **band** (trough to peak) with the **mean** through it, and the slow measures (ascites, shunt, stiffness…) are their second-resolution points.
2. **A week.** The same, the visits open wider; the HVPG lane ends at the stent's moment (`stentAt`) and the PSG begins there.
3. **Inside one visit.** Linear time counted from the visit's start ("0:00" … "8:00"). A pulsatile line over a window wider than 3 minutes is a band with its mean through it; narrower it is the line itself.
4. **Ten seconds.** Beat by beat, the schematic EKG lane on top for windows of 30 s or less, a tick a second ("5:10" … "5:20"); the crosshair's moment reads "Day 70 · 5:14.62" (decimals: two for a minute or less, one up to ten minutes, none beyond).

## The rules (all in `lod.ts`, one place)

- **Detail:** the coarsest tier whose bin is under half a pixel (`maxBinFor(span, px)`), asked of the record per visit piece, so a line is never more than about two points a pixel; `capPoints` keeps the lowest and highest point of every pixel column as a last guard.
- **Smoothed when zoomed out (owner, 2 Dec, twice).** A pixel that holds more than about half a beat (0.4 s) cannot show the beat, so a pulsatile line there is its mean, and its wiggle falls as the time a pixel spans grows: one smoothed point averages the larger of six pixels of time and twelve seconds (about three breaths, fifteen beats), never more than a third of the stretch, so a 31 s visit is three points with a pale trough-to-peak band behind them (`smoothFor`, `smoothWidthS`, `bucketBand`). The beats are drawn as a line only once a pixel holds less than half a beat.
- **Beats / Mean** (`useBig.mean`, default Beats): for windows of two minutes or less, Mean draws the trailing 6 s mean of the beats instead of the beats (Over time's Smooth).
- **Ticks:** 1, 2, 5, 10, 15, 30 s; 1, 2, 5, 10, 15, 30 min; 1, 2, 3, 6, 12 h; then day numbers. Inside a visit they count its own time; on the days between they are the hour into the disease day, or day numbers when a tick needs a day or more.
- **Words along the axis never touch.** The crosshair's moment, a visit's length and the ticks are placed by priority (`placeWords`), each only where it clears the words already placed by 8 px.
- **A lane keeps its floor.** Every lane takes its weighted share of the box but never under 34 px (a short lane is held at the floor, the rest share what is left); the lanes that still would not fit are left out and said.
- **A lane's top** takes in the peaks of the bands in the window, so a band is never clipped.
- **Nothing changes without a record.** With no visits the axis is exactly the day axis (`paceOf` without options), so a patient who has had no bedside time draws as before.

## Where the code is

`pace.ts` (visit pieces, `paceOf(days, full, { visits, plotW })`), `lod.ts` (detail, ticks, words, caps), `ekg-lane.ts`, `frame.ts` (the plot), `reader-types.ts` (the record's reader, re-exported from `src/ui/record/types.ts`), `timeline/strip.ts` (History's strip takes the same visits; whoever draws its playhead passes the same list to `stripAxis`). Tests: `tests/chart-timescale.test.ts`.
