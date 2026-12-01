# Waitlist Mina — rapporto di sicurezza (V1)

Data: 1 dicembre 2026. Ambito: cartella `website/` del branch `mina-waitlist-v1`. **Il sito non è sicuro al 100%**:
questo documento elenca cosa è stato fatto, cosa è stato verificato davvero e cosa resta.

## Architettura (superficie d'attacco minima)

- Sito **statico** (Astro, nessun server, nessun database, nessuna funzione lato server, nessun login, nessun pannello).
- L'iscrizione è gestita **solo** dal modulo ufficiale di Brevo (doppia conferma nativa, CAPTCHA convalidato da
  Brevo). Il sito non riceve, non inoltra e non conserva gli indirizzi email.
- Modalità del modulo decise in fase di build (`scripts/prebuild.mjs`): `demo` (solo locale, nessuna rete),
  `production` (solo se modulo Brevo valido + tutte le verifiche di `waitlist.config.json` + informativa completa),
  altrimenti `closed`. Su Cloudflare la demo è bloccata salvo richiesta esplicita (`PUBLIC_ALLOW_DEMO_ONLINE=true`).

## Protezioni presenti

| Protezione | Dove | Verificato |
|---|---|---|
| Content-Security-Policy restrittiva (`default-src 'self'`, niente script in linea, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`) | `public/_headers` (generato) | sì, test 2 e 11 (nessuna violazione su 6 pagine) |
| CSP dedicata alle pagine con il modulo Brevo, con i soli domini del modulo (`*.sibforms.com`) e del CAPTCHA | `_headers`, regole `/it/` e `/en/` | sì, con un modulo **finto** (test 12); da riverificare con il modulo vero |
| Script in linea del modulo Brevo spostati in file `/brevo/*.js` (la CSP non ammette `'unsafe-inline'` per gli script) | `prebuild.mjs` | sì (test 12) |
| Allowlist dei domini esterni del modulo: script solo da `sibforms.com` e `challenges.cloudflare.com` (o Google per reCAPTCHA); niente iframe, niente `on…=`, niente `javascript:` | `prebuild.mjs` | sì (fixture) |
| X-Content-Type-Options `nosniff`, X-Frame-Options `DENY`, Referrer-Policy `strict-origin-when-cross-origin`, Permissions-Policy (fotocamera, microfono, posizione, pagamenti… disattivati), COOP/CORP `same-origin`, HSTS 1 anno | `_headers` | sì (test 2) |
| Rimosso `Access-Control-Allow-Origin: *` che Pages aggiunge di default | `_headers` (`! Access-Control-Allow-Origin`) | sì nel server di prova; da verificare online |
| Anteprime `*.pages.dev` e pagina di conferma escluse dai motori di ricerca | `_headers` (`X-Robots-Tag: noindex`) | sì (pagina di conferma) |
| Nessuna email salvata (rete, localStorage, sessionStorage, cookie, URL, console) in demo | `waitlist.ts` | sì (test 8) |
| Nessun doppio invio durante la richiesta | `waitlist.ts` | sì (test 6) |
| Stesso messaggio per indirizzi nuovi e già iscritti (nessuna enumerazione) | demo + istruzioni per Brevo | demo sì; Brevo da verificare (Parte E della guida) |
| Testi dinamici inseriti con `textContent` (nessun HTML dall'utente) | `waitlist.ts` | revisione del codice |
| Controllo segreti: chiavi API Brevo, chiavi private, token, segreti Turnstile, file `.env`, email non previste | `scripts/check-secrets.mjs` (anche dopo ogni build) | sì (test 14) |
| `.gitignore` per `.env*`, chiavi, build | `website/.gitignore` | sì |
| Nessun tracker, pixel, analytics, cookie | — | sì (nessuna richiesta esterna in demo, test 8) |

## Dipendenze

- Una sola dipendenza diretta: `astro@7.4.12` (versione fissata, uscita da più di due settimane). 195 pacchetti in
  tutto, solo per la build: nel sito pubblicato non c'è codice di terze parti (lo script della pagina è nostro).
- `npm audit` (1 dicembre 2026): **0 vulnerabilità note**. `npm outdated`: disponibile `astro@7.4.13` (patch recente,
  non adottata per prudenza; da valutare con il prossimo aggiornamento).
- Nessuno script esterno caricato dal sito in demo; in produzione solo quelli del modulo Brevo e del CAPTCHA.

## Rischi residui e cose che dipendono dai servizi esterni

1. **Modulo Brevo non ancora visto**: il codice reale può differire dalla struttura prevista. La build lo valida e,
   se qualcosa non torna, resta chiusa; ma CSP e grafica vanno riprovate con il modulo vero (console del browser
   senza errori CSP, invio di prova, CAPTCHA visibile).
2. **Stili in linea del modulo Brevo**: per mostrarlo correttamente la CSP delle pagine `/it/` e `/en/` in produzione
   ammette `style-src 'unsafe-inline'` (solo stili, non script). Rischio basso, accettato.
3. **Script di terze parti in produzione** (`sibforms.com`, `challenges.cloudflare.com`): girano nella pagina con il
   modulo. Non è possibile usare l'integrità dei sotto-risorse (SRI) perché i fornitori aggiornano i file.
4. **Doppia conferma, CAPTCHA, duplicati, prova del consenso, tracciamento**: sono configurazioni di Brevo e
   Cloudflare, non del sito. Vanno verificate con il test reale (guida, Parte E).
5. **Repository pubblica**: tutto ciò che vi si salva è pubblico. Nessun segreto vi è salvato; i dati del titolare
   per l'informativa diventeranno pubblici come lo è l'informativa.
6. **Account**: la sicurezza dipende dall'autenticazione a due fattori su GitHub, Brevo e Cloudflare.
7. **HSTS**: attivo per 1 anno sul dominio del sito (senza `includeSubDomains`, per non vincolare un futuro dominio).

## Test che richiedono gli account (non eseguiti)

Invio reale a Brevo, ricezione dell'email, clic sul link, iscrizione confermata in lista, CAPTCHA reale,
intestazioni sul dominio `pages.dev` reale, deliverability e cartella spam. Indicati nella guida, Parte E.
