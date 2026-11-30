/** Fotografa una pagina di prova o un istante dell'episodio (1080×1920). node shot.cjs <url> <out.png> [t] */
const { chromium } = require('playwright');
(async () => {
  const [url, out, t] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--disable-gpu'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto(url);
  await p.waitForFunction(() => window.READY === true, null, { timeout: 60000 }).catch(() => errs.push('READY timeout'));
  if (t != null) await p.evaluate((tt) => window.render(tt), +t);
  await p.locator('#c').screenshot({ path: out });
  console.log(errs.join('\n') || 'ok');
  await b.close();
})();
