// How much longer Print notes' figure waits run where the server prints the PDFs (scripts/notes-pdf.mjs sets ppsPatience; a runner draws with no GPU).
export const patience = (): number => Math.max(1, Number((globalThis as { ppsPatience?: number }).ppsPatience) || 1);
