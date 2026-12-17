# red notes tests premises

Logged: 17 Dec 2026 11:07 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** two notes tests were red at the tip and quarantined. Cover standfirst (notes-captions): the test wanted `text-wrap: balance`, but his 16 Dec ruling (073930e03, "why doesn't the subheading extend to this blank space") made it full measure, no balancing; the heads' hyphen rule had also moved into the one HEADS list. Names face the margin (notes-wrap): after headUp (b15d59621) a sheet of six plain plates is judged best with its plates as centred heroes, so none stood at-l/at-r; the test relied on which version the judge picked.
**Fix:** no src change; headUp stays. Both are stale premises, updated: the standfirst test asserts the full-measure rule and the HEADS hyphen rule; the names test lays each block alone and checks the side wherever words stand beside the figure (and that some plate does). Both quarantine entries removed.
**To test:** `node --test tests/notes-captions.test.ts tests/notes-wrap.test.ts` (the captions file's history test needs the bake cache).
