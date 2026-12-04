// Deep links, for a syllabus or a class page, as the 2D app reads them (main.js openDeepLink):
//   ?script=<id> (&slide=<n>) (&slideId=<slide id>)   opens that talk at that slide (the first when absent); a slide id wins where the talk still has it, so a link made
//                               before the talk was edited opens the slide it named (4 Dec review E-13); the number is the 2D app's and the fallback
//   ?preset=<id>                opens that patient in free play
//   ?home=explore|present       opens the menu, at Patients or at Present
// `script` wins over `preset`, which wins over `home`. A mistyped link never opens a different patient: it says so and opens Patients, searching for the link's first word.
export interface DeepLink { script?: { id: string; slide: number; slideId?: string }; preset?: string; home?: 'present' | 'patients' }

export function parseDeepLink(search: string): DeepLink {
  const q = new URLSearchParams(search);
  const get = (k: string) => q.get(k) || null;
  const script = get('script');
  if (script) {
    const slide = Math.max(0, (parseInt(get('slide') ?? '', 10) || 1) - 1), slideId = get('slideId')?.slice(0, 120);
    return { script: slideId ? { id: script, slide, slideId } : { id: script, slide } };
  }
  const preset = get('preset');
  if (preset) return { preset };
  const home = get('home');
  if (home) return { home: home === 'present' ? 'present' : 'patients' };
  return {};
}

/** The first word of a mistyped id, the search the Patients list opens with (at most 40 characters). */
export const queryFromId = (id: string): string => id.split(/[-_\s]/).find(Boolean)?.slice(0, 40) || '';
