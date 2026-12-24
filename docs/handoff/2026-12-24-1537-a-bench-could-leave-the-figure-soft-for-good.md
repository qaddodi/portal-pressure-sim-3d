# a bench could leave the figure soft for good

Logged: 24 Dec 2026 3:37 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his phone drew the figure at 1x (soft) though he never chose Soft. ?perf's Bench sets 1x for one step "for this visit only", but any settings change
(the look, a preset) saved every current value, the visit's ones too, so it became his saved setting. He also copied Bench results before they were finished, three times.
**Fix:** root cause in state/settings.ts: a save writes the saved values of anything set for this visit only, until the person chooses that switch. A save made before this
with Soft and Sharp while moving on is read as Standard once. The Bench's panel says which step it is on and the time left, says when it has finished, and Copy waits for that.
**To test:** open the preview on the phone: the figure is sharp again (Settings, More, Figure detail reads Standard). With `?perf`, tap Bench, tap Copy part way (nothing is copied,
the panel says how long is left), wait for "Bench finished", Copy.
