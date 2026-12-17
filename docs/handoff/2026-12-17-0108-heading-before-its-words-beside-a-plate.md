# A block's heading never prints after its own words beside a plate (notes, kind J)

Logged: 17 Dec 2026 1:08 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it). Status: pushed, not yet seen

**Problem:** On TIPS p2, block 3's words ("Bare stents failed often...") printed beside the Fig 3 plate, while block 3's heading came overleaf. The text beside the "Sources:" line ran straight into them (core 12 review, kind J).
**Fix:** `besideMore` treated a block top that holds the heading and a chart as if it were a figure: it let the top wait and laid the words after it. Now such a top is taken apart (`headAhead`). The heading goes on in the stream with its words, and only its chart waits. If no words can stand under the heading, the stream stops there. In the real render of the 11 core talks, only TIPS and HVPG pages changed. HVPG keeps its page count and gaps. TIPS gains a page (15 to 16) and a 52 mm gap on p3, because block 3 now opens p3 whole instead of splitting.
**To test:** Print notes, TIPS pp. 2 and 3: block 3's heading comes before its words.
