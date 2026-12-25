// The answer of a join's filleting (fork-joins.js) and what it is asked about.

/** One group of ends blended into each other: their indices, how much, the trunk they end on (-1 for none), and whether it is a strand's. */
export type JoinGroup = { members: number[]; fillet: number; trunk: number; strand: boolean };
/** The kept answer: groups[0 … ng) and the pair that runs on (-1 for none). */
export type JoinAnswer = { groups: JoinGroup[]; ng: number; ra: number; rb: number };
/** The unit direction from the join back into an end's vessel, or null for one that passes without ending there. */
export type EndDir = number[] | null;
export type NodeEnd = { dir: EndDir; strand?: boolean; soft?: boolean };
