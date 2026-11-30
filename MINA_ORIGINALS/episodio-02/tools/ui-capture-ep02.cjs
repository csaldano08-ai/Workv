/**
 * Interfaccia vera di Mina per l'EP02 (390×844 a risoluzione doppia): questionario con risposte predefinite e 1 persona,
 * poi Settimana, Spesa e Oggi; infine la lista vera spuntata voce per voce (Broccolo, Carota, Pasta di semola): per ogni
 * voce una schermata prima e una dopo il tocco e la posizione reale della casella (per sincronizzare il pollice).
 *   node ui-capture-ep02.cjs <url-base> <cartella> [data-ora iso]
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
(async () => {
  const [root, outDir, when = '2026-12-01T18:10:00'] = process.argv.slice(2);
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
  const text = async (name) => fs.writeFileSync(path.join(outDir, name + '.txt'), await p.evaluate(() => document.body.innerText));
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
  for (const r of ['/', '/settimana', '/spesa']) {
    await p.goto(root + r);
    await p.waitForTimeout(2500);
    const n = r === '/' ? 'oggi' : r.slice(1);
    await text(n);
    await shot(n);
  }
  // lista: per ogni voce, centrata nello schermo, prima e dopo la spunta
  await p.goto(root + '/spesa');
  await p.waitForTimeout(2500);
  const boxes = {};
  for (const [key, name] of [['broccolo', /^Broccolo/], ['carota', /^Carota/], ['pasta', /^Pasta di semola/]]) {
    const cb = p.getByRole('checkbox', { name }).filter({ visible: true }).first();
    await cb.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await p.waitForTimeout(700);
    await shot('lista_' + key + '_prima');
    const bb = await cb.boundingBox();
    const inner = await cb.evaluate((el) => {
      const r = [...el.querySelectorAll('*')].map((c) => c.getBoundingClientRect()).filter((r) => r.width > 14 && r.width < 40 && Math.abs(r.width - r.height) < 3)[0];
      return r ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
    });
    boxes[key] = { riga: bb, casella: inner };
    await cb.click();
    await p.waitForTimeout(600);
    await shot('lista_' + key + '_dopo');
    await text('lista_' + key + '_dopo');
  }
  fs.writeFileSync(path.join(outDir, 'caselle.json'), JSON.stringify(boxes, null, 1));
  const state = await p.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])));
  fs.writeFileSync(path.join(outDir, 'localStorage.json'), JSON.stringify(state, null, 1));
  console.log(errors.join('\n') || 'nessun errore');
  await b.close();
})();
