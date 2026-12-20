# preview-review-instruments-motion-and-keys

Logged: 20 Dec 2026 3:07 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem**

A pinned FibroScan mixed one patient's stiffness with the live patient's platelets and spoken interpretation. In a transition test, the slide had 14.4 kPa and 165K platelets while the live model had 90K. The bar read “CSPH not ruled out” instead of “CSPH ruled out.”

A page shortcut could play the model under a menu. A held presentation key could toggle blackout repeatedly, Search could tab to a result outside the intended tab order, and the hidden stent lens stayed reachable. A page animation could delay a camera draw by one frame, while a camera request could bypass a covering sheet's redraw limit.

**Changes**

FibroScan uses the active slide record for stiffness, platelets and context, and switches them together when the slide goes live. No model or cutoff changed. The clock decides whether to draw after the camera phase and before rendering. Menus keep their keys, hidden controls stay out of keyboard navigation, and held commands fire once.

Removed the FibroScan and audit-card-layout quarantine entries after reproducing the obsolete source checks. Tests now render the panes, read the SVG and accessible labels and check the marker size at two body sizes. The dial's rounded visual severity can still disagree with its unrounded accessible label just below 12 and 20 mmHg. This needs a separate clinical display decision.

**To test**

Run node --test tests/fibro-slide-context.test.ts tests/audit-card-layout.test.ts tests/figure-dirty.test.ts tests/dialog-shell.test.ts tests/layers.test.ts tests/b12-presenter.test.ts tests/measure-tabs.test.ts. Open Search and cycle Tab and Shift+Tab. Hold B during a talk. Open Doppler's vessel menu and press Space. Compare a pinned FibroScan, a live adjustment and the return to the slide.
