# Changelog — waitlist Mina

## Conservazione 60 giorni — 4 dicembre 2026 (branch `mina-waitlist-preview-legal`)

- Decisione aggiornata del titolare: **60 giorni dalla conferma** dell'iscrizione (non «due mesi» di calendario).
  Informativa IT/EN, `docs/RETENTION_BREVO.md`, `docs/PRIVACY.md`, `SETUP_WAITLIST.md` e test allineati.
- `scripts/scadenze.mjs`: la scadenza è conferma + 60 giorni esatti (opzione `--giorni`, predefinito 60).

## Conservazione — 4 dicembre 2026 (branch `mina-waitlist-preview-legal`)

- Informativa IT/EN: gli indirizzi si conservano al massimo **due mesi dalla conferma** (poi corretto: vedi sotto) dell'iscrizione (non dal
  lancio); se si revoca prima, gli invii si interrompono subito; avviso che chi si conferma oltre due mesi prima del
  lancio potrebbe non riceverlo. Non è più un campo da compilare (`conservazione` tolto da `privacy.config.json`).
- `docs/RETENTION_BREVO.md`: come applicare e provare la scadenza in Brevo su una lista di prova.
- `scripts/scadenze.mjs`: conteggio in sola lettura dei contatti scaduti da un CSV (indirizzi mascherati).
- Test: 21 (due nuovi sulla scadenza, uno sul testo dell'informativa).

## Anteprima legale — 3 dicembre 2026 (branch `mina-waitlist-preview-legal`, non pubblicato)

- Informativa IT/EN riscritta (art. 13 GDPR): raccolta dell'email, avviso di lancio, conferma in due passaggi, revoca
  e cancellazione, ruoli di Brevo/Cloudflare/GitHub, trasferimenti, conservazione, cookie. Titolare, contatto privacy
  e conservazione restano «da completare» (nessun dato personale nel repository).
- Nuove condizioni brevi IT/EN (`/it/condizioni/`, `/en/terms/`): iscrizione gratuita, non è un acquisto, nessuna data
  di lancio promessa. Link a privacy e condizioni accanto al modulo (tutti gli stati) e nel footer.
- Nuova modalità `preview` per i moduli Brevo ufficiali (slot `brevo/form-it.html` / `form-en.html`), con noindex,
  rifiuto sul branch di produzione e rifiuto di caselle di consenso preselezionate.
- `scripts/audit-trackers.cjs` e `docs/COOKIE_AUDIT.md`: verifica di cookie/storage/richieste di terzi.
- Test: 17 (due nuovi: link legali, anteprima).

## V3 design — 1 dicembre 2026 (stesso branch, in attesa di approvazione)

- Nuova direzione grafica ispirata al concept approvato (dettagli in `docs/DESIGN_V3.md`): meno beige, velatura
  menta/lime, forme organiche, foglie, ingredienti e tovaglia a quadretti vettoriali, foglietto adesivo, mascotte
  integrata davanti ai telefoni, schede delle funzioni colorate con dettagli illustrati, chiusura su fondo verde
  intenso con pulsante arancio.
- Su smartphone il modulo resta nella prima schermata (etichette delle funzioni sotto il modulo).
- Logica, modulo, sicurezza, privacy, IT/EN invariati; 15/15 test superati; app non modificata.

## V1 — 1 dicembre 2026 (branch `mina-waitlist-v1`, in attesa di approvazione)

- Nuovo sito statico indipendente in `website/` (Astro 7, una sola dipendenza, build e test separati dall'app).
- Landing compatta IT (`/it/`) ed EN (`/en/`): hero «La tua settimana. Un pensiero in meno.», modulo subito
  raggiungibile, tre benefici con schermate **vere** dell'app (catturate dalla build web, 1 persona, 1 dicembre
  2026), chiusura con logo, mascotte e slogan; radice → `/it/`.
- Identità dell'app: logo vero e mascotte Mina V3 esportati dal codice dell'app senza modificarlo (saluto e festa
  con la regia vera dell'app, respiro leggero), palette e carattere Nunito dell'app.
- Modulo con tre modalità (demo / produzione con modulo ufficiale Brevo / chiuso), stati di caricamento, invio,
  errori (vuoto, non valido, consenso, offline, servizio non disponibile, errore generico), stessa risposta per i
  duplicati, nessun doppio invio, nessun dato salvato.
- Pagine: informativa privacy IT/EN (bozza con campi da completare), conferma iscrizione IT/EN (noindex), 404.
- Cloudflare Pages: `_headers` (CSP e intestazioni di sicurezza, CSP dedicata alla pagina con il modulo Brevo),
  `_redirects`, `.nvmrc` (Node 22), 404.
- Template email IT/EN: conferma (double opt-in) e lancio, con immagini ospitate dal sito.
- Test automatici (15), controllo segreti, rapporto di sicurezza, checklist privacy, guida `SETUP_WAITLIST.md`.
- App mobile (`spesora/`) **non modificata** (verificato dai test).
