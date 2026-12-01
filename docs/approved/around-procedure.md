# Around the last procedure (Decide card)

Owner approved every rec of the Opus first-principles card review on 1 Dec 2026, including 89 (/mnt/project-files/reviews/2026-12-01-cards-opus-first-principles/RECS.md).

- The slides' procedure graph (`evgraph`, charts/evgraph/EvGraphCard.tsx) on the live patient: two readings around the moment a procedure changed the patient (TIPS: PPG and liver flow; BRTO and BATO: PPG and the gastric varix).
- Armed by the settings change itself (ui/action/boot.ts, `noteAround` in charts/evgraph/live.ts), so a procedure played from Watch a procedure, Treat or an order is there when the card is opened. A run of its own, apart from the slides' keyed runs.
- Kept until the patient changes again (any other setting, undo, redo, a new patient). A newer procedure replaces it.
- Before any procedure: the graph's empty box at its usual size, the words "No procedure played on this patient yet." at the foot and the real button Watch a procedure (opens that card). The foot's longest line is laid unseen so the card never changes size.
- A model standing still is set going when a procedure arms the run (a paused model gives the graph no seconds); a model already running, on either clock, is left alone.
- Rejected: none yet. Built, not yet seen.
