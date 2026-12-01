# Changelog — waitlist Mina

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
