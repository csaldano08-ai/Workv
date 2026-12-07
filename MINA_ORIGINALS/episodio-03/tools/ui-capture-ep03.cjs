/**
 * Interfaccia vera di Mina per l'EP03 (390×844 a risoluzione doppia), giovedì 10 dicembre 2026 sera.
 * Questionario con le risposte predefinite e 1 persona; la spesa della settimana è fatta (tutta la lista spuntata e
 * confermata nell'app: il frigo di Luca è pieno), poi: Oggi (la cena di stasera, «Hai tutto») e la ricetta aperta
 * toccando la scheda della cena. Salva testi, stato e la posizione reale della scheda (per sincronizzare il pollice).
 *   node ui-capture-ep03.cjs <url-base> <cartella> [data-ora iso]
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
(async () => {
  const [root, outDir, when = '2026-12-10T19:40:00'] = process.argv.slice(2);
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch({ args: ['--disable-gpu'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'it-IT', reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  const delta = new Date(when).getTime() - Date.now();
  await p.addInitScript((d) => {
    const R = Date;
    class D extends R { constructor(...a) { if (a.length === 0) super(R.now() + d); else super(...a); } static now() { return R.now() + d; } }
    Date = D;
    localStorage.setItem('mina.language', 'it');
  }, delta);
  const errors = [];
  p.on('pageerror', (e) => errors.push(String(e)));
  const btn = (re) => p.getByRole('button', { name: re }).filter({ visible: true }).first();
  const shot = async (name) => { await p.waitForTimeout(900); await p.screenshot({ path: path.join(outDir, name + '.png') }); process.stdout.write(name + '\n'); };
  const text = async (name) => fs.writeFileSync(path.join(outDir, name + '.txt'), p.url() + '\n' + (await p.evaluate(() => document.body.innerText)));
  await p.goto(root + '/onboarding');
  await p.waitForTimeout(3000);
  await btn(/^Avanti/).click();
  await p.waitForFunction(() => document.body.innerText.includes('Quante persone'), null, { timeout: 15000 });
  await p.getByText('1', { exact: true }).first().click();
  await p.waitForTimeout(400);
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
  await p.goto(root + '/');
  await p.waitForTimeout(2500);
  await text('oggi_prima');
  // la spesa è fatta: si spunta tutta la lista vera e si confermano gli acquisti
  await p.goto(root + '/spesa');
  await p.waitForTimeout(2500);
  await text('spesa_prima');
  let n = 0;
  for (let k = 0; k < 80; k++) {
    const cb = p.getByRole('checkbox', { checked: false }).filter({ visible: true }).first();
    if (!(await cb.count())) break;
    await cb.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await cb.click();
    n++;
    await p.waitForTimeout(250);
  }
  console.log('spuntate', n);
  await text('spesa_spuntata');
  await btn(/^Conferma acquisti/).click();
  await p.waitForTimeout(800);
  await text('conferma_dialogo');
  await btn(/^Conferma$/).click();
  await p.waitForTimeout(1500);
  await text('spesa_dopo');
  await p.goto(root + '/');
  await p.waitForTimeout(2500);
  await text('oggi');
  await shot('oggi');
  // posizione reale della scheda della cena (titolo) per il tocco del pollice
  const card = await p.getByText(/^Pasta funghi e salsiccia$/).first().boundingBox();
  fs.writeFileSync(path.join(outDir, 'scheda.json'), JSON.stringify({ titolo: card }, null, 1));
  await p.getByText(/^Pasta funghi e salsiccia$/).first().click();
  await p.waitForTimeout(2500);
  await text('ricetta');
  await shot('ricetta');
  // la ricetta scorre in un contenitore interno: si scorre con la rotella, come un dito
  await p.mouse.move(195, 600);
  for (const [dy, nm] of [[240, 'ricetta_ingredienti'], [240, 'ricetta_giu']]) {
    await p.mouse.wheel(0, dy);
    await p.waitForTimeout(900);
    await shot(nm);
  }
  const state = await p.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])));
  fs.writeFileSync(path.join(outDir, 'localStorage.json'), JSON.stringify(state, null, 1));
  console.log(errors.join('\n') || 'nessun errore');
  await b.close();
})();
