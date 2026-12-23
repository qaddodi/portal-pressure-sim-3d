# Key reading names its station on the figure

**Ruling (4 Dec 2026, his pick "Yes, name it"):** a talk slide whose key reading is a station number (portal vein, WHVP, FHVP, right atrium, IVC, varices) names that station on the figure with its value, for example "Portal vein 17.7" climbing during the Valsalva strain on Portal day 7.

- His complaint: Portal day 7 "Valsalva": "nothing labels on figure" while the pressure clearly rose.
- Applies everywhere: every talk, slide and device (95 key stations over 518 slides). The station is lit in its own colour; the figure's other names step back as on any slide that lights a station.
- Readings with no single station (HVPG, PPG, MAP, flow, stiffness, platelets) add no name.
- The label reads the same live pressure as the slide's tile (one source).
- Code: src/ui/deck/figure-plan.ts (`keyStations`). Test: tests/key-station-named.test.ts.

## The heart's name steps beside the heart (4 Dec 2026)

**Ruling (his pick "Step beside the heart"):** where the heart's veins cross every spot of its name on the heart, the name moves just off the heart onto clear ground (up to 32 px from its edge), on every slide and device. Rejected: "Keep it on the heart" and "Hide it there".

- It stays off every other organ, name, card and vessel line. Where no such spot exists (5 phone figures on 4 Dec: variceal-bleed 12 to 15, varices 3) it stays on the heart as before.
- Heart's name on a line: 143 figures before, 5 after; all organ names on a line 87 to 30 of 836.
- Code: src/scene/labels/solver.ts (`beside`, `besideSpots`), organ-screen.ts (`STEPS_BESIDE`, `organBox`). Test: tests/heart-name-beside.test.ts.

- Capture 94f3447 item 10 (4 Dec, feb8345bd): a name stepped beside the heart never has another organ between it and the heart (RIGHT ATRIUM had stood on the oesophagus on about 10 iPhone slides). Swept on iPhone 18 Pro, Pro Max and Mac: 212 such figures before, 0 after (solver `bridgeTo`). Where no such spot exists it stays on the heart (11 Pro figures).

## Short names on the Mac (4 Dec 2026)

**Ruling (his pick "Keep short where there's no room", capture 94f3447 item 9):** a vessel's name is written in full on every device where a clear spot off the lines holds it; where none does (the Mac slides with SMV and HA in that capture), the short name stays. No longer leaders or names across vessels to spell it out.
- Rejected: always spell out with a leader (would put words or leaders across vessels).

## A label prints the quantity its key names (M4 and M5, 4 Dec 2026)

Mohammad picked **"The drop the key names"** (bug hunt Q1, 4 Dec, 10:04 PM ET). Under the Pressure drop key and the Congestion key, every station's label printed its absolute pressure. Both keys count in mmHg, but each counts a different quantity.

The rule now holds for every lens, in every view that prints a station's number (Anatomy, Circuit, Lobule, Sinusoid), in free play and on slides:

- **Pressure drop:** the pressure lost along the station's vessel, end to end. This is the number the lens colours that vessel by. The vessel is the one the station is named for (`STATION_VESSEL`). Otherwise it is the shown vein through the station that carries the most blood. In the Lobule and the Sinusoid, the portal venule prints the drop into the sinusoids (P1 − P2), the sinusoids print the drop across them (P2 − P3), and the central vein prints the drop to the hepatic vein (P3 − P4).
- **Congestion:** the pressure above healthy, never below 0 (max(0, P − healthy)). It is counted from the healthy reading of the very number the label prints.
- **Oxygen and Flow in the Lobule and the Sinusoid (M5):** the saturation (% O₂) and the bed's flow (L/min). If the Zones layer already shows the saturations in the Lobule, the stations keep their pressures, so zone 1's number is never printed twice (Lobule 2 is unchanged).
- **Velocity in the Lobule and the Sinusoid:** the blood's speed against healthy in that bed, as the lens colours it (its key says "vs normal"), for example "84% of normal". No label contradicts its key under any lens.
- Units follow the one rule. A reading is bare only where the key in force names its unit (`unit-rule.ts` `unitSays`).

- **Change and Since (UI review 4 Dec, B-02, decided under the overnight rule):** the pressure against the reference the lens colours by (P − reference, the same reference Congestion counts from), signed as the key writes its ends: "+7.9", "−0.4", "0.0". The tiles keep the absolute pressure. The badge beside the number is gone under these keys, since the number is the change.
Code: `labels/readings.ts` (`dropAt`, `heatAt`, `changeAt`, `fmtChange`, `ReadingLens`), `lobule/lens-reading.ts` (the Lobule and the Sinusoid), and `circuit/CircuitCaptions.tsx` `circuitReading`. Test: `tests/labels-lens-quantity.test.ts`.

**Slides whose teaching changed** (their labels now print the drop or the congestion instead of the pressure):

- Pressure drop: Circuit 2; Circulation 3; HVPG 6, 7, 9, 11; NCPH 2, 5; Same gradient 1, 2; Sites and causes 2 to 8.
- Congestion: HVPG 12; Outflow 1 to 9; TIPS candidacy 8 to 10; Two lesions 4, 6, 7.
- Change and Since (B-02): Landmark trials (PREDESCI arms, transfusion arms, early TIPS, covered stents), Cause treated (hepatitis C, year 1), Recompensation (sodium restriction and diuretics), Treatment (propranolol); free play under Change and Compare's Change view.

## The First pass slides name the blood (23 Dec 2026)

**Ruling (his words: "Lecture room: all 4 except the bar under lining the arrows"):** on a slide in the First pass lens the figure says Raw, Clear, Hepatic artery and Systemic on its vessels, because raw and arterial blood look alike to a color-blind reader and from the back row.

- One name a place: the superior mesenteric vein, the varices' feeder and the paraumbilical vein when open, a hepatic vein, the hepatic artery, the lower cava. The place gives way to the next vessel of its row where the slide names that vessel itself.
- The words are the lens's own: every stream that is a quarter or more of that vessel's blood, side by side as it is drawn ("Clear, arterial" in a hepatic vein in cirrhosis, "Arterial" or "Raw" behind an open TIPS). Only the artery itself is called Hepatic artery. The gut's vein, the collaterals and the cava are named only while they carry one stream.
- They carry no number, are never dimmed, and stand only where there is room.
- Code: src/scene/labels/streams.ts. Test: tests/labels-routes.test.ts.
