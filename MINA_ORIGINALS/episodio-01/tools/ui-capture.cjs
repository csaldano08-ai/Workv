/**
 * Cattura dell'interfaccia vera di Mina dalla demo web (390×844, risoluzione doppia) per l'episodio.
 *   node ui-capture.cjs <url-base> <cartella> [data-ora iso]
 * Il questionario si compila con le risposte predefinite (animazioni spente), poi si fotografano: Oggi, la cena di
 * stasera, la ricetta, la Modalità Cucina. Salva anche `ui.json` con la cena trovata e il testo della notifica.
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const [root, outDir, when = '2026-12-01T19:46:00'] = process.argv.slice(2);
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch({ args: ['--disable-gpu'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'it-IT', reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  const delta = new Date(when).getTime() - Date.now();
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
  const btn = (re) => p.getByRole('button', { name: re }).filter({ visible: true }).first();
  const shot = async (name) => {
    await p.waitForTimeout(900);
    await p.screenshot({ path: path.join(outDir, name + '.png') });
    process.stdout.write(name + '\n');
  };
  await p.goto(root + '/onboarding');
  await p.waitForTimeout(2500);
  // Luca vive da solo: 1 persona
  await btn(/^Avanti/).click();
  await p.waitForFunction(() => document.body.innerText.includes('Quante persone'), null, { timeout: 10000 });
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
  fs.writeFileSync(path.join(outDir, 'oggi.txt'), await p.evaluate(() => document.body.innerText));
  // Martedì è il giorno di spesa del piano: Luca ha comprato pasta e broccoli (spuntati e confermati nella lista vera)
  await p.goto(root + '/spesa');
  await p.waitForTimeout(2500);
  for (const name of [/^Pasta di semola/, /^Broccolo/]) {
    const line = p.getByRole('checkbox', { name }).filter({ visible: true }).first();
    if (await line.count()) await line.click();
    else await p.getByText(name).first().click();
    await p.waitForTimeout(500);
  }
  await btn(/^Conferma acquisti/).click();
  await p.waitForTimeout(800);
  await btn(/^Conferma$/).click();
  await p.waitForTimeout(1500);
  fs.writeFileSync(path.join(outDir, 'spesa.txt'), await p.evaluate(() => document.body.innerText));
  await p.goto(root + '/');
  await p.waitForTimeout(2500);
  // la cena di stasera, come la apre la notifica (/ricetta/<id>?mealId=…)
  const state = await p.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])));
  fs.writeFileSync(path.join(outDir, 'localStorage.json'), JSON.stringify(state, null, 1));
  await p.getByText('Cucina ora').first().click();
  await p.waitForTimeout(1500);
  fs.writeFileSync(path.join(outDir, 'dopo_cucina_ora.txt'), p.url() + '\n' + (await p.evaluate(() => document.body.innerText)));
  await shot('cucina_ora');
  console.log('URL', p.url());
  for (let i = 2; i <= 5; i++) {
    await btn(/^Avanti/).click().catch(() => {});
    await p.waitForTimeout(700);
    await shot('cucina_passo' + i);
  }
  await p.goto(root + '/ricetta/pasta_broccoli?mealId=m_2026-12-01_cena');
  await p.waitForTimeout(2500);
  fs.writeFileSync(path.join(outDir, 'ricetta.txt'), await p.evaluate(() => document.body.innerText));
  await shot('ricetta');
  await p.evaluate(() => window.scrollTo(0, 700));
  await shot('ricetta_giu');
  await p.goto(root + '/');
  await p.waitForTimeout(2500);
  await shot('oggi');
  console.log(errors.join('\n') || 'nessun errore');
  await b.close();
})();
