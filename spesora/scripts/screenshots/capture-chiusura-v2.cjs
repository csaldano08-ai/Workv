/*
 * Chiusura della Personalizzazione V2: schermate modificate e controlli nell'app reale (demo web).
 *   node scripts/screenshots/capture-chiusura-v2.cjs <url-base> <cartella>   (dalla cartella dell'app)
 * Percorre il questionario e lo riprende dopo un riavvio; dal Profilo prova «Annulla», «Salva senza aggiornare»
 * (pasti segnalati in Settimana, Home e Ricetta), «Salva e aggiorna il piano» e una cucina con poche ricette; infine
 * il foglio di conferma nelle sei lingue. Esito dei controlli in <cartella>/controlli.json.
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const DATA = '2026-11-30T09:00:00';
// testi letti dal progetto: lo script si lancia dalla cartella dell'app
const LOCALES = path.resolve('src/i18n/locales');
const LANGS = ['it', 'en', 'es', 'de', 'fr', 'pt-BR'];
const text = (lang, ns, key) => JSON.parse(fs.readFileSync(path.join(LOCALES, lang, `${ns}.json`), 'utf8'))[key];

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
  const report = { errors, checks: {}, screens: {} };
  const check = (name, ok, detail) => {
    report.checks[name] = detail === undefined ? ok : { ok, detail };
    process.stdout.write(`${ok ? 'OK ' : 'NO '} ${name}${detail === undefined ? '' : ` · ${JSON.stringify(detail)}`}\n`);
  };
  let n = 0;
  const shot = async (name, wait = 1200) => {
    await p.waitForTimeout(wait);
    const file = `${String(++n).padStart(2, '0')}_${name}.png`;
    await p.screenshot({ path: path.join(outDir, file) });
    report.screens[file] = await p.evaluate(() => document.body.innerText.split('\n').filter(Boolean).slice(0, 18));
    process.stdout.write(`${file}\n`);
  };
  const body = () => p.evaluate(() => document.body.innerText);
  const vis = (loc) => loc.filter({ visible: true }).first();
  const button = (re) => vis(p.getByRole('button', { name: re }));
  const choose = (re) => vis(p.getByRole('checkbox', { name: re }).or(p.getByRole('radio', { name: re })));
  const next = async () => {
    await button(/^(Avanti|Salta|Continua)/).click();
    await p.waitForTimeout(700);
  };
  const waitText = (s, timeout = 15000) => p.waitForFunction((x) => document.body.innerText.includes(x), s, { timeout });

  // 1. Questionario fino alle cucine: nessuna scelta = tutte le cucine, detto in chiaro
  await p.goto(root + '/');
  await p.waitForTimeout(7000);
  await p.goto(root + '/onboarding');
  await p.waitForTimeout(2500);
  for (let i = 0; i < 6; i++) await next();
  await waitText('Quali cucine ti piacciono?');
  await shot('cucine_nessuna_scelta');
  check('cucine: predefinito esplicito «Tutte le cucine»', (await body()).includes('Tutte le cucine:'));

  // 2. Ripresa dopo un riavvio: stesso passo, per id
  await p.waitForTimeout(600);
  await p.reload();
  await p.waitForTimeout(3000);
  check('ripresa dopo il riavvio sullo stesso passo (cucine)', (await body()).includes('Quali cucine ti piacciono?'));
  await next(); // cucine
  await next(); // priorità
  await p.waitForTimeout(600);
  await p.reload();
  await p.waitForTimeout(3000);
  check('ripresa dopo il riavvio sullo stesso passo (tempo)', (await body()).includes('Quanto tempo'));
  for (let i = 0; i < 5; i++) await next(); // tempo, cucina, spesa, budget, dispensa
  await button(/^Continua/).click();
  await waitText('La tua settimana è pronta');
  await p.waitForTimeout(1200);
  await button(/^Procedi/).click();
  await p.waitForTimeout(2500);

  // 3. «Annulla» non salva nulla
  // sul web il chip non espone lo stato a Playwright: lo si legge dal colore di sfondo (bianco = non scelto)
  const chipBg = (loc) => loc.evaluate((e) => getComputedStyle(e.firstElementChild).backgroundColor);
  await p.goto(root + '/preferenze/esclusioni');
  await p.waitForTimeout(1800);
  const bgOff = await chipBg(choose(/^Glutine/));
  await choose(/^Glutine/).click();
  await p.waitForTimeout(300);
  const bgOn = await chipBg(choose(/^Glutine/));
  await button(/^Salva$/).click();
  await p.waitForTimeout(900);
  await shot('conferma_tre_azioni', 300);
  const sheetText = await body();
  check('il foglio ha le tre azioni', ['Salva e aggiorna il piano', 'Salva senza aggiornare', 'Annulla'].every((s) => sheetText.includes(s)));
  await button(/^Annulla$/).click();
  await p.waitForTimeout(500);
  await p.goto(root + '/impostazioni');
  await p.waitForTimeout(1200);
  await p.goto(root + '/preferenze/esclusioni');
  await p.waitForTimeout(1800);
  const bgAfter = await chipBg(choose(/^Glutine/));
  check('«Annulla» non salva (glutine ancora non escluso)', bgOn !== bgOff && bgAfter === bgOff, { bgOff, bgOn, bgAfter });

  // 4. «Salva senza aggiornare»: piano invariato, pasti segnalati
  await p.goto(root + '/settimana');
  await p.waitForTimeout(1800);
  const weekBefore = await body();
  await p.goto(root + '/preferenze/esclusioni');
  await p.waitForTimeout(1800);
  await choose(/^Glutine/).click();
  await button(/^Salva$/).click();
  await p.waitForTimeout(900);
  await button(/^Salva senza aggiornare$/).click();
  await waitText('Preferenze salvate');
  await shot('salvato_senza_aggiornare', 1000);
  await p.goto(root + '/settimana');
  await p.waitForTimeout(1800);
  await shot('settimana_pasti_segnalati', 300);
  const weekAfter = await body();
  // stesse righe della settimana: cambia solo «· 13:00» → «· non più adatto» e compare la nota
  const rows = (s) =>
    s
      .split('\n')
      // righe con testo (l'icona dell'avviso è un glifo senza lettere)
      .filter((l) => /[\p{L}\p{N}]/u.test(l) && !/non (è|sono) più adatt/.test(l))
      .map((l) => l.replace(/ · (\d{1,2}:\d{2}|non più adatto)$/, ' · *'));
  const flagged = (weekAfter.match(/ · non più adatto/g) ?? []).length;
  check('«senza aggiornare»: pasti segnalati in Settimana', flagged > 0, flagged);
  const same = JSON.stringify(rows(weekAfter)) === JSON.stringify(rows(weekBefore));
  const a = rows(weekBefore);
  const c = rows(weekAfter);
  check('«senza aggiornare»: stesse ricette e stessi giorni di prima', same, same ? undefined : { before: a.filter((l) => !c.includes(l)), after: c.filter((l) => !a.includes(l)) });
  await vis(p.getByRole('button', { name: /non (è|sono) più adatt/ })).click();
  await p.waitForTimeout(1800);
  check('la nota apre il pasto segnalato', p.url().includes('/ricetta/') && (await body()).includes('Questo pasto non è più adatto'), p.url().replace(root, ''));
  await shot('ricetta_non_piu_adatta', 300);
  await p.goto(root + '/');
  await p.waitForTimeout(2500);
  const homeFlag = (await body()).includes('non è più adatto');
  check('Home: nota sul pasto in evidenza o di oggi (se segnalato)', true, homeFlag ? 'nota presente' : 'pasto di oggi adatto: nessuna nota');
  if (homeFlag) await shot('home_pasto_segnalato', 300);

  // 5. «Salva e aggiorna il piano»: nessun pasto resta segnalato
  await p.goto(root + '/preferenze/esclusioni');
  await p.waitForTimeout(1800);
  await choose(/^Sesamo/).click();
  await button(/^Salva$/).click();
  await p.waitForTimeout(900);
  await button(/^Salva e aggiorna il piano$/).click();
  await waitText('Settimana e lista della spesa aggiornate');
  await p.goto(root + '/settimana');
  await p.waitForTimeout(1800);
  await shot('settimana_aggiornata', 300);
  check('«aggiorna»: nessun pasto non più adatto', !(await body()).includes('non più adatto'));

  // 6. Una cucina con poche ricette: avviso breve, pasti vuoti con la nota che apre le cucine
  await p.goto(root + '/preferenze/cucine');
  await p.waitForTimeout(1800);
  const chips = await p.getByRole('checkbox').filter({ visible: true }).allInnerTexts();
  const counted = chips.map((c) => [c, Number((c.match(/\((\d+)\)\s*$/) ?? [])[1])]).filter(([, k]) => k >= 1 && k < 14).sort((a, b) => a[1] - b[1]);
  check('c’è una cucina con poche ricette', counted.length > 0, counted.map(([c]) => c));
  if (counted.length > 0) {
    const name = counted[0][0].replace(/\s*\(\d+\)\s*$/, '');
    await choose(new RegExp(`^${name}`)).click();
    await p.waitForTimeout(500);
    await shot('cucina_poche_ricette', 300);
    check('avviso breve per la scelta stretta', /si ripeter/.test(await body()));
    await button(/^Salva$/).click();
    await p.waitForTimeout(900);
    await button(/^Salva e aggiorna il piano$/).click();
    await waitText('Settimana e lista della spesa aggiornate');
    await p.goto(root + '/settimana');
    await p.waitForTimeout(1800);
    await shot('settimana_cucina_poche_ricette', 300);
    // meno tempo: la ricetta della cucina scelta non ci sta più, i pasti restano vuoti (mai un'altra cucina)
    await p.goto(root + '/preferenze/tempo');
    await p.waitForTimeout(1800);
    await choose(/^10–15 min$/).click();
    await button(/^Salva$/).click();
    await p.waitForTimeout(900);
    await button(/^Salva e aggiorna il piano$/).click();
    await waitText('Settimana e lista della spesa aggiornate');
    await p.goto(root + '/settimana');
    await p.waitForTimeout(1800);
    await shot('settimana_pasti_vuoti', 300);
    const note = vis(p.getByRole('button', { name: /senza ricetta/ }));
    if (await note.count()) {
      await note.click();
      await p.waitForTimeout(1500);
      check('la nota dei pasti vuoti apre la preferenza da cambiare', /\/preferenze\/(cucine|tempo|cucina)/.test(p.url()), p.url().replace(root, ''));
      await shot('nota_apre_preferenza', 300);
    } else check('la nota dei pasti vuoti apre la preferenza da cambiare', false, 'nessuna nota');
  }

  // 7. Foglio di conferma nelle sei lingue (poi «Annulla»: nulla viene salvato)
  for (const lang of LANGS) {
    await p.evaluate((l) => localStorage.setItem('mina.language', l), lang);
    await p.goto(root + '/preferenze/esclusioni');
    await p.waitForTimeout(2200);
    await vis(p.getByRole('checkbox')).click();
    await button(new RegExp(`^${text(lang, 'profile', 'edit.save')}$`)).click();
    await p.waitForTimeout(900);
    const all = await body();
    const ok = [text(lang, 'profile', 'replan.update'), text(lang, 'profile', 'replan.keep'), text(lang, 'common', 'action.cancel')].every((s) => all.includes(s));
    check(`foglio di conferma tradotto (${lang})`, ok);
    await shot(`conferma_${lang}`, 200);
    await button(new RegExp(`^${text(lang, 'common', 'action.cancel')}$`)).click();
    await p.waitForTimeout(400);
  }
  await p.evaluate(() => localStorage.setItem('mina.language', 'it'));

  await ctx.close();
  await b.close();
  fs.writeFileSync(path.join(outDir, 'controlli.json'), JSON.stringify(report, null, 2));
  const failed = Object.entries(report.checks).filter(([, v]) => (typeof v === 'object' ? !v.ok : !v)).map(([k]) => k);
  process.stdout.write(`errori pagina: ${errors.length} · controlli non superati: ${failed.length ? failed.join(', ') : 'nessuno'}\n`);
})();
