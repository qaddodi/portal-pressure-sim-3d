// The order a talk plays its slides in, against the original order. A review may move a slide (`MOVES` below: the owner, 27 Nov 2026, put the HVPG talk's PPG slide after its two EUS slides);
// everything the original recorded for a talk (the original numbers, the inventory) stays in the original order and is joined to the talk by slide id through these two functions, never by position.
/** The slides a review moved: [talk, slide, the slide it now follows]. (The 3D files hold the talks now; this list is only for joining the original recorded rows to them by slide id.) */
// (The HVPG talk's own 'how-ppg' slide, added in 3D between the EUS ladder and the PPG slide, comes before the PPG slide: the second entry, applied after the first.)
const MOVES = [['hvpg', 'ppg', 'eus-ladder'], ['hvpg', 'ppg', 'how-ppg'], ['ascites', 'tips', 'path-asc'], ['albumin', 'macht', 'answer']];

/** The slide ids of a talk in play order, from the ids in the original order. */
export function playOrder(deck, ids) {
  const out = [...ids];
  for (const [, from, to] of MOVES.filter((x) => x[0] === deck)) {
    if (!out.includes(from) || !out.includes(to)) continue;
    out.splice(out.indexOf(from), 1);
    out.splice(out.indexOf(to) + 1, 0, from);
  }
  return out;
}

/** Rows that carry a slide `id`, in the original order, put in the order the talk plays (rows already in play order stay as they are). */
export function inPlayOrder(deck, rows) {
  if (!rows) return rows;
  const by = new Map(rows.map((r) => [r.id, r]));
  const ids = playOrder(deck, rows.map((r) => r.id));
  return ids.map((id) => by.get(id));
}
