# Test

## Automatici — `npm run verify`

Esegue typecheck (TypeScript strict), ESLint (0 avvisi), Vitest e controllo di configurazione. I test girano con `TZ=Europe/Rome` (impostato in `src/test/setup.ts`).

| Test richiesto | Dove | Cosa verifica |
| --- | --- | --- |
| A — pianificazione ordinaria | `engine.test.ts` | 1 persona, pranzo+cena, 20 min, spesa 2 volte: 14 pasti, tempi e strumenti compatibili; seed riproducibile; niente ripetizioni; storico considerato |
| B — esclusioni | `engine.test.ts` | Latte, uova, frutta a guscio: nessuna ricetta con quegli allergeni o con allergeni non verificati; vincoli mai rilassati; diete; non graditi e strumenti |
| C — tre giorni di spesa | `engine.test.ts` | Mar/gio/sab: ogni acquisto in una spesa ≤ giorno d'uso (colazione: giorno precedente); spesa iniziale se serve; aggregazione e sottrazione della dispensa; riuso dell'eccedenza delle confezioni |
| D — dispensa | `service.test.ts` | 500 g − 80 g = 420 g; doppio tap concorrente e ripetuto non sottraggono di nuovo; vincolo unico nel DB; correzioni |
| E — spesa non confermata | `service.test.ts` | Tonno spuntato ma non confermato non è in dispensa; dopo la conferma sì |
| F — cambio ricetta | `service.test.ts` | Tonno → pesto: fabbisogno aggiornato, acquisti confermati invariati; alternative compatibili |
| G — pasto saltato | `service.test.ts` | "Mangio fuori" non sottrae; riproposta; rigenerazione conserva completati e dispensa; nuove esclusioni rigenerano |
| H — calendario | `engine.test.ts` | Cambio mese, anno, bisestile, ora legale (29/03 e 25/10/2026) |
| I — notifiche | `notifications.test.ts` | Orario = pasto − durata − anticipo; cambio orario annulla la vecchia e crea la nuova con destinazione valida; nessun duplicato, nulla nel passato o in fascia di silenzio; limite iOS; destinazioni non valide rifiutate |
| J — persistenza | `service.test.ts` | File SQLite chiuso e riaperto: profilo, calendario, dispensa, basi, preferiti, storico identici; onboarding progressivo; nuovo calendario automatico; esportazione e cancellazione |
| L — errori | `service.test.ts` | DB vuoto, quantità nulle/negative/NaN/non intere, ingrediente inesistente, profilo malformato, JSON corrotto (nessuna perdita di dati), migrazioni idempotenti e schema futuro |
| Catalogo | `catalog.test.ts` | Schema Zod, riferimenti, duplicati, alias ambigui, minimo 150 ricette (25 colazioni, 90 pranzi/cene, 15 spuntini); errori introdotti intenzionalmente vengono rilevati |
| Personalizzazione | `personalization.test.ts` | Pasta 70 e 110 g, riso, proteine e appetito; spesa e dispensa con porzioni personalizzate (nessun doppio consumo); gusti (pesce, proteica, vegetariana, veloce) senza violare i vincoli; profili vecchi compatibili; salvataggio del nuovo formulario; registro Plus |
| Personalizzazione V2 (scenari A–E) | `personalizationV2.test.ts` | A studente (1 persona, 15 min, principiante, risparmio + velocità, una spesa, 35 €: nessuna ricetta difficile, budget indicativo senza prezzi); B cucine scelte e non dedotte dalla lingua (tedesca senza ricette, italiana + asiatica, alternative); C cipolla esclusa in pasti, lista e alternative, gusto distinto da allergia; D preferenze cambiate: «Salva e aggiorna il piano» tiene le scelte manuali e la lista resta coerente, «Salva senza aggiornare» non cambia nessun pasto e segnala quelli non più adatti, priorità dei profili precedenti; E esiti: completo, catalogo insufficiente, poco tempo, vincoli impossibili. Il punto F (mascotte) è in `minaV3.test.ts`, `minaApp.test.ts` e nel controllo di sovrapposizione di `scripts/screenshots/capture-personalizzazione.cjs` |
| Chiusura della V2 | `personalizationClosure.test.ts` | Ripresa del questionario per id (progressi della V1 e della prima V2 letti dal numero salvato, passo tolto, domanda nuova inserita prima, migrazione del database 3 → 4, bozza recuperata campo per campo); tre azioni di salvataggio (pasti segnalati e alternative compatibili, scelta manuale tenuta solo se compatibile, pasti cucinati, spesa confermata, acquisti e dispensa mai toccati, solo orari, dati non validi); cucine (nessuna scelta = tutte, poche ricette, nessuna ricetta, conteggio con il tempo nel Profilo); budget senza prezzi; persistenza dopo la chiusura; testi nuovi nelle 6 lingue. Nell'app reale: `scripts/screenshots/capture-chiusura-v2.cjs` (19 controlli) |
| Mina V3 (rig e animazioni) | `minaV3.test.ts` | Sorgente senza id e con tutte le parti separate; 7 espressioni; in ogni fotogramma a 60 fps di ogni animazione (anche Chef): due braccia, due mani, due gambe, due piedi, mano sull'estremità, braccio con una sola piega (niente gomiti spezzati o curve invertite), lunghezza ragionevole, mani dietro il corpo mai dentro la sagoma, cambio dietro/davanti solo fuori dalla borsa, deformazioni e ingredienti entro i limiti, velocità e accelerazione contenute (nessuno scatto, anche interrompendo un'animazione con un'altra: 132 coppie), occhi che cambiano forma solo da chiusi; regia: ritorno a riposo, caricamento che finisce subito, tocco che non muove un braccio impegnato, uscita sicura dalla mano al mento, «Riduci movimento», determinismo, battito 0,2 s, cappello di Mina Chef. Nella demo web: `scripts/screenshots/record-minaV3.cjs` |
| Mina V3 nell'app | `minaApp.test.ts` | Le 27 pose delle schermate hanno uno stato V3; nomi storici e sconosciuti; Mina Chef solo nelle 5 pose di cucina; benvenuto fermo = fine dell'intro; pose senza id; evento «gesto finito» una sola volta; occhi fissi e occhiata; Mina secondaria «calma» a gesto finito. Nell'app reale: `scripts/screenshots/record-minaV3-app.cjs` |
| Immagini e mascotte | `images.test.ts` | Manifest = ricette reali, mappatura valida, prompt dagli ingredienti reali, sincronizzazione nuove/modificate, controlli tecnici (vuote, piccole, 800×600 JPEG, duplicati), pose di Mina e PNG presenti |
| Tono dell'assistente | `notifications.test.ts` | Frasi brevi, con il nome della ricetta, senza parole colpevolizzanti |
| Qualità | `checks.test.ts` | Chiavi di traduzione, assenza di `console.log`/TODO/segnaposto/mock fuori posto/SDK vietati; i controlli rilevano errori introdotti di proposito |

