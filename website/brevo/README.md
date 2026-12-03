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

## Anteprima (solo per vedere il modulo vero, senza aprire le iscrizioni)

`PUBLIC_WAITLIST_MODE=preview` usa i moduli di questa cartella **senza** richiedere le verifiche di
`waitlist.config.json` né l'informativa completa. Garanzie nel codice (`scripts/prebuild.mjs`):

- la pagina porta `noindex, nofollow` e il badge «Anteprima»;
- su Cloudflare Pages rifiuta di partire sul branch di produzione (`PRODUCTION_BRANCH`, predefinito
  `mina-waitlist-v1`) o se il branch non è noto: il modulo resta chiuso;
- i controlli del modulo restano gli stessi: invio a un indirizzo `sibforms.com`, CAPTCHA presente, casella del
  consenso presente e **non preselezionata**, nessun iframe / `on…=` / `javascript:`, script esterni solo da
  `sibforms.com` e dal CAPTCHA.

File richiesti, esattamente due (codice «HTML» del modulo, non iframe, non HTML semplice): `form-it.html` (lista
`MINA_WAITLIST_IT`) e `form-en.html` (lista `MINA_WAITLIST_EN`). Finora contengono solo un segnaposto: finché è così
l'anteprima mostra «Le iscrizioni apriranno a breve» e il motivo.

## Disiscrizione verificabile (da fare nell'anteprima, con una tua email)

1. Iscriviti e conferma. 2. Ricevi un'email di prova della campagna/template con `{{ unsubscribe }}`.
3. Clicca «Annulla l'iscrizione»: Brevo deve mostrare la pagina di conferma e il contatto risultare disiscritto
(*Contatti → il contatto → stato*). 4. Reiscriviti con la stessa email: deve poter ripartire la conferma.
