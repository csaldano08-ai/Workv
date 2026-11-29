# Integrare prezzi indicativi per paese, quantità e confezioni

Documento tecnico per chi aggiungerà prezzi di riferimento all'app. Oggi l'app **non contiene prezzi di
riferimento** (`REFERENCE_PRICES` è vuoto) e mostra importi solo per i prodotti di cui l'utente ha inserito il prezzo.
Il quadro generale e le fonti candidate sono in [`docs/PRICES.md`](../PRICES.md).

## 1. Cosa vede l'utente oggi

| Dati disponibili | Spesa | Ricetta | «Rendi la settimana più economica» | Budget |
| --- | --- | --- | --- | --- |
| Nessun prezzo | «Costo non stimato: nessun prezzo noto per questi prodotti» | Costo non stimato | Solo quanti prodotti diversi comprare, nessun euro | Nessun verdetto (`withinBudget = null`) |
| Prezzi solo per alcuni prodotti | «Prezzo noto per N prodotti su M: almeno X» | Costo parziale, dichiarato | Solo prodotti da comprare | Nessun verdetto |
| Prezzi per tutti i prodotti della spesa | «Spesa prevista: circa X», totale della settimana, «restano circa X del budget» o «oltre il budget di circa X» | Costo per porzione | Stima prima e dopo, in euro | Verdetto indicativo |

Regole già nel codice, da mantenere:

- Un importo compare solo se è la somma di prezzi noti. Un totale parziale si dichiara come «almeno».
- Il confronto con il budget compare solo con la stima completa (`completeness === 'completa'`).
- Nessun testo dice che Mina garantisce il budget. Il questionario dice «È un riferimento, non una garanzia».
- Gli importi rapidi del questionario (30, 50, 70, 100) sono scorciatoie scelte dall'utente, non stime.
- Mina non riduce mai pasti o porzioni per stare nel budget.

## 2. Modello dei dati

Ogni prezzo è un `PriceEntry` (`src/core/domain/prices.ts`).

| Campo | Significato | Note per l'integrazione |
| --- | --- | --- |
| `ingredientId` | Ingrediente canonico del catalogo | Un prodotto della fonte va ricondotto a un ingrediente. Se la corrispondenza è dubbia, il prezzo non si importa. |
| `priceCents` | Prezzo pagato, in centesimi interi | Mai decimali, 1–100 000. |
| `quantity` + `unit` | Quantità a cui si riferisce il prezzo, nell'unità canonica dell'ingrediente (`g`, `ml`, `pz`) | Prima di importare, convertire kg→g e l→ml. Controllare che l'unità sia quella dell'ingrediente. |
| `currency` | Oggi solo `EUR` | Vedi § 4. |
| `source`, `sourceName` | `riferimento` o `utente`, nome della fonte | Il nome della fonte va mostrato quando si mostra il prezzo. |
| `observedAt` | Data della rilevazione | Dopo 180 giorni (`PRICE_MAX_AGE_DAYS`) il prezzo è «obsoleto»: si usa ancora, ma lo si segnala. |
| `country` | Paese del prezzo (ISO 3166-1 alfa-2) | Obbligatorio per i prezzi di riferimento. |
| `area` | Zona (regione, città), facoltativa | Non ancora usata nella scelta: vedi § 6. |
| `storeType` | Discount, supermercato, mercato… | Non ancora usato nella scelta: vedi § 6. |
| `reliability` | `alta`, `media`, `bassa` | Va derivata dalla fonte (numero di rilevazioni, età), non assegnata a mano. |

## 3. Scelta del prezzo (`IngredientPriceEngine`)

1. Si scartano i dati non validi (`validatePriceEntry`).
2. Si scartano i prezzi di **riferimento** di un altro paese. Il paese dell'utente viene dal formato regionale del
   telefono (`userCountry()` in `SpesoraService.ts`). Un prezzo di riferimento senza paese vale ovunque: per questo
   ogni prezzo importato deve avere il paese.
