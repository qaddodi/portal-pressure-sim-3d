// The desktop Chart's side column folds away while nothing has happened and no one asked for it (B2, owner's pick A, 11 Dec 2026). Two rules, written once so the card and its test read the same:
// it is folded only on the desktop layout (a phone has pages, never a column), while the story is empty and `side` (a hand's tap on Story or What to graph, or openChart) is off; and it opens
// by itself, and stays open (`side` is set), the moment something is recorded.
export const sideFolded = (compact: boolean, side: boolean, empty: boolean): boolean => !compact && !side && empty;
export const sideOpensItself = (compact: boolean, side: boolean, empty: boolean): boolean => !compact && !side && !empty;
