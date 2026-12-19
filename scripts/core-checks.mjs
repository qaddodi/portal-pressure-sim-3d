// The four core checks (every talk, tests/core-walk.ts ALL_TALKS) as test files: scripts/tests-daily.mjs reports that each ran and passed.
/** The four checks (every talk since 1 Dec, tests/core-walk.ts ALL_TALKS), as test files: what a row's `core` names, in the order they are shown. */
export const CORE_CHECKS = [
  { file: 'tests/card-box-sequences.test.ts', name: 'No size change' },
  { file: 'tests/key-fits-card.test.ts', name: 'Nothing outside its card' },
  { file: 'tests/catheter-ring-turns.test.ts', name: 'Every tube smooth' },
  { file: 'tests/core-asks-nothing.test.ts', name: 'Nothing asks unprompted' },
];
