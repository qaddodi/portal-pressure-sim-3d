// What Copy feedback report adds on any copy, the live site included (the packet/feedback.js; bible review 19 Nov 2026, 7.5): the whole packet of the screen's self-checks as text to copy.
// Loaded only when the Settings row or the crash note's Copy report is tapped (a lazy chunk; the live site never loads it otherwise). Reads the screen once, on that tap; nothing is sent by the app.
import { packetNow, stateNow, buildInfo } from './sources.ts';
import { thisVersion } from '../../../boot/release.ts';
import { stateLink, baseOf } from '../../shell/share-state.ts';
import { packetText } from '../core/packet.js';

export interface Feedback { full: string; findings: number; /** address that restores the app now */ link: string; /** the preview pill's text and the release */ build: string }

/** The packet text for the screen as it is now, with the link back to it. Never throws (null when the screen cannot be read). */
export async function readFeedback(): Promise<Feedback | null> {
  try {
    const p = await packetNow();
    const b = buildInfo();
    const build = `${thisVersion() ? `v${thisVersion()} · ` : ''}${b.badge} · ${b.release}`;
    return { full: packetText(p), findings: (p.findings as unknown[]).length, link: stateLink(stateNow(), baseOf(location)), build };
  } catch { return null; }
}
