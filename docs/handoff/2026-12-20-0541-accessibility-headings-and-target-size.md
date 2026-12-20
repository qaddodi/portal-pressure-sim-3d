# accessibility headings and target size

Logged: 20 Dec 2026 5:41 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the page had no h1 to h3, so a screen reader had nothing to navigate by (Settings, Show, the main menu, Search, a Tests pane, a case slide had no heading; a slide title was an h1 on a panel card and an h2 elsewhere). The Circuit's vessel pick was 20 px across with a mouse.
**Fix:** one outline: h1 the app, h2 each region, panel, menu, dialog and slide, h3 their sections (`src/ui/a11y/headings.tsx`); a drawn title becomes a heading with role and level, nothing moves. Self-check rule `a11y-heading-outline`. The keyboard-walk buttons are 1 px but clipped out of hit testing, so not pointer targets (WCAG 2.5.8); the Circuit pick reach is now 12 px (24 across).
**To test:** `node --test tests/headings-outline.test.ts`; in VoiceOver, rotor > Headings on the free page, Settings, a Tests pane and any talk.
