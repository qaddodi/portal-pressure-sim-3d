// node pics.cjs outdir port [w h]
const pw = require(process.env.PW || 'playwright');
(async () => {
  const [out, port, W = '402', H = '874'] = process.argv.slice(2);
  require('fs').mkdirSync(out, { recursive: true });
  const b = await pw.webkit.launch();
  const ctx = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, userAgent: pw.devices['iPhone 15 Pro Max'].userAgent, serviceWorkers: 'block' });
  const page = await ctx.newPage(); page.setDefaultTimeout(120000);
  const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
  await page.addInitScript(() => { const G = WebGL2RenderingContext.prototype, gp = G.getParameter; G.getParameter = function (k) { return k === 37446 ? 'Apple GPU' : k === 37445 ? 'Apple Inc.' : gp.call(this, k); }; try { localStorage.setItem('x', '1'); } catch {} });
  await page.goto(`http://localhost:${port}/?deck=`);
  await page.waitForTimeout(30000);
  await page.goto(`http://localhost:${port}/?deck=`);
  await page.waitForTimeout(15000);
  const T = Date.now(); const full = () => page.evaluate(async () => { const m = await import('/src/state/settings.ts'); if (m.useSettings.getState().lite) m.useSettings.getState().setLite(false, 'person'); });
  await full();
  const tap = (name) => page.getByRole('button', { name, exact: true }).or(page.getByRole('tab', { name, exact: true })).or(page.getByRole('radio', { name, exact: true })).first().click();
  await tap('Lobule');
  const state = () => page.evaluate(async () => { const s = (await import('/src/scene/api.ts')).scene(); const l = s?.micro?.lobule; return l ? { n: l.ahead.size, packed: [...l.ahead.kept.values()].map((e) => !!e.bmp.packed), key: l.marksKey, ready: !!l.plateReady, bytes: l.strNow?.image?.data?.length, rel: l.releases, lite: (await import('/src/state/settings.ts')).useSettings.getState().lite } : null; });
  const settle = async (want) => { let s; for (let i = 0; i < 40; i++) { await page.waitForTimeout(3000); await full(); s = await state(); console.log(Math.round((Date.now() - T) / 1000), JSON.stringify(s)); if (s && want(s) && !s.ready) break; } return s; };
  const shot = async (n) => { await page.screenshot({ path: `${out}/${n}.png` }); };
  await settle((s) => s.n >= 3); await page.waitForTimeout(5000); await shot('gross');
  for (const [name, k] of [['H&E', '|h'], ['Trichrome', '|t'], ['Reticulin', '|r']]) {
    await tap(name).catch(async (e) => { console.log('no', name, await page.locator('button').allInnerTexts()); });
    await settle((s) => s.key.includes(k) && s.n >= 2); await page.waitForTimeout(8000); await shot(k[1]);
  }
  // a lost context, then restored: the plate must come back
  await page.evaluate(() => { const c = [...document.querySelectorAll('canvas')].find((x) => x.clientWidth > 300); const gl = c.getContext('webgl2'); window.__lc = gl.getExtension('WEBGL_lose_context'); window.__lc.loseContext(); });
  await page.waitForTimeout(2000);
  await page.evaluate(() => window.__lc.restoreContext());
  await page.waitForTimeout(6000); await settle((s) => s.key !== '' && s.n >= 1); await page.waitForTimeout(10000); await shot('restored');
  console.log('workers', page.workers().map((w) => w.url().split('/').pop().split('?')[0]).join(' '));
  console.log('errors', JSON.stringify(errs.slice(0, 6)));
  await b.close();
})();
