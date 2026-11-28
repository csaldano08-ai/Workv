# Mina — concept della mascotte (proposta, non nell'app)

Tre direzioni di stile costruite sulle reference «Mina — Rig 2D» e «Mina — mascotte raffinata». La mascotte dell'app non
è cambiata: queste immagini servono a scegliere la direzione.

| File | Contenuto |
| --- | --- |
| `01_confronto_concept.jpg` | I tre concept affiancati: riposo, saluto e prova in piccolo (96, 64, 44 pt) |
| `02_concept_A_rig.jpg` | **A · Morbida 3D**: rig, pose principali, sequenza del saluto |
| `03_concept_B_rig.jpg` | **B · Cartoon con contorno**: rig, pose principali, sequenza del saluto |
| `04_concept_C_rig.jpg` | **C · Tonda e compatta**: rig, pose principali, sequenza del saluto |
| `05_concept_nella_home.jpg` | La mascotte attuale e i tre concept nel banner vero della Home (390 pt) |
| `06_saluto_concept.mp4` | Il saluto animato dal rig: scheletro visibile e i tre concept (6 s) |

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
