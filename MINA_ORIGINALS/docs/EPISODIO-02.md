# Mina Originals · Episodio 2 — «Quando fai la spesa senza una lista»

Stile `mina-cinematic-slice-of-life` (concept B, 2.5D), stesso Luca, stesso rig, stesso motore dell'EP01.
Formato **1080×1920 (9:16)**, **30 FPS reali** (ogni fotogramma calcolato con `render(t)`, nessun fotogramma duplicato),
**55,2 s** (1656 fotogrammi).

- Video: `episodio-02/video/mina-originals-ep02.mp4` (H.264 + AAC, sottotitoli bruciati) e `mina-originals-ep02.srt`
- Stem: `episodio-02/audio/voce.flac`, `musica.flac`, `effetti.flac`, `mix.flac` (+ `mix_ep02.mp3`); narratore isolato
  posato sulla linea temporale: `audio/narratore_ep02.wav`
- Storyboard (un fotogramma reso per inquadratura): `docs/img/ep02-storyboard.jpg`
- Misure dei contatti: `episodio-02/controllo-contatti.json`
- Sorgenti: `episodio-02/src/` (scene), `episodio-02/tools/` (resa, audio, controlli, cattura dell'app),
  `episodio-02/narrazione/` (copione e strumenti della voce)

## Continuità con l'EP01 (cosa è stato riusato, senza modifiche)

- **Luca**: `luca-concepts/src/model.js` (scheletro, proporzioni, palette, espressioni) e `draw2d.js` (disegno 2.5D),
  importati così come sono. Nessuna modifica a proporzioni, capelli, volto, occhi, corporatura.
- **Animazione**: `test-animazione/src/anim.js` (tracce, cinematica inversa piedi/mani, sguardo e battito),
  `episodio-01/src/kit.js` (camminata con passi veri, mani in primo piano, telefono). L'apertura del frigo è la stessa
  animazione approvata del test (`S2`).
- **Ambienti**: cucina dell'EP01 (stesse forme e colori di `sets.js`) ridipinta più alta per il 9:16; frigo
  (`drawFridge`, `fridgeLight`) identico.
- **Resa**: stesso metodo (pagina con `render(t)`, Chromium senza interfaccia, PNG → H.264), stessa velatura finale.
- **Voce**: configurazione approvata (vedi sotto). **Audio**: stessi strumenti sintetizzati e stesso mix dell'EP01.
- **Mina**: mascotte V3 e logo veri (`episodio-01/build/mina_frames.json`); schermate vere dell'app.
- **Nuovo e riutilizzabile**: `src/super.js` (supermercato: prodotti di fantasia senza marchi, cartellini, scaffali a
  livelli, testata delle offerte, banco della verdura, carrello con ruote che girano per distanza/raggio, porte
  automatiche, cassa con nastro/scanner/display/stampante, borse), `src/common.js` (Luca che spinge il carrello con le
  mani sulla maniglia, primi piani di reazione, vista dall'alto del cestello), `src/kit2.js` (camera e livelli 9:16).
- **Guide Lemo-Opuscar** (DIRECTOR, TECHNIQUE, stili scifi-toon / cel-anime-80s / city-symphony già scelti per la
  serie): musica come griglia (100 BPM, tagli sui tempi), silenzio vero prima della svolta, match cut e tendina fatta
  da un oggetto (la borsa), anticipazione → azione → assestamento, oggetti agganciati al palmo, controllo a strisce.

## Copione sincronizzato (voce del narratore, tempi reali nel film)

Un solo narratore. Luca non parla; nessun altro personaggio parla. Le note di recitazione non vanno al motore.

| Tempo | Frase | Testo | Recitazione |
|---|---|---|---|
| 00:00,30 – 00:04,20 | S1.0 | Ti è mai capitato di entrare al supermercato per comprare due cose… | domanda spontanea a un amico; «due cose» tranquillo, breve pausa, «mezzo supermercato» ironico |
| 00:04,50 – 00:06,36 | S1.1 | e uscire con mezzo supermercato? | domanda spontanea a un amico; «due cose» tranquillo, breve pausa, «mezzo supermercato» ironico |
| 00:08,60 – 00:10,42 | S2.0 | Eh, ma questi sono in offerta! | entusiasmo leggermente ironico; «Anche questi?» domanda sorpresa; esitazione prima di «Ah, beh»; finale comico |
| 00:12,80 – 00:13,42 | S2.1 | Anche questi? | entusiasmo leggermente ironico; «Anche questi?» domanda sorpresa; esitazione prima di «Ah, beh»; finale comico |
| 00:14,00 – 00:14,48 | S2.2 | Ah, beh… | entusiasmo leggermente ironico; «Anche questi?» domanda sorpresa; esitazione prima di «Ah, beh»; finale comico |
| 00:14,90 – 00:16,12 | S2.3 | allora prendiamo pure quelli! | entusiasmo leggermente ironico; «Anche questi?» domanda sorpresa; esitazione prima di «Ah, beh»; finale comico |
| 00:17,00 – 00:18,32 | S3.0 | Tutto molto conveniente… | sicuro, rallenta su «finché non arrivi alla cassa»; «Ah!» sorpresa vera; pausa comica; ironia contenuta |
| 00:18,70 – 00:20,14 | S3.1 | finché non arrivi alla cassa. | sicuro, rallenta su «finché non arrivi alla cassa»; «Ah!» sorpresa vera; pausa comica; ironia contenuta |
| 00:20,70 – 00:20,88 | S3.2 | Ah! | sicuro, rallenta su «finché non arrivi alla cassa»; «Ah!» sorpresa vera; pausa comica; ironia contenuta |
| 00:22,00 – 00:23,44 | S3.3 | Conveniente, insomma. | sicuro, rallenta su «finché non arrivi alla cassa»; «Ah!» sorpresa vera; pausa comica; ironia contenuta |
| 00:23,70 – 00:24,70 | S4.0 | E la cosa più bella? | domanda ironicamente ottimista, poi colloquiale, incredulità crescente, enfasi su «per cena» |
| 00:24,90 – 00:26,62 | S4.1 | Torni a casa, apri le borse | domanda ironicamente ottimista, poi colloquiale, incredulità crescente, enfasi su «per cena» |
| 00:26,80 – 00:30,30 | S4.2 | e ti accorgi che non hai comprato niente di quello che ti serviva per cena! | domanda ironicamente ottimista, poi colloquiale, incredulità crescente, enfasi su «per cena» |
| 00:32,60 – 00:34,88 | S5.0 | E se invece sapessi già cosa cucinare, | energia diversa: curioso, positivo, propositivo; mai commerciale |
| 00:35,10 – 00:36,90 | S5.1 | prima ancora di andare a fare la spesa? | energia diversa: curioso, positivo, propositivo; mai commerciale |
| 00:37,90 – 00:40,80 | S6.0 | Sai cosa ti serve, sai quanto comprarne. | allegro e soddisfatto; «Prendi, spunti» sulle azioni; «Fatto!» piccola soddisfazione; ultima frase rilassata |
| 00:41,00 – 00:41,44 | S6.1 | Prendi, | allegro e soddisfatto; «Prendi, spunti» sulle azioni; «Fatto!» piccola soddisfazione; ultima frase rilassata |
| 00:42,00 – 00:42,56 | S6.2 | spunti… | allegro e soddisfatto; «Prendi, spunti» sulle azioni; «Fatto!» piccola soddisfazione; ultima frase rilassata |
| 00:43,30 – 00:43,78 | S6.3 | fatto! | allegro e soddisfatto; «Prendi, spunti» sulle azioni; «Fatto!» piccola soddisfazione; ultima frase rilassata |
| 00:44,30 – 00:46,24 | S6.4 | Senza dover improvvisare ogni volta. | allegro e soddisfatto; «Prendi, spunti» sulle azioni; «Fatto!» piccola soddisfazione; ultima frase rilassata |
| 00:46,40 – 00:50,56 | S7.0 | E stavolta, quando torni a casa, hai persino qualcosa da cucinare. | caldo e soddisfatto, lieve ironia, battuta complice finale |
| 00:50,90 – 00:52,00 | S7.1 | Incredibile, vero? | caldo e soddisfatto, lieve ironia, battuta complice finale |
| 00:52,60 – 00:52,98 | S8.0 | Mina. | caldo, sorridente, rilassato; piccola pausa dopo «Mina» |
| 00:53,40 – 00:54,54 | S8.1 | Un pensiero in meno. | caldo, sorridente, rilassato; piccola pausa dopo «Mina» |

## Inquadrature

| # | Id | Scena | Tempo (s) | Cosa succede |
|---|---|---|---|---|
| 1 | porte | 1 | 0.0 – 1.5 | Dettaglio: le porte automatiche si aprono |
| 2 | entra | 1 | 1.5 – 3.6 | Campo medio: Luca entra sicuro spingendo il carrello vuoto (tracking laterale) |
| 3 | vuoto | 1 | 3.6 – 5.1 | Dall'alto: il cestello del carrello vuoto |
| 4 | pieno | 1 | 5.1 – 6.3 | Anticipazione (match cut): lo stesso cestello stracolmo |
| 5 | ritorno | 1 | 6.3 – 7.2 | Ritorno: Luca tranquillo con il carrello vuoto entra in corsia |
| 6 | corsia | 2 | 7.2 – 8.4 | Tre quarti: Luca cammina lungo la corsia (parallasse) |
| 7 | biscotti | 2 | 8.4 – 9.3 | Dettaglio: biscotti in offerta |
| 8 | occhi | 2 | 9.3 – 10.2 | Mezzo primo piano: gli occhi si illuminano |
| 9 | presa | 2 | 10.2 – 11.7 | Campo medio: allunga la mano, prende, solleva, porta al carrello |
| 10 | dentro | 2 | 11.7 – 12.6 | Dall'alto: la confezione appoggiata nel carrello |
| 11 | patatine | 2 | 12.6 – 13.2 | Dettaglio: patatine in offerta |
| 12 | anche | 2 | 13.2 – 14.1 | Mezzo primo piano: «Anche questi?» |
| 13 | accumulo | 2 | 14.1 – 15.3 | Dall'alto: montaggio dell'accumulo |
| 14 | colmo | 2 | 15.3 – 16.8 | Campo medio, dolly-out: il carrello ormai pieno |
| 15 | nastro | 3 | 16.8 – 18.0 | Dettaglio: i prodotti sul nastro |
| 16 | scanner | 3 | 18.0 – 18.6 | Dettaglio: lo scanner legge |
| 17 | display | 3 | 18.6 – 19.8 | Il display completa il totale |
| 18 | reazione | 3 | 19.8 – 21.3 | Mezzo primo piano: la sorpresa di Luca |
| 19 | scontrino | 3 | 21.3 – 21.9 | Lo scontrino esce dalla stampante |
| 20 | incredulo | 3 | 21.9 – 23.4 | Luca guarda lo scontrino, incredulo |
| 21 | borsa | 4 | 23.4 – 24.0 | Transizione: la borsa della spesa passa davanti alla camera |
| 22 | tavolo | 4 | 24.0 – 25.2 | Luca appoggia le borse sul tavolo |
| 23 | estrae | 4 | 25.2 – 26.4 | Montaggio: i prodotti escono dalle borse |
| 24 | alto | 4 | 26.4 – 27.6 | Dall'alto: il tavolo pieno di snack |
| 25 | frigo | 4 | 27.6 – 28.8 | Luca apre il frigorifero |
| 26 | interno | 4 | 28.8 – 30.3 | Dall'interno del frigo verso Luca |
| 27 | sconsolato | 4 | 30.3 – 32.4 | Mezzo primo piano: sconsolato verso la camera |
| 28 | solleva | 5 | 32.4 – 33.3 | Match cut: la stessa borsa sollevata prima della spesa successiva |
| 29 | consulta | 5 | 33.3 – 34.2 | Luca consulta il piano sul telefono |
| 30 | settimana | 5 | 34.2 – 35.7 | Schermata vera: la settimana di Mina |
| 31 | lista | 5 | 35.7 – 36.9 | Schermata vera: la lista della spesa |
| 32 | soddisfatto | 5 | 36.9 – 37.8 | Reazione soddisfatta |
| 33 | lista2 | 6 | 37.8 – 39.0 | Campo medio: in corsia con la lista |
| 34 | spalla | 6 | 39.0 – 39.9 | Da dietro la spalla: il telefono leggibile |
| 35 | broccolo | 6 | 39.9 – 40.5 | Dettaglio: il broccolo indicato |
| 36 | prende | 6 | 40.5 – 41.7 | Luca prende il broccolo e lo mette nel carrello |
| 37 | spunta | 6 | 41.7 – 42.6 | Il pollice spunta la voce (schermata vera) |
| 38 | pasta | 6 | 42.6 – 44.1 | Match cut: la pasta, presa e spuntata |
| 39 | ripassa | 6 | 44.1 – 46.2 | Passa davanti agli stessi biscotti, sorride e prosegue |
| 40 | piano | 7 | 46.2 – 47.4 | Gli ingredienti sul piano della cucina |
| 41 | cuoce | 7 | 47.4 – 48.6 | Montaggio breve della preparazione |
| 42 | piatto | 7 | 48.6 – 49.5 | Il piatto pronto |
| 43 | tavola | 7 | 49.5 – 52.2 | Luca soddisfatto a tavola |
| 44 | finale | 8 | 52.2 – 55.2 | Mina V3, logo e «Un pensiero in meno.» |

## Interfaccia vera di Mina

Catturata dalla build web attuale dell'app (`tools/ui-capture-ep02.cjs`, 390×844 a risoluzione doppia), questionario
con le risposte predefinite e 1 persona, martedì 1 dicembre 2026: la settimana vera (Mar 1 «Pasta e broccoli · Cena
20:00», «Giorno di spesa · 28 prodotti») e la **lista vera**, spuntata nell'app voce per voce (Broccolo 330 g,
Carota 200 g, Pasta di semola 1×500 g). Nel film il pollice tocca la casella e solo in quell'istante si passa alla
schermata «dopo» dell'app (la voce esce da «Da acquistare» e il contatore sale). Nessuna funzione inventata: niente
prezzi, confronti, sconti, acquisti automatici. L'app non è stata modificata.

## Registro dello stato degli oggetti

| Oggetto | Stato nel film |
|---|---|
| Carrello (prima visita) | entra vuoto (porte, entra, vuoto, ritorno, corsia); i biscotti sono il primo prodotto (presa, dentro); poi patatine e il resto (accumulo); pieno con 16 prodotti (colmo). L'anticipazione «pieno» mostra lo stesso cestello con gli stessi 16 prodotti |
| Testata delle offerte | 3 confezioni di biscotti; dalla presa in poi 2 (anche nella seconda visita) |
| Totale alla cassa | 28,64 € = somma dei prezzi dei 16 prodotti nel carrello (gli stessi prezzi dei cartellini); il display mostra le ultime righe vere |
| Scontrino | esce dalla stampante, poi Luca lo tiene con due mani (stessa lunghezza) |
| Borse | due borse piene sul tavolo; i 16 prodotti escono dalle borse e sono sul tavolo visto dall'alto |
| Frigo | quasi vuoto: acqua, mezzo limone, un vasetto (nessuna cena) |
| Giorno dopo | luce del mattino; gli snack non spariscono, sono sistemati sulla mensola; la stessa borsa (vuota) viene sollevata |
| Carrello (seconda visita) | broccolo (preso al banco, si vede), carote e pasta: gli stessi tre prodotti spuntati nella lista vera |
| Telefono | sempre in mano (palmo), schermate vere |
| Cucina | si usano solo pasta e broccolo comprati + aglio, olio, peperoncino che la lista segnava «verifica di averlo»; ricetta vera del catalogo (`pasta_broccoli`): cimette → pasta e cimette nella stessa acqua → piatto |

## Voce

- **Configurazione approvata dell'EP01**: VoxCPM2 (`openbmb/VoxCPM2`), cfg 2.0, 10 passi; timbro clonato dalla presa
  di riferimento approvata (`episodio-01/narrazione-v7/voce-ufficiale/riferimento_voxcpm2_intero.wav`, primi 12,75 s,
  modo «continuazione» con il testo della presa). Tutto il copione in **una sola chiamata** (una sola identità).
- 4 prese (2 solo riferimento, 2 continuazione); scelta `cont_2`: testo esatto (Whisper), identità rispetto al
  riferimento approvato 0,991 sull'intera presa e 0,92–0,99 per battuta (WavLM), nessuna coda tagliata.
- Le frasi sono state solo ritagliate nei silenzi e posate sui tempi delle immagini (guadagno e dissolvenze di 20 ms):
  nessuna accelerazione, nessun cambio di intonazione. Le pause comiche («due cose…», «Ah!» → «Conveniente, insomma»,
  «Prendi, spunti… fatto!») sono silenzi allungati tra le frasi.

## Musica ed effetti

- Musica: stessi strumenti dell'EP01 (piano elettrico FM, pad, basso, corda pizzicata, glockenspiel del tema di
  Mina, batteria leggera), scritta sulla linea temporale: groove sicuro che cresce con l'accumulo → si assottiglia
  alla cassa e **si ferma** quando il totale si completa (silenzio vero fino all'«Ah!») → pad della sera, quasi fermo
  sul primo piano sconsolato → accordo che si apre e tema di Mina sul piano vero → lo stesso groove, ordinato, nella
  seconda spesa → cucina → tema di Mina in chiusura. Nessuna voce nella musica.
- **Effetti: 8 in tutto**, solo realistici e motivati (`audio/effetti.json`): confezione nel carrello, un solo bip
  dello scanner, borse sul tavolo, guarnizione del frigo, broccolo nel carrello, tre colpi del coltello sul tagliere.
  Nessun «tin», nessun suono sulle spunte, sui tagli o sulle grafiche, nessun fruscio o rumore bianco.
- Mix: ducking morbido della musica sotto la voce, gerarchia voce > musica > effetti; **−14,1 LUFS integrati, true
  peak −1,9 dBTP**.

## Controlli fatti

**Contatti**, misurati su tutti i 1656 fotogrammi durante la resa (`tools/check2.cjs`, cm di scena, valori massimi):

| Inquadratura | Misure |
|---|---|
| entra | footL scivolamento 0.001, footL distacco 0.01, footR scivolamento 0.001, footR distacco 0.01, ik piedi scarto 0.033, ik mani scarto 0.01 |
| ritorno | footL scivolamento 0.001, footL distacco 0.009, footR scivolamento 0.001, footR distacco 0.009, ik piedi scarto 0.009, ik mani scarto 0.01 |
| corsia | footL scivolamento 0.002, footL distacco 0.009, footR scivolamento 0.002, footR distacco 0.009, ik piedi scarto 0.013, ik mani scarto 0.01 |
| presa | ik piedi scarto 0.018, mano prodotto scarto 0.416 |
| colmo | footL scivolamento 0.001, footL distacco 0.14, footR scivolamento 0.009, footR distacco 0.191, ik piedi scarto 0.191, ik mani scarto 1.77 |
| incredulo | ik mani scarto 0.01 |
| tavolo | ik piedi scarto 1.683 |
| frigo | footL scivolamento 0.001, footL distacco 0.026, footR scivolamento 0.002, footR distacco 0.01, ik piedi scarto 0.026 |
| lista2 | ik piedi scarto 0.011, ik mani scarto 0.007 |
| prende | ik piedi scarto 0.018, mano prodotto scarto 0.421 |
| ripassa | footL scivolamento 0.001, footL distacco 0.009, footR scivolamento 0.001, footR distacco 0.009, ik piedi scarto 0.046, ik mani scarto 0.01 |
| tavola | ik mani scarto 0.006 |

Durante il controllo è emerso un difetto reale: nella presa dei biscotti la mano non arrivava dentro il cestello
(19,7 cm di distanza nel rilascio, la confezione «saltava» nel carrello). Corretti il punto di rilascio (raggiungibile)
e la caduta della confezione dal palmo al fondo; rifatte le due prese (biscotti e broccolo): ora 0,42 cm.

**Fotogrammi consecutivi** a 0,1 s (strisce) nei punti delicati: presa e rilascio dei biscotti, presa del broccolo,
pollice sulla casella (la schermata cambia solo al contatto), presa della pasta.

**Audio**: Whisper sul **mix finale** riconosce 116 parole su 116 uguali al copione; nessun parlato riconosciuto negli
stem di musica ed effetti; effetti isolati: energia sopra 4 kHz 0,00 %, picco −14,6 dBFS (niente fruscio).
**Video**: 1080×1920, 30/1, 1656 fotogrammi, nessun fotogramma nero (blackdetect).

**Non ho potuto guardare il film in movimento né ascoltarlo**: recitazione, ritmo, naturalezza della voce e
gradevolezza della musica vanno giudicati da te. I controlli sopra sono misure.

## Difetti residui noti

- **Profondità**: è un 2.5D; il carrello in primo piano copre le gambe di Luca nelle prese (scelta di regia), gli
  incroci in profondità non sono calcolati.
- **Mani in primo piano**: stilizzate come nell'EP01 (palmo e pollice); nella vista dall'alto e nelle estrazioni dalla
  borsa la manica entra dal bordo dell'inquadratura.
- **Ripetizione voluta**: la confezione di biscotti viene appoggiata nel carrello vista di lato e poi dall'alto (stessa
  azione in due inquadrature).
