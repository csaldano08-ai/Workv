# Cookie e strumenti caricati — verifica (3 dicembre 2026)

Riferimenti: art. 13 GDPR; Linee guida del Garante su cookie e altri strumenti di tracciamento. Non è un parere legale.

## Verificato davvero (sito locale, Chromium emulato, `scripts/audit-trackers.cjs`)

Pagine `/it/`, `/en/`, privacy, condizioni, in modalità demo: **0 cookie**, **0 chiavi in localStorage / sessionStorage /
IndexedDB**, **0 richieste verso altri domini** (font, immagini, script serviti dal sito stesso), **0 violazioni CSP**.
Il sito non contiene analytics, pixel, profilazione, fingerprinting né cookie pubblicitari e non ne aggiunge.
Conseguenza: nessun banner cookie generico. Gli unici trattamenti tecnici del sito sono i dati delle richieste HTTP
(IP, browser, data/ora) che Cloudflare Pages tratta per consegnarlo (descritti nell'informativa).

## NON verificato: moduli di terzi (da fare con i file reali)

Da questo ambiente `sibforms.com` e `challenges.cloudflare.com` non sono raggiungibili e i file `brevo/form-it.html` /
`form-en.html` non sono stati forniti: **cosa carichino e salvino il modulo Brevo e Cloudflare Turnstile non è stato
misurato**. L'informativa dice che «possono usare strumenti tecnici strettamente necessari» e lo marca «da confermare».
Non ho ipotizzato nomi di cookie.

Come verificare (3 minuti), sull'anteprima con i moduli veri:

```powershell
cd website
```

```powershell
npx playwright install chromium
```

```powershell
node scripts/audit-trackers.cjs https://<indirizzo-anteprima>/it/ https://<indirizzo-anteprima>/en/
```

Lo script elenca origini contattate, cookie (nome, dominio, scadenza), storage e violazioni CSP, senza inviare il
modulo. Poi guarda anche a mano: Chrome → F12 → Application → Cookies / Local storage, **prima e dopo** aver
spuntato il consenso e superato il CAPTCHA.

Decisione da prendere sull'esito:
- solo cookie/strumenti tecnici strettamente necessari al modulo o al CAPTCHA → niente banner; elenca i nomi e le
  durate nell'informativa (sezione 11) e togli i «da confermare»;
- qualsiasi tracciamento non necessario (analisi, pubblicità, profilazione) → **non attivarlo**: usa un'opzione di
  Brevo/Turnstile che lo disattivi o non aprire il modulo; riportalo qui. Solo in quel caso, e per quegli strumenti,
  serve un consenso preventivo (banner con «Accetta» e «Rifiuta» di pari evidenza).

Esito della verifica reale: **da compilare** — data, URL provati, elenco cookie/storage trovati.
