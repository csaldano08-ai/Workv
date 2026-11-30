# Mina Originals · Episodio 1 — «Stasera è già deciso»

Stile: `mina-cinematic-slice-of-life`, concept B (2.5D). Formato 1920×1080, 30 FPS, **56,4 s** (1692 fotogrammi).

- Video: `episodio-01/video/mina-originals-ep01.mp4` (H.264 + AAC) e sottotitoli `mina-originals-ep01.srt`
- Panoramica dei fotogrammi: `docs/img/ep01-fotogrammi.jpg`
- Misure dei contatti: `episodio-01/controllo-contatti.json`
- Voce: `episodio-01/audio/verifica_voce.json` (scelta della presa) e `episodio-01/audio/voce_tempi.json` (dove cade ogni battuta)

## La storia

Luca, 21 anni, fuori sede. Una giornata piena: sveglia alle 7, lezioni, laboratorio, biblioteca, e alle 20:30 il
gruppo di studio. La sera, davanti al frigo, non sa cosa mangiare; sul divano perde tempo tra ricette e video. Alle
19:40 arriva la notifica vera di Mina: la cena era già pianificata. Luca cucina la ricetta del piano in 20 minuti,
mangia, alle 20:14 guarda l'ora ed esce in tempo. Chiusura con la mascotte V3, il logo e lo slogan dell'app.

La pubblicità sta dentro la storia: si vedono solo la notifica, la ricetta di stasera e la Modalità Cucina, cioè le
tre cose che servono a Luca in quel momento. Nessun giro delle funzioni.

## Struttura (100 BPM: un tempo = 0,6 s, una battuta = 2,4 s; ogni taglio cade su un tempo)

| # | Inquadratura | Tempo | Cosa succede |
|---|---|---|---|
| 1 | sveglia | 0,0 – 2,4 | macro: il telefono vibra, il dito tocca «Stop» |
| 2 | letto | 2,4 – 4,2 | si stira e sbadiglia |
| 3 | denti | 4,2 – 6,0 | allo specchio, spazzolino e schiuma |
| 4 | acqua | 6,0 – 7,2 | macro: il bicchiere si riempie |
| 5 | zaino | 7,2 – 8,4 | macro: libro, portatile, cerniera |
| 6 | uscita | 8,4 – 10,8 | esce; la porta si chiude (stessa inquadratura del rientro serale) |
| 7 | giornata | 10,8 – 13,2 | tempo compresso: cielo e sole che corrono, orologio, agenda che si riempie sui tempi |
| 8 | strada | 13,2 – 15,6 | torna a casa al tramonto, i lampioni si accendono uno dopo l'altro |
| 9 | ingresso | 15,6 – 19,8 | sera: rientra e appoggia lo zaino (dal test della Fase 2) |
| 10 | frigo | 19,8 – 24,6 | apre, guarda, esita, richiude (dal test) |
| 11 | divano | 24,6 – 27,6 | si lascia cadere, prende il telefono (dal test) |
| 12 | ricerca | 27,6 – 31,2 | schermo: ricette, video, altre ricette; l'ora salta 19:12 → 19:21 → 19:33 |
| 13 | volto | 31,2 – 33,0 | primo piano nella luce del telefono, l'orologio a muro segna 19:38 |
| 14 | notifica | 33,0 – 36,6 | un tempo di silenzio, poi la notifica vera di Mina; la camera si avvicina, l'indice la tocca |
| 15 | app | 36,6 – 39,6 | la ricetta di stasera nell'app; «Inizia a cucinare» → Modalità Cucina |
| 16–21 | cucina | 39,6 – 48,0 | montaggio che accelera: acqua che bolle, cimette, pasta nella pentola, Luca ai fornelli, padella, piatto |
| 22 | tavola | 48,0 – 50,4 | mangia, il telefono si accende: 20:14, sorride |
| 23 | esce | 50,4 – 52,2 | esce per il gruppo di studio: la porta si chiude sul colpo della musica |
| 24 | finale | 52,2 – 56,4 | mascotte V3 (saluto, poi contenta), logo e slogan veri dell'app |

Rime visive (match cut): il telefono della sveglia e quello della sera; la porta del mattino, della sera e della notte
sempre dalla stessa inquadratura, con tre luci diverse.

## Interfaccia vera di Mina

Tutto ciò che appare sul telefono di Luca come «Mina» viene dall'app vera, non è ridisegnato:

- schermate catturate dalla demo web dell'app (build nuovo, 390×844 a risoluzione doppia) con `tools/ui-capture.cjs`:
  questionario con le risposte predefinite e **1 persona**, data martedì 1 dicembre 2026 alle 19:46;
