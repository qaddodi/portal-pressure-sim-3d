// What a card's readings carry of the two reasons an HVPG is not shown (a blocked hepatic vein, a stent in: engine/hv-flag.ts), at this slide or another's (`at`).
// A card holds a `read`, not a fingerprint: this is what it hands `hvpgGone` and `readingGone`.
import { HV_VALID_KEY, EUS_VALID_KEY } from '../cuts.ts';

type Read = (k: string, at?: string) => number | null | undefined;
export const goneReadings = (read: Read, at?: string): Record<string, number | null | undefined> => ({
  [HV_VALID_KEY]: read(HV_VALID_KEY, at), [EUS_VALID_KEY]: read(EUS_VALID_KEY, at), stentFlow: read('stentFlow', at), tipsFlow: read('tipsFlow', at), dipsFlow: read('dipsFlow', at),
});
