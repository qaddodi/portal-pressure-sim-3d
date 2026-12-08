// A card verb of type 'panel' is a component with its own controls (the stent editor: B5). The batch that builds it registers it here; until then the card shows no panel.
import type { ComponentType } from 'react';
import { create } from 'zustand';
import { retryImport } from '../../boot/lazy-retry.ts';

const panels = new Map<string, ComponentType<{ id: string }>>();
export function registerPanel(kind: string, view: ComponentType<{ id: string }>): () => void {
  panels.set(kind, view);
  return () => { if (panels.get(kind) === view) panels.delete(kind); };
}
export const panelFor = (kind: string): ComponentType<{ id: string }> | undefined => panels.get(kind);

/** A panel's line for the card's header (the TIPS and DIPS card's three readings stand between its name and its state): a component registered with the panel's own kind. */
const heads = new Map<string, ComponentType<{ id: string }>>();
export function registerHead(kind: string, view: ComponentType<{ id: string }>): () => void {
  heads.set(kind, view);
  return () => { if (heads.get(kind) === view) heads.delete(kind); };
}
export const headFor = (kind: string): ComponentType<{ id: string }> | undefined => heads.get(kind);

// ── The vessel cross-section under a vessel card's Thrombus slider ──
// LumenFigure (the slide instrument's own LumenCard, with the charts' code) is a chunk of its own: the charts are not in the boot entry. A card with this figure is let in only once the chunk is in
// (ActionCard asks `useLumenFigure`), so it lands at its final size and never grows; the preload ladder reads it in when idle (module:lumen-figure).
// The same rule as the stent editor (stent/stent-load.ts).
export type FigureView = ComponentType<{ vessel: string }>;
const useFigure = create<{ view: FigureView | null }>(() => ({ view: null }));
let figurePending: Promise<void> | null = null;

/** Reads the figure's code in (one read however often it is asked; a failed read is tried again on the next ask). Never rejects. */
export function loadLumenFigure(read: () => Promise<{ LumenFigure: FigureView }> = () => retryImport(() => import('./LumenFigure.tsx'))): Promise<void> {
  if (useFigure.getState().view) return Promise.resolve();
  figurePending ??= read()
    .then((m) => { useFigure.setState({ view: m.LumenFigure }); }, (err) => { console.warn('The vessel cross-section did not load.', err); })
    .then(() => { figurePending = null; });
  return figurePending;
}
export const lumenFigureView = (): FigureView | null => useFigure.getState().view;
/** React: the figure's view once its code is in (asks for it when it is not). */
export function useLumenFigure(wanted: boolean): FigureView | null {
  const view = useFigure((s) => s.view);
  if (wanted && !view) void loadLumenFigure();
  return view;
}
export function resetLumenFigure(): void { figurePending = null; useFigure.setState({ view: null }); }