- il piano vero di quel giorno ha a cena **Pasta e broccoli, 20 minuti**: è la ricetta dell'episodio;
- martedì è giorno di spesa nel piano: lo script spunta pasta e broccoli nella lista della spesa vera e conferma
  l'acquisto, così la ricetta dice «in dispensa» (altrimenti diceva «da comprare», incoerente con la storia);
- testo della notifica calcolato con le stringhe italiane e con la scelta delle varianti dell'app per quel pasto
  (`m_2026-12-01_cena`): titolo «È quasi ora di preparare la cena», testo «È quasi ora di cucinare: oggi ti aspetta
  pasta e broccoli. Preparazione 20 minuti, per 1 persona. Tocca per vedere la ricetta.»; icona vera dell'app;
- la notifica apre la ricetta, come nell'app (`/ricetta/<id>?mealId=…`); il tocco su «Inizia a cucinare» apre la
  Modalità Cucina (schermata vera, con Mina Chef);
- mascotte V3: fotogrammi calcolati dalla regia vera dell'app (`spesora/src/ui/mascot/v3`), stati «saluto» e
  «contenta»; logo vero (`minaLogoSvg`); slogan vero («La tua settimana, già in tavola.»).

La pagina di ricerca delle ricette che Luca scorre prima della notifica è inventata (nessun servizio reale).

## Voce narrante

Un solo narratore esterno in italiano, nessun dialogo di Luca. **Parte a 2,65 s**, quando la sveglia ha smesso di
suonare e si vede Luca sul letto (nella prima versione partiva a 0,3 s sul telefono).

- Il timbro è quello del campione che hai mandato (voce sintetica «Brian», Speechma): l'ho clonato con Qwen3-TTS
  (Base 1.7B) a partire dal tuo campione di 8 s. È un clone, quindi **non è identico**: per un risultato identico si
  generano le otto battute su Speechma e si sostituiscono i file in `episodio-01/audio/voce/` (N1–N8), il resto si
  rifà da solo con `tools/audio.py`.
- Ogni battuta è generata da sola, in 4 prese. Si scartano le prese con difetti misurabili: testo diverso dal copione
  (Whisper), parole troppo lunghe per le loro lettere (vocali «bloccate»), tratti sostenuti e immobili, vuoti lunghi
  dentro la frase. Tra le buone si sceglie quella con il timbro più vicino al campione. Le pause interne più lunghe di
  0,3 s si accorciano a 0,2 s; tutte le battute hanno lo stesso livello.
- Risultato: per ognuna delle otto battute esiste una presa senza difetti rilevati; il testo del mix finale,
  ritrascritto con Whisper, coincide con il copione. **Non posso ascoltare**: naturalezza, pronuncia di «ventun» e di
  «Mina» e piccoli artefatti vanno giudicati da te. Le misure di ogni presa sono in `audio/verifica_voce.json`.

Testo (invariato):

1. Questo è Luca: ventun anni, studente fuori sede.
2. La sua giornata parte di corsa.
3. Lezioni, laboratorio, biblioteca. E alle otto e mezza, il gruppo di studio.
4. Poi, davanti al frigo, la domanda di sempre: cosa mangio stasera?
5. Una ricetta, un video, un'altra ricetta… e intanto, il tempo passa.
6. Ma stasera, la cena era già decisa.
7. E alle otto e mezza, Luca è puntuale.
8. Mina. La tua settimana, già in tavola.

## Musica ed effetti

Tutto sintetizzato da `tools/audio.py` sulla stessa linea temporale delle immagini (`src/timeline.js`):

- **mattina**: groove leggero (piano elettrico, basso, chitarra pizzicata, batteria spazzolata);
- **giornata**: arpeggi in sedicesimi che accelerano con il tempo compresso;
- **sera**: solo pad e piano, accordi sospesi; **ricerca**: tensione, charleston come un orologio;
- **un tempo di silenzio vero** prima della notifica; poi il tema di Mina (glockenspiel, cinque note) e l'accordo che
  si apre;
- **cucina**: groove pieno, cassa in quattro, battiti di mani, shaker; **porta**: crescendo e colpo; **chiusura**: tema
  di Mina e accordo finale;
- effetti motivati dalle azioni: vibrazione, tocco, spazzolino, acqua, cerniera, passi (dagli appoggi veri dei piedi),
  porta, zaino a terra, frigo, divano, scorrimento, notifica, bolle, coltello, tuffo, sfrigolio, padella, piatto;
- la musica (−13 dB) e gli effetti (−9 dB) si abbassano sotto la voce; mix finale −14,1 LUFS, picco −1,0 dBTP.

## Controlli fatti

**Contatti**, misurati su tutti i 1692 fotogrammi durante la resa (`tools/check.cjs`, valori massimi in cm di scena):

