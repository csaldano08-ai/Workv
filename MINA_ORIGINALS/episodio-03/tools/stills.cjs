/** Fotogrammi singoli per il controllo: node stills.cjs <url> <cartella> <t1,t2,...> [scala] */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
(async () => {
  const [url, dir, ts, sc = '0.5'] = process.argv.slice(2);
  fs.mkdirSync(dir, { recursive: true });
  const br = await chromium.launch({ args: ['--disable-gpu'] });
  const p = await br.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: +sc });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto(url);
  await p.waitForFunction(() => window.READY === true, null, { timeout: 180000 }).catch(() => errs.push('READY timeout'));
  for (const t of ts.split(',')) {
    try {
      const m = await p.evaluate((tt) => window.render(+tt), t);
      await p.screenshot({ path: path.join(dir, `t${(+t).toFixed(2).padStart(5, '0')}.png`) });
      console.log(t, JSON.stringify(m));
    } catch (e) { errs.push(t + ' ' + e.message.split('\n')[0]); }
  }
  console.log(errs.join('\n') || 'nessun errore');
  await br.close();
})();
