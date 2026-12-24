// The First pass slides name the blood on the figure (Mohammad, 23 Dec 2026; docs/approved/key-station-labels.md): each place says the stream the lens
// draws most of in that vessel, from the lens's own shares, so a hepatic vein behind an open TIPS says Raw, never Clear. Pure: node judges it.
import type { LensData } from '../lenses/model.ts';
import { STATIONS, curveOf, type Station } from './stations.ts';

/** The streams of the First pass lens in the key's words (blood.js FIRSTPASS), the systemic veins' in full. Blood the artery brought is "Arterial" in a vein:
 *  the vessel's own name, Hepatic artery, stands on the artery only. */
export const STREAM_WORDS = { raw: 'Raw', clear: 'Clear', arterial: 'Arterial', systemic: 'Systemic' } as const;
export type Stream = keyof typeof STREAM_WORDS;
/** A stream is said once it is a quarter of a vessel's blood, and until it is under a fifth (so a pulse never swaps a name). */
export const STREAM_IN = 0.25, STREAM_OUT = 0.2;

/** The streams edge `k` carries as the lens draws it, side by side as it draws them; none where the lens does not colour it. `was`: what it is named for now. */
export function streamsOf(d: LensData, k: number, was: readonly Stream[] = []): Stream[] {
  if (d.lens !== 'firstpass' || !(d.grad[k * 4 + 3]! > 0)) return [];
  // (the lanes are running sums: raw, cleared, unused, hepatic artery; the rest is systemic)
  const at = (j: number) => d.lanes[k * 4 + j]!;
  const share: Record<Stream, number> = { raw: at(0), clear: at(1) - at(0), arterial: at(3) - at(2), systemic: 1 - at(3) };
  return (Object.keys(share) as Stream[]).filter((s) => share[s] >= (was.includes(s) ? STREAM_OUT : STREAM_IN));
}

const PRI = 3;
const from = (id: string): Station[] => {
  const s = STATIONS.find((x) => x.id === id);
  return s ? [{ ...s, id: `stream:${id}`, abbr: null, core: false, node: null, pri: PRI }] : [];
};
/** A collateral with no station of its own: its dot at its middle, last to stand. */
const route = (edge: string): Station[] => {
  const c = curveOf(edge);
  if (!c) return [];
  return [{
    id: `stream:${edge}`, kind: 'vessel', name: '', abbr: null, vessel: edge, pri: PRI - 1, core: false, node: null, dirs: [],
    at: (u, out) => c.getPointAt(Math.min(1, Math.max(0, u)), out), slides: true, u0: 0.5, tone: 'portal',
  }];
};
/** The places a stream is named, one name a row: the first vessel of the row the slide does not name itself. The gut's vein, the two collaterals that
 *  carry its blood past the liver, a hepatic vein, the hepatic artery, the lower cava. `only`: the row is named for this stream and no other. */
const PLACES: readonly { at: readonly Station[]; only?: Stream }[] = [
  { at: [...from('SMV'), ...from('SV')], only: 'raw' }, { at: route('C1a'), only: 'raw' }, { at: route('C3'), only: 'raw' },
  { at: [...from('RHV'), ...from('MHV'), ...from('LHV')] }, { at: from('HA') }, { at: from('IVCI'), only: 'systemic' },
];
export const STREAM_STATIONS: readonly Station[] = PLACES.flatMap((p) => p.at);
export const isStream = (id: string): boolean => id.startsWith('stream:');

/** What a place says: its streams in one phrase ("Clear, arterial"), or null for no name. */
export function streamWord(streams: readonly Stream[], only?: Stream): string | null {
  if (only) return streams.length === 1 && streams[0] === only ? STREAM_WORDS[only] : null;
  return streams.map((s, i) => (i ? STREAM_WORDS[s].toLowerCase() : STREAM_WORDS[s])).join(', ') || null;
}

/** The names now: one a place, each in its stream's words. `named`: whether the slide names that station itself. */
export function streamStations(named: (id: string) => boolean, drawn: (edge: string) => boolean, streams: (edge: string) => readonly Stream[]): Station[] {
  return PLACES.flatMap(({ at, only }) => {
    for (const s of at) {
      if (named(s.id.slice('stream:'.length)) || !drawn(s.vessel!)) continue;
      const name = s.id === 'stream:HA' ? s.name : streamWord(streams(s.vessel!), only);
      if (name) return [{ ...s, name }];
    }
    return [];
  });
}
