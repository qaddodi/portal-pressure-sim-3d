# Blood loss floor: Advanced "− 500 mL" (approved by Mohammad, 10 Dec 2026: look A, "Start goes quiet")

Mocks: `/mnt/project-files/blood-loss-floor-10dec/` (options A, B, C). He picked A.

## Why

The Advanced "− 500 mL" button took a fixed 500 mL every press, so blood volume could go negative (a few presses reached about −2 L). The engine now refuses a loss past a floor
(`BLEED_FLOOR`, 0.6 of the refill target, hales-engine `bloodFloor()`; about 3.0 L for a healthy 5.0 L: below it a healthy mean pressure is already about 65 with a heart rate near 160,
and at 50 % a cirrhotic patient's is about 13). `hemorrhage(mL)` returns what it took, and the metric `blood.room` says what an instant loss can still take (one source for the floor:
the app never computes it).

## What the row does (`src/ui/settings/Advanced.tsx` `HemorrhageRow`, `blood-row.ts`)

- Same row, same size, same name; only the small line gets live words, in tabular figures so nothing moves.
- With room: `hemorrhage · 3.6 L of blood left`.
- At the floor (under 1 mL of room): `hemorrhage · 3.0 L left, the least kept`, and **Start** is dimmed and cannot be pressed (the button system's own disabled text colour).
- A press asks for the lesser of 500 and the room, so a last press of 300 mL reads "Hemorrhage 300 mL" in History.
- The line re-renders only when the printed text changes (`useShownKey`).
