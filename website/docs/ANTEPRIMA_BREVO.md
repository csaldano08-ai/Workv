# Anteprima con i moduli Brevo ufficiali — esito (3 dicembre 2026)

Branch: `mina-waitlist-preview-legal` (non `mina-waitlist-v1`). Nessuna raccolta reale, nessuna pubblicazione, nessuna
email inviata, DNS non toccato.

## File ricevuti
`brevo/form-it.html` (342 righe, 12 065 byte) e `brevo/form-en.html` (346 righe, 12 230 byte): salvati senza modifiche,
dal commento iniziale `<!-- Begin Brevo Form -->` a quello finale `<!-- End Brevo Form -->` (il test 18 lo controlla).
Ciascuno contiene un solo `<form>` verso `https://44a60479.sibforms.com/serve/…`, casella `OPT_IN` obbligatoria e **non
preselezionata**, widget Cloudflare Turnstile (site key diversa per lingua) e tre script esterni (`main.js` di
sibforms.com, `api.js` di Turnstile, più due script in linea che la build sposta in `/brevo/*.js`).

## Verificato davvero
- Build in `PUBLIC_WAITLIST_MODE=preview`: IT e EN in stato `preview`, pagina `noindex, nofollow`, badge «Anteprima».
- CSP generata per `/it/` e `/en/`: script solo da `sibforms.com` e `challenges.cloudflare.com` (nessun
  `unsafe-inline` per gli script), `frame-src` solo Turnstile, `connect-src`/`form-action` solo `44a60479.sibforms.com`,
  `font-src` con `assets.brevo.com` (caratteri Roboto del modulo). Nessuna violazione CSP nel browser.
- Layout con il modulo reale nel DOM: 390 e 1440 px senza scorrimento orizzontale, campo email, casella consenso
  (non spuntata), contenitore del CAPTCHA, link a privacy e condizioni, messaggi di successo/errore nascosti all'avvio.
- Test automatici: **18 su 18**. Segreti: nessuno (il controllo ammette solo l'esempio «abc@xyz.com» scritto da Brevo).
- Il modulo reale non è mai stato inviato.

## NON verificato (rete bloccata verso sibforms.com / challenges.cloudflare.com / assets.brevo.com)
- Come appare il modulo con gli stili di Brevo (`sib-styles.css`) e con la nostra veste; se Turnstile si carica e si
  risolve; l'invio, l'email di conferma, l'ingresso in lista, i cookie/storage di Brevo e Turnstile
  (`scripts/audit-trackers.cjs`, `docs/COOKIE_AUDIT.md`), la disiscrizione.

## Vincoli di Turnstile sul dominio preview
Le due site key sono legate ai nomi host consentiti nel widget Cloudflare. Il widget funziona solo sugli host elencati.
L'host dell'anteprima (`<branch>.<progetto>.pages.dev`, e ogni distribuzione ha anche un indirizzo con hash) deve
essere aggiunto ai **nomi host consentiti di entrambi i widget** (o testato da `localhost`, se consentito): non l'ho
potuto verificare. Se non è elencato, il CAPTCHA fallisce e l'iscrizione non parte: **va corretto aggiungendo l'host, non
togliendo o aggirando l'antispam**. Ricorda anche che in Brevo la chiave segreta resta solo in Brevo.

## Difetti trovati nei moduli (da correggere in Brevo, poi riesportare; non li ho modificati)
1. **Modulo IT in inglese a metà:** etichetta «Enter your email address to subscribe», «Opt-in», pulsante «SUBSCRIBE»,
   aiuto «For e.g abc@xyz.com», segnaposto «EMAIL»; `locale` nascosto e `LOCALE` = `en`; Turnstile `data-language="en"`.
   Anche il modulo EN ha il segnaposto «EMAIL» e l'esempio.
2. **Consenso senza link:** il testo cita «informativa privacy» ma non la collega. Nell'editor Brevo metti un link a
   `/it/privacy/` e `/en/privacy/` (sul dominio dell'anteprima/definitivo). Il consenso resta anche accanto al modulo.
3. **Modulo EN:** «unsubscribe … using the link in our newsletter» contraddice l'informativa (nessuna newsletter): usa
   «in any email we send you».
4. Il messaggio di successo è lo stesso per indirizzi nuovi e già confermati: bene contro l'enumerazione; da provare.
5. Titolo e testo del modulo si aggiungono a quelli della pagina (due titoli); valuta di toglierli dal modulo Brevo.

## Titolare persona fisica
Il testo di informativa e condizioni dice «nome e cognome o ragione sociale». Nome, recapito privacy e conservazione
restano da compilare in `privacy.config.json` (nessun dato personale nel repository).
