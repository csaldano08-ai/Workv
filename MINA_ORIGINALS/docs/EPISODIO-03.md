# Mina Originals · Episodio 3 — «Il frigo pieno» (Format B)

Primo episodio del **Format B** (problema → soluzione, vedi `docs/FORMAT-E-REGOLE.md`). Stesso Luca, stesso rig,
stessa voce del narratore e stesso sistema di animazione di EP01/EP02.
Formato **1080×1920 (9:16)**, **30 FPS reali** (ogni fotogramma calcolato con `render(t)`), **25,5 s** (765
fotogrammi).

- Video: `episodio-03/video/mina-originals-ep03.mp4` (H.264 + AAC, sottotitoli bruciati) e `mina-originals-ep03.srt`
- Stem: `episodio-03/audio/voce.flac`, `musica.flac`, `effetti.flac`, `mix.flac` (+ `mix_ep03.mp3`); narratore
  posato sulla linea temporale: `audio/narratore_ep03.wav`; presa scelta: `audio/presa_scelta_cont_4.wav`
- Storyboard (un fotogramma reso per inquadratura): `docs/img/ep03-storyboard.jpg`
- Misure: `episodio-03/qa/controllo-contatti.json`, `episodio-03/qa/controllo-audio.json`
- Sorgenti: `episodio-03/src/` (scene), `episodio-03/tools/` (resa, audio, controlli, cattura dell'app),
  `episodio-03/narrazione/` (copione e strumenti della voce)
- **Non pubblicato.**

## Riuso (senza modifiche)

- **Luca**: `luca-concepts/src/model.js` e `draw2d.js`, così come sono.
- **Animazione**: `test-animazione/src/anim.js` (tracce, sguardo, battito, cinematica inversa), `episodio-01/src/kit.js`
  (mani in primo piano, telefono), `episodio-02/src/kit2.js` (camera e livelli 9:16) e `common.js` (primi piani,
  respiro, vincoli delle mani).
- **Set**: cucina della sera dell'EP02 (`casa.js`), frigo e luce del frigo (`sets.js`), l'apertura dello sportello
  approvata (`film.js`, `S2`), la tavola dell'EP02 per il pasto.
- **Chiusura**: la stessa dell'EP02 (mascotte V3, logo, «Un pensiero in meno.»).
- **Audio**: strumenti sintetizzati, ducking e stanza dell'EP01/EP02; livelli più bassi preferiti (musica 0,28,
  effetti 0,45).
