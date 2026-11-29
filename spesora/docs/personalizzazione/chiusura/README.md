# Chiusura della Personalizzazione V2

Correzioni prima dell'espansione internazionale del catalogo (29 novembre 2026). Nessuna modifica a Home, navbar,
logo, mascotte, pulsanti, ricette o struttura delle schermate; nessuna sezione nuova; il questionario resta quello
della V2.

## Changelog

### 1. Questionari interrotti

- I progressi si salvano per **identificativo del passo**, non più solo per numero di schermata: passo aperto e passi
  già confermati («Avanti» o «Salta»). Il numero resta salvato accanto, per compatibilità.
- Migrazione del database 3 → 4: colonna `onboarding_progress` in `user_preferences`. Le righe esistenti restano
  intatte (valore vuoto).
- Progressi salvati dalle versioni precedenti, che avevano solo il numero:
  - si legge il numero con l'ordine dei passi **di quella versione**, congelato nel codice (`V1_STEP_ORDER` per la
    V1 a 17 passi, `V2_0_STEP_ORDER` per la prima V2);
  - la versione si riconosce dalla bozza: quella della V2 ha i campi nuovi (cucine, esperienza), quella della V1 no.
- Regola di ripresa:
  - se il passo salvato esiste ancora e tutti quelli prima hanno una risposta, si riprende da lì;
  - altrimenti si riprende dal primo passo senza risposta. Per un utente della V1 è «Quali cucine ti piacciono?»,
    la prima domanda nuova, invece di un passo a caso con lo stesso numero.
  - Le domande già risposte che seguono restano precompilate.
- **Le risposte restano**, legate al loro campo: nessuna viene attribuita a una domanda diversa. Se un campo salvato
  non è più valido, prende il valore predefinito e tutti gli altri restano (prima si perdeva tutta la bozza).
- L'ordine del questionario ora è una sola lista di identificativi (`ONBOARDING_FLOW`). Il registro dei passi la
  segue, e cambiarla in futuro non rompe i progressi salvati.

### 2. Salvataggio e ricalcolo

Il foglio di conferma nel Profilo ha tre azioni esplicite:

| Azione | Cosa fa |
| --- | --- |
| **Salva e aggiorna il piano** | Salva e ricalcola i pasti futuri ancora da cucinare. Le ricette scelte a mano restano se rispettano ancora i vincoli, altrimenti vengono sostituite. |
| **Salva senza aggiornare** | Salva le preferenze e lascia il piano com'è, persone e orari compresi. I pasti che non rispettano più dieta, allergie, ingredienti esclusi o da evitare o strumenti restano, ma vengono **segnalati** e non sono più presentati come adatti. |
| **Annulla** | Non salva niente. Si resta sulla modifica. |

Come compaiono i pasti segnalati, usando solo elementi già presenti:

- **Settimana:**
  - nota gialla con il primo pasto e il motivo, per esempio «contiene un allergene che hai escluso»;
  - «non più adatto» al posto dell'ora nella riga del pasto;
  - toccando la nota si apre il pasto.
- **Home:** nota gialla se riguarda il pasto in evidenza o uno di oggi. Toccandola si aprono le azioni del pasto.
- **Ricetta:** nota gialla al posto di «Perché questa ricetta». Toccandola si cambia ricetta.
- **Messaggio dopo il salvataggio:** «Preferenze salvate. N pasti non sono più adatti: sono segnalati nella
  Settimana».

Il conflitto sparisce appena si cambia ricetta: le alternative proposte rispettano già i nuovi vincoli.

Cosa non cambia mai, con nessuna delle tre azioni: pasti cucinati o segnati come non cucinati, giorni passati, spese
confermate, acquisti, dispensa e storico. Se cambiano solo gli orari dei pasti, si salva senza chiedere:
- nessuna ricetta cambia;
- si spostano solo i pasti futuri che erano all'orario predefinito di prima;
- un orario scelto a mano resta.

### 3. Cucine

- **Nessuna cucina scelta:** predefinito esplicito, cioè tutte le cucine del catalogo (`cuisinesFor`). Nel questionario
  compare «Tutte le cucine: N ricette adatte a te per pranzi e cene». Non è mai un filtro che toglie tutte le ricette.
- **Conteggi nel Profilo:** contano anche il tempo per cucinare, che lì è una risposta già data. Una cucina le cui
  ricette non stanno mai nel tempo disponibile non compare. Nel questionario le cucine vengono prima della domanda
  sul tempo, quindi il tempo non conta.
