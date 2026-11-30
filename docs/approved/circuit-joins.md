# Approved: Circuit joins (the map's nodes)

Approved by Mohammad, 30 Nov (Varices, Azygos, Iliac, rectal and retroperitoneal collaterals, "Round").

- **One width rule.** A lane's width on the map is the engine's diameter by `circSwell`, never more: the body's engorged strand radius does not add to it (`rkc` is at most 1, `vessels/tubes.ts`). A varix and its drain meet at one width with the taper through the node.
- **Carried-on ends are not sunk.** An end that carries on into a mate (`circuit/mates.ts`) is joined by the taper alone.
- **Elbows are round on the outside.** Where two carried-on vessels turn more than 15 degrees at a node (`ELBOW_DEG`), each unwelded end keeps its round cap on the map (`roundElbowCaps`, `circuit/map-sewn.ts`): the outer corner is an arc of the tube's own radius. A skin's own arm is the join where a skin welds it.
- **Each end holds its ink back inside its mate** at an elbow, and a sunk end inside every vessel that meets at its node (a capsule per vessel, 1.5 px past the lumen): no ink horns, no wall line across a mouth.
- **A collateral's or shunt's mouth stands in front of the vessel it lands in** for its last 30 map units (`mouthDepthOf`, depth only); the over and under at crossings stays the body's tier order.

Pinned by `tests/circuit-node-joins-every-case.test.ts` for every vessel.
To test: open the Circuit in Decompensated cirrhosis and look at the Varices, Azygos, Iliac and Umbilicus nodes.
