// The audit's judge of a question's feedback, pure: what the card shows after an answer (read from the page, capture-choices.ts readFeedback) in, a problem line out ('' when it agrees).
// Light on purpose (no store, no page): the walk, the snapshot method and a Node test (tests/answer-judge.test.ts, tests/answer-isolation.test.ts) all judge with this one function.
// Build 9ccf7294 judged 150 right answers "wrong" because the card then held one `.pz-int-said` per option (hidden sizers first) and the judge read the first, the sizer of option 1, which
// carries no `data-right`. One feedback block, and the chosen option's own cell inside it, is now the rule: a count other than one is a finding of its own, never a reading of the wrong block.

/** What the card shows for the answer taken. */
export interface FeedbackRead {
  /** how many `.pz-int-said` blocks the question holds (exactly one) */
  blocks: number;
  /** its `data-right` ("true", "false", or null when the card does not say) */
  said: string | null;
  /** the first line of the chosen option's own feedback cell (verdict and reason), or '' when there is none */
  line: string;
}

/** The authored question as far as the judge needs it. */
export interface AskedOptions { options: readonly { text: string; why: string; right?: boolean }[] }

/** What is wrong with the feedback the card shows for option `index` against what the slide authored: '' when it agrees. The card's first words are "Right." or "Not quite." and it carries
 *  `data-right`; both must be the authored answer, and the line must hold that option's own reason. */
export function judgeFeedback(c: AskedOptions, index: number, read: FeedbackRead | null): string {
  const opt = c.options[index];
  if (!opt || !read) return `the card shows no feedback for option ${index + 1}`;
  if (read.blocks !== 1) return `the card holds ${read.blocks} feedback blocks for option ${index + 1}, not one: the audit cannot tell which it reads`;
  const want = opt.right === true, name = `option ${index + 1} "${opt.text}" is ${want ? 'right' : 'wrong'} as authored`;
  if (read.said !== String(want)) return `${name}, the card says ${read.said === 'true' ? 'right' : read.said === 'false' ? 'wrong' : 'nothing'}`;
  if (!read.line) return `${name}, the card shows no line for the option taken`;
  if (!read.line.startsWith(want ? 'Right.' : 'Not quite.')) return `${name}, its feedback line reads "${read.line.slice(0, 40)}"`;
  if (!read.line.includes(opt.why)) return `option ${index + 1} "${opt.text}": the card's feedback is not the authored explanation of that option`;
  return '';
}