- **Nuovo e riutilizzabile**: `src/cibo.js` (alimenti da frigo senza marchi, con «dim» per la fila dietro),
  `src/frigo3.js` (interno del frigo pieno a 4 ripiani, soggettiva dall'interno, prese con le due mani),
  `src/telefono3.js` (sito di ricette generico, schermate vere di Mina nel telefono con zoom e scorrimento),
  `src/pasto3.js` (piatto di pasta funghi e salsiccia), `src/captions3.js` (sottotitoli a parole).

## Copione sincronizzato (tempi reali della voce nel film)

| Frase | Tempo (s) | Testo |
|---|---|---|
| S1.0 | 0.70–1.64 | Hai il frigo pieno, |
| S1.1 | 1.64–2.82 | ma non sai cosa mangiare? |
| S2.0 | 4.74–5.56 | Cerchi una ricetta, |
| S2.1 | 6.12–7.46 | te ne mancano due ingredienti. |
| S2.2 | 9.03–9.80 | Ne cerchi un'altra… |
| S3.0 | 11.89–13.42 | E se sapessi già cosa cucinare? |
| S3.1 | 13.90–16.66 | Mina organizza i tuoi pasti e la tua spesa durante la settimana. |
| S4.0 | 19.54–20.58 | Meno tempo a decidere. |
| S4.1 | 21.18–21.92 | Più tempo per te. |
| S5.0 | 23.14–23.42 | Mina. |
| S5.1 | 23.95–24.86 | Un pensiero in meno. |

Nel copione «MINA» è scritto «Mina» perché il sintetizzatore lo pronunci come parola e non come sigla.

## Inquadrature (100 BPM, tagli sui tempi)

| # | Inquadratura | Tempo (s) | Cosa succede |
|---|---|---|---|
| 1 | apre | 0.0–1.8 | Dall'interno del frigo pieno: lo sportello si sta già aprendo, la luce sul volto di Luca, che passa in rassegna i ripiani e resta in dubbio |
| 2 | ripiani | 1.8–3.0 | Soggettiva: i ripiani pieni; la mano esita tra yogurt e formaggio e si ritira |
| 3 | indeciso | 3.0–4.2 | Di lato, a figura intera: guarda in basso, in alto, la mano sullo sportello |
| 4 | cerca | 4.2–6.0 | Telefono: scrive «ricetta veloce», tocca il primo risultato |
| 5 | mancano | 6.0–7.8 | La ricetta (frittata di zucchine e menta): due cerchi rossi su menta e pecorino, su «due ingredienti» |
| 6 | guarda | 7.8–8.7 | Cambio di fuoco dal telefono al frigo pieno; la musica si ferma |
| 7 | altra | 8.7–10.5 | Indietro, un'altra ricetta (pollo e avocado: mancano anche lì), di nuovo indietro; l'ora corre 19:21 → 19:38 |
| 8 | stanco | 10.5–11.4 | Dall'interno del frigo: la testa appoggiata, sguardo stanco, silenzio |
| 9 | idea | 11.4–12.6 | Primo piano sulla domanda del narratore: lo sguardo si accende, apre Mina |
| 10 | oggi | 12.6–15.0 | Schermata vera «Oggi»: la cena di stasera, «Hai tutto in casa (stima)»; il pollice tocca la cena su «i tuoi pasti» |
| 11 | ricetta | 15.0–17.4 | Schermata vera della ricetta: scorre fino agli ingredienti «in dispensa» su «la tua spesa» |
| 12 | prende | 17.4–19.2 | Stessa soggettiva dei ripiani (rima): prende salsiccia e funghi senza esitare; lo sportello si chiude |
| 13 | piatto | 19.2–20.1 | Dall'alto: la pasta funghi e salsiccia fumante |
| 14 | mangia | 20.1–22.5 | Luca mangia tranquillo, poi si appoggia allo schienale; il telefono è a faccia in giù |
| 15 | finale | 22.5–25.5 | Mascotte, logo, «Un pensiero in meno.» |

## Regole del brief: come sono applicate

1. **Aggancio entro 3 s**: dal primo fotogramma lo sportello si sta aprendo sul frigo pieno, visto dall'interno, con
   il volto di Luca; la voce attacca a 0,70 s e la domanda finisce a 2,82 s.
2. **Nessuna presentazione**: nessun titolo, nome o logo all'inizio; Mina compare a 12,6 s (l'app) e viene nominata a
   13,9 s.
3. **Un solo problema**: decidere cosa cucinare con il frigo pieno.
4. **Ironia di situazione, nessuna battuta**: le ricette cercate chiedono proprio ciò che manca mentre il frigo è
   pieno; lo sguardo impassibile al frigo (musica ferma); l'orologio che corre; la testa sullo sportello.
5. **Movimenti motivati**: soggettiva dall'interno del frigo (ciò che guarda), zoom sulla lista quando la legge, cambio
   di fuoco telefono → frigo (il confronto), «prende» rima con «ripiani» (stessa inquadratura: esitazione → decisione),
   lo sportello che si chiude come passaggio al pasto.
6. **Sottotitoli**: blocchi di 2–3 parole, la parola detta si accende in giallo sull'attacco reale della voce.
7. **Nessuna promessa**: «organizza i tuoi pasti e la tua spesa durante la settimana» corrisponde a funzioni che si
   vedono nell'app (cena del giorno dal piano, «La tua settimana», «Lista della spesa», dispensa); «Hai tutto in casa»
   è il vero stato dell'app dopo aver confermato la spesa, con la sua dicitura «(stima)».
8. **Solo interfaccia autentica**: le due schermate di Mina sono catture della build web dell'app (`spesora/` non
   modificata, `tools/ui-capture-ep03.cjs`); lo stato è stato ottenuto usando l'app (profilo da 1 persona, lista della
   spesa spuntata e confermata). Il sito di ricette delle scene 4–7 è inventato e generico (nessun marchio) e non è Mina.
9. **Luca muto**: nessun sospiro o verso; misurato con un rilevatore di voce: 0 s di voce in musica ed effetti.
10. **Narratore espressivo**: domanda complice con salita finale (+1,1 semitoni), tono pratico e spedito nella ricerca,
    cambio di energia su «E se sapessi…» (+2,0 semitoni rispetto alla frase prima), chiusura più lenta e calda
    (6,0–6,5 sillabe/s).
