# docs-notices-scope

Logged: 20 Dec 2026 5:03 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** (audit of ddd2ddab, H2 and the L-group) the docs said `main` holds only a README (it holds the app, e216ef40); README gave 6,800 tests / 33 min and pre-push "under 2 min"
(tests-status.json: 10,833 / 98 min; pre-push aims for 5); pages.yml called itself the only workflow (bake.yml exists) and said the main gate reads a green full-suite record (release-gate.mjs reads none);
THIRD-PARTY-NOTICES.md left out five runtime packages and carried no MIT text; every localStorage key was shared by /preview/, the live site and any other Pages repo of the account.
**Fix:** the docs now say what is true (nothing about `main` was changed or merged). `scripts/notices.mjs` writes THIRD-PARTY-NOTICES.md from package-lock.json (all 16 runtime packages, each licence text from node_modules;
`tests/third-party-notices.test.ts` fails when the file and the lockfile disagree). Root cause of the storage sharing: one fixed prefix `pps3d.` on a shared origin; `src/state/storage-scope.ts` now puts the page folder in it
(`pps3d@<folder>.`; the plain prefix stays at a site root and in node), the two literal keys (settings, blood) use it, and keys an older build wrote move in once (the first page to load takes them).
Fonts: no Reserved Font Name in any of the four fonts' embedded copyright lines (read from the woff2 name tables), so the subsets need no rename.
**To test:** `node --test tests/storage-keys.test.ts tests/third-party-notices.test.ts`; on a device, change a Setting on /preview/, the live site keeps its own.

## Reports (no behaviour changed)
- **style-src 'unsafe-inline'** (scripts/csp.mjs:17): the page has about 160 `style=` attributes in TSX (91 `style={{}}`) and about 480 `el.style.x =` writes. A CSP without `unsafe-inline` blocks style *attributes* and
  `style=` markup, but not CSSOM writes (`el.style.x =`, `setProperty`), so the TSX attributes and the boot `<style>` block are the work: move each to a class or to a CSSOM write in an effect, and give the boot style a hash.
  The per-frame transform/opacity writes already use CSSOM. Size: a day or two, a visual regression walk on every size. Gain: low (scripts are already hash-locked, no data is entered).
- **frame-ancestors**: browsers ignore it in a `<meta>` CSP, and GitHub Pages sets no headers, so clickjacking protection cannot be had on Pages. A JS frame-buster is the only partial answer; not worth it for a teaching tool with no sign-in.
- **?split=0** (src/decks/split-slides.ts:19): it does NOT restore card paging. It hides the split orbit (the second, healthy liver beside the figure). Card cutting is `SPLIT_PAGES` (decks/overlay.ts), which that flag never reads.
  It is the owner's own 24 Nov "we can remove if it sucks" switch. Recommendation: keep it for now in preview, but compile it out of the live build (`VITE_CHANNEL !== 'live'`, as the debug tools are), so a live address cannot hide a feature; drop it once he decides the orbit stays.
- **Actions pinned to SHAs: not done.** The tags (checkout, setup-node, cache, upload-pages-artifact, deploy-pages) live in repositories this session may not read, so the commit SHAs could not be looked up and none was guessed.
