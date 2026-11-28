/*
 * Video delle animazioni di Mina nell'app reale (demo web, 390×844, animazioni attive):
 * primo avvio (Mina esce dal basso e saluta), benvenuto, Home (saluto nel banner), tocco su Mina (saltello felice),
 * Ricette (Mina diventa Mina Chef), Modalità Cucina (Mina Chef reagisce al passaggio), pagina di Mina (tutte le pose).
 *   node scripts/screenshots/record-minaC.cjs <url-base> <cartella>
 * Il questionario si compila con le animazioni spente e viene tagliato dal video: restano solo i tratti con Mina.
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
  const t0 = Date.now();
  const p = await ctx.newPage();
  const delta = new Date('2026-11-23T12:15:00').getTime() - Date.now();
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

  await seg('intro e benvenuto', async () => {
    await p.goto(root + '/');
    await p.waitForTimeout(7500);
  });
  // questionario veloce, senza animazioni (tagliato dal video)
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.goto(root + '/onboarding');
  await p.waitForTimeout(1500);
  for (let i = 0; i < 45; i++) {
    if (p.url().includes('/abbonamento')) break;
    const next = btn(/^(Avanti|Salta|Continua|Procedi)/);
    if (!(await next.count())) {
      await p.waitForTimeout(700);
      continue;
    }
    await next.click().catch(() => {});
    await p.waitForTimeout(400);
    if (await p.getByText(/Preparo la tua settimana/).count()) await p.waitForTimeout(4000);
  }
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  await p.goto(root + '/');
  await p.waitForTimeout(300);
  await seg('Home: saluto nel banner', async () => {
    await p.goto(root + '/');
    await p.waitForTimeout(4200);
  });
  await seg('Tocco: saltello felice', async () => {
    const mina = p.locator('[aria-label="Mina, la tua borsetta della spesa"]').first();
    await mina.click();
    await p.waitForTimeout(1600);
    await mina.click();
    await p.waitForTimeout(1600);
  });
  await seg('Ricette: Mina diventa Mina Chef', async () => {
    await p.goto(root + '/ricette');
    await p.waitForTimeout(3200);
  });
  await seg('Modalità Cucina: Mina Chef', async () => {
    await p.goto(root + '/cucina/bucatini_amatriciana');
    await p.waitForTimeout(2600);
    await btn(/^Avanti/).click().catch(() => {});
    await p.waitForTimeout(2200);
  });
  await seg('Pagina di Mina: le pose', async () => {
    await p.goto(root + '/mina');
    await p.waitForTimeout(3500);
    await p.mouse.wheel(0, 700);
    await p.waitForTimeout(2600);
    await p.mouse.wheel(0, 700);
    await p.waitForTimeout(2600);
  });
  await ctx.close();
  await b.close();
  const raw = path.join(vdir, fs.readdirSync(vdir).find((f) => f.endsWith('.webm')));
  // ritaglia i tratti con Mina e li unisce
  const parts = keep.map(([a, z], i) => {
    const out = path.join(vdir, `p${i}.mp4`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(a), '-i', raw, '-t', String(z - a), '-vf', 'fps=30,scale=390:-2,format=yuv420p', '-c:v', 'libx264', '-crf', '20', out]);
    return out;
  });
  const list = path.join(vdir, 'list.txt');
  fs.writeFileSync(list, parts.map((x) => `file '${x}'`).join('\n'));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', path.join(outDir, 'mina_animazioni_app.mp4')]);
  fs.writeFileSync(path.join(outDir, 'mina_animazioni_app.json'), JSON.stringify({ segmenti: keep.map(([a, z, n]) => ({ n, durata: Math.round((z - a) * 10) / 10 })), errori: errors }, null, 2));
  fs.rmSync(vdir, { recursive: true, force: true });
  process.stdout.write(`errori pagina: ${errors.length}\n`);
})();
