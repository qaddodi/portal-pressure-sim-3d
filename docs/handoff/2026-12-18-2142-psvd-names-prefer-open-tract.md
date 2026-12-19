# psvd names prefer open tract

Logged: 18 Dec 2026 9:42 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** in the PSVD Lobule the tract names (Portal venule 25.0 and the rest) could stand on the plugged tract, naming a venule that has no lumen.
**Fix:** `labelledTriad` takes the lowest tract whose venule is open (`shutTracts`, tract-venule.ts, passed as `shut` by LobuleCaptions, part of the layout signature); a shut tract only when no other is in view. No change when no tract is shut.
**To test:** PSVD patient, Lobule, iPhone: the names stand with an open tract. `node --test tests/scene-lobule-captions.test.ts`. Render: /mnt/project-files/psvd-lobule-fix-19dec/names-iphone-gross.png.
