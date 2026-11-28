# Mina — concept della mascotte

Tre direzioni di stile costruite sulle reference «Mina — Rig 2D» e «Mina — mascotte raffinata». **Scelto il concept C,
che ora è la mascotte dell'app** (schermate, animazioni, icone): vedi [`../../MASCOT.md`](../../MASCOT.md).

| File | Contenuto |
| --- | --- |
| `mina_c_nell_app.jpg` e `app/` | Mina C nell'app reale (demo web): benvenuto, caricamento, abbonamento, Oggi, Spesa, Ricette, Modalità Cucina |
| `mina_animazioni_app.mp4` | Le animazioni nell'app reale (32 s): intro, saluto nel banner, saltello al tocco, Mina che diventa Mina Chef, Modalità Cucina, tutte le pose |
| `minaC_tavola.png` | Le 27 pose dell'app |
| `opaca_confronto.jpg` | Finitura: prima lucida, ora opaca (scelta dopo la prova nell'app) |
| `intro_mina.mp4` | L'intro al primo avvio con Mina C, senza sfarfallio |

| File | Contenuto |
| --- | --- |
| `01_confronto_concept.jpg` | I tre concept affiancati: riposo, saluto e prova in piccolo (96, 64, 44 pt) |
| `02_concept_A_rig.jpg` | **A · Morbida 3D**: rig, pose principali, sequenza del saluto |
| `03_concept_B_rig.jpg` | **B · Cartoon con contorno**: rig, pose principali, sequenza del saluto |
| `04_concept_C_rig.jpg` | **C · Tonda e compatta**: rig, pose principali, sequenza del saluto |
| `05_concept_nella_home.jpg` | La mascotte attuale e i tre concept nel banner vero della Home (390 pt) |
| `06_saluto_concept.mp4` | Il saluto animato dal rig: scheletro visibile e i tre concept (6 s) |

## Scelta: concept C (rifinito)

| File | Contenuto |
| --- | --- |
| `C1_scheda.jpg` | **Concept C rifinito**: fronte, vista 3/4, scheletro, colori, pose principali (neutra, saluto, indica, felice), pose extra (pensierosa, preoccupata, Mina Chef, sorpresa), sequenza del saluto, prove in piccolo e badge |
| `C2_nella_home.jpg` | Mina C nel banner vero della Home (saluto, felice, pensierosa) accanto alla mascotte attuale |
| `C3_animazioni.mp4` | Le animazioni semplici previste nell'app (9 s): entrata morbida, respiro, saluto, bounce al tocco, cambio posa con dissolvenza breve |
| `C4_mina_chef.jpg` | Mina Chef da vicino, con il cappello grande: mestolo, vista 3/4, felice, indica il passaggio, badge |

Ritocchi rispetto al primo concept C:
- gambe un po' più lunghe, così i piedi si leggono;
- inquadratura più larga, perché mani alzate, dito e trattini non vengono più tagliati;
- vista 3/4 con il fianco della borsa e il braccio lontano dietro il corpo. Il fianco è la stessa sagoma della borsa
  spostata verso il retro: bordi e angoli arrotondati continuano senza punte né pannelli staccati;
- pose nuove con sopracciglia e bocche dedicate;
- badge con il solo viso, per le dimensioni sotto i 44 pt;
- cappello da chef più grande (richiesta), a toque: fascia svasata e sbuffo largo. Sta nell'apertura della borsa al posto
  delle verdure, con il manico nascosto sotto.

Script: `node scripts/concept/mina-c.cjs <cartella> [url della demo web]`.

## Rig

Tutti e tre i concept usano lo stesso scheletro 2D:
- spalla → gomito → polso;
- anca → ginocchio → caviglia;
- un asse centrale.

Le pose indicano solo dove va la mano (e l'espressione). Gomito e ginocchio li calcola una cinematica inversa a due
segmenti, sempre verso l'esterno, quindi il braccio non si piega mai al contrario e non si spezza. Gli arti sono tubi
morbidi che passano esattamente per l'articolazione. Le mani hanno tre forme: muffola con pollice, aperta per il saluto
e con l'indice teso.

Pose disegnate: neutra, saluto con il braccio destro, saluto con il sinistro, felice, pensierosa (mano al mento) e
indica. Il saluto ha cinque fotogrammi chiave, da 0 a 0,8 s.

## Come rigenerarli

1. Avvia la demo web dell'app (serve solo per `05_concept_nella_home`).
2. Lancia:

   ```bash
   node scripts/concept/mina-concept.cjs <cartella> http://localhost:8131
   ```

## Limiti

- È disegno vettoriale fatto a mano nel codice. Con luci e volumi si avvicina alla reference, ma non è
  un'illustrazione 3D.
- Manca la vista laterale della reference «Rig 2D».
- Se scegli di usare i PNG della reference, questi concept restano solo come guida per pose e rig.
