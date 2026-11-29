/*
 * Video delle animazioni di Mina V3 nell'app reale (demo web, 390×844, animazioni attive): primo avvio (Mina esce dal
 * basso e saluta), benvenuto, caricamento del piano, Home (saluto), tocco, Ricette (Mina diventa Mina Chef),
 * Modalità Cucina, pagina di prova.
 *   node scripts/screenshots/record-minaV3-app.cjs <url-base> <cartella>
 * Il questionario si compila con le animazioni spente e viene tagliato dal video.
 */
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

(async () => {
  const [root, outDir] = process.argv.slice(2);
  fs.mkdirSync(outDir, { recursive: true });
  const vdir = path.resolve(outDir, '_raw');
  fs.rmSync(vdir, { recursive: true, force: true });
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'it-IT', recordVideo: { dir: vdir, size: { width: 390, height: 844 } } });
  const t0 = Date.now();
  const p = await ctx.newPage();
  const delta = new Date('2026-11-30T12:15:00').getTime() - Date.now();
  await p.addInitScript((d) => {
    const R = Date;
    class D extends R {
      constructor(...a) {
        if (a.length === 0) super(R.now() + d);
        else super(...a);
      }
      static now() {
        return R.now() + d;
      }
    }
    Date = D;
    localStorage.setItem('mina.language', 'it');
  }, delta);
  const errors = [];
  p.on('pageerror', (e) => errors.push(String(e)));
  const keep = [];
  const now = () => (Date.now() - t0) / 1000;
  const seg = async (name, fn) => {
    const a = now();
    await fn();
    keep.push([a, now(), name]);
    process.stdout.write(`${name}\n`);
  };
  const btn = (re) => p.getByRole('button', { name: re }).filter({ visible: true }).first();

  await seg('Intro e benvenuto', async () => {
    await p.goto(root + '/');
    await p.waitForTimeout(8500);
  });
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.goto(root + '/onboarding');
  await p.waitForTimeout(1500);
  for (let i = 0; i < 20; i++) {
    if (await btn(/^Continua/).count()) break;
    await btn(/^(Avanti|Salta)/).click().catch(() => {});
    await p.waitForTimeout(450);
  }
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  await seg('Caricamento del piano e piano pronto', async () => {
    await btn(/^Continua/).click();
    await p.waitForFunction(() => document.body.innerText.includes('La tua settimana è pronta'), null, { timeout: 20000 });
    await p.waitForTimeout(2200);
  });
  await btn(/^Procedi/).click();
  await p.waitForTimeout(2200);
  await seg('Home: saluto nel banner', async () => {
    await p.goto(root + '/');
    await p.waitForTimeout(4200);
  });
  await seg('Tocco su Mina', async () => {
    const mina = p.locator('[aria-label="Mina, la tua borsetta della spesa"]').first();
    await mina.click();
    await p.waitForTimeout(1500);
    await mina.click();
    await p.waitForTimeout(1500);
  });
  await seg('Ricette: Mina diventa Mina Chef', async () => {
    await p.goto(root + '/ricette');
    await p.waitForTimeout(3600);
  });
  await seg('Modalità Cucina', async () => {
    await p.goto(root + '/cucina/bucatini_amatriciana');
    await p.waitForTimeout(2600);
    await btn(/^Avanti/).click().catch(() => {});
    await p.waitForTimeout(2200);
  });
  await seg('Pagina di prova: stati e pose', async () => {
    await p.goto(root + '/mina?regia=1&solo=1');
    await p.waitForTimeout(18000);
  });
  await ctx.close();
  await b.close();
  const raw = path.join(vdir, fs.readdirSync(vdir).find((f) => f.endsWith('.webm')));
  const parts = keep.map(([a, z], i) => {
    const out = path.join(vdir, `p${i}.mp4`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(a), '-i', raw, '-t', String(z - a), '-vf', 'fps=30,scale=390:-2,format=yuv420p', '-c:v', 'libx264', '-crf', '20', out]);
    return out;
  });
  const list = path.join(vdir, 'list.txt');
  fs.writeFileSync(list, parts.map((x) => `file '${x}'`).join('\n'));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', path.join(outDir, 'mina_v3_nell_app.mp4')]);
  fs.writeFileSync(path.join(outDir, 'mina_v3_nell_app.json'), JSON.stringify({ segmenti: keep.map(([a, z, n]) => ({ n, durata: Math.round((z - a) * 10) / 10 })), errori: errors }, null, 2));
  fs.rmSync(vdir, { recursive: true, force: true });
  process.stdout.write(`errori pagina: ${errors.length}\n`);
})();
