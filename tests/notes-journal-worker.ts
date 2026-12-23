// One worker of tests/notes-journal-suite.ts: lays a talk and judges it by every journal rule, so only plain words and numbers go back.
import { layTalk, type PaperName } from './notes-model-dom.ts';
import { RULES } from './notes-journal-rules.ts';
import { planOf } from './notes-golden-plan.ts';
import { serve } from './helpers/pool.ts';

export type Job = { id: string; paper: PaperName };
export type Judged = { id: string; paper: PaperName; sheets: number; blank: number[]; plan: string; faults: Record<keyof typeof RULES, string[]> };

serve<Job, Judged>(async ({ id, paper }) => {
  const t = await layTalk(id, paper);
  const faults = Object.fromEntries(Object.entries(RULES).map(([k, rule]) => [k, rule(t)])) as Judged['faults'];
  return { id, paper, sheets: t.sheets.length, blank: t.blank, plan: planOf(t), faults };
});
