/**
 * Server statico per i test: serve dist/ applicando le regole di _headers e _redirects come Cloudflare Pages
 * (sottoinsieme: percorsi esatti, /* finale, segnaposti :nome, «! Nome» per togliere un'intestazione) e la 404.
 *   node tests/serve.mjs [porta] [cartella]
 */
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.txt': 'text/plain' };

export function parseHeaders(txt) {
  const rules = [];
  let cur = null;
  for (const raw of txt.split('\n')) {
    if (!raw.trim() || raw.trim().startsWith('#')) continue;
    if (!/^\s/.test(raw)) {
      cur = { pattern: raw.trim(), set: [], del: [] };
      rules.push(cur);
    } else if (cur) {
      const l = raw.trim();
      if (l.startsWith('! ')) cur.del.push(l.slice(2).trim().toLowerCase());
      else {
        const i = l.indexOf(':');
        cur.set.push([l.slice(0, i).trim(), l.slice(i + 1).trim()]);
      }
    }
  }
  return rules;
}
const toRe = (pattern) => new RegExp('^' + pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/:[a-z]+/g, '[^/]+') + '$');
export function headersFor(rules, path, host = 'localhost') {
  // intestazioni che Pages aggiunge sempre: quelle definite in _headers le sostituiscono (doc «Headers»)
  const h = new Map([['access-control-allow-origin', '*'], ['referrer-policy', 'strict-origin-when-cross-origin'], ['x-content-type-options', 'nosniff']]);
  const fromRules = new Set();
  for (const r of rules) {
    const target = r.pattern.startsWith('https://') ? `https://${host}${path}` : path;
    if (!toRe(r.pattern).test(target)) continue;
    for (const d of r.del) h.delete(d);
    for (const [k, v] of r.set) {
      const key = k.toLowerCase();
      // stessa intestazione applicata due volte da _headers: i valori si uniscono con una virgola
      h.set(key, fromRules.has(key) && h.has(key) ? `${h.get(key)}, ${v}` : v);
      fromRules.add(key);
    }
  }
  return h;
}

export function start(port = 0, dir = join(ROOT, 'dist')) {
  const rules = parseHeaders(readFileSync(join(dir, '_headers'), 'utf8'));
  const redirects = readFileSync(join(dir, '_redirects'), 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('#')).map((l) => l.trim().split(/\s+/));
  const server = http.createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const red = redirects.find(([from]) => from === path);
    let file = join(dir, path);
    let status = 200;
    if (red) {
      res.writeHead(+(red[2] || 302), { Location: red[1] });
      return res.end();
    }
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!file.startsWith(dir) || !existsSync(file) || path.includes('/_headers') || path.includes('/_redirects')) {
      file = join(dir, '404.html');
      status = 404;
    }
    const h = Object.fromEntries(headersFor(rules, path, req.headers.host));
    h['content-type'] = TYPES[extname(file)] || 'application/octet-stream';
    res.writeHead(status, h);
    res.end(readFileSync(file));
  });
  return new Promise((r) => server.listen(port, '127.0.0.1', () => r(server)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const s = await start(+(process.argv[2] || 4400), process.argv[3] || join(ROOT, 'dist'));
  console.log(`http://127.0.0.1:${s.address().port}/it/`);
}
