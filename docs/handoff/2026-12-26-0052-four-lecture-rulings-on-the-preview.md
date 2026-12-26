# Four lecture rulings on the preview

- **What was wrong.** The rulings branch had not re-measured its printed pages, and its new trial-mean line failed `words-read-model`.
- **How it was fixed.** Re-measured sixteen talks; listed the trial mean (Villanueva 2016, 14.7 mmHg) as a trial number in `tests/words-numbers-allowed.json`.
- **How to test.** The 12 talks with the Model limit line; `node --test tests/words-read-model.test.ts`.
- Pushed, not yet seen.
