// The stent with a waist that TIPS complete's reduction and TIPS Doppler's waist slide set in the model, written once.

/** An 8 cm, 10 mm stent with a waist: the share of the diameter it takes, its length (cm) and how tapered its ends are. */
export const stentWaist = (red: number, waist: number, trans: number) => (
 { "tips": { "on": true, "d": 10 }, "stenosis": { "TIPS": 0 }, "stentGeom": { "TIPS": { "len": 8, "red": red, "waist": waist, "trans": trans } } });
