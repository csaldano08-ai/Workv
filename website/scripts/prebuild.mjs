/**
 * Prima della build: decide in che modalità può funzionare il modulo e prepara i file per Cloudflare Pages.
 *
 *  - demo        solo in locale (o online se PUBLIC_ALLOW_DEMO_ONLINE=true, per mostrare il design): nessuna raccolta.
 *  - production  SOLO se: modulo ufficiale Brevo incollato e valido per quella lingua, tutte le verifiche di
 *                waitlist.config.json a true, raccolta aperta, informativa privacy completa. Altrimenti → closed.
 *  - closed      modulo visibile ma iscrizioni chiuse (mai un modulo che finge di funzionare).
 *
 * Il codice ufficiale del modulo Brevo (HTML incollato in brevo/form-<lingua>.html) è pubblico per natura: non
 * contiene chiavi. Gli script in linea vengono spostati in file /brevo/*.js (così la CSP non deve permettere
 * script in linea); script e fogli di stile esterni sono ammessi solo dai domini di Brevo e del CAPTCHA.
 * Scrive: src/generated/waitlist.json, public/_headers, public/_redirects, public/brevo/*.js
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const env = process.env;
const LANGS = ['it', 'en'];
const cfgPath = env.WAITLIST_CONFIG || join(ROOT, 'waitlist.config.json');
const privPath = env.PRIVACY_CONFIG || join(ROOT, 'privacy.config.json');
const embedDir = env.BREVO_EMBED_DIR || join(ROOT, 'brevo');
const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
const priv = JSON.parse(readFileSync(privPath, 'utf8'));
// Hosting can supply controller details without putting personal data in Git history.
// Non-empty environment values take precedence; the existing publication checks still apply.
for (const [field, variable] of Object.entries({
  nome: 'MINA_PRIVACY_CONTROLLER_NAME',
  emailPrivacy: 'MINA_PRIVACY_CONTACT_EMAIL',
  indirizzo: 'MINA_PRIVACY_CONTACT_ADDRESS',
})) {
  const value = env[variable]?.trim();
  if (value) (priv.titolare ||= {})[field] = value;
}
const updated = env.MINA_PRIVACY_UPDATED_AT?.trim();
if (updated) priv.ultimoAggiornamento = updated;
const onCloudflare = env.CF_PAGES === '1';
let mode = (env.PUBLIC_WAITLIST_MODE || (onCloudflare ? 'production' : 'demo')).trim();
if (!['demo', 'preview', 'production', 'closed'].includes(mode)) throw new Error(`PUBLIC_WAITLIST_MODE non valido: ${mode}`);
const notes = [];
// preview: modulo Brevo reale SOLO in anteprima. Mai sul branch di produzione di Cloudflare Pages.
const PROD_BRANCH = env.PRODUCTION_BRANCH || 'mina-waitlist-v1';
const MINA_QA_BRANCH = 'mina-waitlist-preview-legal';
// This branch alone is deployed behind the dedicated getmina.pages.dev Cloudflare Access policy.
// Match the actual Pages preview hostname as well as the branch; never switch the production build.
const dedicatedMinaPreview = onCloudflare && env.CF_PAGES_BRANCH === MINA_QA_BRANCH
  && PROD_BRANCH !== MINA_QA_BRANCH
  && /^https:\/\/[a-z0-9-]+\.getmina\.pages\.dev\/?$/.test(env.CF_PAGES_URL || '');
if (dedicatedMinaPreview && (mode === 'production' || mode === 'preview')) mode = 'preview';
if (mode === 'preview' && onCloudflare && (!env.CF_PAGES_BRANCH || env.CF_PAGES_BRANCH === PROD_BRANCH)) {
  notes.push(`Modalità preview rifiutata: il branch «${env.CF_PAGES_BRANCH ?? 'sconosciuto'}» è quello di produzione (o non è noto). Il modulo resta chiuso.`);
  mode = 'closed';
}
if (mode === 'demo' && onCloudflare && env.PUBLIC_ALLOW_DEMO_ONLINE !== 'true') {
  notes.push('Modalità demo richiesta su Cloudflare senza PUBLIC_ALLOW_DEMO_ONLINE=true: il modulo resta chiuso.');
  mode = 'closed';
}

// ── informativa privacy: campi obbligatori compilati? ──
const missingPrivacy = [];
if (!priv.titolare?.nome?.trim()) missingPrivacy.push('titolare.nome');
if (!priv.titolare?.indirizzo?.trim()) missingPrivacy.push('titolare.indirizzo');
if (!priv.titolare?.emailPrivacy?.trim()) missingPrivacy.push('titolare.emailPrivacy');
// conservazione: fissata nell'informativa (60 giorni dalla conferma dell'iscrizione), non più un campo da compilare
if (!priv.ultimoAggiornamento?.trim()) missingPrivacy.push('ultimoAggiornamento');

// ── modulo ufficiale Brevo ──
const SCRIPT_HOSTS = ['sibforms.com', 'challenges.cloudflare.com'];
const STYLE_HOSTS = ['sibforms.com'];
const originOf = (u) => {
  try {
    const x = new URL(u);
    return x.protocol === 'https:' ? `${x.protocol}//${x.host}` : null;
  } catch {
    return null;
  }
};
const hostOk = (u, hosts) => {
  try {
    const h = new URL(u).hostname;
    return new URL(u).protocol === 'https:' && hosts.some((a) => h === a || h.endsWith('.' + a));
  } catch {
    return false;
  }
};

function processEmbed(lang) {
  const file = join(embedDir, `form-${lang}.html`);
  if (!existsSync(file)) return { ok: false, reasons: [`manca brevo/form-${lang}.html (codice ufficiale del modulo Brevo)`] };
  let html = readFileSync(file, 'utf8');
  const reasons = [];
  if (/INCOLLA QUI IL CODICE/i.test(html)) reasons.push(`brevo/form-${lang}.html contiene ancora il segnaposto`);
  const action = (html.match(/<form\b[^>]*\baction\s*=\s*"([^"]+)"/i) || [])[1];
  if (!action || !/^https:\/\/[a-z0-9-]+\.sibforms\.com\/serve\/[A-Za-z0-9_+=-]+$/.test(action)) reasons.push('il modulo non invia a un indirizzo ufficiale https://…sibforms.com/serve/…');
  if (/\son[a-z]+\s*=/i.test(html.replace(/<script\b[\s\S]*?<\/script>/gi, ''))) reasons.push('il codice contiene gestori di eventi in linea (on…=): non ammessi');
  if (/javascript:/i.test(html)) reasons.push('il codice contiene URL javascript:: non ammessi');
  if (/<iframe\b/i.test(html)) reasons.push('il codice contiene un iframe: usa la condivisione «HTML» del modulo, non «iframe»');
  const captcha = /cf-turnstile|challenges\.cloudflare\.com\/turnstile/i.test(html) ? 'turnstile' : /g-recaptcha|google\.com\/recaptcha/i.test(html) ? 'recaptcha' : null;
  if (!captcha) reasons.push('nel modulo non c’è un CAPTCHA (Cloudflare Turnstile o reCAPTCHA)');
  if (/<input\b[^>]*type\s*=\s*"?checkbox"?[^>]*\bchecked\b/i.test(html) || /<input\b[^>]*\bchecked\b[^>]*type\s*=\s*"?checkbox"?/i.test(html)) reasons.push('la casella del consenso è preselezionata (checked): non ammesso');
  if (!/name\s*=\s*"?OPT_IN"?/i.test(html) && !/type\s*=\s*"checkbox"/i.test(html)) reasons.push('nel modulo non c’è la casella del consenso');
  const scriptOrigins = new Set();
  const styleOrigins = new Set();
  const imgOrigins = new Set();
  const files = [];
  let n = 0;
  html = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (all, attrs, body) => {
    const src = (attrs.match(/\bsrc\s*=\s*"([^"]+)"/i) || [])[1];
    if (src) {
      if (!hostOk(src, [...SCRIPT_HOSTS, ...(captcha === 'recaptcha' ? ['www.google.com', 'www.gstatic.com'] : [])])) {
        reasons.push(`script esterno non ammesso: ${src}`);
        return '';
      }
      scriptOrigins.add(originOf(src));
      return all;
    }
    n++;
    const name = `${lang}-${n}.js`;
    files.push({ name, body });
    return `<script src="/brevo/${name}"${/\bdefer\b/i.test(attrs) ? ' defer' : ''}></script>`;
  });
  html = html.replace(/<link\b[^>]*>/gi, (tag) => {
    const href = (tag.match(/\bhref\s*=\s*"([^"]+)"/i) || [])[1];
    if (!href || !hostOk(href, STYLE_HOSTS)) {
      reasons.push(`foglio di stile esterno non ammesso: ${href ?? tag}`);
      return '';
    }
    styleOrigins.add(originOf(href));
    return tag;
  });
  // font e immagini richiamati con url(https://…) negli stili del modulo (es. i caratteri Roboto da assets.brevo.com)
  const fontOrigins = new Set();
  for (const m of html.matchAll(/url\(\s*['"]?(https:[^'")\s]+)/gi)) {
    const o = originOf(m[1]);
    if (o && /(^|\.)brevo\.com$/.test(new URL(o).hostname)) fontOrigins.add(o);
    else reasons.push(`risorsa esterna negli stili non ammessa: ${m[1]}`);
  }
  for (const m of html.matchAll(/<img\b[^>]*\bsrc\s*=\s*"(https:[^"]+)"/gi)) imgOrigins.add(originOf(m[1]));
  return {
    ok: reasons.length === 0,
    reasons,
    html,
    files,
    captcha,
    origins: {
      script: [...scriptOrigins].filter(Boolean),
      style: [...styleOrigins].filter(Boolean),
      img: [...imgOrigins].filter(Boolean),
      font: [...fontOrigins],
      action: action ? originOf(action) : null,
      inlineStyle: /\sstyle\s*=|<style\b/i.test(html),
    },
  };
}

const verifiche = Object.entries(cfg.verifiche || {});
const pending = verifiche.filter(([, v]) => v !== true).map(([k]) => k);
const out = { mode, notes, lang: {}, social: cfg.social || {}, contatti: cfg.contatti || {}, privacy: { missing: missingPrivacy, data: priv } };
rmSync(join(ROOT, 'public', 'brevo'), { recursive: true, force: true });
for (const l of LANGS) {
  let state = mode;
  const reasons = [];
  let embed = null;
  if (mode === 'preview') {
    // Opt-in exclusively on the protected QA branch. Keep the public build unchanged.
    if (dedicatedMinaPreview && env.PUBLIC_MINA_RESEND_QA_FORM === 'true') {
      const qa = l === 'it'
        ? {email:'Il tuo indirizzo email',consent:'Accetto di ricevere questa email di prova.',button:'Iscriviti (prova)'}
        : {email:'Your email address',consent:'I agree to receive this test email.',button:'Join (test)'};
      embed = {
        files: [], reasons: [], captcha: null, origins: null,
        html: '<form method="post" action="/resend-qa?lang='+l+'">' +
          '<input type="hidden" name="lang" value="'+l+'">' +
          '<p><label>'+qa.email+' <input required type="email" name="email" maxlength="254" autocomplete="email"></label></p>' +
          '<p><label><input required name="consent" type="checkbox" value="yes"> '+qa.consent+'</label></p>' +
          '<button type="submit">'+qa.button+'</button></form>',
      };
    } else {
      embed = processEmbed(l);
    }
    if (!cfg.lingue?.[l]) reasons.push(`lingua ${l} disattivata in waitlist.config.json`);
    reasons.push(...embed.reasons);
    if (reasons.length) state = 'closed';
  }
  if (mode === 'production') {
    embed = processEmbed(l);
    if (!cfg.lingue?.[l]) reasons.push(`lingua ${l} disattivata in waitlist.config.json`);
    if (!cfg.raccoltaAperta) reasons.push('raccoltaAperta è false in waitlist.config.json');
    if (pending.length) reasons.push(`verifiche ancora da completare: ${pending.join(', ')}`);
    if (missingPrivacy.length) reasons.push(`informativa privacy incompleta: ${missingPrivacy.join(', ')}`);
    reasons.push(...embed.reasons);
    if (reasons.length) state = 'closed';
  }
  const live = state === 'production' || state === 'preview';
  out.lang[l] = { state, reasons, captcha: embed?.captcha ?? null, html: live ? embed.html : null, origins: live ? embed.origins : null };
  if (live) {
    mkdirSync(join(ROOT, 'public', 'brevo'), { recursive: true });
    for (const f of embed.files) writeFileSync(join(ROOT, 'public', 'brevo', f.name), f.body);
  }
}
mkdirSync(join(ROOT, 'src', 'generated'), { recursive: true });
writeFileSync(join(ROOT, 'src', 'generated', 'waitlist.json'), JSON.stringify(out, null, 1));

// ── intestazioni di sicurezza (Cloudflare Pages: file _headers nella cartella di output) ──
const base = {
  "default-src": ["'self'"],
  "script-src": ["'self'"],
  "style-src": ["'self'"],
  "img-src": ["'self'", 'data:'],
  "font-src": ["'self'"],
  "connect-src": ["'self'"],
  "frame-src": ["'none'"],
  "form-action": ["'self'"],
  "base-uri": ["'self'"],
  "object-src": ["'none'"],
  "frame-ancestors": ["'none'"],
  "manifest-src": ["'self'"],
};
const csp = (p) => Object.entries(p).map(([k, v]) => `${k} ${[...new Set(v)].join(' ')}`).join('; ') + '; upgrade-insecure-requests';
const lines = [
  '# Generato da scripts/prebuild.mjs: non modificare a mano.',
  '/*',
  `  Content-Security-Policy: ${csp(base)}`,
  '  X-Content-Type-Options: nosniff',
  '  X-Frame-Options: DENY',
  '  Referrer-Policy: strict-origin-when-cross-origin',
  '  Permissions-Policy: accelerometer=(), autoplay=(), browsing-topics=(), camera=(), display-capture=(), geolocation=(), gyroscope=(), hid=(), magnetometer=(), microphone=(), midi=(), payment=(), publickey-credentials-get=(), serial=(), usb=(), xr-spatial-tracking=()',
  '  Cross-Origin-Opener-Policy: same-origin',
  '  Cross-Origin-Resource-Policy: same-origin',
  '  Strict-Transport-Security: max-age=31536000',
  '  ! Access-Control-Allow-Origin',
  '',
  '# Le anteprime (<hash>.<progetto>.pages.dev) non vanno nei motori di ricerca',
  'https://:version.:project.pages.dev/*',
  '  X-Robots-Tag: noindex',
  '',
  '/it/iscrizione-confermata/',
  '  X-Robots-Tag: noindex',
  '/en/subscription-confirmed/',
  '  X-Robots-Tag: noindex',
  '',
  '/_astro/*',
  '  Cache-Control: public, max-age=31536000, immutable',
  '',
  '# Immagini usate nelle email (logo e mascotte): devono potersi caricare dai programmi di posta',
  '/email/*',
  '  ! Cross-Origin-Resource-Policy',
  '  Cross-Origin-Resource-Policy: cross-origin',
];
for (const l of LANGS) {
  const o = out.lang[l].origins;
  if (!o) continue;
  // pagina della lingua con il modulo Brevo: CSP con i soli domini del modulo e del CAPTCHA scelto
  const p = structuredClone(base);
  p['script-src'].push(...o.script);
  p['style-src'].push(...o.style);
  if (o.inlineStyle) p['style-src'].push("'unsafe-inline'");
  p['img-src'].push(...o.img);
  p['font-src'].push(...o.style, ...(o.font ?? []));
  p['connect-src'].push(o.action);
  p['form-action'].push(o.action);
  if (out.lang[l].captcha === 'turnstile') {
    p['script-src'].push('https://challenges.cloudflare.com');
    p['frame-src'] = ['https://challenges.cloudflare.com'];
  } else if (out.lang[l].captcha === 'recaptcha') {
    p['script-src'].push('https://www.google.com', 'https://www.gstatic.com');
    p['frame-src'] = ['https://www.google.com', 'https://recaptcha.google.com'];
  }
  lines.push('', `/${l}/`, '  ! Content-Security-Policy', `  Content-Security-Policy: ${csp(p)}`);
}
const headers = lines.join('\n') + '\n';
for (const ln of headers.split('\n')) if (ln.length > 2000) throw new Error('riga di _headers oltre 2000 caratteri');
writeFileSync(join(ROOT, 'public', '_headers'), headers);
writeFileSync(join(ROOT, 'public', '_redirects'), '# La lingua iniziale è l’italiano (la versione inglese è su /en/)\n/ /it/ 302\n');

console.log(`[waitlist] modalità richiesta: ${mode}${onCloudflare ? ' (Cloudflare)' : ''}`);
for (const n of notes) console.log(`[waitlist] ${n}`);
for (const l of LANGS) {
  console.log(`[waitlist] ${l}: ${out.lang[l].state}`);
  for (const r of out.lang[l].reasons) console.log(`[waitlist]   · ${r}`);
}
if (missingPrivacy.length) console.log(`[waitlist] informativa: da completare → ${missingPrivacy.join(', ')}`);
