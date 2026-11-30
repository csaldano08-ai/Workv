/**
 * Cattura fotogrammi del test.
 *   node tools/frames.cjs <url> <cartella> tempi 0.5,1.2,3    → fotogrammi singoli (nome = tempo)
 *   node tools/frames.cjs <url> <cartella> range <da> <a>     → fotogrammi numerati da..a (esclusivo), a 30 FPS
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
(async () => {
  const [url, dir, mode, a, b] = process.argv.slice(2);
  fs.mkdirSync(dir, { recursive: true });
  const br = await chromium.launch({ args: ['--disable-gpu'] });
  const p = await br.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto(url);
  await p.waitForFunction(() => window.READY === true, null, { timeout: 120000 }).catch(() => errs.push('READY timeout'));
  if (errs.length) {
    console.log(errs.join('\n'));
    await br.close();
    process.exit(1);
  }
  const fps = await p.evaluate(() => window.FPS);
  const dbg = [];
  const shot = async (t, name) => {
    const [data, m] = await p.evaluate((tt) => {
      const r = window.render(tt);
      return [document.getElementById('c').toDataURL('image/png'), r ?? null];
    }, t);
    fs.writeFileSync(path.join(dir, name), Buffer.from(data.split(',')[1], 'base64'));
    if (m) dbg.push({ f: name, t, ...m });
  };
  const t0 = Date.now();
  if (mode === 'tempi') {
    for (const t of a.split(',').map(Number)) await shot(t, `t${t.toFixed(2).padStart(5, '0')}.png`);
  } else {
    for (let i = +a; i < +b; i++) await shot(i / fps, `f${String(i).padStart(5, '0')}.png`);
  }
  if (mode !== 'tempi' && dbg.length) fs.writeFileSync(path.join(dir, `misure_${a}_${b}.json`), JSON.stringify(dbg));
  console.log(errs.join('\n') || `ok ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  await br.close();
})();
