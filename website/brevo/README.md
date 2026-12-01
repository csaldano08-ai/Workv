# Modulo ufficiale Brevo

Qui vanno incollati i due moduli ufficiali creati in Brevo (uno per lingua), **senza modificarli**:

- `form-it.html` → modulo collegato alla lista **MINA_WAITLIST_IT**
- `form-en.html` → modulo collegato alla lista **MINA_WAITLIST_EN**

Il codice si prende in Brevo: *Contatti → Moduli → (il modulo) → Condividi → Codice HTML* (opzione «HTML», **non**
«iframe» e **non** «HTML semplice», che non supporta il CAPTCHA). È codice pubblico: contiene l'indirizzo del modulo,
non chiavi segrete. Non incollare qui chiavi API, password o la chiave segreta del CAPTCHA.

Alla build (`npm run build`) lo script `scripts/prebuild.mjs`:

1. controlla che il modulo invii a un indirizzo ufficiale `https://…sibforms.com/serve/…`, che contenga il CAPTCHA
   (Cloudflare Turnstile o reCAPTCHA) e la casella del consenso, e che non contenga iframe, gestori `on…=` o URL
   `javascript:`;
2. ammette script e fogli di stile esterni solo da `sibforms.com` e dal CAPTCHA scelto;
3. sposta gli script in linea in file `/brevo/*.js` (la CSP non permette script in linea);
4. costruisce una CSP dedicata alla pagina della lingua con i soli domini del modulo;
5. attiva il modulo **solo** se anche tutte le verifiche di `waitlist.config.json` sono `true` e l'informativa è
   completa. Altrimenti il modulo resta chiuso e la build scrive il motivo.

Finché questi file non esistono, il sito funziona in modalità demo (in locale) o con le iscrizioni chiuse (online).
