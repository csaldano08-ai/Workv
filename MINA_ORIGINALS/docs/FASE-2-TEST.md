# Mina Originals — Fase 2: test di animazione di Luca

Concept scelto: **B (cartoon 2.5D)**. Stato: **test consegnato, in attesa di giudizio**. La Fase 3 (montaggio della
routine) e l'episodio non sono stati iniziati.

- Video: `test-animazione/video/luca-test-fase2.mp4` — 1920×1080, 30 FPS, 14,6 s (438 fotogrammi), senza audio.
- Panoramica dei fotogrammi (uno ogni 0,4 s): `docs/img/fase2-fotogrammi.jpg`.
- Misure dei contatti: `test-animazione/controllo-contatti.json`.

## Cosa si vede

| Inquadratura | Tempo | Azione |
|---|---|---|
| 1 · ingresso | 0,0 – 4,8 s | la porta si apre, Luca entra camminando, si ferma, sospira, si sfila lo zaino e lo appoggia a terra |
| 2 · frigo | 4,8 – 10,0 s | prende la maniglia, apre, si sporge a guardare (in basso, in alto), esita con la mano al mento, sospira, richiude |
| 3 · divano | 10,0 – 14,6 s | si lascia cadere sul divano, chiude gli occhi un momento, prende il telefono dalla tasca della felpa e lo guarda |

Nessun parlato e nessun suono. I passaggi tra le inquadrature sono stacchi netti.

## Come è fatto

- **Rig**: lo stesso scheletro delle tavole della Fase 1 (17 articolazioni), disegnato in Canvas 2D nello stile B.
- **Tempo**: `render(t)` disegna il fotogramma al tempo `t`. Lo stesso `t` dà la stessa immagine: verificato rendendo
  due volte lo stesso fotogramma (file identici).
- **Recitazione a tracce**: pose a chiavi con curve di accelerazione, sfasate tra busto, braccia e volto; respiro e
  battiti di ciglia sopra.
- **Camminata**: i passi sono generati dal percorso (appoggio di tallone, piede piatto, stacco di punta, volo); le gambe
  sono risolte con cinematica inversa perché il piede a terra resti fermo.
- **Mani sugli oggetti**: la mano è vincolata alla maniglia, allo sportello e allo zaino con cinematica inversa per i
  fotogrammi di contatto, con ingresso e uscita graduali.
- **Ambienti**: fondo dipinto una volta e leggermente sfocato, piano dell'azione nitido, primo piano più sfocato che
  scorre di più (parallasse); una fonte di luce motivata per scena (finestra e lampada, frigo, lampada da terra).
- **Camera**: avvicinamento lento in ogni inquadratura; nella prima segue Luca.

## Controllo dei contatti

Misurato su tutti i 438 fotogrammi con `tools/check.cjs` (valori massimi, in centimetri di scena; Luca è alto 178 cm).

| Contatto | Inquadratura | Scarto massimo |
|---|---|---|
| Piede in appoggio che scivola | 1 (camminata, 176 fotogrammi di appoggio) | 0,002 |
| Piede in appoggio che si stacca da terra | 1 | 0,055 |
| Piedi fermi mentre il corpo si sposta | 2 | 0,002 |
| Piedi fermi mentre si siede | 3 | 0,003 |
| Mano sulla maniglia del frigo | 2 (13 fotogrammi) | 0,010 |
| Mano sul bordo del frigo mentre guarda | 2 (39 fotogrammi) | 0,009 |
| Mano sullo sportello mentre chiude | 2 (11 fotogrammi) | 0,009 |
| Mano sulla maniglia dello zaino | 1 (23 fotogrammi) | 0,000 |
| Zaino sotto il pavimento | 1 | 0,000 |
| Telefono sul palmo | 3 (55 fotogrammi) | agganciato alla mano |

Da leggere con queste precisazioni:
- nella camminata, durante lo stacco di punta la gamba arriva a 0,39 cm dal punto voluto (gamba quasi tesa): è il
  valore peggiore di tutto il test e non riguarda un piede piatto a terra;
- la distanza tra bacino e cuscino è zero **per costruzione**: è il cuscino che si abbassa sotto Luca, non una misura
  indipendente;
- lo zaino tocca terra per costruzione (si ferma quando il fondo arriva al pavimento) e da lì la mano resta sulla
  maniglia finché non lo lascia;
- le misure sono fatte sul rig. Ho poi controllato a vista le strisce di fotogrammi consecutivi nei punti delicati
  (zaino che scende dalla spalla, presa della maniglia, chiusura del frigo, seduta, mano in tasca). **Non ho potuto
  guardare il video in movimento a velocità reale**: quel giudizio spetta a te.

## Limiti noti

- **Profondità**: è un 2.5D. I contatti sono esatti sullo schermo, ma gli incroci in profondità non sono controllati:
  lo sportello del frigo, aprendosi, passerebbe vicino al corpo di Luca.
- **Frigo di lato**: si vede la faccia interna dello sportello, non l'interno del frigo.
- **Porta e parete laterale**: disegnate in proiezione obliqua, non in prospettiva vera.
- **Seduta**: le gambe da seduto sono in scorcio; per questo Luca siede girato di tre quarti.
- **Zaino**: scende dalla spalla alla mano con un movimento semplificato (non ci sono dita né spallacci che si piegano).
- **Formato**: ho scelto l'orizzontale 1920×1080. Il verticale per i social è possibile, ma va deciso prima dell'episodio
  perché cambia le inquadrature.
- **Audio**: assente. Musica e rumori entrano dalla Fase 3.

## Tempi di resa

438 fotogrammi in circa 4 minuti con 4 processi in parallelo (circa 2 s per fotogramma per processo), su CPU, senza
scheda grafica. Un episodio di 55 s sono circa 1650 fotogrammi: intorno ai 15 minuti a resa.

## Rigenerare

Dalla cartella `MINA_ORIGINALS`:

```bash
npm install
```

```bash
python3 -m http.server 8140
```

```bash
sh test-animazione/tools/render.sh http://localhost:8140/test-animazione/index.html /tmp/fotogrammi test-animazione/video/luca-test-fase2.mp4 4
```

```bash
node test-animazione/tools/check.cjs http://localhost:8140/test-animazione/index.html test-animazione/controllo-contatti.json
```

Anteprima nel browser: `http://localhost:8140/test-animazione/index.html?play=1`.

## Prossimo passo (solo dopo l'approvazione)

Fase 3 — montaggio della routine del mattino sui tempi della musica, nello stesso stile.
