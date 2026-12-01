// The tutorial (docs/tutorial.md): two PDFs built from tutorial/ by `npm run tutorial` and served beside the beta guides under /guides/. A phone gets the
// iPhone-sized one, everything else the Letter one. Not held offline (scripts/pwa.mjs leaves guides/ out), so it opens in a new tab from the server.
import { deviceClass, isPhone } from '../layout/device.ts';

export const TUTORIAL_FILES = { letter: 'guides/tutorial.pdf', phone: 'guides/tutorial-iphone.pdf' } as const;

/** Where the Tutorial row of Help leads on a screen this size. */
export function tutorialHref(w: number, h: number, base: string = import.meta.env?.BASE_URL ?? '/'): string {
  return `${base}${isPhone(deviceClass(w, h)) ? TUTORIAL_FILES.phone : TUTORIAL_FILES.letter}`;
}

export function openTutorial(): void {
  window.open(tutorialHref(window.innerWidth, window.innerHeight), '_blank', 'noopener');
}
