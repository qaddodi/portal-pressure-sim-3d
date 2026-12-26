# printed notes three page changes

Logged: 25 Dec 2026 6:18 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** printed notes left blank paper round five-panel pictures and full-page pictures, and words waited to start level with a lower picture. He picked all three sample changes (card "All three", 25 Dec).
**Fix:** five-panel groups widen to two a row into a sheet's blank after the pages are laid (`notes-side.ts`); the words ending a section come up over a picture alone on its sheet (`wordsUp`); words beside a lower picture start in the short column over it, and the next heading may follow them (`tryPlate`). All 44 talks laid again; limits lowered where a talk came under, none raised. A widened group does not change which laying is picked, and where words that did not wait end a talk on a short last page they wait there (`rule.wait`).
**To test:** print notes for Stiffness (page 3), Presinusoidal (page 5) and Pregnancy (page 6). `node --test tests/notes-figure-group.test.ts tests/notes-pages.test.ts`.
