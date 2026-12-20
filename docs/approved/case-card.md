# Case card

**3 Dec 2026, Mohammad ("center CASE", "should we make the word CASE centered?"):** the small "CASE" kicker is centred over the centred case words.

- Code: `.pz-case .pz-case-tag` in src/ui/styles/app-04-presenter.css (`align-self: center`). One path: CaseCard.tsx, every deck, slide and device.
- Cause: `.pz-site { align-self: flex-start }` (base-overrides.css) came later in the bundle than `.pz-case-tag` (same specificity) and won.
- Unchanged: card size, fonts, spacing, the words. Other kickers (left-aligned text) stay left.
