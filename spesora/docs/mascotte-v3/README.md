# Mina V3 — mascotte 2D animabile

Mina V3 è la mascotte dell'app: approvata il 29 novembre 2026, ha sostituito Mina C in tutte le schermate, nelle
animazioni, nelle icone e nello splash. Le schermate non sono cambiate: chiedono ancora le pose per nome e
`src/ui/mascot/poseMap.ts` le traduce negli stati V3 (tabella in [`../MASCOT.md`](../MASCOT.md)).

- **Pagina di prova:** `/mina`, non collegata da nessuna schermata. Funziona nella demo web e nell'app (Expo).
  - `?stato=greeting`: un solo stato;
  - `&chef=1`: variante Chef;
  - `&lento=3`: rallentatore;
  - `&regia=1`: tutte le animazioni in sequenza;
  - `&seq=…`: solo alcune animazioni.
- **Nessuna nuova dipendenza:** react-native-svg (già presente) e `requestAnimationFrame`. Niente motore 3D, niente
  servizi a pagamento.
- **Nell'app reale:** `app/mina_v3_nell_app.mp4` (46 s, demo web): intro, benvenuto, caricamento del piano, Home, tocco,
  Mina Chef in Ricette, Modalità Cucina, pagina di prova.

## Consegna

| Richiesta | Dove |
| --- | --- |
| 1. Prototipo | `/mina` · `app/mina.tsx` · `video/laboratorio.png` |
| 2. Sorgente vettoriale organizzata | `sorgente/mina_v3_<posa>.svg`, uno per posa. Ogni parte è uno strato con nome (`corpo`, `manico`, `pane`, `pomodoro`, `carota`, `verdure`, `viso`, `braccio-sinistro`, `mano-destra`, `piede-sinistro`, `cappello-chef`, `grembiule`, `cucchiaio`…). Nel codice: `src/ui/mascot/v3/art.ts` |
| 3. Rig delle braccia | `src/ui/mascot/v3/rig.ts` (vedi sotto) |
| 4. Sistema delle espressioni | `src/ui/mascot/v3/face.ts` · `poses.ts` · `tavola_espressioni.png` |
| 5. Libreria delle animazioni | `src/ui/mascot/v3/clips.ts` · `director.ts` · `MinaV3.tsx` |
| 6. Video dimostrativo | `video/mina_v3_animazioni.mp4` (tutte, velocità reale) e `video/mina_v3_rallentatore.mp4` (transizioni ×3). Registrati dalla demo web |
| 7. Screenshot delle pose | `tavola_pose.png`, `pose/*.png` (1024 px) |
| 8. Test eseguiti | Sezione «Test» |
| 9. Changelog tecnico | Sezione «Changelog» |
| 10. Limiti | Sezione «Limiti» |

Pose richieste per l'approvazione (`tavola_pose.png`):
- neutra;
- saluto sinistro e saluto destro;
- indicazione;
- felicità;
- pensierosa;
- Mina Chef.

Sinistra e destra sono i lati dello schermo.

## Il disegno

- Misure prese dalla reference su griglia:
  - borsa più larga che alta, base un poco più larga e apertura in alto con un leggero avvallamento;
  - contorno verde scurissimo di 3,2 unità, con la borsa larga 120;
  - manico verde con riflesso;
  - pane, pomodoro con picciolo a stella, carota con ciuffo e lattuga;
  - occhi ovali pieni, guance rosa, bocca semplice.
- Colori piatti campionati dalla reference. Una sola ombra morbida, sul fondo della borsa.
- Niente gradienti né texture. Niente id SVG, per lo stesso motivo di Mina C.
- **Mina Chef:**
  - stesso corpo e stesso rig, con cappello, grembiule bianco con la foglia e cucchiaio di legno;
  - il cappello è stato corretto: ora **calza la testa**. La fascia avvolge la parte alta della borsa e lo sbuffo a tre lobi copre manico e pomodoro. Pane, carota e lattuga restano ai lati, ma il cappello non sta più appoggiato sopra gli ingredienti.
