# Personalizzazione intelligente V2

Aggiornamento mirato di questionario, algoritmo e preferenze. Nessuna sezione nuova, Home, pulsanti e mascotte
invariati.

- Mappa delle domande prima e dopo: [`MAPPA_DOMANDE.md`](MAPPA_DOMANDE.md).
- Chiusura della V2 (ripresa del questionario, tre azioni di salvataggio, cucine, budget):
  [`chiusura/README.md`](chiusura/README.md). Cucine da espandere: [`CUCINE_CATALOGO.md`](CUCINE_CATALOGO.md).
- Schermate dall'app reale: [`screenshot/`](screenshot/). Sono rigenerabili con
  `node scripts/screenshots/capture-personalizzazione.cjs <url-demo-web> <cartella>`. La conferma del ricalcolo
  (`22_conferma_ricalcolo.png`) e le note di Settimana sono cambiate con la chiusura: le schermate attuali sono in
  [`chiusura/screenshot/`](chiusura/screenshot/).

## Cosa cambia per chi usa l'app

**Questionario: 14 passi, 5 facoltativi.**
- **Domande nuove:**
  - **cucine preferite** per pranzi e cene. Compaiono solo le cucine con ricette adatte, con il loro numero. Se la
    scelta è stretta, un avviso dice quante ricette restano;
  - **cosa conta di più:** una priorità principale e una seconda facoltativa;
  - **esperienza in cucina**, insieme agli strumenti.
- **Domande unite:**
  - appetito e persone;
  - frequenza e giorni della spesa;
  - le vecchie domande «Che tipo di settimana vuoi?» e «Che pasti preferisci?» diventano le priorità.
- **Domande semplificate:**
  - tempo: 10–15, 15–30, 30–45 minuti o nessun limite; il weekend e i singoli giorni sono a richiesta;
  - budget: solo l'importo settimanale, con persone e pasti indicati. È facoltativo e dichiarato come
    riferimento, non come garanzia.
- **Spostate nel Profilo:** porzioni nel dettaglio, quantità, cibi preferiti, orari dei pasti, dettagli del budget.
- **Allergie e ingredienti da evitare:**
  - una scelta «Nessuna» o «Niente da evitare»;
  - la ricerca resta;
  - le allergie sono separate dai gusti.
- **Promemoria:** il telefono chiede il permesso solo se ne attivi uno. Si cambiano dal Profilo.

**Caricamento e anteprima.**
- «Sto organizzando la tua settimana…» resta aperto per il tempo del calcolo vero, senza percentuali.
- Segue un momento finale di 0,9 s (0,25 s con «Riduci movimento»), in cui gli ingredienti si riuniscono.
- Dopo 20 s senza risposta si chiude con un avviso: «Ci sto mettendo troppo. Riprova tra un momento».
- L'anteprima si intitola «La tua settimana è pronta!».

**Profilo.**
- Si possono cambiare:
  - persone, pasti, tempo, in cucina, spesa, orari e budget;
  - dieta, allergie, ingredienti da evitare, cucine, priorità, porzioni, quantità e gusti;
  - lingua e notifiche, come prima.
- Al salvataggio, se la scelta delle ricette cambia, una piccola finestra dal basso chiede «Salvare le modifiche?» con
  tre azioni esplicite:
  - **Salva e aggiorna il piano:** ricalcola i pasti futuri ancora da cucinare. Le ricette scelte a mano restano se
    rispettano ancora i vincoli.
  - **Salva senza aggiornare:** il piano resta com'è, persone e orari compresi. I pasti che non rispettano più dieta,
    allergie, ingredienti esclusi o da evitare o strumenti vengono segnalati e non sono più presentati come adatti:
    nota gialla in Settimana, Home e ricetta, «non più adatto» al posto dell'ora. Toccando la nota si apre il pasto,
    che si cambia dal suo menu.
  - **Annulla:** non salva nulla e si torna alla modifica.
- Pasti cucinati o segnati come non cucinati, giorni passati, spesa confermata, acquisti e dispensa non cambiano in
  nessun caso.
- Se cambiano solo gli orari, si salva senza chiedere. Nessuna ricetta cambia: i pasti futuri all'orario di prima
  passano al nuovo, quelli con un orario scelto a mano restano.
