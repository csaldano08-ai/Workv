/**
 * Strumento di sviluppo (non fa parte del sito): fotografa le schermate VERE di Mina dalla build web dell'app,
 * in italiano e in inglese, per i mockup della waitlist. Non modifica l'app: la usa come un utente.
 *   node scripts/capture-app-screens.cjs <url build web dell'app> <cartella uscita>
 * Questionario con le risposte predefinite e 1 persona, data simulata martedì 1 dicembre 2026 alle 18:10.
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const [root, outDir] = process.argv.slice(2);
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch({ args: ['--disable-gpu'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'it-IT', reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  const delta = new Date('2026-12-01T18:10:00').getTime() - Date.now();
  await p.addInitScript((d) => {
    const R = Date;
    class D extends R { constructor(...a) { if (a.length === 0) super(R.now() + d); else super(...a); } static now() { return R.now() + d; } }
    Date = D;
    if (!localStorage.getItem('mina.language')) localStorage.setItem('mina.language', 'it');
  }, delta);
  const btn = (re) => p.getByRole('button', { name: re }).filter({ visible: true }).first();
  await p.goto(root + '/onboarding');
  await p.waitForTimeout(3000);
  await btn(/^Avanti/).click();
  await p.waitForFunction(() => document.body.innerText.includes('Quante persone'), null, { timeout: 15000 });
  await p.getByText('1', { exact: true }).first().click();
  for (let i = 0; i < 24; i++) {
    if (await btn(/^Continua/).count()) break;
    await btn(/^(Avanti|Salta)/).click().catch(() => {});
    await p.waitForTimeout(450);
  }
  await btn(/^Continua/).click();
  await p.waitForFunction(() => document.body.innerText.includes('La tua settimana è pronta'), null, { timeout: 30000 });
  await p.waitForTimeout(1200);
  await btn(/^Procedi/).click();
  await p.waitForTimeout(2000);
  for (const lang of ['it', 'en']) {
    await p.evaluate((l) => localStorage.setItem('mina.language', l), lang);
    for (const [name, route] of [['oggi', '/'], ['settimana', '/settimana'], ['spesa', '/spesa'], ['ricetta', '/ricetta/pasta_broccoli?mealId=m_2026-12-01_cena']]) {
      await p.goto(root + route);
      await p.waitForTimeout(2600);
      await p.screenshot({ path: path.join(outDir, `${name}-${lang}.png`) });
      process.stdout.write(`${name}-${lang} `);
    }
    // Modalità Cucina: passo dopo passo (dalla ricetta di stasera)
    await p.goto(root + '/');
    await p.waitForTimeout(2500);
    const cook = p.getByText(lang === 'it' ? 'Cucina ora' : /^Cook now/i).first();
    if (await cook.count()) {
      await cook.click();
      await p.waitForTimeout(1500);
      await btn(lang === 'it' ? /^Avanti/ : /^Next/).click().catch(() => {});
      await p.waitForTimeout(900);
      await p.screenshot({ path: path.join(outDir, `cucina-${lang}.png`) });
      process.stdout.write(`cucina-${lang} `);
    }
  }
  console.log('fatto');
  await b.close();
})();
