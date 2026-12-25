// "Figure for a paper" (Settings, under Capture screen; docs/approved/paper-figure.md): the four choices and the page's words.
import { create } from 'zustand';

export type Width = 'one' | 'two';
export type Panels = 'patient' | 'healthy';
export type Labels = 'names' | 'numbers' | 'pressures' | 'none';
export type FileKind = 'png' | 'tiff';
export interface PaperChoice { width: Width; panels: Panels; labels: Labels; file: FileKind }
export const PAPER_DEFAULT: Readonly<PaperChoice> = { width: 'two', panels: 'patient', labels: 'names', file: 'png' };

/** Kept for the visit only: a figure is made now and then, and each one is chosen afresh. */
type State = PaperChoice & { busy: boolean; set(p: Partial<PaperChoice & { busy: boolean }>): void };
export const usePaper = create<State>((set) => ({ ...PAPER_DEFAULT, busy: false, set: (p) => set(p) }));

export const PAPER = {
  title: 'Figure for a paper', hint: 'The figure alone on white, at a journal column’s width, 600 dpi',
  save: 'Save figure', saving: 'Drawing the figure…', saved: 'Figure saved.', shared: 'Figure shared.', ready: 'Figure ready to share.',
  notShared: 'Nothing was sent.',
  failed: 'Couldn’t draw the figure. Try again in a moment.', share: 'Share', copyLegend: 'Copy legend', copied: 'Legend copied.', copyFailed: 'Couldn’t copy the legend from here.',
} as const;

export const ROWS: readonly { key: keyof PaperChoice; label: string; options: readonly { value: string; label: string; title: string }[] }[] = [
  { key: 'width', label: 'Width', options: [
    { value: 'one', label: 'One column', title: '90 mm wide' }, { value: 'two', label: 'Two columns', title: '190 mm wide' }] },
  { key: 'panels', label: 'Panels', options: [
    { value: 'patient', label: 'This patient', title: 'The patient on screen' }, { value: 'healthy', label: 'Beside healthy', title: 'A healthy adult (A) beside the patient on screen (B)' }] },
  { key: 'labels', label: 'Labels', options: [
    { value: 'names', label: 'Names', title: 'Vessel and organ names' }, { value: 'numbers', label: 'Numbers', title: 'Numbers with a key below' },
    { value: 'pressures', label: 'Pressures', title: 'Model pressures and gradients' }, { value: 'none', label: 'None', title: 'The figure alone' }] },
  { key: 'file', label: 'File', options: [
    { value: 'png', label: 'PNG', title: 'PNG at 600 dpi' }, { value: 'tiff', label: 'TIFF', title: 'TIFF at 600 dpi, LZW' }] },
];
