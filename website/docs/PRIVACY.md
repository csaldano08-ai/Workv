# Waitlist Mina — privacy: checklist per il titolare

Bozza tecnica, non un parere legale. L'informativa pubblicata è in `/it/privacy/` e `/en/privacy/`
(`src/components/Privacy.astro`); i dati del titolare si compilano in `privacy.config.json`. Finché mancano, la pagina
li mostra «da completare» e in produzione il modulo resta **chiuso**.

## Informazioni che devi completare personalmente

- [ ] Nome e cognome o ragione sociale del titolare
- [ ] Indirizzo del titolare
- [ ] Email per le richieste privacy (sarà pubblica)
- [ ] Codice fiscale o partita IVA (facoltativo)
- [ ] DPO (solo se nominato)
- [x] Conservazione: massimo 60 giorni dalla conferma dell'iscrizione (deciso dal titolare; testo fisso nell'informativa). Applicazione e prova in Brevo: `docs/RETENTION_BREVO.md`
- [ ] Data dell'informativa
- [ ] Verifica dei tre punti «da verificare»: garanzie per i trasferimenti extra-UE, strumenti tecnici del CAPTCHA,
      età minima (proposta: 14 anni, l'età del consenso digitale in Italia)
- [ ] Contatto pubblico del sito (`waitlist.config.json` → `contatti.email`) e social, se vuoi mostrarli

## Accordi con i fornitori (DPA)

- [ ] **Brevo** (Sendinblue SAS, Francia): accetta/scarica l'accordo sul trattamento dei dati dalle impostazioni
      dell'account; verifica dove sono ospitati i dati e l'elenco dei sub-responsabili.
- [ ] **Cloudflare** (Cloudflare, Inc., USA): verifica il DPA incluso nelle condizioni dell'account (Pages e Turnstile)
      e le garanzie per i trasferimenti (certificazione al Data Privacy Framework o clausole contrattuali standard).
- [ ] **GitHub**: ospita solo il codice, nessun dato degli iscritti.
- [ ] Registra nel tuo registro dei trattamenti (se tenuto) la «lista d'attesa di lancio».

## Quali dati trattano i servizi

| Servizio | Dati | Perché |
|---|---|---|
| Sito (Cloudflare Pages) | dati tecnici delle richieste HTTP: indirizzo IP, browser, pagina, data e ora | consegna del sito e sicurezza; nessun cookie, nessun analytics |
| Cloudflare Turnstile | segnali tecnici del browser e del dispositivo, IP, per distinguere persone e bot | protezione antispam del modulo |
| Brevo (modulo, liste, email) | email, lingua (lista IT o EN), consenso, data/ora di iscrizione e conferma, dati tecnici (es. IP) | iscrizione con doppia conferma, prova del consenso, invio dell'avviso di lancio |

Da verificare dopo aver incollato il modulo: eventuali cookie o dati salvati nel browser da Brevo o dal CAPTCHA
(Chrome → F12 → *Application* → *Cookies* / *Storage*). Se presenti e non strettamente necessari, va valutato un banner;
oggi il sito non ne ha bisogno perché non salva nulla.

## Regole del trattamento

- Raccolta minima: **solo l'email** (nessun nome, telefono, data di nascita, indirizzo, preferenze o dati sanitari).
- Consenso specifico, **non preselezionato**, solo per l'**avviso di lancio**: nessuna iscrizione automatica a
  newsletter o ad altre comunicazioni commerciali.
- **Doppia conferma** nativa di Brevo: il contatto è confermato solo dopo il clic nel link.
- Prova del consenso: conservata da Brevo (data/ora della conferma) — verifica nel tuo account dove è visibile.
- Lingua determinata dalla pagina usata (`/it/` → lista IT, `/en/` → lista EN), nessuna deduzione della nazionalità.
- Nessun Meta Pixel, TikTok Pixel, Google Analytics, profilazione, fingerprinting o cookie pubblicitari.
- Cancellazione dei contatti allo scadere del periodo indicato (dopo la campagna di lancio).
- Tracciamento di aperture e clic disattivato in Brevo, dove possibile.

La presenza dell'informativa **non rende automaticamente il sito conforme al GDPR**: conta come vengono configurati e
usati i servizi.