11. **Nessun rumore bianco, nessun effetto ripetitivo**: tolti charleston, shaker, clap e rullante (rumore filtrato);
    il ritmo è affidato a cassa, legnetto tonale e corda pizzicata. Quattro effetti, tutti diversi.

## Registro dello stato degli oggetti

- **Frigo** (sempre lo stesso contenuto in tutte le inquadrature): latte, yogurt, burro, marmellata, salsa, avanzi,
  **salsiccia**, **funghi champignon**, **parmigiano**, mozzarella, prosciutto, uova, pomodori, zucchine, peperoni,
  lattuga, limone, succo, carote, acqua, broccolo. **Non** ci sono menta, pecorino, pollo, avocado.
- **Ricette cercate**: «Frittata di zucchine e menta» (mancano menta e pecorino), «Insalata di pollo e avocado»
  (mancano pollo e avocado): in entrambe ne mancano proprio due, coerenti con il frigo.
- **Mina** (data dell'app simulata: giovedì 10 dicembre, 19:40): cena «Pasta funghi e salsiccia», 30 min, 1 porzione;
  ingredienti «in dispensa»: pasta di semola, salsiccia, funghi champignon, parmigiano; «in casa»: aglio, prezzemolo,
  olio, pepe, sale.
- **Prese**: Luca prende dal frigo salsiccia e funghi (le vaschette spariscono dal ripiano e restano nel palmo); il
  parmigiano resta nel frigo.
- **Ora** sul telefono: 19:12 (ricerca) → 19:14 → 19:21 → 19:29 → 19:38; Mina alle 19:40.
- **Piatto**: la stessa ricetta dell'app (rigatoni, salsiccia sbriciolata, champignon a fette, prezzemolo,
  parmigiano). Il telefono resta a faccia in giù sul tavolo.

## Voce

- **Configurazione approvata**: VoxCPM2, cfg 2.0, 10 passi, timbro clonato dal riferimento «voce V7»
  (`episodio-02/audio/voce-v7/riferimento_voce_v7.wav`), modo continuazione; tutto il copione in **una sola chiamata**.
- 4 prese, tutte con testo esatto (Whisper) e identità rispetto al riferimento 0,987–0,992 (WavLM, presa intera).
  Scelta **`cont_4`** (identità 0,987; per blocco 0,943–0,985): è quella con i cambi di intenzione più marcati
  (domanda con salita finale, ripartenza su «E se sapessi», chiusura più lenta); analisi in `audio/analisi_prese.json`.
- Le frasi sono state solo ritagliate nei silenzi e posate sui tempi delle immagini (guadagno e dissolvenze di 20 ms):
  nessuna accelerazione, nessun cambio di intonazione.

## Musica ed effetti

- **Musica** (`tools/audio3.py`, 100 BPM): groove ironico in re minore dal primo fotogramma → semicrome sempre più
  fitte nella ricerca → **si ferma** sullo sguardo al frigo pieno (resta una nota di basso) → riparte più fitta
  sull'altra ricetta → **silenzio** sulla testa appoggiata → l'accordo si apre in fa maggiore sull'idea e il tema di
  Mina quando compare l'app → groove ordinato nell'app e al frigo → pad caldo e corda leggera mentre mangia → tema di
  Mina in chiusura.
- **Effetti: 4**, diversi e motivati (`audio/effetti.json`): guarnizione dello sportello che si apre (0,03 s),
  vaschetta della salsiccia sollevata (17,74 s), vaschetta dei funghi sollevata (18,00 s), sportello che si chiude
  (19,00 s). Nessun suono su tagli, tocchi, grafiche o sottotitoli.
- **Mix**: ducking morbido della musica sotto la voce; **−14,1 LUFS integrati, picco vero −2,0 dBTP** (misurati con
  ffmpeg `ebur128` sul file finale).

## Controlli fatti (misure)

**Video**: 1080×1920, 30/1, 765 fotogrammi, 25,5 s (ffprobe); nessun fotogramma nero (blackdetect).

**Contatti** su tutti i 765 fotogrammi (`tools/check3.cjs`, cm di scena, valori massimi):

| Inquadratura | Misure |
|---|---|
| indeciso | piede sinistro: scivolamento 0, distacco 0,01; piede destro: scivolamento 0,002, distacco 0,009; IK piedi 0,01 |
| prende | mano–confezione nell'istante della presa: 0,001 (salsiccia) e 0 (funghi); max 0,32 nel fotogramma dopo, quando la mano ha già cominciato a sollevarla |
| mangia | IK mani 0,01 |

