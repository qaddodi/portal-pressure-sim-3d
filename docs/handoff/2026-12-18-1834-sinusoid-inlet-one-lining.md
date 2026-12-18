# sinusoid-inlet-one-lining

Logged: 18 Dec 2026 6:34 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "Abrupt still": at the junction the venule wall ended square against the sinusoid's lining (top and bottom), the dark far-wall band stepped, and a faint vertical line ran through the lumen.
**Fix:** root cause was two meshes butted together with different tones, rows and edges. The inlet lumen now uses the sinusoid's own trough rows and lining fade (WALL.fadeFrom to phi1), takes up the lining's dark edge line as it nears the junction, the wall ends at the shell's own outer edge in the shell's outline, and the flat bands and fibre lines that did not fade are gone or thin to nothing.
**To test:** Sinusoid view, real PSVD patient (preset `psvd`), look at the junction at 3x; a 1 px step in the far-wall band edge may remain.