- **Scelta troppo stretta:**
  - avviso breve sotto le scelte;
  - se nel Profilo non resta nessuna ricetta, il salvataggio si ferma con il messaggio che chiede di aggiungere una
    cucina o scegliere «Tutte»;
  - nel piano, i pasti rimasti senza ricetta hanno la nota gialla, che ora si tocca e apre la preferenza da cambiare
    (cucine, esperienza o tempo).
- **Cucine non scelte:** mai aggiunte da sole.
- **Ricette:** nessuna ricetta creata. Le cucine da espandere sono in [`../CUCINE_CATALOGO.md`](../CUCINE_CATALOGO.md).

### 4. Budget

- Verificato che senza prezzi reali non compare nessuna cifra stimata:
  - spesa: «Costo non stimato»;
  - ricetta: costo non stimato;
  - «Rendi la settimana più economica»: solo il numero di prodotti;
  - budget: nessun verdetto.
- Con prezzi solo per alcuni prodotti:
  - la cifra è dichiarata parziale («almeno»);
  - il budget non dà verdetti.
- Nessun testo dice che Mina garantisce il budget.
- Documentazione tecnica per prezzi per paese, quantità e confezioni: [`../../prezzi/INTEGRAZIONE_PREZZI.md`](../../prezzi/INTEGRAZIONE_PREZZI.md).
  Nessuna modifica al motore dei prezzi.

### File

| Area | File |
| --- | --- |
| Ripresa del questionario | `src/features/onboarding/progress.ts` (nuovo), `src/features/onboarding/draft.ts`, `src/features/onboarding/registry.tsx`, `app/onboarding.tsx`, `src/core/storage/migrations.ts` (versione 4), `src/core/storage/repository.ts` |
| Salvataggio | `src/features/app/SpesoraService.ts` (`updateProfile` con `update`, `keep`, `times`; `snapshot.conflicts`), `src/core/domain/planner.ts` (`mealConflicts`), `app/preferenze/[section].tsx` |
| Segnalazioni | `src/features/meals/conflicts.ts` (nuovo), `app/(tabs)/settimana.tsx`, `app/(tabs)/index.tsx`, `app/ricetta/[id].tsx`, `src/ui/mina/kit.tsx` (`InfoNote` si può toccare: stesso aspetto) |
| Cucine | `src/core/domain/planner.ts` (`cuisinesFor`, `cuisineCoverage` con il tempo, `fix` nei pasti senza ricetta), `src/core/domain/types.ts`, `src/features/onboarding/stepsV2.tsx`, `src/features/onboarding/steps.tsx` (`inProfile`) |
| Testi | `src/i18n/locales/*/{profile,week,home,recipes,services,onboarding}.json`, nelle 6 lingue |
| Test | `src/test/personalizationClosure.test.ts` (nuovo), `src/test/personalizationV2.test.ts`, `src/test/service.test.ts` |
| Schermate e controlli nell'app | `scripts/screenshots/capture-chiusura-v2.cjs` (nuovo) |

## Test eseguiti

Tutti eseguiti in questo ambiente il 29 novembre 2026.

| Controllo | Esito |
| --- | --- |
| `npx tsc --noEmit` | nessun errore |
| `npm run lint` (0 avvisi ammessi) | superato |
| `npx vitest run` | **217 test superati su 217**, in 20 file. 27 sono nuovi, in `personalizationClosure.test.ts` |
| `npm run verify` | tutti i controlli superati (7 avvisi di configurazione per la pubblicazione, già noti) |
| Demo web + Playwright (`capture-chiusura-v2.cjs`) | **19 controlli su 19 superati**, 0 errori di pagina. Esito in [`screenshot/controlli.json`](screenshot/controlli.json) |

### Copertura dei punti richiesti

