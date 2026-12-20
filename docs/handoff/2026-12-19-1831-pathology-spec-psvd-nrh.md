# Pathology spec: NRH row added, PSVD row follows the new lobule

Logged: 19 Dec 2026 6:31 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** `tests/pathology-spec.test.ts` was red at the tip: the new `nrh` preset had no row in docs/pathology-spec.md, and the `psvd` row still said the tract channel leads, while the lobule now draws PSVD as narrowed venules (tract area 0.00).
**Fix:** a table row and a JSON row for nrh (septa-free nodules, normal pressures and spleen, from the preset's own note and nrh-field.md) and psvd's `lead` set to none; decision 6 in the spec records it as not his ruling. No code or engine change.
**To test:** `node --test tests/pathology-spec.test.ts`. Needs his word: whether PSVD should also show periportal scar (his 22 Nov cell said tract leads).