3. I prezzi inseriti dall'utente valgono sempre e hanno la precedenza.
4. A parità di fonte vince il più recente.

Nessun prezzo di un paese viene usato per un altro, nemmeno convertito: un prezzo mancante resta «sconosciuto».

## 4. Valuta

Oggi tutto è in euro: `currency: 'EUR'`, `formatCents`, la conferma della spesa, il simbolo «€» sugli importi
rapidi del questionario (`stepsV2.tsx`, `steps.tsx`) e i testi «in euro». Prima di aprire paesi con un'altra valuta
servono:

- `currency` per paese nel `PriceEntry` e in `validatePriceEntry`, al posto del solo `EUR`;
- la valuta dell'utente nel profilo (non dedotta dalla lingua) e `formatCents(cents, currency)`;
- importi rapidi e testi del budget che seguono la valuta;
- nessuna conversione automatica tra valute per riempire i prezzi mancanti.

## 5. Quantità e confezioni

Due costi diversi, già separati nel codice (`src/core/domain/cost.ts`):

- **Costo consumato:** quantità usata × prezzo unitario (`costForQty`). Serve per il costo della ricetta e per porzione.
- **Costo alla cassa:** confezioni intere da comprare (`cartCost`). Serve per la spesa e per il budget.

Le confezioni vengono da `Ingredient.commonPackSizes` (formati generici, uguali per tutti i paesi) e dalla
quantità del prezzo noto, che è sempre il primo formato candidato. `suggestPacks` sceglie la confezione singola più
piccola che basta, altrimenti multipli della più grande. Gli ingredienti «q.b.» (sale, olio, spezie) non hanno
quantità e non entrano nei costi.

Per l'integrazione:

- i formati cambiano da paese a paese: servono formati per paese (per esempio `packSizesByCountry`), con i formati
  generici come ripiego;
- un prezzo della fonte riferito a una confezione va importato con la quantità di quella confezione, così `cartCost`
  usa il prezzo della confezione e non una proporzione;
- prezzi «al kg» senza formato vanno importati con quantità 1000 g e restano proporzionali.

## 6. Pipeline per i prezzi di riferimento

Nessun server: i prezzi arrivano con l'app.

1. **Fonte** con licenza compatibile con l'uso commerciale (vedi `docs/PRICES.md`). Niente scraping dei siti dei
   supermercati.
2. **Corrispondenza** prodotto → `ingredientId`, rivista da una persona. Si scarta ciò che è ambiguo.
3. **Normalizzazione:** centesimi interi, unità canonica, paese, data, fonte, affidabilità.
4. **Validazione automatica:** `validatePriceEntry`, prezzi fuori scala rispetto alla mediana dello stesso ingrediente
   e paese, date future, paese mancante.
5. **File di dati per paese**, per esempio `src/data/prices/IT.json`, con versione e data di estrazione, letto al
   posto di `REFERENCE_PRICES`.
6. **Revisione e rilascio** con l'app. I dati non cambiano tra un rilascio e l'altro.

Area e tipo di negozio si useranno solo quando la fonte li fornisce in modo affidabile: prima il prezzo dell'area
dell'utente, poi quello nazionale; il tipo di negozio solo per ordinare, mai per scartare.

## 7. Test da aggiungere con i dati

- Ogni prezzo importato ha paese, data, fonte e unità uguale a quella dell'ingrediente.
- Un prezzo di un altro paese non viene mai usato (già coperto in `src/test/budget.test.ts`).
- Con un solo prezzo mancante la spesa è «parziale» e il budget non dà verdetti (già coperto in
  `src/test/personalizationClosure.test.ts`).
- Costo alla cassa con confezioni per paese: arrotondamento per eccesso, nessuna confezione da zero.
- Prezzi obsoleti segnalati nell'interfaccia.
- Valuta: nessun importo in euro mostrato a un utente con un'altra valuta.

## 8. Fuori da questa versione

Prezzi di riferimento, formati per paese, valute diverse dall'euro e uso di area e tipo di negozio. L'architettura li
prevede, ma nessuno è attivo.
