/**
 * Chromium (Playwright) che legge i file direttamente dal disco, senza server in ascolto: le richieste a
 * http://mina.local/ arrivano da MINA_ORIGINALS, quelle a http://localhost:8199/ (o app.local) dalla build web dell'app (rotte a pagina
 * singola: un percorso sconosciuto restituisce index.html).
 *   const { open } = require('./pw.cjs'); const { browser, page } = await open({ scale: 1 });
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const APP = process.env.APP_WEB || '/tmp/claude-0/-home-user/95095b02-e9c9-511e-ad4d-4826e079b638/scratchpad/spesora-web';
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ico': 'image/x-icon', '.wav': 'audio/wav', '.map': 'application/json', '.wasm': 'application/wasm' };

function serve(root, spa) {
  return async (route) => {
    const u = new URL(route.request().url());
    let f = path.join(root, decodeURIComponent(u.pathname));
    if (!f.startsWith(root)) return route.fulfill({ status: 403, body: '' });
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) {
      if (fs.existsSync(path.join(f, 'index.html'))) f = path.join(f, 'index.html');
      else if (spa) f = path.join(root, 'index.html');
      else return route.fulfill({ status: 404, body: 'non trovato: ' + u.pathname });
    }
    return route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' } });
  };
}

async function open({ scale = 1, width = 1080, height = 1920, browser } = {}) {
  const br = browser ?? (await chromium.launch({ args: ['--disable-gpu'] }));
  const ctx = await br.newContext({ viewport: { width, height }, deviceScaleFactor: scale });
  await ctx.route('http://mina.local/**', serve(ROOT, false));
  await ctx.route('http://app.local/**', serve(APP, true));
  // l'app ha bisogno di un contesto sicuro (archivio locale): localhost lo è anche in http, e nessun server ascolta
  await ctx.route('http://localhost:8199/**', serve(APP, true));
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  return { browser: br, ctx, page, errs };
}

/** Apre una pagina di episodio (percorso relativo a MINA_ORIGINALS) e aspetta window.READY. */
async function openEpisode(rel, opts = {}) {
  const o = await open(opts);
  await o.page.goto('http://mina.local/' + rel);
  await o.page.waitForFunction(() => window.READY === true, null, { timeout: 240000 }).catch(() => o.errs.push('READY timeout'));
  return o;
}
module.exports = { open, openEpisode, ROOT, APP };
