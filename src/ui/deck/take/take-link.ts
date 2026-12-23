// The address the closing slide's code carries: this copy of the app, asking for the take-home page of one talk (?take=<id>).
export const takeLink = (deckId: string, from: string): string => {
  const u = new URL('./', from);
  u.search = `?take=${encodeURIComponent(deckId)}`;
  return u.href;
};