| Contatto | Scarto massimo |
|---|---|
| Piedi in appoggio che scivolano (tutte le camminate, seduto sul letto, alla scrivania, sul divano) | 0,003 |
| Piedi in appoggio che si staccano da terra | 0,043 |
| Cinematica inversa dei piedi (il caso peggiore è lo stacco di punta a gamba quasi tesa) | 0,65 |
| Mani: spazzolino, penna sul quaderno, cucchiaio e manico della padella, forchetta | 0,01 |
| Mano sulla maniglia, sul bordo e sullo sportello del frigo | 0,01 |
| Mano sulla maniglia dello zaino; zaino sotto il pavimento | 0 |
| Bacino sul cuscino del divano | 0 (per costruzione: il cuscino si abbassa sotto Luca) |

Durante il controllo è emerso un difetto reale: alla scrivania una mano restava fino a 5,2 cm lontana dal tavolo (il
braccio non arrivava). Corretti i punti di appoggio e la postura, la scena è stata rifatta: ora 0,01 cm.

**Fotogrammi consecutivi** controllati a vista nei punti delicati (dito sulla sveglia, porta che si chiude,
avvicinamento alla notifica e tocco, mani sulla padella, salto della pasta). **Non ho potuto guardare il video in
movimento né ascoltarlo**: ritmo, recitazione e suono vanno giudicati da te.

**Voce**: vedi la sezione «Voce narrante». Durata delle battute: 3,1 · 2,0 · 5,2 · 4,1 · 4,7 · 2,5 · 2,7 · 2,8 s.

**Mix**: trascritto di nuovo con Whisper per verificare che la voce si capisca sopra musica ed effetti. Al primo
tentativo due parole erano coperte («fuori sede» dal soffio dello sbadiglio, «di corsa» dall'attacco dell'acqua):
abbassati musica ed effetti sotto la voce, resa la voce più presente e fatto entrare l'acqua più piano. Ora tutta la
narrazione è riconosciuta esatta. Volume integrato −14,1 LUFS, picco −1,0 dBTP.

## Limiti noti

- **Profondità**: è un 2.5D; i contatti sono esatti sullo schermo, gli incroci in profondità non sono calcolati.
- **Mani in primo piano**: stilizzate (palmo e pollice, un dito per toccare), senza dita articolate.
- **Voce**: è sintetica. Se vuoi una voce vera o la tua voce clonata, serve il file e la tua
  autorizzazione esplicita; il resto dell'episodio non cambia (si rifà solo il mix).
- **Musica ed effetti**: sintetizzati; vanno bene per un prototipo, una produzione finale può sostituirli con brani ed
  effetti registrati usando la stessa linea temporale.
- **Lettura della notifica**: la camera si avvicina per circa 1,7 s; su schermi piccoli il testo resta piccolo.
- **Durata**: 56,4 s, un po' oltre i 55 s, per non tagliare l'ultima battuta nella dissolvenza finale.

## Tecniche dello stile usate

- **Recitazione** (dal Sci-Fi Sitcom Toon): pose tenute con piccoli cambi, sguardo che scorre, battito, sbadiglio,
  esitazione con la mano al mento, sorriso finale.
- **Cinema** (dal 80s Cel Anime): ambienti a livelli con parallasse e sfocatura, una luce motivata per scena (alba,
  sole che attraversa la finestra, lampioni, luce fredda del telefono), primi piani tenuti, stessa stanza in tre ore.
- **Montaggio** (dal City Symphony): musica come copione, tagli sui tempi, compressione del tempo (giornata in 2,4 s,
  ora che salta sul telefono), densità dei tagli che cresce in cucina, silenzio prima del momento chiave.
- Esclusi, come richiesto: aspetto VHS/CRT e animazione a scatti (tutto a 30 FPS pieni).

## Rigenerare

Dalla cartella `MINA_ORIGINALS`:

```bash
npm install
```

```bash
python3 -m http.server 8140
```

```bash
sh episodio-01/tools/render.sh http://localhost:8140/episodio-01/index.html /tmp/ep01 /tmp/ep01-audio/mix.wav episodio-01/video/mina-originals-ep01.mp4 4
```

Prima della resa, l'audio (musica, effetti, voce e mix) si rigenera con l'ambiente Python della voce:

```bash
python episodio-01/tools/audio.py episodio-01/build/timeline.json episodio-01/audio/voce /tmp/ep01-audio
```

Anteprima nel browser: `http://localhost:8140/episodio-01/index.html?play=1` (senza audio).

I fotogrammi della mascotte e il logo (`episodio-01/build/mina_frames.json`) si rigenerano dalla cartella `spesora`
con `npx tsx ../MINA_ORIGINALS/episodio-01/tools/mina-frames.ts ../MINA_ORIGINALS/episodio-01/build/mina_frames.json`.
