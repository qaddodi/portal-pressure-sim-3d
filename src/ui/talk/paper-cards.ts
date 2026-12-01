// The cards that print from a recording (the Doppler's spectrum): the printed notes register how each is drawn on paper (deck/notes-charts.ts, a chunk of its own with the model that draws it),
// and the data card asks here when it is rendered for paper. Nothing registered, nothing printed: the first load holds none of the models.
import type { ReactNode } from 'react';

export interface PaperCard { deckId: string; slideId: string; tool: Record<string, unknown>; fp: Record<string, unknown> | null }
type Printer = (c: PaperCard) => ReactNode;
const printers = new Map<string, Printer>();
export const registerPaper = (kind: string, p: Printer): void => { printers.set(kind, p); };
export const paperOf = (kind: string): Printer | undefined => printers.get(kind);
