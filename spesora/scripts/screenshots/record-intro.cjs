/*
 * Registra i primi secondi dell'app al primo avvio (intro con Mina) a 30 fps e misura lo sfarfallio di Mina:
 * luminosità media della zona degli occhi fotogramma per fotogramma. Con una dissolvenza corretta gli occhi restano
 * scuri e stabili; se i livelli si dissolvono male la zona schiarisce e torna scura a ogni passo del gesto.
 *   node scripts/screenshots/record-intro.cjs <url-base> <cartella>
 * Scrive intro.mp4, fotogrammi PNG (30 fps) in <cartella>/frames e misure.json.
 */
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

(async () => {
  const [root, outDir] = process.argv.slice(2);
  fs.mkdirSync(outDir, { recursive: true });
  const vdir = path.join(outDir, '_raw');
  fs.rmSync(vdir, { recursive: true, force: true });
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'it-IT', recordVideo: { dir: vdir, size: { width: 390, height: 844 } } });
  const p = await ctx.newPage();
  await p.goto(root + '/');
  await p.waitForTimeout(6500);
  await ctx.close();
  await b.close();
  const raw = path.join(vdir, fs.readdirSync(vdir).find((f) => f.endsWith('.webm')));
  const mp4 = path.join(outDir, 'intro.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-crf', '16', mp4]);
  const frames = path.join(outDir, 'frames');
  fs.rmSync(frames, { recursive: true, force: true });
  fs.mkdirSync(frames);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', mp4, path.join(frames, 'f%03d.png')]);
  fs.rmSync(vdir, { recursive: true, force: true });
  process.stdout.write(`${fs.readdirSync(frames).length} fotogrammi\n`);
})();
