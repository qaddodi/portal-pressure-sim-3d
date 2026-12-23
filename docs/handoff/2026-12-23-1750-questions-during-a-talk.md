# questions during a talk

Logged: 23 Dec 2026 5:50 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his pick, "All three, Find first" (23 Dec), from the review of the app on stage. In a talk, Search put another patient or a treatment under the slide's own card, so the card and the figure disagreed. Carvedilol's slide 8 drew its chart from its final values at day 0. From the phone nothing off the talk could be found, a slide's own buttons only enlarged the card, and Finish dropped the room into the app.
**Fix:** a patient, a treatment, days ahead or a slide of any talk opens as an aside (`src/ui/deck/aside.ts`, `useUi.aside`): its own slide, and Back, the count, Esc or the phone's "Back to slide 5" return to the slide, its patient and its view, with the clock still running. The chart of a slide cut into parts starts from the state before its first part (`stateBefore`). Phone: Find, the slide's own controls, the closing answers, Take questions. The remote's PROTOCOL is 2.
**To test:** Carvedilol, slide 5, with the phone in: Find, "tips 8", then Back to slide 5; press Strong; on the last slide open an answer and press Take questions. On the computer: `/`, a patient's name, Enter, then Esc. Slide 8: the chart starts at day 0's values.