- **Foglia del marchio:** c'è sul grembiule della Chef, come nella reference. Sul corpo esiste come parte del rig (parametro `leaf`) ma è spenta, perché la reference non la mostra.

## Rig delle braccia

- **Curva:** ogni braccio è una curva di Bézier cubica, dall'attacco (spalla nascosta dietro il fianco) al polso. Si controlla con quattro valori:
  - punto di attacco;
  - direzione di uscita dal corpo;
  - posizione del polso;
  - orientamento della mano.
- **Spessore costante:** è un tratto, non una forma scalata. Le braccia non si deformano con il corpo: ne seguono solo l'attacco.
- **Una sola piega, garantita dal rig.** Se partenza e arrivo deviano dallo stesso lato, la curva farebbe una «S»; il rig toglie la deviazione comune. Le due deviazioni restano simili (almeno il 65% l'una dell'altra), così non c'è mai un flesso. La correzione è continua: nessun salto quando un gesto attraversa quella zona.
- **Mano sempre sull'estremità,** orientata come la fine del braccio. La rotazione del polso (`twist`) fa salutare la mano senza muovere il braccio.
- **Forma della mano:**
  - muffola a riposo, con i tagli delle dita verso il corpo;
  - pugno alzato con le nocche;
  - indice teso.
  
  Si passa dall'una all'altra senza cambi di disegno: pollice e dita rientrano nel palmo e riescono dall'altro lato, come una mano che ruota.
- **Davanti al corpo (mano al mento):** la spalla resta dietro la borsa. Il rig disegna davanti solo il tratto che torna sopra il corpo, tagliato poco prima del bordo. L'attacco non sporge mai sul corpo e il cambio dietro/davanti avviene fuori dalla sagoma.
- **Gambe:** tubi corti dall'interno del corpo alle caviglie, scarpe arrotondate verso l'esterno. I piedi restano a terra e seguono il corpo solo nei saltelli.

## Volto

- **Occhi:**
  - tre forme: ovale, felice ∩, occhiolino > <;
  - parametri: apertura 0–1, grandezza, direzione dello sguardo.
  
  Per cambiare forma l'occhio si chiude e si riapre in 0,16 s, come nei disegni animati: niente dissolvenze. Tutte le forme, chiuse, diventano la stessa linea ‿. Il battito dura 0,2 s e vale solo per gli occhi aperti.
- **Bocca:** una sola forma con questi parametri:
  - apertura (da linea a bocca aperta con lingua);
  - curva (sorriso o broncio);
  - larghezza;
  - «o»;
  - spostamento e inclinazione (pensierosa).
- **Sopracciglia:** visibilità, altezza e angolo. Compaiono solo in sorpresa e concentrata; la reference non le ha.
- **Guance:** intensità.
- **Le 7 espressioni minime:** neutra, felice, sorpresa, concentrata, pensierosa, preoccupata, entusiasta. In più ci sono saluto e occhiolino. Il volto cambia per parametri: la faccia resta la stessa.

## Corpo vivo

- **Deformazioni** attorno al centro della base, sempre entro il 12% (i test lo verificano):
  - respiro (ciclo di 3,4 s);
  - piccola inclinazione;
  - schiacciamento all'atterraggio;
  - allungamento nel salto.
- **Movimento secondario:** manico e ingredienti oscillano in ritardo rispetto al corpo, calcolato dal movimento stesso, con la base ferma. Gli ingredienti si alzano al massimo di 4 unità, quindi restano nella borsa.
- **Spalle e anche** seguono la deformazione del corpo.

## Animazioni

Tempi misurati nel codice:

