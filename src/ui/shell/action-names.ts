// One name per action (3 Dec 2026, learner-language review item 3: the copy-link action had four names, the lobule three, and so on). A card, a menu, a Search row, a toast and a guide that
// name one of these say the `long` word, or the `short` one where the room is small; tests/one-name.test.ts reads every learner string for the names this table retired.
export interface ActionName { long: string; short: string; retired: readonly string[] }
export const ACTION_NAMES = {
  copyLink: { long: 'Copy link to this view', short: 'Copy link', retired: ['Copy share link', 'Copy the link to reopen'] },
  lobule: { long: 'Open the lobule', short: 'Lobule', retired: ['Open the lobule view'] },
  sinusoid: { long: 'Open the sinusoid', short: 'Sinusoid', retired: ['Zoom into the sinusoid'] },
  removeShunt: { long: 'Remove shunt', short: 'Remove', retired: ['Take down shunt'] },
  endoscopy: { long: 'Endoscopy', short: 'Scope', retired: ['Endoscope'] },
  undo: { long: 'Undo the last change', short: 'Undo', retired: ['Undo (back one change)', 'Back one change on the timeline'] },
  guide: { long: 'Guide and shortcuts', short: 'Help', retired: ['Guide & shortcuts', 'Guide and Keyboard shortcuts'] },
  appearance: { long: 'Appearance: light or dark', short: 'Appearance', retired: ['Light / dark theme'] },
} as const satisfies Record<string, ActionName>;
