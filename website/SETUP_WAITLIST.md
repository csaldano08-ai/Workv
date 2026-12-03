# Mina — Waitlist: guida passo passo

Questa guida ti accompagna dalla prova sul tuo computer fino al lancio. Non serve esperienza di hosting, DNS o
servizi email. Tutto è **gratuito**: non comprare domini, server o abbonamenti.

- Repository: `https://github.com/csaldano08-ai/Workv` (attenzione: oggi la repository è **pubblica**, quindi
  tutto ciò che vi si salva è visibile a chiunque; per questo non vi si salvano mai password o chiavi segrete)
- Branch della waitlist: `mina-waitlist-v1`
- Cartella del sito: `website/` (l'app Mina è in `spesora/` e non viene toccata)

> **Regola d'oro.** Non incollare mai in chat, nel codice o nella repository: password, chiavi API, codici di
> recupero, la chiave segreta del CAPTCHA o token di Cloudflare. Quello che mi serve è solo il **codice pubblico
> del modulo Brevo** (vedi Parte B, passo 9).

---

## Parte A — Provare il sito sul tuo computer (Windows, PowerShell)

Ti servono due programmi gratuiti, da installare una sola volta.

1. Apri **PowerShell** (tasto Start → scrivi «PowerShell» → Invio) e installa Git e Node.js 22:

```powershell
winget install --id Git.Git -e
```

```powershell
winget install --id OpenJS.NodeJS.LTS -e
```

Chiudi e riapri PowerShell, poi controlla che Node sia la versione 22 o successiva:

```powershell
node --version
```

2. Scarica la repository (solo la prima volta) e passa al branch della waitlist:

```powershell
cd $HOME\Documents
```

```powershell
git clone https://github.com/csaldano08-ai/Workv.git
```

```powershell
cd Workv
```

```powershell
git checkout mina-waitlist-v1
```

Se la repository l'avevi già scaricata, invece del `git clone` entra nella cartella e aggiorna:

```powershell
cd $HOME\Documents\Workv
```

```powershell
git fetch origin
```

```powershell
git checkout mina-waitlist-v1
```

```powershell
git pull
```

3. Entra nella cartella del sito e installa le dipendenze (solo la prima volta, o dopo un aggiornamento):

```powershell
cd website
```

```powershell
npm install
```

4. Avvia il sito in locale (modalità **demo**: non raccoglie email, non invia nulla):

```powershell
npm run dev
```

5. Apri il browser sulla versione italiana (in un'altra finestra di PowerShell, oppure scrivi l'indirizzo nel
   browser):

```powershell
Start-Process "http://127.0.0.1:4321/it/"
```

   La versione inglese è su `http://127.0.0.1:4321/en/`. Nel riquadro «Modalità dimostrativa» puoi scegliere la
   risposta simulata del servizio (accettata, email già presente, servizio non disponibile, errore) e provare tutti
   gli stati del modulo.

6. Per fermare il sito: torna nella finestra dove gira `npm run dev` e premi **Ctrl + C** (se chiede conferma,
   scrivi `S` o `Y` e premi Invio).

Facoltativo (verifiche tecniche):

```powershell
npm test
```

```powershell
npm run build
```

`npm test` richiede Playwright (`npm install -g playwright`, poi `npx playwright install chromium`). Se vuoi
spegnere le statistiche anonime di Astro sul tuo computer: `npx astro telemetry disable`.

---

## Parte B — Brevo (iscritti ed email)

**Prima di cominciare:** in Brevo usa un indirizzo email che controlli tu. Tutte le scelte di questa parte si fanno
nel pannello di Brevo: io non ho accesso al tuo account e non devo averlo. I nomi dei menu possono cambiare un po'
nel tempo; i passaggi seguono la documentazione ufficiale di Brevo:
[creare un modulo](https://help.brevo.com/hc/en-us/articles/208771869),
[CAPTCHA nel modulo](https://help.brevo.com/hc/en-us/articles/360019551939),
[template di doppia conferma](https://help.brevo.com/hc/en-us/articles/360019540880),
[mittenti](https://help.brevo.com/hc/en-us/articles/208836149),
[autenticazione del dominio](https://help.brevo.com/hc/en-us/articles/12163873383186).

1. **Account gratuito.** Vai su `brevo.com` → «Iscriviti gratis» → completa i dati richiesti scegliendo il piano
   **gratuito** (Free). Non inserire una carta di credito.
2. **Autenticazione a due fattori.** Clicca sul tuo nome in alto a destra → impostazioni di sicurezza
   (*Security*) → attiva la **verifica in due passaggi** con un'app di autenticazione (per esempio Google
   Authenticator o Microsoft Authenticator). Salva i codici di recupero in un posto sicuro, **non** in chat.
3. **Due liste.** *Contatti → Liste → Crea una lista*: crea `MINA_WAITLIST_IT` e poi `MINA_WAITLIST_EN`.
4. **Due moduli** (uno per lingua). *Contatti → Moduli → Crea un modulo di iscrizione*:
   - **Campi:** solo **EMAIL** (obbligatorio). Togli nome, cognome e qualsiasi altro campo.
   - **Testi** (modulo italiano): etichetta «Il tuo indirizzo email», pulsante «Avvisami al lancio».
     Modulo inglese: «Your email address», «Notify me at launch».
   - **Consenso:** aggiungi il blocco della casella di consenso (*opt-in*), **non preselezionata**, con il testo:
     «Accetto di ricevere da Mina un’email per l’avviso di lancio. Ho letto l’informativa privacy. Posso annullare
     l’iscrizione in qualsiasi momento.» e un collegamento all'informativa:
     `https://getmina.pages.dev/it/privacy/` (inglese: `https://getmina.pages.dev/en/privacy/`). Se il nome del
     progetto Cloudflare sarà diverso, usa quello vero.
   - **Lista:** il modulo italiano iscrive a `MINA_WAITLIST_IT`, quello inglese a `MINA_WAITLIST_EN`.
   - **Messaggio di successo** (italiano): «Controlla la tua casella di posta. Ti abbiamo inviato un’email per
     confermare l’iscrizione.» (inglese: «Check your inbox. We have sent you an email to confirm your
     subscription.»). Usa **lo stesso messaggio** anche se l'indirizzo è già iscritto: così nessuno può scoprire chi
     è nella lista. Se Brevo mostra un messaggio diverso per gli indirizzi già presenti, modificalo con lo stesso
     testo.
   - **Messaggi di errore:** brevi e senza dettagli tecnici (es. «Non siamo riusciti a inviare la richiesta.
     Riprova tra qualche minuto.»).
5. **Doppia conferma (double opt-in).** Nelle impostazioni del modulo scegli **«Email di doppia conferma»**
   (*Double confirmation email*) e seleziona il template di conferma della Parte B.7. Come **pagina dopo la
   conferma** imposta: `https://getmina.pages.dev/it/iscrizione-confermata/` (inglese:
   `https://getmina.pages.dev/en/subscription-confirmed/`). Solo chi clicca il link entra nella lista.
6. **CAPTCHA (Cloudflare Turnstile).**
   - In **Cloudflare** (Parte C) apri *Turnstile → Aggiungi widget*: nome «Mina waitlist», nome host
     `getmina.pages.dev` (o l'indirizzo vero del sito; per il modulo condiviso come codice HTML va il **dominio del
     tuo sito**), modalità **Gestita** (*Managed*). Cloudflare ti mostra una **site key** (pubblica) e una
     **secret key** (segreta).
   - In **Brevo**, nel passo *Design* del modulo, trascina il blocco **CAPTCHA**, scegli **Cloudflare Turnstile** e
     incolla lì le due chiavi. La secret key resta **solo** in Brevo: non mandarla a me e non metterla nel sito.
7. **Template email.** *Campagne → Template → Nuovo template → «Incolla il tuo codice» / «Code your own»*:
   - Conferma (double opt-in): incolla `website/email-templates/it/01-conferma-iscrizione.html` (oggetto «Conferma la
     tua iscrizione a Mina») e `website/email-templates/en/01-confirm-subscription.html` (oggetto «Confirm your
     subscription to Mina»).
   - Nel template di conferma il pulsante deve usare il **collegamento di doppia conferma ufficiale di Brevo**. Nel
     codice è scritto `{{ doubleoptin }}`; dopo l'importazione apri il pulsante nell'editor e, se Brevo lo propone,
     imposta il tipo di collegamento su **«Link di doppia conferma»** (*Double opt-in link*). Poi manda un'email di
     prova a te stesso e controlla che il pulsante porti alla pagina «Ci sei!».
   - Lancio: `website/email-templates/it/02-lancio.html` e `en/02-launch.html` (oggetto «Mina è finalmente
     disponibile.» / «Mina is finally available.»). **Non programmarli e non inviarli**: servono solo al lancio.
   - Nei template le immagini puntano a `https://getmina.pages.dev/email/…`: se il sito avrà un altro indirizzo,
     sostituiscilo.
8. **Mittente.** *Impostazioni → Mittenti, domini e IP → Mittenti → Aggiungi*: nome «Mina», email: un tuo
   indirizzo. Oggi non abbiamo un dominio: Brevo non consente di inviare come un indirizzo gratuito (Gmail, Yahoo…) e
   lo sostituisce automaticamente con un indirizzo tecnico suo. Le email partono, ma con un mittente meno
   riconoscibile e con più rischio di finire nello spam. Prima del lancio commerciale conviene comprare un dominio e
   autenticarlo (DKIM e DMARC) in Brevo. Controlla nel piano gratuito il **limite di email al giorno** (pagina dei
   prezzi di Brevo) prima di spedire la campagna di lancio.
   **Tracciamento:** nelle impostazioni delle campagne / delle email disattiva, dove possibile, il tracciamento di
   aperture e clic.
9. **Codice del modulo da darmi.** *Moduli → (modulo italiano) → Condividi → **Codice HTML*** (non «iframe», non
   «HTML semplice»: quello non supporta il CAPTCHA). Copia il codice e mandamelo (o salvalo tu in
   `website/brevo/form-it.html`); poi lo stesso per l'inglese (`form-en.html`). È codice **pubblico**: contiene
   l'indirizzo del modulo, non password. Controlla comunque di non incollare nient'altro.
10. Quando hai fatto tutto, dimmelo: metterò a `true` le voci corrispondenti di `website/waitlist.config.json`
    **solo dopo** il test della Parte E.

---

## Parte C — Cloudflare (pubblicazione gratuita)

1. **Account gratuito.** `dash.cloudflare.com` → *Sign up* → piano **Free**. Nessuna carta.
2. **Due fattori.** *Profilo (icona in alto a destra) → Autenticazione → Two-factor authentication* → attiva con
   un'app di autenticazione e conserva i codici di recupero.
3. **Collegare GitHub.** *Workers & Pages → Crea → Pages → Connetti a Git → GitHub*.
4. **Solo questa repository.** Nella pagina di GitHub che si apre scegli **«Only select repositories»** e seleziona
   **solo** `csaldano08-ai/Workv`. Non concedere l'accesso a tutte le repository. Non cambiare la visibilità della
   repository.
5. **Progetto Pages.** Nome del progetto: `getmina` → l'indirizzo sarà `https://getmina.pages.dev` (se il nome è già
   preso, Cloudflare ne propone un altro: in quel caso dimmelo, aggiorno l'indirizzo nel sito e nei template).
6. **Impostazioni di build** (scrivile esattamente così):
   - Branch di produzione: `mina-waitlist-v1`
   - Framework preset: **Astro**
   - Root directory (cartella principale): `website`
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Variabili d'ambiente (*Environment variables*, **non** segrete):
     `NODE_VERSION` = `22` · `PUBLIC_SITE_URL` = `https://getmina.pages.dev` · `PUBLIC_WAITLIST_MODE` = `production`
   - Anteprime: in *Impostazioni → Build → Branch control* imposta le anteprime (*Preview branches*) su **None**,
     così i rami di lavoro dell'app non vengono pubblicati. In *Build watch paths* includi solo `website/*`.
7. **Sottodominio gratuito.** Dopo il primo deploy il sito è su `https://getmina.pages.dev`. Finché il modulo Brevo
   non è collegato e verificato, la pagina mostra «Le iscrizioni apriranno a breve» (nessun modulo finto).
8. **HTTPS.** Apri l'indirizzo: deve comparire il lucchetto. Cloudflare Pages usa HTTPS automaticamente; il sito
   invia anche l'intestazione HSTS.
9. **Pubblicazione.** Il primo deploy parte quando colleghi il progetto. **Non farlo finché non hai approvato il
   design**; dopo l'approvazione ogni modifica al branch `mina-waitlist-v1` si pubblica da sola.
10. **Dominio personalizzato (in futuro).** *Progetto → Domini personalizzati → Configura un dominio*: non serve
    ricostruire il sito; basta aggiornare `PUBLIC_SITE_URL`, i link in Brevo e nei template.

---

## Parte D — Privacy (da completare da te)

Compila `website/privacy.config.json` (o mandami i dati e lo faccio io):

| Campo | Cosa scrivere |
|---|---|
| `titolare.nome` | nome e cognome, oppure ragione sociale, del titolare del trattamento |
| `titolare.indirizzo` | indirizzo (sede o residenza / domicilio professionale) |
| `titolare.emailPrivacy` | email per le richieste privacy (sarà pubblica) |
| `titolare.codiceFiscaleOPartitaIva` | facoltativo |
| `dpo` | solo se hai nominato un responsabile della protezione dei dati |
| *(conservazione)* | già decisa: massimo 60 giorni dalla conferma dell'iscrizione; come applicarla in Brevo: `docs/RETENTION_BREVO.md` |
| `ultimoAggiornamento` | data dell'informativa |

Nell'informativa ci sono anche tre punti marcati «da verificare»: garanzie per i trasferimenti extra-UE, eventuali
strumenti tecnici del CAPTCHA, età minima (proposta 14 anni). Controllali o falli controllare da un professionista.

Verifiche sui fornitori (checklist completa in `website/docs/PRIVACY.md`):

- **Brevo:** accetta l'accordo sul trattamento dei dati (DPA) nelle impostazioni dell'account; verifica dove sono
  conservati i dati; attiva la conservazione della prova del consenso (data/ora della doppia conferma).
- **Cloudflare:** verifica il DPA nelle condizioni dell'account e le impostazioni privacy di Turnstile.
- Dopo aver incollato il modulo Brevo, apri il sito in Chrome → tasto F12 → *Application* → *Cookies* e *Storage*:
  se compaiono cookie o dati salvati dal modulo o dal CAPTCHA, dimmelo: aggiorno l'informativa e, se serve, il
  banner cookie (oggi non serve: il sito non salva nulla).

---

## Parte E — Il test reale (con una tua email)

Dopo B, C e D, con il sito pubblicato in modalità produzione:

1. Apri `https://getmina.pages.dev/it/`, scrivi **una tua email**, spunta il consenso, completa il CAPTCHA, invia.
   Deve comparire «Controlla la tua casella di posta…».
2. **Email di conferma:** deve arrivare in pochi minuti. Controlla il **mittente**, l'oggetto, la **lingua**, e
   guarda anche in **spam / promozioni**.
3. Clicca **«Conferma iscrizione»**: devi arrivare alla pagina «Ci sei!».
4. In Brevo, *Contatti*: il tuo indirizzo deve essere nella lista **MINA_WAITLIST_IT** come **confermato** (e non
   prima del clic).
5. Ripeti l'iscrizione con lo **stesso indirizzo**: il messaggio deve essere lo stesso e in Brevo non deve comparire
   un doppione.
6. Ripeti tutto da `https://getmina.pages.dev/en/` con un altro tuo indirizzo: deve finire in **MINA_WAITLIST_EN**,
   con email in inglese.
7. **Disiscrizione e cancellazione:** cancella i contatti di prova da Brevo (*Contatti → seleziona → Elimina*) e
   verifica che spariscano dalle liste.
8. Se tutto va, dimmelo: metto a `true` le verifiche in `waitlist.config.json` e `raccoltaAperta`, e il sito apre
   le iscrizioni.

---

## Parte F — Il giorno del lancio

1. In Brevo apri il template di lancio (italiano) e sostituisci i due indirizzi `#DA-INSERIRE-LINK-GOOGLE-PLAY` e
   `#DA-INSERIRE-LINK-APP-STORE` con i **link ufficiali** delle schede su Google Play e App Store. Se uno dei due
   store non è ancora pronto, togli quel pulsante.
2. *Campagne → Crea una campagna email*: oggetto «Mina è finalmente disponibile.», mittente «Mina», destinatari la
   lista **MINA_WAITLIST_IT** (solo contatti confermati), contenuto: il template di lancio italiano. Disattiva il
   tracciamento di aperture e clic se l'opzione è presente.
3. Manda una **email di prova** a te stesso, controlla link e disiscrizione.
4. Invia (o programma) la campagna **solo quando lo decidi tu**. Ripeti per **MINA_WAITLIST_EN** con il template
   inglese.
5. Dopo il lancio, cancella i contatti allo scadere del periodo scritto nell'informativa.

Non devi scrivere a mano a nessun iscritto: la campagna parte da Brevo per tutti.
