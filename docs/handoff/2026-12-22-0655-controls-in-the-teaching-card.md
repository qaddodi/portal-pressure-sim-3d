# Teaching card on top: the controls stand in the card, no bar

Logged: 22 Dec 2026 6:55 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem** (Mohammad, 22 Dec): "That top pill is now taking a big space." He picked A of three mocks (`/mnt/project-files/slim-bar-mocks-22dec/`).

**Fix:** with Teaching card on top on, Back, the count, Next, Settings and Exit stand bare in the teaching card's top line, at one place on every slide (`plan.ts` barOf, headFoot). The talk's tab moves to the left; five long names have a short form there on an iPhone (`outline.ts` SHORT_TAB), and a slide about two levels names the first. The legend stands bare on the figure at the lower left, glides with the instrument card, and the names keep off it (`key-dock.ts` on-figure, keyFoot). The figure gains about 42 px on an iPhone. Off, nothing changes.

**To test:** turn the setting on, step through Ascites on an iPhone, tuck the instrument card, and open the slide list and Settings from the card.
