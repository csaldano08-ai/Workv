/**
 * Test automatici della waitlist (node --test + Playwright, browser Chromium emulato: NON dispositivi fisici).
 * Costruiscono il sito, lo servono con le stesse intestazioni di _headers e verificano pagine, lingue, larghezze,
 * modulo demo, accessibilità di base, CSP, assenza di segreti e di email salvate, e che l'app non sia stata toccata.
 * La pipeline di produzione si prova con un modulo FINTO (tests/fixtures), mai con Brevo reale.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, execSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { start } from './serve.mjs';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require(join(execSync('npm root -g').toString().trim(), 'playwright')));
}
const build = (env = {}, outDir = 'dist') =>
  execFileSync('sh', ['-c', `node scripts/prebuild.mjs && npx astro build --outDir ${outDir} && node scripts/postbuild.mjs`], {
    cwd: ROOT,
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', WAITLIST_OUTDIR: join(ROOT, outDir), ...env },
    stdio: 'pipe',
  }).toString();

let server;
let base;
let browser;
const consoleLog = [];
const cspViolations = [];
async function page(width = 390, height = 844, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, ...opts });
  const p = await ctx.newPage();
  p.on('console', (m) => {
    consoleLog.push(m.text());
    if (/Content Security Policy|Refused to/i.test(m.text())) cspViolations.push(m.text());
  });
  p.on('pageerror', (e) => consoleLog.push('pageerror ' + e));
  return { ctx, p };
}

before(async () => {
  // 1) prova della pipeline di produzione con il modulo FINTO, 2) build normale (demo in locale)
  const prod = build(
    {
      PUBLIC_WAITLIST_MODE: 'production',
      WAITLIST_CONFIG: join(ROOT, 'tests/fixtures/waitlist.config.test.json'),
      PRIVACY_CONFIG: join(ROOT, 'tests/fixtures/privacy.config.test.json'),
      BREVO_EMBED_DIR: join(ROOT, 'tests/fixtures'),
    },
    'dist-prodtest',
  );
  globalThis.prodLog = prod;
  globalThis.prodNoEmbed = build({ PUBLIC_WAITLIST_MODE: 'production', BREVO_EMBED_DIR: join(ROOT, 'tests/no-embed') }, 'dist-closedtest');
  globalThis.cfDemo = build({ PUBLIC_WAITLIST_MODE: 'demo', CF_PAGES: '1' }, 'dist-cftest');
  globalThis.prev = build({ PUBLIC_WAITLIST_MODE: 'preview', BREVO_EMBED_DIR: join(ROOT, 'tests/fixtures') }, 'dist-preview');
  globalThis.prevSlots = build({ PUBLIC_WAITLIST_MODE: 'preview', BREVO_EMBED_DIR: join(ROOT, 'tests/no-embed') }, 'dist-prevslots');
  build({ PUBLIC_WAITLIST_MODE: 'preview' }, 'dist-preview-real');
  globalThis.prevProd = build({ PUBLIC_WAITLIST_MODE: 'preview', CF_PAGES: '1', CF_PAGES_BRANCH: 'mina-waitlist-v1', BREVO_EMBED_DIR: join(ROOT, 'tests/fixtures') }, 'dist-prevprod');
  globalThis.prevBranch = build({ PUBLIC_WAITLIST_MODE: 'preview', CF_PAGES: '1', CF_PAGES_BRANCH: 'mina-waitlist-preview-legal', BREVO_EMBED_DIR: join(ROOT, 'tests/fixtures') }, 'dist-prevbranch');
  build({ PUBLIC_WAITLIST_MODE: 'demo' }, 'dist');
  server = await start(0, join(ROOT, 'dist'));
  base = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  server?.close();
});

test('le pagine esistono e rispondono (IT, EN, privacy, conferma, 404, radice → /it/)', async () => {
  for (const [path, status] of [['/it/', 200], ['/en/', 200], ['/it/privacy/', 200], ['/en/privacy/', 200], ['/it/condizioni/', 200], ['/en/terms/', 200], ['/it/iscrizione-confermata/', 200], ['/en/subscription-confirmed/', 200], ['/non-esiste/', 404]]) {
    const r = await fetch(base + path, { redirect: 'manual' });
    assert.equal(r.status, status, path);
  }
  const root = await fetch(base + '/', { redirect: 'manual' });
  assert.equal(root.status, 302);
  assert.equal(root.headers.get('location'), '/it/');
});

test('intestazioni di sicurezza presenti', async () => {
  const r = await fetch(base + '/it/');
  const csp = r.headers.get('content-security-policy');
  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /script-src 'self'(;|$)/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(r.headers.get('x-frame-options'), 'DENY');
  assert.equal(r.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.match(r.headers.get('permissions-policy'), /camera=\(\)/);
  assert.equal(r.headers.get('access-control-allow-origin'), null, 'CORS * di Pages rimosso');
  const conf = await fetch(base + '/it/iscrizione-confermata/');
  assert.equal(conf.headers.get('x-robots-tag'), 'noindex');
});

test('larghezze 320–1440: niente scorrimento orizzontale, modulo e campo visibili', async () => {
  for (const w of [320, 360, 390, 430, 768, 1440]) {
    for (const lang of ['it', 'en']) {
      const { ctx, p } = await page(w, w < 768 ? 740 : 900);
      await p.goto(`${base}/${lang}/`, { waitUntil: 'networkidle' });
      const r = await p.evaluate(() => {
        const e = document.getElementById('wl-email').getBoundingClientRect();
        const b = document.querySelector('#waitlist-demo button').getBoundingClientRect();
        return { sw: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth), vw: document.documentElement.clientWidth, emailTop: e.top, emailH: e.height, btnH: b.height, btnW: b.width };
      });
      assert.ok(r.sw <= r.vw, `${lang} ${w}px: scorrimento orizzontale (${r.sw} > ${r.vw})`);
      assert.ok(r.emailTop < (w < 768 ? 740 : 900), `${lang} ${w}px: campo email non nella prima schermata (${r.emailTop})`);
      assert.ok(r.emailH >= 48 && r.btnH >= 48, `${lang} ${w}px: bersagli di tocco troppo piccoli`);
      await ctx.close();
    }
  }
});

test('cambio lingua IT ↔ EN e collegamenti alla privacy', async () => {
  const { ctx, p } = await page();
  await p.goto(`${base}/it/`);
  assert.equal(await p.getAttribute('html', 'lang'), 'it');
  await p.click('.lang a[hreflang=en]');
  await p.waitForURL(/\/en\/$/);
  assert.equal(await p.getAttribute('html', 'lang'), 'en');
  assert.match(await p.textContent('h1'), /Your week/);
  await p.click('.consent a');
  await p.waitForURL(/\/en\/privacy\/$/);
  assert.match(await p.textContent('h1'), /privacy notice/i);
  await p.click('.lang a[hreflang=it]');
  await p.waitForURL(/\/it\/privacy\/$/);
  assert.match(await p.textContent('h1'), /Informativa privacy/);
  await ctx.close();
});

test('modulo demo: campo vuoto, email non valida, consenso mancante', async () => {
  const { ctx, p } = await page();
  await p.goto(`${base}/it/`);
  await p.click('#waitlist-demo button');
  assert.match(await p.textContent('#wl-error'), /Scrivi il tuo indirizzo email/);
  assert.equal(await p.getAttribute('#wl-email', 'aria-invalid'), 'true');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'wl-email');
  for (const bad of ['mario', 'mario@', 'mario@rossi', 'mario rossi@example.com', 'a..b@example.com']) {
    await p.fill('#wl-email', bad);
    await p.click('#waitlist-demo button');
    assert.match(await p.textContent('#wl-error'), /non sembra corretto/, bad);
  }
  await p.fill('#wl-email', 'mario.rossi@gmail.com');
  await p.click('#waitlist-demo button');
  assert.match(await p.textContent('#wl-error'), /consenso/);
  await ctx.close();
});

test('modulo demo: provider comuni accettati, caricamento, nessun doppio invio, messaggio di invio', async () => {
  for (const mail of ['nome@gmail.com', 'nome.cognome@outlook.it', 'x+mina@yahoo.com', 'test@icloud.com', 'n@sub.dominio.co.uk']) {
    const { ctx, p } = await page();
    await p.goto(`${base}/it/`);
    await p.fill('#wl-email', mail);
    await p.check('#wl-consent');
    await p.click('#waitlist-demo button');
    assert.equal(await p.isDisabled('#waitlist-demo button'), true, 'pulsante disattivato durante la richiesta');
    assert.equal(await p.getAttribute('#waitlist-demo', 'aria-busy'), 'true');
    await p.click('#waitlist-demo button', { force: true, timeout: 500 }).catch(() => {});
    await p.waitForSelector('#waitlist-sent:not([hidden])', { timeout: 4000 });
    assert.match(await p.textContent('#waitlist-sent'), /Controlla la tua casella di posta\. Ti abbiamo inviato un’email per confermare l’iscrizione\./);
    await ctx.close();
  }
});

test('modulo demo: duplicato con la stessa risposta, servizio non disponibile, errore, offline', async () => {
  const run = async (scenario, offline = false) => {
    const { ctx, p } = await page();
    await p.goto(`${base}/it/`);
    await p.selectOption('#demo-scenario', scenario);
    await p.fill('#wl-email', 'nome@gmail.com');
    await p.check('#wl-consent');
    if (offline) await ctx.setOffline(true);
    await p.click('#waitlist-demo button');
    await p.waitForTimeout(1300);
    const sent = await p.isVisible('#waitlist-sent');
    const err = await p.textContent('#wl-error');
    const enabled = await p.isEnabled('#waitlist-demo button').catch(() => false);
    await ctx.close();
    return { sent, err, enabled };
  };
  const dup = await run('duplicate');
  assert.equal(dup.sent, true, 'duplicato: stessa conferma, nessuna enumerazione');
  const un = await run('unavailable');
  assert.match(un.err, /non risponde/);
  assert.equal(un.enabled, true, 'dopo un errore si può riprovare');
  const ge = await run('error');
  assert.match(ge.err, /Non siamo riusciti/);
  const off = await run('ok', true);
  assert.match(off.err, /offline/);
});

test('modulo demo: nessuna email in rete, nello storage, nei cookie, nell’URL o nella console', async () => {
  const { ctx, p } = await page();
  const requests = [];
  p.on('request', (r) => requests.push(r.url() + ' ' + (r.postData() ?? '')));
  await p.goto(`${base}/it/`);
  await p.fill('#wl-email', 'segreto.test@gmail.com');
  await p.check('#wl-consent');
  await p.click('#waitlist-demo button');
  await p.waitForSelector('#waitlist-sent:not([hidden])');
  const store = await p.evaluate(() => JSON.stringify({ l: { ...localStorage }, s: { ...sessionStorage }, c: document.cookie, u: location.href }));
  assert.ok(!store.includes('segreto.test'), 'email salvata nel browser o nell’URL');
  assert.ok(!requests.some((r) => r.includes('segreto.test')), 'email inviata in rete in modalità demo');
  assert.ok(!requests.some((r) => !r.startsWith(base)), 'richieste verso altri domini in modalità demo');
  assert.ok(!consoleLog.some((l) => l.includes('segreto.test')), 'email nei log');
  assert.equal(await p.inputValue('#wl-email'), '', 'campo svuotato dopo l’invio');
  await ctx.close();
});

test('accessibilità di base: etichette, ordine da tastiera, focus visibile, contrasto del pulsante', async () => {
  const { ctx, p } = await page(1440, 900);
  await p.goto(`${base}/it/`);
  assert.equal(await p.locator('label[for=wl-email]').count(), 1);
  assert.equal(await p.locator('label[for=wl-consent]').count(), 1);
  assert.equal(await p.getAttribute('#wl-error', 'role'), 'alert');
  // primo Tab: collegamento «salta al modulo»
  await p.keyboard.press('Tab');
  assert.equal(await p.evaluate(() => document.activeElement.className), 'skip');
  await p.keyboard.press('Enter');
  const order = [];
  for (let i = 0; i < 14; i++) {
    await p.keyboard.press('Tab');
    order.push(await p.evaluate(() => document.activeElement.id || document.activeElement.tagName));
  }
  const iE = order.indexOf('wl-email');
  const iC = order.indexOf('wl-consent');
  assert.ok(iE >= 0 && iC > iE, `ordine da tastiera: ${order.join(', ')}`);
  await p.focus('#wl-email');
  const outline = await p.evaluate(() => getComputedStyle(document.activeElement).boxShadow + getComputedStyle(document.activeElement).outlineStyle);
  assert.ok(/rgba|solid/.test(outline), 'focus visibile');
  const lum = (hex) => {
    const c = hex.match(/\d+/g).slice(0, 3).map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const [fg, bg] = await p.evaluate(() => {
    const s = getComputedStyle(document.querySelector('#waitlist-demo button'));
    return [s.color, s.backgroundColor];
  });
  const ratio = (Math.max(lum(fg), lum(bg)) + 0.05) / (Math.min(lum(fg), lum(bg)) + 0.05);
  assert.ok(ratio >= 4.5, `contrasto del pulsante ${ratio.toFixed(2)}`);
  await ctx.close();
});

test('prefers-reduced-motion: nessuna animazione della mascotte', async () => {
  const { ctx, p } = await page(390, 844, { reducedMotion: 'reduce' });
  const req = [];
  p.on('request', (r) => req.push(r.url()));
  await p.goto(`${base}/it/`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(1500);
  assert.ok(!req.some((u) => u.includes('mina-greeting.json')), 'con movimento ridotto non si caricano i fotogrammi');
  assert.equal(await p.evaluate(() => getComputedStyle(document.getElementById('mina-hero')).animationName), 'none');
  await ctx.close();
});

test('CSP: nessuna violazione e nessun errore in console sulle pagine', async () => {
  for (const path of ['/it/', '/en/', '/it/privacy/', '/en/privacy/', '/it/condizioni/', '/en/terms/', '/it/iscrizione-confermata/', '/non-esiste/']) {
    const { ctx, p } = await page();
    await p.goto(base + path, { waitUntil: 'networkidle' });
    await p.waitForTimeout(1200);
    await ctx.close();
  }
  assert.deepEqual(cspViolations, []);
  assert.ok(!consoleLog.some((l) => l.startsWith('pageerror')), consoleLog.join('\n'));
});

test('produzione con modulo FINTO: CSP dedicata, script esterni consentiti solo da Brevo/Turnstile', () => {
  assert.match(globalThis.prodLog, /it: production/);
  const h = readFileSync(join(ROOT, 'dist-prodtest/_headers'), 'utf8');
  assert.match(h, /\/it\/\n {2}! Content-Security-Policy\n {2}Content-Security-Policy: [^\n]*script-src 'self' https:\/\/sibforms\.com https:\/\/challenges\.cloudflare\.com/);
  assert.match(h, /form-action 'self' https:\/\/00000000\.sibforms\.com/);
  const html = readFileSync(join(ROOT, 'dist-prodtest/it/index.html'), 'utf8');
  assert.ok(!/<script>(?!<\/script>)/.test(html.replace(/<script[^>]*src=[^>]*><\/script>/g, '')), 'script in linea nella pagina');
  assert.ok(existsSync(join(ROOT, 'dist-prodtest/brevo/it-1.js')));
});

test('produzione senza modulo o senza verifiche: iscrizioni chiuse (mai un modulo finto)', () => {
  assert.match(globalThis.prodNoEmbed, /it: closed/);
  assert.match(globalThis.prodNoEmbed, /manca brevo\/form-it\.html/);
  const html = readFileSync(join(ROOT, 'dist-closedtest/it/index.html'), 'utf8');
  assert.ok(!html.includes('id="wl-email"') && html.includes('data-state="closed"'));
  assert.match(globalThis.cfDemo, /Modalità demo richiesta su Cloudflare/);
  assert.ok(readFileSync(join(ROOT, 'dist-cftest/it/index.html'), 'utf8').includes('data-state="closed"'));
});

test('nessuna credenziale nella build e nel progetto del sito', () => {
  execFileSync(process.execPath, [join(ROOT, 'scripts/check-secrets.mjs'), join(ROOT, 'dist'), ROOT], { stdio: 'pipe' });
});

test('l’app mobile non è stata modificata da questo branch', () => {
  const repo = join(ROOT, '..');
  const baseRef = process.env.WAITLIST_BASE_REF || 'origin/claude/bold-darwin-lfb2pr';
  const diff = execSync(`git diff --name-only ${baseRef} -- spesora`, { cwd: repo }).toString().trim();
  assert.equal(diff, '', `file dell'app modificati: ${diff}`);
  const status = execSync('git status --porcelain -- spesora', { cwd: repo }).toString().trim();
  assert.equal(status, '', `modifiche non salvate nell'app: ${status}`);
  const pkg = readFileSync(join(repo, 'spesora/package.json'), 'utf8');
  assert.ok(!/astro/.test(pkg), 'dipendenze del sito nell’app');
});

test('privacy e condizioni: link accanto al modulo e nel footer, in IT ed EN', async () => {
  const { ctx, p } = await page();
  for (const [lang, priv, terms] of [['it', '/it/privacy/', '/it/condizioni/'], ['en', '/en/privacy/', '/en/terms/']]) {
    await p.goto(`${base}/${lang}/`);
    for (const href of [priv, terms]) {
      assert.ok((await p.locator(`.signup a[href="${href}"]`).count()) >= 1, `${href} non accanto al modulo`);
      assert.equal(await p.locator(`.site-footer a[href="${href}"]`).count(), 1, `${href} non nel footer`);
      const r = await fetch(base + href);
      assert.equal(r.status, 200);
    }
  }
  await p.goto(`${base}/it/privacy/`);
  const txt = await p.textContent('article');
  for (const k of ['conferma in due passaggi', 'Brevo', 'Cloudflare', 'Trasferimenti fuori dall’Unione europea', 'Revoca, cancellazione', 'da confermare']) assert.ok(txt.includes(k), `privacy IT senza «${k}»`);
  assert.ok(!/@[a-z0-9-]+\.[a-z]{2,}/i.test(txt), 'indirizzi email nel testo dell’informativa');
  await p.goto(`${base}/it/condizioni/`);
  const t2 = await p.textContent('article');
  assert.match(t2, /non è un acquisto/);
  assert.match(t2, /Non indichiamo né garantiamo una data di lancio/);
  await ctx.close();
});

test('anteprima con modulo Brevo (FINTO): modulo al posto di «apriranno a breve», noindex, consenso non preselezionato', async () => {
  assert.match(globalThis.prev, /it: preview/);
  const html = readFileSync(join(ROOT, 'dist-preview/it/index.html'), 'utf8');
  assert.ok(html.includes('data-state="preview"') && html.includes('sib-form') && !html.includes('apriranno a breve'));
  assert.ok(/<meta name="robots" content="noindex, nofollow"/.test(html));
  assert.ok(!/type="checkbox"[^>]*\schecked/.test(html));
  const h = readFileSync(join(ROOT, 'dist-preview/_headers'), 'utf8');
  assert.match(h, /\/it\/\n {2}! Content-Security-Policy/);
  // slot vuoti: resta chiuso e dice quale file manca
  assert.match(globalThis.prevSlots, /it: closed/);
  assert.match(globalThis.prevSlots, /manca brevo\/form-it\.html/);
  // mai l'anteprima sul branch di produzione di Cloudflare Pages
  assert.match(globalThis.prevProd, /Modalità preview rifiutata/);
  assert.ok(readFileSync(join(ROOT, 'dist-prevprod/it/index.html'), 'utf8').includes('data-state="closed"'));
  assert.match(globalThis.prevBranch, /it: preview/);
});

test('moduli Brevo UFFICIALI salvati: integri, consenso non preselezionato, CAPTCHA, CSP con i soli domini attesi', () => {
  for (const l of ['it', 'en']) {
    const f = readFileSync(join(ROOT, `brevo/form-${l}.html`), 'utf8');
    assert.ok(f.startsWith('<!-- Begin Brevo Form -->') && f.trimEnd().endsWith('<!-- End Brevo Form -->'), `${l}: file troncato`);
    assert.match(f, /action="https:\/\/[a-z0-9]+\.sibforms\.com\/serve\//);
    assert.match(f, /name="OPT_IN" required/);
    assert.ok(!/OPT_IN"[^>]*checked/.test(f), `${l}: consenso preselezionato`);
    assert.match(f, /class="cf-turnstile/);
  }
  const h = readFileSync(join(ROOT, 'dist-preview-real/_headers'), 'utf8');
  const csp = h.match(/\/it\/\n {2}! Content-Security-Policy\n {2}Content-Security-Policy: ([^\n]+)/)[1];
  assert.match(csp, /script-src 'self' https:\/\/sibforms\.com https:\/\/challenges\.cloudflare\.com/);
  assert.match(csp, /font-src 'self' https:\/\/sibforms\.com https:\/\/assets\.brevo\.com/);
  assert.match(csp, /frame-src https:\/\/challenges\.cloudflare\.com/);
  assert.ok(!/script-src[^;]*unsafe-inline/.test(csp));
});

test('informativa: conservazione di 60 giorni dalla conferma e stop agli invii alla revoca (IT/EN), nessun vecchio periodo', async () => {
  const { ctx, p } = await page();
  for (const [path, must] of [['/it/privacy/', ['per un massimo di 60 giorni dalla conferma dell’iscrizione', 'interrompiamo subito gli invii']], ['/en/privacy/', ['for a maximum of 60 days from the confirmation', 'we stop sending you emails immediately']]]) {
    await p.goto(base + path);
    const t = await p.textContent('article');
    for (const k of must) assert.ok(t.includes(k), `${path}: manca «${k}»`);
    assert.ok(!/6 mesi|six months|6 months|fino al lancio|until launch|due mesi|two months/i.test(t), `${path}: vecchio periodo di conservazione`);
  }
  await ctx.close();
});
