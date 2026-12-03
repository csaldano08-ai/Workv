/**
 * Verifica cosa carica DAVVERO una pagina: richieste per dominio, cookie, localStorage, sessionStorage, IndexedDB,
 * violazioni CSP. Da lanciare sul sito in anteprima con i moduli Brevo veri (e sul sito locale, per confronto).
 *   node scripts/audit-trackers.cjs <url> [url ...]     (richiede Playwright)
 * Non invia nessun modulo e non scrive nessuna email.
 */
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  let bad = 0;
  for (const url of process.argv.slice(2)) {
    const ctx = await b.newContext();
    const p = await ctx.newPage();
    const origins = new Map();
    const csp = [];
    p.on('request', (r) => { const o = new URL(r.url()).origin; origins.set(o, (origins.get(o) ?? 0) + 1); });
    p.on('console', (m) => /Content Security Policy|Refused to/i.test(m.text()) && csp.push(m.text().slice(0, 160)));
    const failed = [];
    p.on('requestfailed', (r) => failed.push(new URL(r.url()).origin));
    await p.goto(url, { waitUntil: 'networkidle' }).catch((e) => console.log('errore di caricamento:', e.message));
    await p.waitForTimeout(2500);
    const store = await p.evaluate(async () => ({
      localStorage: Object.keys(localStorage),
      sessionStorage: Object.keys(sessionStorage),
      indexedDB: (await indexedDB.databases?.().catch(() => []))?.map((d) => d.name) ?? [],
    }));
    const cookies = (await ctx.cookies()).map((c) => ({ nome: c.name, dominio: c.domain, scadenza: c.expires > 0 ? new Date(c.expires * 1000).toISOString().slice(0, 10) : 'sessione', secure: c.secure, httpOnly: c.httpOnly }));
    const base = new URL(url).origin;
    const terzi = [...origins.keys()].filter((o) => o !== base);
    console.log(`\n== ${url}`);
    console.log('origini contattate:', Object.fromEntries(origins));
    console.log('di terzi:', terzi.length ? terzi : 'nessuna');
    if (failed.length) console.log('richieste fallite (host non raggiungibile da qui?):', [...new Set(failed)]);
    console.log('cookie:', cookies.length ? cookies : 'nessuno');
    console.log('storage:', JSON.stringify(store));
    console.log('violazioni CSP:', csp.length ? csp : 'nessuna');
    if (cookies.length || store.localStorage.length || store.sessionStorage.length) bad++;
    await ctx.close();
  }
  await b.close();
  if (bad) console.log('\nATTENZIONE: trovati cookie o dati nel browser: riportali e valuta informativa/banner prima di aprire.');
})();
