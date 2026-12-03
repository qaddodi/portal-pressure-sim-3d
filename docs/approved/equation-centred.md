# Equation on the teaching card

Mohammad, 3 Dec 2026 (the Laplace slide): "when we have equations we should center them, I believe it is better."

- The equation block (`.pz-eq`) is centred horizontally in the card's content width, in every talk, on iPhone, iPad and Mac, in both looks.
- The legend line under it (`.dp-eqnote`, "Laplace: σ wall stress …") and the body words stay left-aligned.
- Card height, fonts, sizes and spacing do not change (one property, `text-align: center`, in `app-04-presenter.css`).
- Test: `tests/eq-centred.test.ts`.
