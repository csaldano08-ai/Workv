# Mina — waitlist pre-lancio

Sito statico della lista d'attesa di Mina, indipendente dall'app (`../spesora/`): dipendenze, build e test separati.

- **Guida completa (italiano, passo passo):** [`SETUP_WAITLIST.md`](SETUP_WAITLIST.md)
- Sicurezza: [`docs/SICUREZZA.md`](docs/SICUREZZA.md) · Privacy: [`docs/PRIVACY.md`](docs/PRIVACY.md) ·
  Changelog: [`CHANGELOG.md`](CHANGELOG.md) · Design V3: [`docs/DESIGN_V3.md`](docs/DESIGN_V3.md) · Screenshot: [`docs/screenshots/`](docs/screenshots/)

| Comando | Cosa fa |
|---|---|
| `npm install` | installa le dipendenze del sito |
| `npm run dev` | sito in locale su `http://127.0.0.1:4321/it/` (modalità demo) |
| `npm run build` | build in `dist/` + controlli (intestazioni, 404, segreti) |
| `npm run serve` | serve `dist/` con le intestazioni di `_headers` su `http://127.0.0.1:4400/it/` |
| `npm test` | test automatici (richiede Playwright) |
| `npm run audit` | controllo delle vulnerabilità note delle dipendenze |

Struttura: `src/` (pagine, componenti, testi IT/EN, stile, script), `public/` (font, logo, mascotte, schermate
dell'app, immagini per le email), `brevo/` (codice ufficiale dei moduli Brevo, da incollare), `email-templates/`,
`scripts/` (pre/post build, controllo segreti, strumenti di esportazione degli asset), `tests/`.

Configurazione non segreta: `waitlist.config.json` (raccolta aperta, verifiche, social, contatti) e
`privacy.config.json` (dati del titolare). Nessun segreto va mai nella repository.
