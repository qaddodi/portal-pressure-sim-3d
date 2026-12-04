# Key reading names its station on the figure

**Ruling (4 Dec 2026, his pick "Yes, name it"):** a talk slide whose key reading is a station number (portal vein, WHVP, FHVP, right atrium, IVC, varices) names that station on the figure with its value, for example "Portal vein 17.7" climbing during the Valsalva strain on Portal day 7.

- His complaint: Portal day 7 "Valsalva": "nothing labels on figure" while the pressure clearly rose.
- Applies everywhere: every talk, slide and device (95 key stations over 518 slides). The station is lit in its own colour; the figure's other names step back as on any slide that lights a station.
- Readings with no single station (HVPG, PPG, MAP, flow, stiffness, platelets) add no name.
- The label reads the same live pressure as the slide's tile (one source).
- Code: src/ui/deck/figure-plan.ts (`keyStations`). Test: tests/key-station-named.test.ts.
