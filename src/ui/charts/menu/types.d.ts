// Shapes the treatment menu (menu-pure.generated.js) and the treatment bands (rx-bands.generated.js) read. Types only.

/** The patient's settings, as far as a treatment reads them. */
export type MenuParams = {
  stenosis?: Record<string, number | undefined>; thrombus?: Record<string, number | undefined>; tips?: { on?: boolean; d?: number }; dips?: { on?: boolean };
  drugs?: { propranolol?: boolean; carvedilol?: boolean; terlipressin?: boolean; octreotide?: boolean }; splenicRx?: number; anticoag?: unknown; diuretics?: unknown;
};
/** One treatment: the change it makes to the settings (a patch the worker merges), whether it is already in place, and whether it can be offered. */
export type MenuItem = { id: string; name: string; short?: string; patch: Record<string, unknown>; has(p: MenuParams): boolean; can(p: MenuParams): boolean };