- **Ricetta**: è la stessa dell'EP01 (pasta e broccoli), perché è davvero la cena del piano di quel martedì; con un
  altro giorno del piano si può cambiare.
- **Musica ed effetti**: sintetizzati come nell'EP01 (nessun campione registrato disponibile con licenza verificata);
  il charleston della batteria è rumore filtrato a basso volume, come nell'EP01.
- **Sottotitoli**: bruciati nell'immagine; per la versione pulita si rende con `?sub=0`.

## Rigenerare

Dalla cartella `MINA_ORIGINALS` (server statico su 8140):

```bash
python3 -m http.server 8140
```

```bash
sh episodio-02/tools/render.sh http://localhost:8140/episodio-02/index.html /tmp/ep02 "" "" 4
```

```bash
python episodio-02/tools/audio2.py episodio-02/build/timeline.json episodio-02/audio/narratore_ep02.wav /tmp/ep02-audio
```

Voce: `episodio-02/narrazione/tools/genera_ep02.py` (VoxCPM2) → `frasi.py` → `narratore.py` → `verifica_narratore.py`.

## Changelog tecnico

- Nuovo kit verticale `kit2.js` (camera/livelli 9:16, livelli larghi per le carrellate, fondali dietro il piano
  dell'azione).
- Nuova libreria `super.js` (supermercato riutilizzabile) e `common.js` (carrello con IK delle mani, primi piani).
- Nuovi strumenti: cattura della lista vera spuntata (`ui-capture-ep02.cjs`), resa ripristinabile dopo un riavvio
  (`render.cjs`), controllo dei contatti con distanza mano–prodotto (`check2.cjs`), audio EP02 (`audio2.py`).
