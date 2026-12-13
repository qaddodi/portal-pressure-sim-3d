// The card and the figure point at each other (rec 84, 1 Dec 2026). A chart's word that names a vessel carries a link key (TextShape.link); pointing at that word lights the vessel on
// the figure with the highlight a pick already uses (scene/highlight.ts `point`), and pointing at a vessel on the figure (or picking it) marks every word with its key on the cards
// on screen. The camera never moves and no card opens or closes. This file is pure: the keys, the vessels each lights, the store, and which words are marked. The listeners and the
// figure's side are link-wire.ts.
import { create } from 'zustand';
import { ROUTES } from './flows/parts.ts';

/** Each link key and the vessels (figure host ids, scene/vessels/network.ts) it lights. The profile's and the ladder's stations are the engine's node ids (the lobule's two ends are the
 *  same stations, so the lobule's Central vein and the profile's Post- mark each other); the flows bar's parts are its own ids, a shunt route by its vessels (flows/parts.ts ROUTES, one source). */
export const LINK_VESSELS: Readonly<Record<string, readonly string[]>> = {
  INT: ['V_INT'],
  CONF: ['PV_TRUNK'],
  RPV: ['PRE_R', 'PRE_L'],
  SIN_R: ['SIN_RR', 'SIN_LL'],
  CV_R: ['POST_R_RHV', 'POST_R_MHV', 'POST_L_LHV'],
  RHV: ['RHV_IVC'],
  IVCS: ['IVC_IS', 'IVCS_RA'],
  artery: ['A_HEP'],
  ...Object.fromEntries(ROUTES.map(([k, , , ids]) => [`r:${k}`, ids])),
};

/** A profile or ladder station's key (the right atrium is a chamber, not a vessel: none). */
export const stationLink = (node: string): string | undefined => (node in LINK_VESSELS ? node : undefined);
/** A flows bar part's key: the portal vein is the profile's PV station; the liver and Other are no vessel. */
export const flowsLink = (id: string): string | undefined => (id === 'portal' ? 'CONF' : id === 'artery' ? 'artery' : `r:${id}` in LINK_VESSELS ? `r:${id}` : undefined);
/** The lobule strip's two ends: the portal tract is the portal venules' station, the central vein the central veins'. */
export const LOBULE_LINK: Readonly<Record<string, string>> = { 'Portal tract': 'RPV', 'Central vein': 'CV_R' };

export interface LinkState {
  /** the key of the word pointed at on a card now (Mac: the pointer over it; touch: pressed and held), or null */
  card: string | null;
  /** the vessel (host id) under the pointer on the figure (Mac), or null */
  figure: string | null;
  /** the vessel (host id) picked on the figure, or null */
  picked: string | null;
}
export const useLink = create<LinkState>(() => ({ card: null, figure: null, picked: null }));
/** The store's only writers (link-wire.ts says what is pointed at and picked). */
export const linkMoves = {
  card: (card: string | null): void => useLink.setState({ card }),
  figure: (figure: string | null): void => useLink.setState({ figure }),
  picked: (picked: string | null): void => useLink.setState({ picked }),
  /** nothing pointed at, on the card or on the figure (the pick stays) */
  release: (): void => useLink.setState({ card: null, figure: null }),
};

/** The keys whose vessels include this host. */
export function keysOfVessel(host: string | null): string[] {
  if (!host) return [];
  return Object.keys(LINK_VESSELS).filter((k) => LINK_VESSELS[k]!.includes(host));
}

/** The keys marked on the cards now: the word pointed at, and every key of the vessel under the pointer on the figure or picked there. Pure. */
export function markedKeys(s: LinkState): Set<string> {
  const out = new Set<string>([...keysOfVessel(s.figure), ...keysOfVessel(s.picked)]);
  if (s.card) out.add(s.card);
  return out;
}

/** The vessels a card's pointed word lights on the figure ([] with none). */
export const vesselsOfKey = (key: string | null): readonly string[] => (key ? LINK_VESSELS[key] ?? [] : []);

/** The classes a linked word wears (charts.css): kept with the chart text layer, which is in the boot entry. */
export { LINK_ON, LINK_QUIET, LINK_WORD } from './text-layer.ts';
