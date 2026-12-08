/** Fotogrammi singoli: node stills.cjs <pagina relativa a MINA_ORIGINALS (con ?…)> <cartella> <t1,t2,…> [scala] */
const fs = require('fs');
const path = require('path');
const { openEpisode } = require('./pw.cjs');
(async () => {
  const [rel, dir, ts, sc = '0.5'] = process.argv.slice(2);
  fs.mkdirSync(dir, { recursive: true });
  const { browser, page, errs } = await openEpisode(rel, { scale: +sc });
  for (const t of ts.split(',')) {
    try {
      const m = await page.evaluate((tt) => window.render(+tt), t);
      await page.screenshot({ path: path.join(dir, `t${(+t).toFixed(2).padStart(6, '0')}.png`) });
      console.log(t, JSON.stringify(m));
    } catch (e) {
      errs.push(t + ' ' + e.message.split('\n')[0]);
    }
  }
  console.log(errs.join('\n') || 'nessun errore');
  await browser.close();
})();
