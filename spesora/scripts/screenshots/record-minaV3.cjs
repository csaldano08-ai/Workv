/*
 * Mina V3 (prototipo): video e schermate dal laboratorio /mina-v3 nella demo web.
 *   node scripts/screenshots/record-minaV3.cjs <url-base> <cartella>
 * - mina_v3_animazioni.mp4: tutte le animazioni in sequenza, a velocità reale;
 * - mina_v3_rallentatore.mp4: saluto, indica, pensierosa, felice e Mina Chef rallentati 3 volte;
 * - laboratorio.png: la pagina del prototipo (palco, pose, espressioni);
 * - controlli.json: errori della pagina e frame rate misurato.
 * L'intro del primo avvio si salta con «Riduci movimento» (la segna come vista), poi le animazioni si riattivano.
 */
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const W = 420;
const H = 560;

async function openLab(p, root, query) {
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.goto(root + '/mina-v3', { waitUntil: 'networkidle' });
  for (let i = 0; i < 60; i++) {
    if (await p.getByTestId('mina-v3-stato').count()) break;
    await p.waitForTimeout(250);
  }
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  await p.goto(root + '/mina-v3' + query, { waitUntil: 'networkidle' });
  for (let i = 0; i < 60; i++) {
    if (await p.getByTestId('mina-v3-stato').count()) break;
    await p.waitForTimeout(250);
  }
}

async function record(b, root, query, seconds, out) {
  const vdir = out + '_raw';
  fs.rmSync(vdir, { recursive: true, force: true });
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, locale: 'it-IT', recordVideo: { dir: vdir, size: { width: W * 2, height: H * 2 } } });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(String(e)));
  const t0 = Date.now();
  await openLab(p, root, query);
  const start = (Date.now() - t0) / 1000;
  await p.waitForTimeout(seconds * 1000);
  await ctx.close();
  const raw = path.join(vdir, fs.readdirSync(vdir).find((f) => f.endsWith('.webm')));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(start + 0.3), '-i', raw, '-t', String(seconds - 0.3), '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-crf', '18', out]);
  fs.rmSync(vdir, { recursive: true, force: true });
  return errors;
}

(async () => {
  const [root, outDir] = process.argv.slice(2);
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch();
  const errors = [];
  errors.push(...(await record(b, root, '?regia=1', 36, path.join(outDir, 'mina_v3_animazioni.mp4'))));
  errors.push(...(await record(b, root, '?regia=1&lento=3&seq=greeting,pointingRight,thinking,happy,chef', 3 * (2.4 + 2 + 3 + 2.2 + 3.6) + 5, path.join(outDir, 'mina_v3_rallentatore.mp4'))));
  // Pagina del laboratorio e frame rate reale nel browser.
  const ctx = await b.newContext({ viewport: { width: 430, height: 900 }, deviceScaleFactor: 2, locale: 'it-IT' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(String(e)));
  await openLab(p, root, '');
  await p.waitForTimeout(1500);
  await p.screenshot({ path: path.join(outDir, 'laboratorio.png'), fullPage: true });
  const fps = await p.evaluate(
    () =>
      new Promise((resolve) => {
        let n = 0;
        const t0 = performance.now();
        const f = () => {
          n++;
          if (performance.now() - t0 < 3000) requestAnimationFrame(f);
          else resolve(Math.round((n / 3) * 10) / 10);
        };
        requestAnimationFrame(f);
      }),
  );
  await ctx.close();
  await b.close();
  fs.writeFileSync(path.join(outDir, 'controlli.json'), JSON.stringify({ erroriPagina: errors, fotogrammiAlSecondoPagina: fps }, null, 2));
  process.stdout.write(`errori pagina: ${errors.length}, fps pagina: ${fps}\n`);
})();
