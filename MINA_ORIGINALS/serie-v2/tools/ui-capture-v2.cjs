/**
 * Schermate VERE di Mina per la serie V2 (app web locale, nessuna modifica all'app): 390×844 a risoluzione doppia.
 * Ogni episodio ha la sua data (l'orologio del browser è spostato) e un questionario con le risposte predefinite e
 * 1 persona. Si salvano immagini, testi visibili e posizioni reali degli elementi toccati (per far cadere il dito lì).
 *   node ui-capture-v2.cjs <episodio: 04|05|06|07|tutti> <cartella>
 */
const fs = require('fs');
const path = require('path');
const { open } = require('./pw.cjs');

const ROOT = 'http://localhost:8199';
async function sessione(when, outDir) {
  fs.mkdirSync(outDir, { recursive: true });
  const o = await open({ width: 390, height: 844, scale: 2 });
  const p = o.page;
  await o.ctx.addInitScript((d) => {
    const R = Date;
    class D extends R { constructor(...a) { if (a.length === 0) super(R.now() + d); else super(...a); } static now() { return R.now() + d; } }
    // eslint-disable-next-line no-global-assign
    Date = D;
    localStorage.setItem('mina.language', 'it');
  }, new Date(when).getTime() - Date.now());
  const btn = (re) => p.getByRole('button', { name: re }).filter({ visible: true }).first();
  const shot = async (name) => { await p.waitForTimeout(900); await p.screenshot({ path: path.join(outDir, name + '.png') }); process.stdout.write('  ' + name + '\n'); };
  const text = async (name) => fs.writeFileSync(path.join(outDir, name + '.txt'), p.url() + '\n' + (await p.evaluate(() => document.body.innerText)));
  const box = async (loc) => loc.boundingBox();
  await p.goto(ROOT + '/onboarding');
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
  return { ...o, p, btn, shot, text, box, outDir };
}
const save = (dir, name, obj) => fs.writeFileSync(path.join(dir, name + '.json'), JSON.stringify(obj, null, 1));

const EP = {
  // sabato mattina, giorno di spesa: lista intera, poi pasta e verdure già nel carrello (spuntate)
  async '04'(dir) {
    const s = await sessione('2026-12-12T10:20:00', dir);
    const { p } = s;
    await p.goto(ROOT + '/spesa');
    await p.waitForTimeout(2500);
    await s.text('spesa_inizio');
    await s.shot('spesa_inizio');
    const presi = [];
    for (const re of [/^Pasta/i, /^(Zucchin|Carot|Broccol|Pomodor|Spinac|Cavol|Insalat|Peperon|Cipoll|Melanzan|Fagiolin|Funghi)/i]) {
      const cbs = p.getByRole('checkbox', { name: re, checked: false }).filter({ visible: true });
      const n = Math.min(await cbs.count(), re.source.includes('Pasta') ? 1 : 3);
      for (let i = 0; i < n; i++) {
        const cb = p.getByRole('checkbox', { name: re, checked: false }).filter({ visible: true }).first();
        presi.push(await cb.getAttribute('aria-label').catch(() => null) ?? (await cb.innerText()).split('\n')[0]);
        await cb.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await cb.click();
        await p.waitForTimeout(350);
      }
    }
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.mouse.move(195, 500);
    await p.mouse.wheel(0, -3000);
    await p.waitForTimeout(800);
    await s.text('spesa_parziale');
    await s.shot('spesa_parziale');
    await p.mouse.wheel(0, 420);
    await p.waitForTimeout(800);
    await s.shot('spesa_parziale_giu');
    save(dir, 'spesa_presi', presi);
    console.log(o_err(s));
    await s.browser.close();
  },
  // martedì sera, 19:42: Oggi (la cena pianificata) e la ricetta aperta toccando la scheda
  async '05'(dir) {
    const s = await sessione('2026-12-15T19:42:00', dir);
    const { p } = s;
    await spesaFatta(s);
    await p.goto(ROOT + '/');
    await p.waitForTimeout(2500);
    await s.text('oggi');
    await s.shot('oggi');
    await ricetta(s, 'ricetta');
    console.log(o_err(s));
    await s.browser.close();
  },
  // domenica sera: la settimana; lunedì sera: Oggi (cena del lunedì)
  async '06'(dir) {
    let s = await sessione('2026-12-13T21:10:00', dir);
    let { p } = s;
    await p.goto(ROOT + '/settimana');
    await p.waitForTimeout(2500);
    await s.text('settimana_dom');
    await s.shot('settimana_dom');
    await p.mouse.move(195, 500);
    await p.mouse.wheel(0, 380);
    await p.waitForTimeout(900);
    await s.shot('settimana_dom_giu');
    // lunedì: stessa app, un giorno dopo (nuova sessione con l'orologio al lunedì sera)
    console.log(o_err(s));
    await s.browser.close();
    s = await sessione('2026-12-14T19:55:00', dir + '/lun');
    p = s.p;
    await spesaFatta(s);
    await p.goto(ROOT + '/');
    await p.waitForTimeout(2500);
    await s.text('oggi_lun');
    await s.shot('oggi_lun');
    await ricetta(s, 'ricetta_lun');
    console.log(o_err(s));
    await s.browser.close();
  },
  // mercoledì a pranzo: settimana → ricetta di un pasto → lista della spesa organizzata
  async '07'(dir) {
    const s = await sessione('2026-12-16T13:05:00', dir);
    const { p } = s;
    await p.goto(ROOT + '/settimana');
    await p.waitForTimeout(2500);
    await s.text('settimana');
    await s.shot('settimana');
    // il pasto toccato: la cena di oggi nella settimana (posizione vera salvata)
    const items = await p.evaluate(() => [...document.querySelectorAll('*')].filter((e) => e.children.length === 0 && /·\s*(13|20):00/.test(e.textContent)).map((e) => {
      const r = e.getBoundingClientRect();
      return { t: e.textContent.trim(), x: r.x, y: r.y, w: r.width, h: r.height };
    }));
    save(s.outDir, 'settimana_voci', items);
    await p.goto(ROOT + '/');
    await p.waitForTimeout(2500);
    await s.text('oggi');
    await s.shot('oggi');
    await ricetta(s, 'ricetta');
    await p.goto(ROOT + '/spesa');
    await p.waitForTimeout(2500);
    await s.text('spesa');
    await s.shot('spesa');
    await p.mouse.move(195, 500);
    await p.mouse.wheel(0, 420);
    await p.waitForTimeout(900);
    await s.shot('spesa_giu');
    console.log(o_err(s));
    await s.browser.close();
  },
};
const o_err = (s) => (s.errs.length ? 'errori: ' + s.errs.join(' | ') : 'nessun errore');

