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
