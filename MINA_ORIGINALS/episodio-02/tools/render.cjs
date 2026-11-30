/**
 * Resa a fotogrammi PNG (1080×1920, 30 FPS), ripristinabile: i fotogrammi già scritti si saltano, così un riavvio
 * della macchina non fa perdere il lavoro. Scrive anche le misure dei contatti di ogni fotogramma.
 *   node render.cjs <url> <cartella> <da> <a>
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
(async () => {
  const [url, dir, a, b] = process.argv.slice(2);
  fs.mkdirSync(dir, { recursive: true });
  const br = await chromium.launch({ args: ['--disable-gpu'] });
  const p = await br.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto(url);
  await p.waitForFunction(() => window.READY === true, null, { timeout: 180000 }).catch(() => errs.push('READY timeout'));
  if (errs.length) { console.log(errs.join('\n')); await br.close(); process.exit(1); }
  const fps = await p.evaluate(() => window.FPS);
  const dbgFile = path.join(dir, `misure_${a}_${b}.jsonl`);
  const t0 = Date.now();
  let n = 0;
  for (let i = +a; i < +b; i++) {
    const name = path.join(dir, `f${String(i).padStart(5, '0')}.png`);
    if (fs.existsSync(name) && fs.statSync(name).size > 1000) continue;
    const [data, m] = await p.evaluate((tt) => {
      const r = window.render(tt);
      return [document.getElementById('c').toDataURL('image/png'), r ?? null];
    }, i / fps);
    fs.writeFileSync(name + '.tmp', Buffer.from(data.split(',')[1], 'base64'));
    fs.renameSync(name + '.tmp', name);
    if (m) fs.appendFileSync(dbgFile, JSON.stringify({ f: i, t: i / fps, ...m }) + '\n');
    n++;
  }
  console.log(errs.join('\n') || `ok ${n} fotogrammi in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  await br.close();
})();
