/**
 * Resa a fotogrammi PNG (1080×1920), ripristinabile: i fotogrammi già scritti si saltano. Scrive le misure di ogni
 * fotogramma (contatti, mani, sottotitoli) in misure_<da>_<a>.jsonl.
 *   node render.cjs <pagina relativa a MINA_ORIGINALS> <cartella> <da> <a>
 */
const fs = require('fs');
const path = require('path');
const { openEpisode } = require('./pw.cjs');
(async () => {
  const [rel, dir, a, b] = process.argv.slice(2);
  fs.mkdirSync(dir, { recursive: true });
  const { browser, page, errs } = await openEpisode(rel, { scale: 1 });
  if (errs.length) { console.log(errs.join('\n')); await browser.close(); process.exit(1); }
  const fps = await page.evaluate(() => window.FPS);
  const dbgFile = path.join(dir, `misure_${a}_${b}.jsonl`);
  const t0 = Date.now();
  let n = 0;
  for (let i = +a; i < +b; i++) {
    const name = path.join(dir, `f${String(i).padStart(5, '0')}.png`);
    if (fs.existsSync(name) && fs.statSync(name).size > 1000) continue;
    const [data, m] = await page.evaluate((tt) => {
      const r = window.render(tt);
      return [document.getElementById('c').toDataURL('image/png'), r ?? null];
    }, i / fps);
    fs.writeFileSync(name + '.tmp', Buffer.from(data.split(',')[1], 'base64'));
    fs.renameSync(name + '.tmp', name);
    if (m) fs.appendFileSync(dbgFile, JSON.stringify({ f: i, t: i / fps, ...m }) + '\n');
    n++;
  }
  console.log(errs.join('\n') || `ok ${n} fotogrammi in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  await browser.close();
})();
