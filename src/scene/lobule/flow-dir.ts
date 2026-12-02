// THE ONE SOURCE OF A LOBULE VESSEL'S FLOW DIRECTION (Mohammad, 2 Dec 2026, cirrhosis s/p TIPS: "the inter portal veins are running the other way around, which is OK, but are the arrows pointing in
// the correct direction?"). The lens painted a vessel's colour from its bed's reversal (`rev`, model.ts: orange = reversed) while the chevrons ran on ONE clock whose speed was
// sqrt(clamp(flow, 0.05, 2.5)), a floor that threw the sign away: every chevron in every case pointed and ran the way healthy blood goes, so on a reversed portal vein an orange vessel
// carried arrows that said "forward". Now a vessel's colour and its arrows both read the same signed flow of the same bed, named here once.
import type { LobuleModel } from './model.ts';

/** A lobule bed (model.ts `rev`, `Qs`). */
export type Bed = keyof LobuleModel['rev'];

/** The bed a lens segment (ink.ts) belongs to: the portal venule and the inlets are the portal inflow, a sinusoid or an anastomosis the sinusoids, the central vein the hepatic outflow. */
export const bedOfSeg = (seg: string): Bed => (seg === 'sin' ? 'sin' : seg === 'cv' ? 'post' : 'pre');

/** The blood parts that carry chevrons in the 3D lobule, and the signed flow of the lobule's `cur` each one's chevrons follow
 *  (view.ts setModel: portal and flow carry their bed's reversal in their sign). */
export const FLOW_OF_PART = { s0: 'flow', s1: 'flow', s2: 'flow', an: 'flow', inlets: 'portal', twigs: 'art' } as const;
export type FlowPart = keyof typeof FLOW_OF_PART;

/** The signed flow ratio the part's chevrons follow now. */
export const signedFlowOf = (cur: { flow: number; portal: number; art: number }, part: FlowPart): number => cur[FLOW_OF_PART[part]];

/** The span of |flow| (against healthy) over which a head's direction turns: heads fade out as the flow eases through zero
 *  and come back pointing the other way (a head never flips while it is seen). */
export const FLOW_TURN = 0.08;
/** The direction uniform for a signed flow: +1 forward (toward the central vein), -1 reversed, between them a head that is fading through the turn. 0 at rest. */
export const dirOfFlow = (f: number): number => Math.max(-1, Math.min(1, f / FLOW_TURN));
/** How fast a head runs for a signed flow (healthy 1): the square root of its size, never under a crawl, carrying the flow's sign
 *  (the clock keeps its place when the flow turns round, it only runs the other way). */
export const runOfFlow = (f: number): number => (f < 0 ? -1 : 1) * Math.sqrt(Math.min(2.5, Math.max(0.05, Math.abs(f || 0))));
