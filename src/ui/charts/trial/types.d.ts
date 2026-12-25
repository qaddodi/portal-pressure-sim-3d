// What trial-fit.generated.js reads of the patient and what it answers. Types only.
import type { TrialEntry } from './trials.generated.ts';

export type Varix = { d?: number; present?: boolean; redWale?: boolean; grade?: { label?: string } };
export type Ascites = { grade?: number; volume?: number; totalProtein?: number };
/** The engine's metrics, as far as an entry rule reads them. */
export type Metrics = {
  hvpg?: number | null; hvpgValid?: unknown; varix?: Varix; gastricVarix?: { d?: number; present?: boolean }; ascites?: Ascites; bleeding?: boolean;
  spleen?: { platelets?: number };
};
export type Params = { cirrhosis?: number; albumin?: number; diuretics?: boolean; tips?: { on?: boolean } };
/** What a case author or the session knows that the model does not. */
export type Facts = { decompensated?: boolean; source?: string };
export type State = 'yes' | 'no' | 'na';
export type Test = (r: TrialEntry, m: Metrics | null | undefined, p: Params | null | undefined, facts?: Facts | null) => [State, string | null];
export type Row = { rule: string; state: State; value: string; defining: boolean; context?: boolean; source?: string | null; test?: string | null; need?: string };
export type Fit = { verdict: 'fits' | 'no' | 'unknown'; rows: Row[]; met: number; of: number };
