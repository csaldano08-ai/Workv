/** Fotogrammi singoli dell'episodio a più istanti, affiancati in un foglio (per la revisione).
 *   node stills.cjs <url> <out.png> t1,t2,... [colonne] [scala] */
const { chromium } = require('playwright');
(async () => {
  const [url, out, ts, cols = 4, sc = 0.25] = process.argv.slice(2);
  const times = ts.split(',').map(Number);
  const b = await chromium.launch({ args: ['--disable-gpu'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto(url);
  await p.waitForFunction(() => window.READY === true, null, { timeout: 120000 }).catch(() => errs.push('READY timeout'));
  if (errs.length) { console.log(errs.join('\n')); await b.close(); process.exit(1); }
  const data = await p.evaluate(async ([times, cols, sc]) => {
    const src = document.getElementById('c');
    const w = Math.round(1080 * sc), h = Math.round(1920 * sc);
    const rows = Math.ceil(times.length / cols);
    const sheet = document.createElement('canvas');
    sheet.width = w * cols; sheet.height = (h + 28) * rows;
    const c = sheet.getContext('2d');
    c.fillStyle = '#222'; c.fillRect(0, 0, sheet.width, sheet.height);
    times.forEach((t, i) => {
      const r = window.render(t);
      const x = (i % cols) * w, y = Math.floor(i / cols) * (h + 28);
      c.drawImage(src, x, y, w, h);
      c.fillStyle = '#FFF'; c.font = '700 18px sans-serif';
      c.fillText(`${t.toFixed(2)}s ${r?.shot ?? ''}`, x + 6, y + h + 20);
    });
    return sheet.toDataURL('image/png');
  }, [times, +cols, +sc]);
  require('fs').writeFileSync(out, Buffer.from(data.split(',')[1], 'base64'));
  console.log(errs.join('\n') || 'ok');
  await b.close();
})();
