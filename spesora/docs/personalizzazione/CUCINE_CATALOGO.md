# Cucine e catalogo: cosa serve prima dell'espansione internazionale

Conteggi misurati sul catalogo attuale (29 novembre 2026) con `cuisineCoverage` (`src/core/domain/planner.ts`).
Contano solo le ricette per pranzi e cene, le uniche a cui si applicano le cucine. Nessuna ricetta è stata aggiunta o
inventata per questa versione.

## Come si comporta l'app oggi

| Situazione | Comportamento |
| --- | --- |
| Nessuna cucina scelta | Predefinito esplicito: **tutte le cucine** del catalogo (`cuisinesFor`). Nel questionario si legge «Tutte le cucine: N ricette adatte a te per pranzi e cene». Non è mai un filtro che toglie tutte le ricette. |
| Cucina senza ricette adatte al profilo | Non compare tra le scelte. Resta visibile solo se era già scelta, per poterla togliere. |
| Scelta che copre meno di una settimana (14 pranzi e cene) | Avviso breve sotto le scelte: quante ricette restano, che alcune si ripeteranno, che si possono aggiungere cucine. |
| Scelta senza nessuna ricetta adatta | Il questionario non va avanti e chiede di aggiungere una cucina o scegliere «Tutte». |
| Pasti che restano senza ricetta nel piano | Restano vuoti, con la spiegazione. La nota gialla di Settimana e Home si tocca e apre la preferenza da cambiare: cucine, esperienza in cucina o tempo. |
| Cucine non scelte | Non vengono mai aggiunte da sole, nemmeno quando i pasti restano vuoti. |

## Ricette per cucina (pranzi e cene)

«Profilo base» vuol dire onnivoro, fornelli, forno e microonde, livello intermedio. Le altre colonne cambiano un solo
vincolo rispetto al profilo base.

| Cucina | Nel catalogo | Profilo base | Vegetariano | Vegano | Senza glutine | Solo fornelli | Principiante |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Italiana | 297 | 262 | 149 | 85 | 116 | 214 | 258 |
| Asiatica | 16 | 15 | 10 | 8 | 3 | 15 | 15 |
| Internazionale (bowl, insalate e altri piatti) | 16 | 15 | 14 | 12 | 9 | 10 | 15 |
| Mediorientale | 9 | 6 | 5 | 5 | 2 | 6 | 6 |
| Francese | 5 | 5 | 3 | 1 | 2 | 2 | 5 |
| Messicana | 5 | 5 | 3 | 2 | 2 | 5 | 5 |
| Spagnola | 2 | 1 | 0 | 0 | 1 | 1 | 1 |
| Tedesca | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

Una settimana ha fino a 14 pranzi e cene. Sotto questa soglia, una cucina scelta da sola porta a ripetizioni o a pasti
vuoti.

## Cucine da espandere

Le priorità seguono quante ricette mancano per coprire una settimana con i profili più comuni.

1. **Tedesca:** nessuna ricetta, quindi oggi non compare. È la prima da creare per gli utenti in tedesco.
2. **Spagnola:** 2 ricette, nessuna vegetariana o vegana. Oggi compare solo per alcuni profili, con 1 ricetta.
3. **Francese e messicana:** 5 ricette ciascuna, 1–3 per le diete vegetariana e vegana, 2 senza glutine.
4. **Mediorientale:** 9 ricette, 6 adatte al profilo base, 2 senza glutine.
5. **Asiatica:** 16 ricette, ma solo 3 senza glutine.
6. **Internazionale:** va divisa per origine quando il catalogo cresce. Oggi raccoglie piatti senza una cucina
   precisa.

Obiettivo minimo per ogni cucina: **14 pranzi e cene adatti** per profilo base, vegetariano, senza glutine e solo
fornelli. Con meno, l'app funziona ma lo dichiara.

## Regole per le ricette nuove

- Ogni ricetta nuova deve essere verificata: ingredienti, quantità, tempi, allergeni, strumenti e procedimento. Niente
  ricette generate e pubblicate senza revisione.
- La cucina di una ricetta è un dato editoriale (`src/data/recipeOrigins.ts`). Va assegnata da chi cura il catalogo,
  non dedotta dal nome.
- Gli ingredienti nuovi entrano nel catalogo con allergeni, diete e deperibilità (`docs/CATALOG_GUIDE.md`).
- Le cucine compaiono da sole appena hanno ricette: nessuna modifica al codice serve per mostrarle.
