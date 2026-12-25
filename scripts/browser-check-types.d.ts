// The shapes scripts/browser-check.mjs passes around. Playwright is not a dependency here, so its handles have no types (page-globals.d.ts).
export type Handle = any;
export type Options = {
  browser: string; dist: string; url: string | null; sizes: string[]; talks: string[];
  slides: number; cap: number; lanes: number; shots: string; json: string | null;
};
export type Card = { name: string; x: number; y: number; w: number; h: number };
export type Screen = { moving: boolean; cards: Card[]; bad: string[]; at: string };
export type Fault = { tag: string; step: string; line: string; shot: string; times: number };
export type Share = { tag: string; label: string; at: string; drawn: number; clear: number; cards: number[][] };
export type Result = { browser: string; faults: Fault[]; steps: string[]; shares: Share[] };
export type Check = (label: string, how?: { talk?: boolean; figure?: boolean; ms?: number }) => Promise<unknown>;
export type Walk = { page: Handle; check: Check; found: (kind: string, text: unknown) => void; go: (query: string) => Promise<unknown> };
export type Job = { size: string; name: string; run: (at: Walk) => Promise<void> };