Durante il controllo è emerso un **difetto reale**: nella presa la vaschetta «saltava» di 4,4–4,7 cm verso l'alto nel
fotogramma in cui la mano si chiudeva (il punto di presa del palmo non cadeva sul bordo della confezione). Corretto il
punto di arrivo delle mani; rifatti i 54 fotogrammi della presa: la confezione resta ferma nell'istante della presa.

**Fotogrammi consecutivi** controllati a strisce: presa delle due vaschette (0,1 s e fotogramma per fotogramma
intorno alla presa), chiusura dello sportello, cerchi rossi sugli ingredienti, tocco sulla cena, scorrimento della
ricetta.

**Interfaccia**: i cerchi rossi partono su «due» (6,58 s) e «ingredienti» (6,74 s); la scheda «Oggi» resta scoperta
dalla mano fino a 14,3 s (il narratore dice «Mina organizza» a 13,9 s); il tocco cade su «i tuoi pasti» (14,65 s);
gli ingredienti «in dispensa» sono in vista su «la tua spesa».

**Audio** (`qa/controllo-audio.json`): Whisper sul mix finale riconosce **52 parole su 52** uguali al copione; il
rilevatore di voce trova **0,0 s** di voce in musica ed effetti (23,2 s nella voce); energia sopra 4 kHz: effetti
0,00 %, musica 0,04 %; effetti fuori dai 4 eventi: silenzio digitale. Whisper da solo sugli stem senza voce scrive
«grazie a tutti» anche sul silenzio digitale degli effetti: è un'allucinazione nota del modello, per questo vale il
rilevatore di voce.

**Sincronia dei sottotitoli**: scarto mediano 0,00 s rispetto a Whisper. I 10 scarti oltre 0,1 s sono tutti prime
parole dopo una pausa, dove Whisper anticipa l'inizio: all'istante di Whisper la voce è ancora silenzio (da −74 a
−233 dB), all'istante del sottotitolo la voce c'è (da −27 a −40 dB).

**Non ho potuto guardare il film in movimento né ascoltarlo**: recitazione, ritmo, naturalezza della voce e
gradevolezza della musica vanno giudicati da te. I controlli sopra sono misure.

## Difetti residui noti

- **Mani in primo piano**: stilizzate come in EP01/EP02 (palmo e pollice); il passaggio da mano aperta a presa avviene
  in un fotogramma.
- **Tocco su «Oggi»**: negli ultimi 0,6 s dell'inquadratura la mano copre parte della scheda e della riga «Ingredienti»
  (prima la schermata è scoperta per 1,7 s).
- **Sottotitoli sul telefono**: nelle inquadrature del telefono coprono la parte bassa dello schermo («La tua
  settimana», righe «in casa»); piatto, «Hai tutto in casa» e righe «in dispensa» restano scoperti.
- **Data dell'app**: simulata (giovedì 10 dicembre 2026, 19:40) per avere quella cena nel piano; lo stato dell'app è
  quello reale ottenuto usandola.
- **Sito di ricette**: inventato e generico, senza marchi.
- **Musica ed effetti**: sintetizzati come in EP01/EP02 (nessun campione registrato con licenza verificata).
- **Sottotitoli**: bruciati nell'immagine; per la versione pulita si rende con `?sub=0`.

## Rigenerare

Dalla cartella `MINA_ORIGINALS` (server statico su 8140; per ricatturare l'app serve anche la build web su 8150):

```bash
python3 -m http.server 8140
```

```bash
node episodio-03/tools/timeline-json.mjs
```

```bash
python episodio-03/tools/audio3.py episodio-03/build/timeline.json episodio-03/audio/narratore_ep03.wav /tmp/ep03-audio
```

```bash
sh episodio-03/tools/render.sh http://localhost:8140/episodio-03/index.html /tmp/ep03 /tmp/ep03-audio/mix.wav /tmp/ep03.mp4 4
```

```bash
node episodio-03/tools/check3.cjs /tmp/ep03 episodio-03/qa/controllo-contatti.json
```

Voce: `narrazione/tools/genera_ep03.py` (VoxCPM2) → `frasi.py` → `narratore.py` → `verifica_narratore.py`;
sottotitoli: `tools/parole3.py`; controlli audio: `tools/qa_audio3.py`; storyboard: `tools/storyboard3.py`.
