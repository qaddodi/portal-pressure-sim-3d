# figure mode keys

Logged: 30 Dec 2026 1:01 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "can we have a shortcut keyboard to allow me to control the figure on a slide? ... rotate the figure and zoom and pan and stuff without changing the slide". He picked a V-key figure mode, look A (keys in the talk bar).
**Fix:** V in a talk turns on figure mode: arrows turn and tilt, Shift+arrows move, = and − zoom, 0 the slide's view, V, Esc or Done off; Space, Enter and Page keys still change slides and end it (docs/approved/figure-mode.md). Mouse and touch stay held.
Also fixed on the way: a slide step onto the same camera shot brought the turn home but not the tilt (camera/rig.ts homeTurn).
Known: after turning, a name can keep its shorter wording (LRV without "+98% vs healthy") until the next slide: the labels' own preference for the form they last had.
**To test:** start Gastric varices, slide 3, press V, then the arrows, =, 0, Esc, Space. `node --test tests/figure-mode.test.ts`.
