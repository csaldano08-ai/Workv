/*
 * Screenshot del questionario V2 e delle nuove preferenze nel Profilo, dall'app reale (demo web), in italiano.
 *   node scripts/screenshots/capture-personalizzazione.cjs <url-base> <cartella>
 * Percorre il questionario come lo «studente» dello scenario A (1 persona, cipolla da evitare, cucine scelte,
 * risparmio e velocità, 10–15 minuti, principiante, spesa settimanale, 30 € a settimana), fotografa ogni passo,
 * il caricamento e l'anteprima; poi Profilo → preferenze, la conferma del ricalcolo e il messaggio finale.
 * Esito (errori della pagina, testi visibili principali) in <cartella>/controlli.json.
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const DATA = '2026-11-30T09:00:00';

(async () => {
  const [root, outDir] = process.argv.slice(2);
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch();
  const delta = new Date(DATA).getTime() - Date.now();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'it-IT' });
  const p = await ctx.newPage();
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
  const report = { errors, screens: {} };
  let n = 0;
  const shot = async (name, wait = 1200) => {
    await p.waitForTimeout(wait);
    const file = `${String(++n).padStart(2, '0')}_${name}.png`;
    await p.screenshot({ path: path.join(outDir, file) });
    report.screens[file] = await p.evaluate(() => document.body.innerText.split('\n').filter(Boolean).slice(0, 14));
    // Test F: Mina (se c'è) non copre pulsanti, scelte o interruttori
    const overlap = await p.evaluate(() => {
      const mina = document.querySelector('[data-testid="mina-stage"]');
      if (!mina) return null;
      const m = mina.getBoundingClientRect();
      const hits = [];
      for (const el of document.querySelectorAll('[role="button"],[role="checkbox"],[role="radio"],[role="switch"],input,button')) {
        if (mina.contains(el)) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.left < m.right && r.right > m.left && r.top < m.bottom && r.bottom > m.top) hits.push((el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 40));
      }
      return hits;
    });
    if (overlap !== null) {
      report.minaOverlap = report.minaOverlap ?? {};
      report.minaOverlap[file] = overlap;
    }
    process.stdout.write(`${file}\n`);
  };
  const vis = (loc) => loc.filter({ visible: true }).first();
  const button = (re) => vis(p.getByRole('button', { name: re }));
  const choose = (re) => vis(p.getByRole('checkbox', { name: re }).or(p.getByRole('radio', { name: re })));
  const next = async () => {
    await button(/^(Avanti|Salta|Continua)/).click();
    await p.waitForTimeout(700);
  };

  // primo avvio: l'animazione iniziale, poi il questionario
  await p.goto(root + '/');
  await p.waitForTimeout(7000);
  await p.goto(root + '/onboarding');
  await p.waitForTimeout(2500);
  await shot('lingua', 0);
  await next();
  await vis(p.getByLabel('1 persona')).click();
  await shot('persone_appetito');
  await next();
  await shot('pasti');
  await next();
  await shot('dieta');
  await next();
  await shot('allergie');
  await next();
  await choose(/^Cipolla$/).click();
  await shot('da_evitare');
  await next();
  await shot('cucine');
  await choose(/^Francese/).click();
  await shot('cucine_poche_ricette');
  await choose(/^Italiana/).click();
  await shot('cucine_scelte');
  await next();
  await choose(/^Spendere meno$/).click();
  await p.getByRole('checkbox', { name: /^Cucinare in fretta$/ }).filter({ visible: true }).nth(1).click();
  await shot('priorita');
  await next();
  await choose(/^10–15 min$/).click();
  await shot('tempo');
  await next();
  await choose(/^Principiante$/).click();
  await shot('in_cucina');
  await next();
  await choose(/^Una volta a settimana$/).click();
  await shot('spesa');
  await next();
  await choose(/^30 €$/).click();
  await shot('budget');
  await next();
  await shot('dispensa');
  await next();
  await shot('promemoria');
  await button(/^Continua/).click();
  await shot('caricamento', 120);
  await p.waitForFunction(() => document.body.innerText.includes('La tua settimana è pronta'), null, { timeout: 15000 });
  await shot('anteprima', 1500);
  await button(/^Procedi/).click();
  await p.waitForTimeout(2500);

  await p.goto(root + '/impostazioni');
  await p.waitForTimeout(1800);
  await button(/^Preferenze pasti/).click();
  await shot('profilo_pasti');
  await button(/^Preferenze pasti/).click();
  await button(/^Preferenze alimentari/).click();
  await shot('profilo_cibo');
  await p.goto(root + '/preferenze/cucine');
  await shot('modifica_cucine', 1800);
  await choose(/^Asiatica/).click();
  await button(/^Salva$/).click();
  await shot('conferma_ricalcolo', 900);
  await button(/^Sì, aggiorna/).click();
  await p.waitForFunction(() => document.body.innerText.includes('Settimana e lista della spesa aggiornate'), null, { timeout: 15000 });
  await shot('settimana_aggiornata', 300);
  await p.goto(root + '/preferenze/priorita');
  await shot('modifica_priorita', 1800);
  await p.goto(root + '/preferenze/cucina');
  await shot('modifica_in_cucina', 1800);
  await p.goto(root + '/preferenze/budget-dettagli');
  await shot('modifica_budget', 1800);

  await ctx.close();
  await b.close();
  fs.writeFileSync(path.join(outDir, 'controlli.json'), JSON.stringify(report, null, 2));
  const withMina = Object.keys(report.minaOverlap ?? {});
  const covered = withMina.filter((f) => report.minaOverlap[f].length > 0);
  process.stdout.write(`errori pagina: ${errors.length} · schermate con Mina: ${withMina.length} · Mina sopra un controllo: ${covered.length ? covered.join(', ') : 'mai'}\n`);
})();
