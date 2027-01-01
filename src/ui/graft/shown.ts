// Whether the living-donor graft's screens are on offer (Mohammad, 1 Jan 2027: "too much for learners"): only with the switch in Settings on, or while the
// patient has a graft or came with one. Treat, Tests and Search all ask here.
import { useSettings } from '../../state/settings.ts';
import { currentParams, presetBase, useParamsTick } from '../action/params.ts';
import { isGraft } from './transplant.ts';

export const graftShown = (): boolean => useSettings.getState().graftTools || isGraft(currentParams()) || isGraft(presetBase());
/** The same, drawn again when the switch or the patient changes. */
export function useGraftShown(): boolean { useParamsTick(); useSettings((s) => s.graftTools); return graftShown(); }
/** Ligation outside a graft is being looked into first (his words, 1 Jan): to offer it on its own, answer true here. */
export const ligationShown = (): boolean => graftShown();