| Stato | Comportamento | Durata |
| --- | --- | --- |
| `idle` | Respiro, piccola oscillazione, sguardo che vaga ogni 4–7 s, battito ogni 2,4–5 s | ciclo |
| battito | Palpebre | 0,2 s |
| `greeting` / `greetingLeft` | Anticipazione, il braccio sale, la mano saluta tre volte ruotando il polso, il braccio torna giù | 1,8 s |
| `pointingRight` / `pointingLeft` | Lo sguardo anticipa, il braccio si distende con l'indice, l'altro braccio resta; tenuta finché serve | 0,7 s + tenuta |
| `happy` | Raccolta, saltello con le braccia su, atterraggio schiacciato, sorriso | 1,45 s |
| `thinking` | Sguardo di lato, la mano sale al mento, «?»; nella tenuta il pollice batte piano | 1,5 s + tenuta |
| `worried` | Occhi un po' più grandi, broncio, mani vicine al corpo, goccia | 0,9 s |
| `loading` | Mina sistema la carota con la destra e il pane con la sinistra; finisce appena finisce il calcolo | ciclo di 3 s |
| `success` | Saltello con trattini di gioia, poi torna a riposo | 1,55 s |
| `tapReaction` | Sorpresa, piccolo «boing», sorriso | 0,66 s |
| `chef` | Guarda in su, il cappello scende con un rimbalzo, il grembiule si srotola, cucchiaio; ogni tanto un occhiolino | 1,1 s + tenuta |

## Stati e regole (`director.ts`)

- **Un solo stato alla volta.** Il cambio parte dalla posa corrente. La fusione dura di più quando le mani devono fare più strada. Se si interrompe un gesto a metà, Mina prima si libera del gesto vecchio e poi parte: i due movimenti non si sommano.
- **Niente arti contesi:**
  - prima di un altro gesto, la mano al mento torna dietro con un'uscita sicura;
  - il tocco muove le braccia solo se lo stato le lascia libere, ed è ignorato durante un gesto.
- **Gesti una tantum:** saluto, successo e reazione al tocco tornano a riposo da soli. Il caricamento termina subito quando cambia stato.
- **Nessun timer.** Il tempo arriva da un solo ciclo `requestAnimationFrame`, che si ferma:
  - quando la schermata non è in primo piano;
  - quando l'app va in background;
  - con `paused`;
  - allo smontaggio.
- **«Riduci movimento»:** una posa ferma per stato, senza ciclo.
- **Frame rate:** 30 fotogrammi al secondo nelle tenute tranquille, 60 nei gesti. Le parti fisse sono create una volta sola; a ogni fotogramma cambiano solo trasformazioni, braccia, gambe e viso.
- **Determinismo:** la regia è pura, quindi lo stesso tempo dà lo stesso fotogramma. Per questo i test e le tavole di controllo vedono esattamente ciò che si vede nell'app.

## Integrazione nelle schermate

Fatta (29 novembre 2026), con la mappa pose → stati sotto. Le Mine secondarie (titoli, righe) fanno il gesto e poi si
fermano; solo la Mina principale di una schermata resta viva. Proposta iniziale, ancora valida come guida:

| Schermata | Stato |
| --- | --- |
| Home | `greeting` all'apertura, poi `idle`; `tapReaction` al tocco. Riquadro di impaginazione `LAYOUT`: mani alzate e cappello escono dal riquadro, va lasciato spazio sopra e ai lati |
| Questionario | `pointingRight` / `pointingLeft` verso l'azione, `happy` su scelte selezionate |
| Caricamento del piano | `loading` per la durata vera del calcolo |
| Piano pronto | `success` con il messaggio già previsto |
| Lista della spesa | `success` una sola volta a lista completata |
| Modalità Cucina | variante `chef`, `pointing` verso il passaggio, `success` a ricetta finita |
| Avvisi importanti | `worried` solo dove aggiunge valore; mai vicino ad allergeni, testi legali o pagamenti |

## Test

**Eseguiti (29 novembre 2026)**

