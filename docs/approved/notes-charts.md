# Charts in the speaker notes (approved by Mohammad, 1 Dec 2026)

Reference: `notes-charts-A.png` (this folder), the mock he approved. In project files it is `reviews/2026-12-01-print-notes/illustration-in-notes-hvpg9.png`, with the chart
sheet `illustrations-app-charts.png` beside it. Review and mocks are in `reviews/2026-12-01-print-notes/RECS.md` (rec 8).

Code: `src/ui/charts/svg.ts` writes a chart's frame as SVG. `Chart.tsx` (ChartEnv `print`) has every chart write its frame instead of drawing it. `src/ui/deck/notes-charts.ts`
renders each slide's data card to markup with its charts set to print. `src/ui/deck/handout.ts` places the pictures. Tests: `tests/charts-svg.test.ts` and `tests/notes-charts.test.ts`.

## His words
- 1 Dec 7:53 AM ET: "How about also illustrations in the notes? Somehow from the engine or visuals? Think about it"
- 1 Dec 8:16 AM ET, on the mock: "I love the charts and figures in notes. Do it."

## Traits (the spec)
- Each slide's own chart, the one its data card draws. It is built by the card's own code from the card's own inputs (the slide's numbers), never redrawn by a second hand.
  The picture can't go stale or disagree with the card, and a profile's PPG on paper is the On screen panel's PPG (test).
- It goes in the full notes, under the On screen panel, left aligned, about 82 mm wide on paper (340 px at most on screen). It is laid out at 330 px, the mock's width.
- The app's light look, its own palette and its two fonts. Crisp vector ink at any size, with no screenshot.
- A slide cut into parts prints its card once.
- The rest of the page is unchanged: the type, the On screen panel, Say, Background, Ask the room and the sources.

## Left off, on purpose
- Cards whose picture is a run the room watches play: the HVPG and procedure monitors (`hvpg`, `reading`), a procedure's graph (`evgraph`) and the beat-by-beat record
  (`trace` with `range: 'beats'`). At rest they are an empty monitor, or a graph stopped at its start. `notes-charts.ts playsLive`.
- Cards that are not charts print as words only: criteria lists and tables (their words are in On screen), and the Tests devices (FibroScan, abdominal ultrasound, Doppler, scope).

## Rejected
- Screenshots of the 3D figure per slide (eb1a327c, 30 Nov: "those captures suck").

## Not built yet (his "figures": read as these chart pictures)
- An atlas plate of the 3D figure from the scene's own geometry (RECS rec 9). It is a mock first, built only after he picks one.