- Messaggi brevi a fine operazione:
  - «Preferenze salvate»;
  - «Preferenze salvate. N pasti non sono più adatti: sono segnalati nella Settimana»;
  - «Settimana e lista della spesa aggiornate».

**Altri messaggi.**
- «Ricetta sostituita» dopo il cambio di una ricetta, senza finestra.
- Nella Spesa Mina non reagisce più a ogni spunta: festeggia una volta, a lista completata.

## Algoritmo (`src/core/domain/planner.ts`)

Le fasi sono quattro, in quest'ordine.

1. **Vincoli obbligatori.** Dieta, allergeni (anche dati non verificati), ingredienti esclusi, non graditi,
   strumenti. Non vengono mai rilassati.
2. **Scelte pratiche.**
   - Pasto e tempo del giorno.
   - Le cucine scelte valgono per pranzi e cene; nessuna scelta significa tutte.
   - Chi è principiante non riceve ricette difficili.
   - Se uno slot resta vuoto, resta vuoto con una spiegazione: mai una cucina non scelta. I messaggi, in 6 lingue,
     propongono più cucine, più tempo o un altro livello.
3. **Preferenze.** Spostano il punteggio, non escludono nulla. Pesano 1 la priorità principale e 0,5 la secondaria.

   | Priorità | Effetto sul punteggio |
   | --- | --- |
   | Risparmio | Ingredienti condivisi, meno acquisti nuovi, legumi e pasta |
   | Velocità | Ricette più rapide |
   | Varietà | Categorie meno ripetute |
   | Carne, pesce, uova, legumi | Piatti con queste fonti, dagli ingredienti |
   | Pasta, riso e pane | Piatti con questi ingredienti, dalla categoria |
   | Un po' di tutto | Alterna nel giorno un piatto di pasta, riso, cereali o pane con uno diverso; preferisce verdure, zuppe, pesce e legumi |

   - Esperienza: «principiante» preferisce le ricette facili; «esperto» lascia spazio a quelle elaborate.
   - Budget, gusti, preferiti, stagione, storico e dispensa restano come prima.
   - Nessuna regola usa valori nutrizionali. I motivi mostrati descrivono ingredienti, non effetti sulla salute.
4. **Organizzazione della settimana.** Ingredienti condivisi, freschi vicino al giorno di spesa e scadenze, sullo
   stato del piano già costruito. La lista della spesa resta quella del piano.

**Profili esistenti.**
- I campi nuovi hanno valori predefiniti che non cambiano il piano di chi aggiorna l'app:
  - cucine vuote, cioè tutte;
  - priorità assenti, quindi valgono ancora lo stile della settimana e l'obiettivo di prima;
  - esperienza intermedia, neutra;
  - ritmo della spesa dedotto dai giorni.
- Aprendo «Cosa conta di più» nel Profilo, le priorità sono già dedotte dalle risposte di prima
  (`legacyPriorities`). Diventano attive quando l'utente le salva.

**Prezzi.**
- Nessun prezzo inventato: i prezzi di riferimento sono vuoti, valgono solo quelli inseriti dall'utente.
- Il modello ha già confezioni, costo consumato e costo acquistato, data e fonte, prezzi sconosciuti, e un totale
  mostrato solo se completo.
- Si aggiunge il **paese** (`PriceEntry.country`, dal formato regionale del telefono): un prezzo di riferimento di
  un altro paese non viene usato.

## File toccati

| Area | File |
| --- | --- |
| Dati | `src/core/domain/types.ts`, `src/core/domain/profile.ts`, `src/core/domain/meta.ts`, `src/data/recipeOrigins.ts`, `src/core/domain/prices.ts` |
| Algoritmo | `src/core/domain/planner.ts` |
| Servizio | `src/features/app/SpesoraService.ts`: `regenerate` con `keepAuto` e `dropIncompatible`; `updateProfile(profile, today, 'update' \| 'keep' \| 'times')`, pasti segnalati in `snapshot.conflicts` |
| Questionario | `src/features/onboarding/registry.tsx` (`ONBOARDING_STEPS`, passi solo-Profilo), `stepsV2.tsx` (nuovo), `steps.tsx`, `stepsPersonal.tsx`, `draft.ts`, `app/onboarding.tsx` |
| Profilo | `app/preferenze/[section].tsx` (conferma e messaggi), `app/impostazioni.tsx` (gruppi) |
| Messaggi | `app/cambia/[mealId].tsx`, `app/(tabs)/spesa.tsx`, `src/ui/loader/loaderBus.ts`, `src/ui/loader/LoaderHost.tsx` |
| Testi | `src/i18n/locales/*/{onboarding,profile,services,mascot,ui,week}.json` (6 lingue) |
| Test | `src/test/personalizationV2.test.ts` (nuovo), `src/test/motion.test.ts`, `src/test/budget.test.ts` |

