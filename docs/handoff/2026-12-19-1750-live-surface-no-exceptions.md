# live-surface-no-exceptions

Logged: 19 Dec 2026 5:50 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** three more live surfaces still pushed their numbers through React: the comparison line under the Tests head and the beat card's header kept a JSON snapshot of what they print, and the case's travel card read the whole case store while the days ran.
**Fix:** all three are on the shared number writer (`src/ui/live/`): the labels and the card's rows are the layout, each figure and word is a slot; the Doppler options key is six joined values, not JSON. Lint rule `live-surface` now has no tolerated hits (it is out of the touched-lines list): any JSON snapshot or store hook with no selector in a live surface's `.tsx` fails.
**To test:** `node --test tests/live-panes.test.ts`; on a device pin a moment (the line under the head follows the model), open a beat slide (header numbers tick), and play a case (the travel card counts days left).
