// The join card's QR code, drawn as one path (the library is read in only when a code is first shown).

/** The code as one path of black squares, with the quiet border a camera needs. */
export async function codePath(text: string): Promise<{ d: string; n: number }> {
  const { default: qrcode } = await import('qrcode-generator');
  const q = qrcode(0, 'M');
  q.addData(text); q.make();
  const n = q.getModuleCount(), quiet = 2;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + quiet} ${r + quiet}h1v1h-1z`;
  return { d, n: n + 2 * quiet };
}
