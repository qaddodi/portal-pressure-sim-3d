// What the address names (a talk's first slide, a patient, a shared view) is set up: the warm-up waits for it, so the splash builds what that picture draws.
import { clock } from '../clock/frame.ts';

/** The most the warm-up waits (real time): a link that never finishes opening holds nothing back. */
export const LINK_WAIT_MS = 6000;
const POLL_MS = 100;
let opened = false;

/** The address has been opened as far as it will be: a talk's first slide has landed, or there was nothing to open, or it could not be. */
export function linkOpened(): void { opened = true; }

/** Resolves once `linkOpened` has been called, or after LINK_WAIT_MS. `beat` says the start is still getting somewhere (boot/ready.ts watchStall). */
export async function whenLinkOpened(beat?: () => void): Promise<void> {
  for (let waited = 0; !opened && waited < LINK_WAIT_MS; waited += POLL_MS) {
    await new Promise<void>((done) => { clock.afterReal(done, POLL_MS, 'link-wait'); });
    beat?.();
  }
}
