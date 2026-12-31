// The recipient's weight, for the graft-to-recipient weight ratio alone: the engine has no weight, so nothing else moves with it.
// It starts at 70 kg, the adult the model is fitted to (Mohammad, 31 Dec 2026).
import { create } from 'zustand';

export const WEIGHT_KG = { min: 40, max: 130, step: 1, start: 70 } as const;
export const useRecipient = create<{ kg: number }>(() => ({ kg: WEIGHT_KG.start }));
export const recipientKg = (): number => useRecipient.getState().kg;
export const setRecipientKg = (kg: number): void => { if (kg !== recipientKg()) useRecipient.setState({ kg }); };
/** Graft weight over recipient weight, per cent (1 mL of liver is 1 g). */
export const weightRatio = (ml: number, kg: number = recipientKg()): number => ml / (kg * 10);
