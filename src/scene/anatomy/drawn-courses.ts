// COURSES DRAWN AFTER THE FREEZE (a ruling of Mohammad's replaces a frozen course, which stays untouched in placement.generated.ts and art/anatomy-placement:
// tests/anatomy-placement-copy.test.ts holds the copy to the frozen file). Every reader of a placed course (the network builder, the framing boxes) takes it through DRAWN_COURSES.
import { PLACED_COURSES, type P3 } from './placement.generated.ts';

/** THE SPONTANEOUS SPLENORENAL SHUNT, OVER THE KIDNEY (Mohammad, 27 Nov: "the spontaneous splenorenal shunt is not connected to the splenic vein; also it looks weird, and is NOT visible
 *  from front view well"; he picked A of the mocks, reports/splenorenal-shunt/mock-A-C-front.png, and then: "can we make every shunt open at a slightly different location on the vessel").
 *  ROOT CAUSE (placed-network.ts SIBLINGS APART): it opened beside the distal splenorenal shunt at the same node, and the bow that sets two siblings apart ran along the normal of the plane of the
 *  host's axis and the sibling's heading, which for two vessels lying in the screen's plane is the view's depth. C6 was bowed straight back: it left the splenic vein end-on (83 % of its first
 *  stretch along the depth, so from the front it stopped at the vein) and lay behind the stomach (11 % of it clear of the stomach's outline, the rest dimmed by the organ veil).
 *  It now has a take-off of its own (OWN_TAKEOFF): the first point is on the splenic vein's own course, upstream of SVD and apart from the distal shunt, so it leaves in the screen plane. It makes one
 *  broad S down the stomach's edge and across the front of the kidney (in front of its face, never through it), and runs the last 0.1 beside the distal shunt into the renal vein, where it opens at
 *  LRV_S as before (within PARALLEL_DEG of the distal shunt, so SIBLINGS APART still sets the two apart there and the tract rule leaves the pair alone). The last point is the node's.
 *  THE TAKE-OFF STANDS ON THE VEIN'S STRAIGHT STRETCH (Mohammad, 27 Nov: "the splenorenal shunt junction is a mess, it's kinky").
 *  The first point was at 0.66 of the splenic vein, where it bends toward SVD:
 *  the junction skin that fills the host around a take-off is built from the host's own axis, and on the bend it came out lumpy (a bulge on the inner wall, a sharp inner corner where the leg began).
 *  It is now at 0.43, where the vein runs nearly straight (its heading turns 7 degrees over the skin's reach, against 21 at the old place),
 *  and C6 leaves at about 30 degrees to it so the two part cleanly. */
export const C6_DRAWN: readonly P3[] = [
  [0.790, 0.450, -0.135], [0.806, 0.39, -0.13], [0.815, 0.33, -0.13], [0.815, 0.28, -0.13], [0.81, 0.21, -0.14], [0.79, 0.14, -0.15],
  [0.76, 0.12, -0.155], [0.70, 0.08, -0.165], [0.64, 0.04, -0.19], [0.55, -0.005, -0.212],
];

/** THE INFERIOR MESENTERIC VEIN JOINS THE SPLENIC VEIN NEAR THE CONFLUENCE (Mohammad, 16 Dec, "go with your recommendations" on the review's item 9, LOOK-03: the join sat far out, beside the kidney).
 *  SOURCES (read on PubMed, 16 Dec): where the vein ends varies, and its commonest end is the splenic vein. Thomson's type I, "IMV as tributary of the SV", is the commonest, mean 47 % over
 *  the studies a systematic review pooled (Prado Neto and Petroianu, Arq Bras Cir Dig 2022;35:e1666, PMID 35766611; type III, into the SMV, 27.8 %; type II, a trifurcation, 18.6 %).
 *  A 3-D CT series of 167 patients found the same order: into the splenic vein 83 (50 %), into the superior mesenteric vein 44 (26 %), into the confluence 38 (23 %), into the middle colic
 *  vein 3 (Nepal et al., Surg Today 2021;51:1665-70, PMID 33893527). So the drawing keeps the splenic vein.
 *  WHERE along it is not a measured share in any source read here. The standard texts say it ends in the splenic vein behind the pancreas, "shortly before the origin of the hepatic portal
 *  vein" (the splenic vein's article, after Gray): in its medial part. The frozen course ended 42 % of the splenic vein's length short of the confluence (the network's cut at 0.467, beside the
 *  kidney); this one ends 25 % short of it (about 0.30 along the vein's own course), arriving from below along the vein's flow. That place is the drawing's own choice, not a measurement.
 *  The lower course (the first six points: the colic veins and the rectal take-off) is the frozen one; only the last stretch is new. Held by tests/imv-junction.test.ts. */
export const IMV_DRAWN: readonly P3[] = [
  [0.7571, -0.78, 0.06], [0.7285, -0.659, 0.022], [0.7025, -0.537, -0.016], [0.6756, -0.423, -0.047], [0.6571, -0.307, -0.069], [0.6454, -0.182, -0.091],
  [0.628, -0.098, -0.098], [0.585, -0.036, -0.1], [0.52, 0.004, -0.1], [0.44, 0.036, -0.098], [0.365, 0.062, -0.094], [0.3, 0.075, -0.09],
];

/** The placed courses as drawn: the frozen ones, with the rulings made since the freeze laid over them. */
export const DRAWN_COURSES: Readonly<Record<string, readonly P3[]>> = { ...PLACED_COURSES, C6: C6_DRAWN, imv: IMV_DRAWN };
