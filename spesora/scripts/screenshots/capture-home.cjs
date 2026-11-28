/*
 * Screenshot della Home dall'app reale (demo web) per il confronto con la reference approvata.
 *   node scripts/screenshots/capture-home.cjs <url-base> <cartella> [ora HH:MM] [lingue separate da virgola]
 * Un solo questionario completo (italiano), poi la Home a 390×844, 375×667 e 430×932 in ogni lingua richiesta.
 * Misura anche la geometria dei blocchi (banner, card, riga ingredienti, riquadri) e la scrive in <cartella>/misure.json.
 * Infine registra la Home in italiano con le animazioni attive (saluto di Mina): video in <cartella>/video/, inizio
 * della Home in misure.json (videoStart, secondi).
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const SIZES = [
  [390, 844],
  [375, 667],
  [430, 932],
];

(async () => {
  const [root, outDir, time = '13:30', langs = 'it'] = process.argv.slice(2);
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch();
  const delta = new Date(`2026-11-23T${time}:00`).getTime() - Date.now();
  const fakeDate = (d) => {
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
  };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'it-IT', reducedMotion: 'reduce', recordVideo: { dir: path.join(outDir, 'video'), size: { width: 390, height: 844 } } });
  const t0 = Date.now();
  const p = await ctx.newPage();
  await p.addInitScript(fakeDate, delta);
  const errors = [];
  p.on('pageerror', (e) => errors.push(String(e)));
  const btn = (re) => p.getByRole('button', { name: re }).filter({ visible: true }).first();
  await p.goto(root + '/onboarding');
  await p.waitForTimeout(2000);
  for (let i = 0; i < 45; i++) {
    if (p.url().includes('/abbonamento')) break;
    const next = btn(/^(Avanti|Salta|Continua|Procedi)/);
    if (!(await next.count())) {
      await p.waitForTimeout(800);
      continue;
    }
    await next.click().catch(() => {});
    await p.waitForTimeout(500);
    if (await p.getByText(/Preparo la tua settimana/).count()) await p.waitForTimeout(4000);
  }
  await p.waitForTimeout(1500);
  const report = {};
  for (const lang of langs.split(',')) {
    await p.evaluate((l) => localStorage.setItem('mina.language', l), lang);
    for (const [w, h] of SIZES) {
      await p.setViewportSize({ width: w, height: h });
      await p.goto(root + '/');
      await p.waitForTimeout(2600);
      const name = `${lang}_${w}x${h}`;
      await p.screenshot({ path: path.join(outDir, `${name}.png`) });
      // geometria: rettangoli dei blocchi principali e testi tagliati
      report[name] = await p.evaluate(() => {
        const rect = (el) => {
          const r = el.getBoundingClientRect();
          return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
        };
        const byLabel = (re) => [...document.querySelectorAll('[aria-label]')].find((e) => re.test(e.getAttribute('aria-label')) && e.getBoundingClientRect().height > 0);
        const out = {};
        const cook = [...document.querySelectorAll('[role=button]')].find((e) => /^(Cucina ora|Cook now|Cocinar|Kochen|Cuisiner|Cozinhar)$/.test(e.getAttribute('aria-label') || ''));
        if (cook) out.cook = rect(cook);
        const ingr = byLabel(/^(Ingredienti|Ingredients|Ingredientes|Zutaten|Ingrédients):/);
        if (ingr) out.ingredients = rect(ingr);
        const cut = [];
        for (const el of document.querySelectorAll('div')) {
          const cs = getComputedStyle(el);
          if (cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1 && el.getBoundingClientRect().height > 0) cut.push(el.textContent.trim().slice(0, 60));
        }
        out.cut = [...new Set(cut)];
        out.scrollHeight = document.scrollingElement.scrollHeight;
        return out;
      });
      process.stdout.write(`${name} ${JSON.stringify(report[name])}\n`);
    }
  }
  // registrazione con le animazioni attive, nello stesso contesto (i dati dell'app restano): il video del contesto parte
  // dal questionario, il tratto della Home inizia a `videoStart` secondi
  await p.evaluate(() => localStorage.setItem('mina.language', 'it'));
  await p.setViewportSize({ width: 390, height: 844 });
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  report.videoStart = (Date.now() - t0) / 1000;
  await p.goto(root + '/');
  await p.waitForTimeout(7000);
  report.errors = errors;
  fs.writeFileSync(path.join(outDir, 'misure.json'), JSON.stringify(report, null, 2));
  process.stdout.write(`errori pagina: ${errors.length}\n`);
  await ctx.close();
  await b.close();
})();
