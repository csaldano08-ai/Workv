# Mappa del questionario: prima e dopo

Analisi del questionario prima delle modifiche (29 novembre 2026). Per ogni domanda: se l'algoritmo la usa davvero e
cosa succede nella nuova versione.

## Domande esistenti (17 passi)

| # | Passo | Cosa chiede | Usata dall'algoritmo? | Decisione |
| --- | --- | --- | --- | --- |
| 1 | `lingua` | Lingua dell'app | No (solo interfaccia) | **Conservata** |
| 2 | `persone` | Persone a tavola | Sì: porzioni, quantità, costi | **Conservata**, con l'appetito dentro (vedi 7) |
| 3 | `pasti` | Colazione, pranzo, cena, spuntino | Sì: quali pasti pianificare | **Conservata** |
| 4 | `dieta` | Onnivora, vegetariana, vegana, pescetariana | Sì: vincolo obbligatorio | **Conservata** |
| 5 | `esclusioni` | Allergeni (14 categorie UE) e ingredienti da escludere | Sì: vincolo obbligatorio; con allergeni esclude anche le ricette con dati non verificati | **Conservata**, titolo «Allergie e intolleranze» |
| 6 | `non-graditi` | Ingredienti non graditi | Sì: vincolo obbligatorio | **Conservata**, titolo «Ingredienti da evitare» (gusti, distinti dalle allergie) |
| 7 | `porzioni` | Appetito, stile di vita, obiettivo dei pasti, genere | Appetito e stile di vita: sì (quantità suggerite). Obiettivo: sì (punteggio). Genere: **no** (solo informativo) | **Divisa**: l'appetito va nel passo `persone`; l'obiettivo diventa la nuova domanda sulle priorità; stile di vita e genere restano solo nel Profilo |
| 8 | `quantita` | Grammi di pasta e riso, porzione di proteine | Sì: quantità | **Spostata nel Profilo** (i valori partono dall'appetito; nessun dato perso) |
| 9 | `gusti` | Cibi preferiti e «stile della settimana» | Sì: punteggio | **Unita** alla domanda sulle priorità (lo stile della settimana); i cibi preferiti restano nel Profilo |
| 10 | `tempo` | Minuti feriali, weekend e per giorno | Sì: vincolo pratico | **Modificata**: 4 risposte semplici (10–15, 15–30, 30–45 min, nessun limite); il dettaglio per giorno resta disponibile |
| 11 | `orari` | Orari dei pasti | Solo promemoria e orari mostrati | **Spostata nel Profilo** (orari predefiniti) |
| 12 | `frequenza` | Quante spese a settimana (1–7) | Solo per suggerire i giorni | **Unita** al passo 13 |
| 13 | `giorni-spesa` | Giorni della spesa | Sì: liste per giorno, ingredienti deperibili | **Unita** al 12 in «Ogni quanto fai la spesa?» |
| 14 | `budget` | Modo, importo, periodo, ambito, tipo di negozio | Modo e importo: sì (punteggio e confronto). Tipo di negozio: **no** | **Semplificata**: importo settimanale facoltativo, per quante persone e quanti pasti; periodo, ambito e negozio restano nel Profilo |
| 15 | `strumenti` | Fornelli, forno, microonde… | Sì: vincolo obbligatorio | **Unita** alla nuova domanda sull'esperienza («In cucina») |
| 16 | `dispensa` | Cosa hai già in casa | Sì: dispensa e ingredienti condivisi | **Conservata** (facoltativa) |
| 17 | `notifiche` | Promemoria pasti e spesa | Sì: promemoria | **Conservata**; il permesso del sistema si chiede solo se attivi un promemoria |

## Informazioni mancanti (nuove)

| Domanda | Uso nell'algoritmo |
| --- | --- |
| **Quali cucine ti piacciono?** (scelta multipla) | Pranzi e cene solo dalle cucine scelte; nessuna scelta = tutte. Sono elencate solo le cucine con ricette nel catalogo |
| **Cosa conta di più per te?** (principale + secondaria) | Risparmio, velocità, varietà, proteine, carboidrati, equilibrio: spostano il punteggio, non escludono ricette |
| **Quanto te la cavi in cucina?** | Principiante: niente ricette difficili e precedenza alle facili; intermedio: le difficili scendono; esperto: nessun limite |

## Nuovo percorso (14 passi, 5 facoltativi)

1. Lingua
2. Persone e appetito
3. Pasti (colazione, pranzo, cena, spuntino)
4. Dieta
5. Allergie e intolleranze (facoltativo)
6. Ingredienti da evitare (facoltativo)
7. Cucine preferite (nuovo)
8. Cosa conta di più (nuovo, facoltativo; sostituisce lo «stile della settimana» e l'obiettivo delle porzioni)
9. Tempo per cucinare
10. In cucina: esperienza (nuovo) e strumenti
11. Spesa: frequenza e giorni
12. Budget settimanale (facoltativo)
13. Cosa hai già in casa (facoltativo)
14. Promemoria

Ogni passo ha un identificativo stabile (`lingua`, `persone`, … `notifiche`). L'ordine è in `ONBOARDING_FLOW`
(`src/features/onboarding/progress.ts`) e i progressi si salvano per identificativo. Chi aveva interrotto il
questionario della V1 riprende dalla prima domanda senza risposta, con tutte le risposte già date: vedi
[`chiusura/README.md`](chiusura/README.md).

Dopo la lingua restano 13 schermate, 5 delle quali si saltano con un tocco; quelle obbligatorie sono 8. Nel Profilo
restano modificabili anche i passi tolti dal percorso: porzioni nel dettaglio, quantità, cibi preferiti, orari dei
pasti, dettagli del budget (modo, periodo, ambito, negozio).

## Catalogo e cucine (pranzi e cene)

| Cucina | Ricette | Nel questionario |
| --- | --- | --- |
| Italiana | ~300 | Sì |
| Asiatica | 15 | Sì |
| Mediorientale | 9 | Sì |
| Francese | 5 | Sì |
| Messicana | 5 | Sì |
| Spagnola | 2 | Sì, con il numero di ricette indicato |
| Internazionale (bowl, insalate e altri piatti) | ~17 | Sì |
| Tedesca | 0 | **No**: nessuna ricetta tedesca nel catalogo. Il tipo è predisposto e compare da solo quando arrivano ricette |

La classificazione delle ricette «internazionali» per origine è editoriale (`src/data/recipeOrigins.ts`) e va
rivista insieme al catalogo.
