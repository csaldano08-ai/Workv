/** Esplorazione: per una data, la cena di oggi e la settimana generate dall'app vera (solo testo). node ui-esplora.cjs <url> <data-ora> */
const { chromium } = require('playwright');
(async () => {
  const [root, when] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--disable-gpu'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: 'it-IT', reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  const delta = new Date(when).getTime() - Date.now();
  await p.addInitScript((d) => { const R = Date; class D extends R { constructor(...a) { if (a.length === 0) super(R.now() + d); else super(...a); } static now() { return R.now() + d; } } Date = D; localStorage.setItem('mina.language', 'it'); }, delta);
  const btn = (re) => p.getByRole('button', { name: re }).filter({ visible: true }).first();
  await p.goto(root + '/onboarding'); await p.waitForTimeout(2500);
  await btn(/^Avanti/).click();
  await p.waitForFunction(() => document.body.innerText.includes('Quante persone'), null, { timeout: 15000 });
  await p.getByText('1', { exact: true }).first().click(); await p.waitForTimeout(300);
  for (let i = 0; i < 24; i++) { if (await btn(/^Continua/).count()) break; await btn(/^(Avanti|Salta)/).click().catch(() => {}); await p.waitForTimeout(400); }
  await btn(/^Continua/).click();
  await p.waitForFunction(() => document.body.innerText.includes('La tua settimana è pronta'), null, { timeout: 30000 });
  await p.waitForTimeout(1000); await btn(/^Procedi/).click(); await p.waitForTimeout(1800);
  await p.goto(root + '/'); await p.waitForTimeout(2000);
  console.log('=== OGGI', when, '\n' + (await p.evaluate(() => document.body.innerText)).replace(/\n+/g, ' | ').slice(0, 400));
  await p.goto(root + '/settimana'); await p.waitForTimeout(2000);
  console.log('=== SETTIMANA\n' + (await p.evaluate(() => document.body.innerText)).replace(/\n+/g, ' | ').slice(0, 900));
  await b.close();
})();