- `npx vitest run src/test/minaV3.test.ts`: **18 test superati**. Coprono:
  - ogni fotogramma a 60 fps di tutte le 12 animazioni, più 4 nella variante Chef;
  - 132 interruzioni (ogni animazione interrotta a metà da ogni altra).
  
  L'elenco completo è in `docs/TESTING.md`.
- Suite completa del progetto: vedi il messaggio di consegna.
- **Demo web (Chromium, Playwright):**
  - `scripts/screenshots/record-minaV3.cjs`;
  - 0 errori di pagina;
  - 60 fotogrammi al secondo misurati nella pagina.

**Controllo visivo**

- `controllo/<stato>.png`: un fotogramma ogni 0,1 s di ogni animazione, dalla stessa regia dell'app. Li ho guardati tutti.
- Il controllo ha trovato e fatto correggere:
  - curve a «S» nel braccio a riposo;
  - una mano che passava dietro l'angolo della borsa;
  - partenze brusche nei gesti;
  - l'attacco del braccio che sporgeva sotto il bordo nella posa pensierosa;
  - un cambio di forma degli occhi non chiuso.

**Non eseguito**

- Nessuna prova su iPhone o simulatore iOS, né su Android: solo test automatici e demo web.

## Changelog

- **Nuovo modulo `src/ui/mascot/v3/`:**
  - `geometry.ts`: matrici, Bézier, percorsi;
  - `art.ts`: disegno e palette;
  - `face.ts`: occhi, bocca, sopracciglia;
  - `rig.ts`: parametri, braccia, gambe, corpo, scena;
  - `scene.ts`: albero di percorsi, SVG per esportazioni;
  - `motion.ts`: curve, fotogrammi chiave, fusione;
  - `poses.ts`: espressioni e pose;
  - `clips.ts`: animazioni;
  - `director.ts`: macchina a stati;
  - `MinaV3.tsx`: componente animato e posa ferma.
- **Pagina di prova `/mina`** (`app/mina.tsx`), non collegata.
- **Nuovi script:**
  - `scripts/mascot/export-v3.ts`: sorgente SVG a strati, PNG, tavole, controllo fotogrammi;
  - `scripts/mascot/v3-preview.ts` e `v3-frames.ts`: anteprime di sviluppo;
  - `scripts/screenshots/record-minaV3.cjs`: video e schermate dalla demo web.
- **Nuovi test:** `src/test/minaV3.test.ts`.
- **Sostituzione di Mina C (dopo l'approvazione):**
  - `Mina.tsx`, `MinaAnimated.tsx`, `MinaChefTransform.tsx` e il badge ora usano V3 con le stesse proprietà;
  - nuovo `poseMap.ts` (27 pose → stati);
  - `MinaV3` guadagna `idle`, `skipGesture`, `eyes`, `delay`, `glanceKey` e `onDone`;
  - l'intro usa il saluto più breve e finisce a riposo;
  - icone e splash rigenerati dalla stessa Mina;
  - **rimossi** `src/ui/mascot/minaC/`, il suo test, `export-minaC.ts` e `record-minaC.cjs`.
- **Non modificati:** schermate, navigazione, database, ricette, abbonamenti. Cambia solo l'altezza di Mina nelle pagine
  (rapporto 1,17 al posto di 1,28).

## Limiti

- Non è provata su iPhone né su Android (ora anche l'app intera usa V3: stessa verifica da fare sul telefono). Sul nativo, a ogni fotogramma cambiano una decina di percorsi SVG: il costo va misurato su un telefono vero prima dell'integrazione.
- Le braccia sono «a tubo». Lo spessore è costante come richiesto, quindi non c'è la forma a goccia che il braccio a riposo ha in qualche disegno della reference.
- La vista è solo frontale: la leggera vista di tre quarti di alcune pose della reference (pensierosa) non c'è.
- La lattuga sporge a destra come nella posa neutra della reference, quindi nel saluto e nell'indicazione a destra sta dietro la mano.
- Mina Chef tiene il cucchiaio solo nel suo stato. Negli altri gesti con il cappello le mani sono libere.
