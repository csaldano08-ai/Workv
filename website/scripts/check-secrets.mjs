/**
 * Cerca credenziali e dati personali nel progetto del sito e nella build (dist/). Esce con errore se trova:
 * chiavi API Brevo (xkeysib-, xsmtpsib-), token Cloudflare, chiavi private, segreti Turnstile dichiarati, file .env,
 * indirizzi email diversi da quelli di esempio e di contatto configurati.
 *   node scripts/check-secrets.mjs [cartella ...]
 */
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, extname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const dirs = process.argv.slice(2).length ? process.argv.slice(2) : [ROOT];
const SKIP = new Set(['node_modules', '.astro', '.git']);
const TEXT = new Set(['.js', '.mjs', '.cjs', '.ts', '.astro', '.html', '.json', '.md', '.css', '.txt', '.svg', '.example', '', '.yml', '.yaml', '.toml']);
const PATTERNS = [
  [/xkeysib-[a-z0-9]{20,}/i, 'chiave API Brevo'],
  [/xsmtpsib-[a-z0-9]{20,}/i, 'chiave SMTP Brevo'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'chiave privata'],
  [/\b(CLOUDFLARE_API_TOKEN|CF_API_TOKEN|BREVO_API_KEY|TURNSTILE_SECRET(_KEY)?)\s*[=:]\s*['"]?[A-Za-z0-9_\-]{12,}/, 'credenziale assegnata'],
  [/secret[_-]?key["']?\s*[:=]\s*["']0x4[A-Za-z0-9_\-]{20,}/i, 'chiave segreta Turnstile'],
];
const cfg = JSON.parse(readFileSync(process.env.WAITLIST_CONFIG || join(ROOT, 'waitlist.config.json'), 'utf8'));
const priv = JSON.parse(readFileSync(process.env.PRIVACY_CONFIG || join(ROOT, 'privacy.config.json'), 'utf8'));
const ALLOWED_EMAILS = new Set(['nome@esempio.it', 'name@example.com', 'abc@xyz.com' /* esempio scritto da Brevo nel modulo */, cfg.contatti?.email, priv.titolare?.emailPrivacy].filter(Boolean).map((e) => e.toLowerCase()));
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
const problems = [];
function walk(d) {
  for (const n of readdirSync(d)) {
    if (SKIP.has(n) || (n.startsWith('dist-') && d === ROOT)) continue; // build di prova dei test (fuori da git)
    const p = join(d, n);
    const s = statSync(p);
    if (s.isDirectory()) walk(p);
    else {
      if (/^\.env($|\.)/.test(n) && n !== '.env.example') problems.push(`${relative(ROOT, p)}: file .env presente`);
      if (!TEXT.has(extname(n)) || s.size > 3_000_000) continue;
      const txt = readFileSync(p, 'utf8');
      for (const [re, what] of PATTERNS) if (re.test(txt)) problems.push(`${relative(ROOT, p)}: ${what}`);
      if (/\.(html|js|json)$/.test(n) && p.includes(`${'dist'}`)) {
        for (const m of txt.match(EMAIL) ?? []) {
          const e = m.toLowerCase();
          if (ALLOWED_EMAILS.has(e) || /@(example\.(com|org|net)|esempio\.it)$/.test(e) || /\.(png|webp|svg|js|css)$/.test(e) || e.endsWith('@2x.png')) continue;
          problems.push(`${relative(ROOT, p)}: indirizzo email nella build: ${m}`);
        }
      }
    }
  }
}
for (const d of dirs) if (existsSync(d)) walk(d);
if (problems.length) {
  console.error('[segreti] PROBLEMI:\n' + problems.map((x) => ' - ' + x).join('\n'));
  process.exit(1);
}
console.log(`[segreti] nessuna credenziale o email non prevista in: ${dirs.map((d) => relative(ROOT, d) || '.').join(', ')}`);
