# Presenter view: Prompter C1 (approved 1 Dec 2026)

**Reference:** mock C1 of the second round, picked by Mohammad 1 Dec 2026, 11:09 AM ET: "do C1". The page is `/mnt/project-files/reviews/2026-12-01-presenter/mocks-prompter.html`
(published at https://claude.ai/artifact/MzXsM2aj15TebiRXSGZaHX), the first frame. Round 1 (A Say first, B Run sheet, C Prompter): "C is the most humanized; suggest more mocks please",
and "pass this through the humanizer". Report: `/mnt/project-files/reviews/2026-12-01-presenter/RECS.md`. Built in `src/ui/deck/presenter-window.ts`; test `tests/b12-presenter.test.ts`.

## Traits
- A dark page: the app's look when it is a dark one (Dark, Navy, Black), else Dark.
- Top line: "7 of 15", then the pace against the talk's planned length in words ("On time", "1 min behind" in the caution colour, "2 min ahead"); the talk clock on the right, large. No slide clock.
- Middle, centered top to bottom: the line to say, very large (Inter 500, 40 px in the 1000 x 680 window), then "Ask" in the accent colour and the question, only on a slide where it is asked aloud.
- Foot: "Next" and the next slide's title (serif); "1 more press" at the right while the slide has views to go, nothing on the last.
- Nothing else on screen: no title, no slide line, no Do line, no background, no sources (they stay on paper), no buttons (the clicker and the arrow keys move the talk).
- Text only (no picture of the slide). Sizes follow the window (vh and vw), so a bigger window reads from further away.
- A new slide fades in (320 ms). When the link to the talk drops, the slide stays, the clock dims and the foot says "Not connected to the talk".
- Words passed through the human-writer pass.

## Rejected
- Round 1 A "Say first" (my recommendation) and B "Run sheet": not picked; C was "the most humanized".
- Round 2 C2 (Light), C3 (the next slide's say line under a hairline, my recommendation), C4 (the case in small type), C5 (a line of background), C6 (a pace bar): not picked.
- The window before 1 Dec: title, slide line, Do, Next box, Say, Background, question box, sources and Back/Next buttons in one scrolling column ("presenter view is just broken").