| Punto | Test automatici (`personalizationClosure.test.ts` salvo dove indicato) | Nell'app reale (demo web) |
| --- | --- | --- |
| Migrazione dei questionari interrotti | Ogni numero salvato dalla V1 (0–17) e dalla prima V2; passo tolto; domanda nuova inserita prima; database portato dalla versione 3 alla 4 con una bozza della V1; bozza con un campo non più valido | Riavvio a metà questionario: riprende dallo stesso passo (cucine, poi tempo) |
| Salvataggio senza ricalcolo | Nessun pasto cambia; i pasti con il nuovo allergene sono segnalati; il conflitto sparisce cambiando ricetta. Anche in `personalizationV2.test.ts` (scenario D) | Stesse ricette e stessi giorni di prima; 6 pasti segnalati; la nota apre il pasto |
| Ricalcolo con conferma | Pasti futuri ricalcolati, nessun conflitto rimasto | Dopo «Salva e aggiorna il piano» nessun pasto «non più adatto» |
| Ricette scelte a mano | Tenute se compatibili, sostituite solo con «aggiorna» se non lo sono più | — |
| Incompatibilità alimentari | Motivi per allergene, dati non verificati, ingrediente escluso, ingrediente da evitare, dieta, strumenti | Nota in Settimana, Home e ricetta |
| Pasti cucinati e spesa completata | Con tutte e tre le azioni: pasti cucinati, spese confermate, acquisti, dispensa e storico identici | — |
| «Annulla» | Dati non validi: niente salvato | «Annulla» non salva: l'allergene resta non selezionato |
| Nessuna cucina scelta | Tutte le cucine, 14 pranzi e cene, nessun problema | «Tutte le cucine: 309 ricette adatte a te per pranzi e cene» |
| Cucina con poche ricette | Spagnola: solo piatti spagnoli, i pasti scoperti dicono dove cambiare; tedesca: nessun piatto di altre cucine; conteggio con il tempo nel Profilo | Avviso breve; con meno tempo i pasti restano vuoti e la nota apre le cucine |
| Budget senza prezzi | Nessun prezzo di riferimento; spesa e ricetta «non stimate»; nessun verdetto; con un solo prezzo stima parziale e nessun verdetto | — |
| Persistenza | Preferenze V2 e pasti segnalati uguali dopo chiusura e riapertura del database | Ripresa dopo il riavvio |
| Sei lingue | Ogni testo nuovo esiste in 6 lingue, senza variabili vuote, con almeno 4 testi diversi su 6; motivi tradotti. Anche `i18n.test.ts`: stesse chiavi e variabili in tutte le lingue | Foglio di conferma in it, en, es, de, fr, pt-BR |

**iOS:** nessun test eseguito su iPhone o simulatore iOS. Tutto quanto sopra è stato provato nei test automatici e
nella demo web.

## Schermate modificate

Dall'app reale (demo web, iPhone 390 × 844 a densità 2), in [`screenshot/`](screenshot/):

| File | Cosa mostra |
| --- | --- |
| `01_cucine_nessuna_scelta.png` | Questionario: «Tutte» scelto e il predefinito esplicito |
| `02_conferma_tre_azioni.png` | Profilo: «Salva e aggiorna il piano», «Salva senza aggiornare», «Annulla» |
| `03_salvato_senza_aggiornare.png` | Messaggio dopo «Salva senza aggiornare» |
| `04_settimana_pasti_segnalati.png` | Settimana: nota e «non più adatto» nelle righe |
| `05_ricetta_non_piu_adatta.png` | Ricetta del pasto segnalato |
| `06_home_pasto_segnalato.png` | Home: nota sul pranzo di oggi (struttura invariata, Mina allegra) |
| `07_settimana_aggiornata.png` | Settimana dopo «Salva e aggiorna il piano» |
| `08_cucina_poche_ricette.png` | Profilo → cucine: conteggi con il tempo e avviso breve |
| `09_settimana_cucina_poche_ricette.png` | Settimana con una sola cucina scelta |
| `10_settimana_pasti_vuoti.png` | Con meno tempo: pasti vuoti spiegati, nessuna cucina aggiunta |
| `11_nota_apre_preferenza.png` | La nota apre Profilo → cucine |
| `12_conferma_it.png` … `17_conferma_pt-BR.png` | Foglio di conferma nelle sei lingue |

Si rigenerano con la demo web avviata, dalla cartella dell'app:
`node scripts/screenshots/capture-chiusura-v2.cjs <url-demo-web> <cartella>`.

## Limiti noti

- **iOS:** non provato su iPhone o simulatore.
- **Catalogo:** tedesca senza ricette; spagnola, francese e messicana con poche ricette. Vedi
  [`../CUCINE_CATALOGO.md`](../CUCINE_CATALOGO.md).
- **Prezzi:** nessun prezzo di riferimento. Valuta solo euro. Vedi
  [`../../prezzi/INTEGRAZIONE_PREZZI.md`](../../prezzi/INTEGRAZIONE_PREZZI.md).
- **Lista della spesa:** con «Salva senza aggiornare» contiene ancora gli ingredienti dei pasti segnalati, finché non
  si cambiano: la lista segue sempre il piano.
- **Riconoscimento della versione:** un progresso senza identificativi viene letto come V1, o come prima V2 se la
  bozza ha i campi della V2. Bozze manomesse a mano potrebbero essere lette con l'ordine sbagliato, ma ripartono
  comunque da un passo senza risposta e non perdono risposte.
- **Stato dei chip sul web:** nella demo web lo stato «selezionato» dei chip non arriva agli strumenti automatici.
  Lo script lo legge dal colore. Comportamento di React Native Web, non toccato.