## Test eseguiti (29 novembre 2026)

| Controllo | Esito |
| --- | --- |
| `npx tsc --noEmit` | nessun errore |
| `npm run lint` (0 avvisi ammessi) | superato |
| `npx vitest run` | 190 test superati su 190 |
| `npm run verify` | tutti i controlli superati (7 avvisi di configurazione di pubblicazione, già noti) |
| Demo web e Playwright (`capture-personalizzazione.cjs`) | questionario completo, anteprima, Profilo, conferma e ricalcolo: 0 errori di pagina. Mina compare in 6 schermate del questionario e non copre mai un pulsante, una scelta o un interruttore |

Risultati dopo la chiusura della V2 (217 test, 19 controlli nell'app reale): [`chiusura/README.md`](chiusura/README.md).

Scenari della richiesta (`src/test/personalizationV2.test.ts`):

| Scenario | Cosa si verifica |
| --- | --- |
| A, studente | 1 persona, 10–15 min, principiante, risparmio + velocità, una spesa, 35 €: 14 pasti entro 15 minuti, nessuna ricetta difficile, almeno 12 facili, ingredienti più condivisi che senza priorità; senza prezzi il budget non dice «entro il budget» |
| B, cucine | La lingua tedesca non sceglie cucine; la tedesca, senza ricette, non compare; tedesca + italiana dà solo piatti italiani, mai francesi; con italiana + asiatica anche le alternative le rispettano |
| C, cipolla | Nessun pasto, alternativa o voce di lista con cipolla; il gusto resta separato dalle allergie |
| D, modifica | «Salva e aggiorna il piano» segue le nuove scelte, tiene la ricetta scelta a mano e ogni voce della lista appartiene a un pasto del piano; «Salva senza aggiornare» non cambia nessun pasto e segnala quelli con l'ingrediente escluso; le priorità vecchie vengono dedotte |
| E, esiti | Completo; catalogo insufficiente (spagnola + vegana) con slot vuoti spiegati; poco tempo con cucine scelte; vincoli impossibili senza errori. Il caricamento non resta aperto: un lavoro bloccato finisce in errore (`motion.test.ts`). La pianificazione è tutta sul telefono: senza connessione funziona uguale |
| F, mascotte | Braccia di lunghezza fissa e gomiti sempre verso l'esterno (`minaC.test.ts`). Con «Riduci movimento» resta un disegno fermo (`MinaC.tsx`, invariato). Nessuna sovrapposizione con i controlli (script delle schermate) |

## Limiti noti

- **Cucina tedesca:** il catalogo non ha ricette tedesche, quindi la cucina non compare.
- **Cucine con poche ricette** (per pranzi e cene, prima dei filtri personali):

  | Cucina | Ricette |
  | --- | --- |
  | Spagnola | 2 |
  | Francese | 5 |
  | Messicana | 5 |

  Il questionario lo dice, e da sole porterebbero a ripetizioni o slot vuoti. La classificazione per origine è
  editoriale (`src/data/recipeOrigins.ts`) e va rivista insieme al catalogo.
- **Mina:** nessuna animazione nuova. Le reazioni usano pose e gesti già approvati di Mina C.
- **Dispositivi:** provato sulla demo web e nei test. Non ancora su un iPhone reale.
- **Questionario lasciato a metà:** risolto nella chiusura. I progressi si salvano per identificativo del passo e
  quelli delle versioni precedenti vengono letti in modo sicuro: vedi [`chiusura/README.md`](chiusura/README.md).
