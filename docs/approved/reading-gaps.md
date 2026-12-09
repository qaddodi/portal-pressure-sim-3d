# Readings in a line: no gap after a short value

Owner, 9 Dec 2026 (capture 9369d93e, Meso-Rex 8): "do all 5 yes", which approved suggestion 1: a reading's box in a line eases to its own value, so "92%" and "6%" have no gap after them.

Rule (src/ui/cards/roll-reserve.ts `readingsEase`, Line `eases`, TeachingCard): where a slide's only controls are compare buttons that move the model and the line is one shared paragraph, each reading's box takes the shown value's width as it rolls (easeWidth, the words beside it glide). Where every button has its own paragraph (`readingsApart`), a slider, strain or time-lapse takes a reading far, the old rules stand (own width, or the widest). A reading not yet in keeps its typical width so its arrival does not re-wrap the line.
A narrower box can only shorten a line, never lengthen it, so the card's locked height holds.

Rejected: holding room for the widest another button gives ("92%   of normal" held the room of 125%).
Tests: tests/roll-reserve.test.ts, tests/line-stop-gap.test.ts.
