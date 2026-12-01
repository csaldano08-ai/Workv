/**
 * Strumento di sviluppo: screenshot di consegna (browser emulato, non dispositivi fisici).
 *   node scripts/screenshots.cjs <url base demo> <url base chiuso> <cartella>
 */
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
(async () => {
  const [base, closedBase, out] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const shot = async (url, name, vp, full = true, act) => {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: vp.width < 800 ? 2 : 1 });
    const p = await ctx.newPage();
    await p.goto(url, { waitUntil: 'networkidle' });
    if (act) await act(p);
    if (full) {
      for (let y = 0; y < 5000; y += 400) { await p.evaluate((yy) => window.scrollTo(0, yy), y); await p.waitForTimeout(80); }
      await p.evaluate(() => window.scrollTo(0, 0));
    }
    await p.waitForTimeout(3600);
    await p.screenshot({ path: path.join(out, name + '.png'), fullPage: full });
    await ctx.close();
    process.stdout.write(name + ' ');
  };
  const mob = { width: 390, height: 844 };
  const desk = { width: 1440, height: 900 };
  await shot(`${base}/it/`, 'mobile-it-pagina-intera', mob);
  await shot(`${base}/en/`, 'mobile-en-pagina-intera', mob);
  await shot(`${base}/it/`, 'mobile-it-prima-schermata', mob, false);
  await shot(`${base}/it/`, 'mobile-320-it-prima-schermata', { width: 320, height: 640 }, false);
  await shot(`${base}/it/`, 'desktop-it-pagina-intera', desk);
  await shot(`${base}/en/`, 'desktop-en-pagina-intera', desk);
  await shot(`${base}/it/`, 'tablet-768-it', { width: 768, height: 1024 });
  await shot(`${base}/it/`, 'mobile-it-stato-errore', mob, false, async (p) => { await p.fill('#wl-email', 'mario@'); await p.click('#waitlist-demo button'); });
  await shot(`${base}/it/`, 'mobile-it-stato-caricamento', mob, false, async (p) => { await p.fill('#wl-email', 'nome@gmail.com'); await p.check('#wl-consent'); await p.click('#waitlist-demo button'); await p.waitForTimeout(200); await p.screenshot({ path: path.join(out, 'mobile-it-stato-caricamento.png') }); });
  await shot(`${base}/it/`, 'mobile-it-stato-inviato', mob, false, async (p) => { await p.fill('#wl-email', 'nome@gmail.com'); await p.check('#wl-consent'); await p.click('#waitlist-demo button'); await p.waitForSelector('#waitlist-sent:not([hidden])'); });
  await shot(`${closedBase}/it/`, 'mobile-it-iscrizioni-chiuse', mob, false);
  await shot(`${base}/it/privacy/`, 'mobile-it-privacy-bozza', mob);
  await shot(`${base}/it/iscrizione-confermata/`, 'mobile-it-conferma', mob, false);
  await shot(`${base}/en/subscription-confirmed/`, 'mobile-en-confirmed', mob, false);
  await shot(`${base}/pagina-inesistente/`, 'mobile-404', mob, false);
  console.log('fatto');
  await b.close();
})();
