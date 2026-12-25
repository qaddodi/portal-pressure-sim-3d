# Missing data files are counted; a damaged deck file can no longer freeze the tab

**Problem.** Review F7: a missing or unreadable baked file (charts, notes, starts, organ and weld files) fell back to live work with nothing in the error count. F18: the reader of imported decks was not strictly typed, and two crafted inputs ran the page out of memory.

**Fix.** One `fetchBaked` helper and `fetchBin` count each failure (`baked:<name>`). The deck reader is `// @ts-check`ed, rejects an unclosed `\u{`, and caps what a deck can build.

**To test.** `node --test tests/fetch-bin.test.ts tests/b12-presenter.test.ts`. Status: pushed, not yet seen.
