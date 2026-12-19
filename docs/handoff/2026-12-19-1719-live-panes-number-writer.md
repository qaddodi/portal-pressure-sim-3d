# live-panes-number-writer

Logged: 19 Dec 2026 5:19 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the Kidney, Doppler, Endo, Fibro and Abdomen live panes took the engine's view as a JSON string, parsed it, and re-rendered the whole pane at engine rate; their chart labels and hidden tables rewrote just as often (review 19 Dec D-4, D-8, D-16, E-16).
**Fix:** a shared number writer (`src/ui/tests/live/`): React builds each pane's layout once and re-renders only when a layout selection changes (`kidneyShape` and the like); every number, mark and fill is a slot written in place, and chart labels and tables refresh at most once a second. No visual change (the markup rendered before and after matches in 68 pane states); the Abdomen dial now uses `motionDt` (D-11). `live-pane-json` lint keeps JSON snapshots out of the five folders.
**To test:** `node --test tests/live-panes.test.ts`; on a device open each of the five panes, move a slider and check numbers still tick and nothing flickers.