## Verifiche eseguite durante lo sviluppo

- `npx expo export --platform ios`: il bundle Hermes per iOS viene generato senza errori.
- Build web + Playwright (viewport iPhone 13 390×844 e iPhone SE 375×667): onboarding completo, ripresa dopo riavvio a metà, anteprima, Oggi, Settimana, Spesa, Dispensa, Ricettario, aggiunta in dispensa, "Ho cucinato", storico dopo ricaricamento, Impostazioni, Plus, Notifiche: nessun errore di runtime in console.

## Da verificare sull'iPhone 13 (non eseguibile in questo ambiente)

1. Completa l'onboarding attivando i promemoria: compare la richiesta di permesso iOS dopo la spiegazione.
2. Impostazioni → Notifiche → "Invia una notifica di prova", poi blocca il telefono: arriva dopo ~5 s; toccala → si apre Oggi.
3. Imposta l'orario di una cena a pochi minuti da ora (Impostazioni → Orari) e attendi il promemoria; toccalo con l'app **chiusa** (swipe via dal multitasking): deve aprirsi la ricetta.
4. Nega il permesso (Impostazioni iOS): l'app deve continuare a funzionare, con l'avviso in Notifiche.
5. Modalità aereo: tutte le funzioni restano utilizzabili (nessuna funzione usa la rete).
6. Chiudi completamente l'app e riaprila: dati invariati.
7. Testo grande (Impostazioni iOS → Schermo e luminosità → Dimensioni testo) e VoiceOver sulle schermate principali.
8. Doppio tocco rapido su "Ho cucinato": la quantità in dispensa diminuisce una sola volta.

## Terza iterazione

| Area | Dove | Cosa verifica |
| --- | --- | --- |
| Catalogo a scala | `catalog-scale.test.ts` | ≥ 500 ricette, ID unici, metadati per tutte, nessuna approvata senza revisione, timer ≤ tempo totale, nessun claim, informazioni alimentari mai "verified", pescetariano, copertura per 20 profili ≥ 7 ricette per pasto, varietà vegetariana a 20 minuti, settimane successive diverse, ricerca e filtri, sezioni del ricettario, prestazioni con 500/1.000/1.500 ricette |
| Budget e prezzi | `budget.test.ts` | prezzi di riferimento di altri paesi esclusi, g↔kg, ml↔l, prezzo per quantità e per confezione, aggregazione, avanzi, prezzi mancanti e obsoleti, centesimi, porzioni, più persone, pasti selezionati, distribuzione per giorni, spesa stimata vs reale, nessun doppio conteggio, esclusioni mai superate, migrazione profili, budget impossibile |
| Abbonamenti | `purchases.test.ts` | Entitlement attivo, tolleranza, scaduto; errori (annullato, rete, pagamento in attesa); pacchetti dallo store; nessun mock in produzione |
| Migrazioni | `service.test.ts` | Schema v2 (prezzi personali, importo speso), idempotenza |

Nota: i commit intermedi dell'espansione (263 e 359 ricette) hanno un solo test in ritardo, la corrispondenza tra manifest immagini e catalogo, risincronizzato dopo l'integrazione dei commit di Codex.
