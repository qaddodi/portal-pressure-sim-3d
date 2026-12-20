# sideways view pill in top bar

Logged: 20 Dec 2026 8:07 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** on an iPhone held sideways (874 x 402, 956 x 440) the view switch stood beside the play bar and ran off the screen (Sinusoid cut by 43 px and 6 px); also at 200 % zoom on a Mac.
**Fix:** his pick (card, 20 Dec): the switch stands in the top bar's free middle, 8 px left of the Show pill (Dock.tsx writes its place; app-11-deck-visuals.css), the dock is centred. Where the gap is too narrow (720 x 450) it keeps its place above the dock; with the Tests side card open it is above the dock as before.
**To test:** sideways iPhone, free view in each of the four views; open Tests; `node --test tests/headings-outline.test.ts`.
