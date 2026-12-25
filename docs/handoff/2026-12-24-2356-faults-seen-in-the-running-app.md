# faults seen in the running app

Logged: 24 Dec 2026 11:56 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** faults found by the 24 Dec review of the running preview (findings-live 1, 2, 8, 11, 12).
- The spleen talk's case card printed one patient (79K, 16.2 cm, HVPG 10.5) and the next card another (41K, 17.5 cm, 13.9).
- A slow menu read reloaded the page and lost the deep link that had opened it.
- Offline, a talk or menu that was not saved said "reload".
- The liver card's "FHVP" stood under its close button; the bare TIPS drawing's numbers had no unit.
- The chart sheet said each single series' name twice; "Sinusoids" was struck through by the sinusoid strands.
- The phone remote, presenter window and audit pages preloaded the figure data they never use.

**Fix:** root causes.
- A held question no longer feeds live numbers to the cards; the case card waits for the slide's own state.
- A stalled read says "still loading" and never reloads; a link is kept until it has landed, and the open menu survives a reload.
- One wording for a file not saved offline; two lazy 3D parts no longer throw when they cannot be fetched.
- The caption clears the close button; the middle gate number carries cm/s or mmHg where no chart names it.
- A lane of one series prints the number alone; a label clears the whole strand bundle it names.
- The figure preloads sit in a template that only figure pages take.

**To test:** spleen talk slides 2 and 3 show one patient; `?home=present` on a slow line keeps its menu; open the liver card; put in a TIPS.
`node --test tests/question-patient-ahead.test.ts tests/build-pill.test.ts tests/circuit-width.test.ts tests/charts-stent.test.ts`
