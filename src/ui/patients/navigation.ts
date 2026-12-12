// Which patient choice is the newest (12 Dec 2026 outside review, H2). Every way of changing the patient takes a ticket when it is ASKED FOR, before any wait: a tap in the menu, a command, a link
// pasted into the address, a restart. A choice that has to wait (a link's patient is saved first, a case asks, a session is kept) checks its ticket after each wait, and one that has been overtaken
// does nothing more: no patient, no settings, no camera. The engine's own load counter (patients/index.ts loadGen) is taken late, so a slower earlier choice could otherwise be the last to reach it
// and win over the one the learner made after it.
let latest = 0;
/** Take a ticket now; the function says whether it is still the newest choice. */
export function beginNavigation(): () => boolean {
  const mine = ++latest;
  return () => mine === latest;
}
