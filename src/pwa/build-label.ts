// The build's commit label, read by the offline layer (cache names, update checks) and the preview pill (ui/shell/build-pill.ts). Pure.
/** The text after "PREVIEW · ": the commit of `VITE_BUILD` ("branch@commit"), or nothing in a local run. */
export const buildLabel = (build: string | undefined): string => { const c = (build ?? '').split('@').pop() ?? ''; return c && c !== 'dev' && c !== 'local' ? c : ''; };
