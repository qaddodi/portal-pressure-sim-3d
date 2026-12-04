// Inter's advance widths (thousandths of an em) for the characters a lens key says, regular (400) and semibold (600), read from the Inter font files once
// (Inter 4, the app's own face) so the key's width is known in pure code, before it is drawn: key-dock.ts decides beside or on the pill from it. Kerning is left out (under 1 px on a key).
const CHARS = " !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~≥−∝·√";
const W400 = [
  281,288,466,633,642,982,644,300,365,365,501,662,288,460,288,360,631,407,610,618,646,608,620,566,
  619,620,288,302,662,662,662,511,966,690,654,730,722,601,590,746,743,269,571,672,565,903,753,765,
  639,765,644,642,646,744,690,985,682,679,629,365,360,365,471,456,323,562,612,571,612,583,370,613,
  591,242,242,549,242,876,591,600,612,612,376,528,327,591,562,818,546,562,552,426,333,426,662,662,
  662,656,288,629,
];
const W600 = [
  252,321,523,644,650,1004,663,326,373,373,540,673,319,465,319,379,660,423,623,636,666,629,640,576,
  640,640,319,329,673,673,673,543,999,728,659,737,722,605,588,749,746,277,580,703,565,922,759,769,
  645,773,652,650,660,736,728,1020,720,713,652,373,379,373,481,469,351,574,624,583,624,591,389,625,
  612,262,262,569,262,900,612,609,624,624,397,549,353,612,587,839,569,588,566,455,359,455,673,673,
  673,656,319,656,
];
const table = (w: readonly number[]) => new Map([...CHARS].map((c, i) => [c, w[i]!] as const));
const T400 = table(W400), T600 = table(W600);
/** Tabular figures (`font-variant-numeric: tabular-nums`, which the label layer and the key set): every digit stands as wide as the widest, so a number is laid out at that width
 *  (UI review 4 Dec, B-16: the key's "12" was measured in proportional digits, its "1" 0.41 em, and drawn tabular, wider). */
const TNUM = { 400: Math.max(...W400.slice(16, 26)), 600: Math.max(...W600.slice(16, 26)) } as const;
const DIGIT = /[0-9]/;
/** A text's width in px at a type size, in Inter at weight 400 or 600 (a character the table lacks counts as 0.6 em); `tnum`: its digits are tabular, as the label layer draws them. */
export const interWidth = (text: string, px: number, weight: 400 | 600 = 400, tnum = false): number => {
  const t = weight === 600 ? T600 : T400;
  let n = 0;
  for (const c of text) n += tnum && DIGIT.test(c) ? TNUM[weight] : t.get(c) ?? 600;
  return (n / 1000) * px;
};
