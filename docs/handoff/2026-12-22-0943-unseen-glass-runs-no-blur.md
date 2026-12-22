# Unseen glass runs no blur

**Problem.** Glass faded to nothing still declared a live blur: the two over-figure notes on every screen, the top bar's and dock's faces in every talk, the Tests layer a talk puts away.

**Fix.** Those boxes drop `backdrop-filter` once unseen (glass.css). Visible glass is unchanged. Chromium, iPhone size, talk slide: screenshots identical with the figure still. Gain on Safari is not measured.

**To test.** iPhone, any talk: cards look as before. ?perf, Bench: "as set" against "blur off" is the blur's whole cost.

Pushed, not yet seen.