/** La spesa della settimana è fatta: tutta la lista vera spuntata e gli acquisti confermati nell'app. */
async function spesaFatta(s) {
  const { p, btn } = s;
  await p.goto(ROOT + '/spesa');
  await p.waitForTimeout(2500);
  let n = 0;
  for (let k = 0; k < 90; k++) {
    const cb = p.getByRole('checkbox', { checked: false }).filter({ visible: true }).first();
    if (!(await cb.count())) break;
    await cb.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await cb.click();
    n++;
    await p.waitForTimeout(200);
  }
  await btn(/^Conferma acquisti/).click();
  await p.waitForTimeout(800);
  await btn(/^Conferma$/).click();
  await p.waitForTimeout(1500);
  console.log('  spesa fatta:', n, 'prodotti');
}

/** Tocca la scheda del pasto in Oggi (posizione vera salvata), apre la ricetta, scorre fino a ingredienti e passaggi. */
async function ricetta(s, name) {
  const { p } = s;
  const t = await p.evaluate(() => {
    const txt = document.body.innerText.split('\n').map((l) => l.trim()).filter(Boolean);
    const i = txt.findIndex((l) => /^(Cena|Pranzo)$/.test(l));
    return i >= 0 ? txt[i + 1] : null;
  });
  const card = p.getByText(t, { exact: true }).first();
  save(s.outDir, name + '_scheda', { titolo: t, box: await card.boundingBox() });
  await card.click();
  await p.waitForTimeout(2500);
  await s.text(name);
  await s.shot(name);
  await p.mouse.move(195, 600);
  for (const [dy, nm] of [[240, name + '_ingredienti'], [300, name + '_passi']]) {
    await p.mouse.wheel(0, dy);
    await p.waitForTimeout(900);
    await s.shot(nm);
  }
  await p.goBack().catch(() => {});
  await p.waitForTimeout(1500);
}

(async () => {
  const [ep, out] = process.argv.slice(2);
  for (const k of ep === 'tutti' ? Object.keys(EP) : [ep]) {
    console.log('episodio', k);
    await EP[k](path.join(out, 'ep' + k));
  }
})();
