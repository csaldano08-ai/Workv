# Mina Originals — Fase 1: concept di Luca e proposta di stile

Stato: **in attesa di approvazione**. Non è stata prodotta nessuna animazione: questa fase consegna solo i tre
concept del personaggio e le proposte tecniche. Fase 2 (test di 12–15 s) e Fase 3 (montaggio) partono dopo la scelta.

Nome interno dello stile: `mina-cinematic-slice-of-life`.

## 1. I tre concept

Stesso personaggio, stessi vestiti, stessa palette, stesse pose: cambia solo il modo di disegnarlo.

| Concept | Tavola | In breve |
|---|---|---|
| A — Cartoon 2D cel-shaded | `luca-concepts/tavole/luca-concept-A-2d-cel.png` | tinte piatte, un'ombra netta per forma, contorno sottile e colorato (mai nero) |
| B — Cartoon 2.5D | `luca-concepts/tavole/luca-concept-B-2.5d.png` | personaggio a parti articolate senza contorno, volume morbido, ambiente a livelli con profondità |
| C — Cartoon 3D semplificato | `luca-concepts/tavole/luca-concept-C-3d.png` | forme geometriche morbide, materiali opachi, luce e ombre reali |

Ogni tavola contiene: figura intera di fronte, tre quarti, profilo; espressioni neutra, stanca, confusa, felice; posa
seduta; posa con il telefono in mano.

**Luca**: circa 21 anni, 178 cm, circa 6,2 teste (giovane adulto snello, non un bambino e non una mascotte). Capelli
castani a ciocche grandi, felpa blu con cappuccio e tasca, maglietta chiara, pantaloni scuri, scarpe chiare, zaino scuro.
Mani a «muffola» con il pollice, volto parametrico.

Palette: capelli `#5A3A2A`, pelle `#F2B48F`, felpa `#5B6E9C`, maglietta `#F3EBDD`, pantaloni `#3B3E47`,
scarpe `#EDEAE4`, zaino `#34343A`.

**Come sono fatte le tavole.** Non sono disegni fatti a mano posa per posa: sono rese dal codice. Un solo scheletro
(`luca-concepts/src/model.js`, misure in centimetri, angoli in gradi) viene messo in posa e poi disegnato in tre modi.
Le pose della tavola sono quindi già pose del rig, e valgono per qualunque dei tre concept si scelga.

Limiti di questa fase, detti chiaramente:
- le tavole sono immagini ferme: nessun movimento è stato ancora provato;
- la posa seduta nei concept A e B ha le cosce in scorcio verso la camera, che in 2D senza prospettiva si legge meno
  bene che in C; in animazione si sceglie l'angolo di camera che la valorizza;
- nel concept C il volto è meno espressivo che in A e B (occhi e bocca sono oggetti appoggiati alla testa).

## 2. Motore di animazione proposto

**Proposta: motore 2.5D in codice — scheletro risolto in 3D, disegno su Canvas 2D, ambienti a livelli.**
È il concept B, ed è anche il modo in cui sono state rese le tavole A e B.

Come funziona:
- lo scheletro è un albero di ossa (three.js usato solo per la matematica, niente WebGL): ogni fotogramma si applicano
  gli angoli delle articolazioni e si proiettano i punti sullo schermo;
- le parti del corpo si disegnano in Canvas 2D, ordinate per profondità, con ombra e luce morbide;
- l'ambiente è fatto di livelli (fondo, piano del personaggio, primo piano) che scorrono a velocità diverse (parallasse)
  e hanno sfocature diverse;
- l'immagine è una funzione del tempo, `render(t)`: lo stesso `t` dà sempre lo stesso fotogramma. Si esportano i
  fotogrammi a **30 FPS** con il browser senza interfaccia e si montano con ffmpeg.

Perché questo e non gli altri:

| Motore | Affidabilità per animare Luca | Punti forti | Rischi |
|---|---|---|---|
| Canvas 2D puro (concept A) | alta | il più semplice, resa veloce, contorno pulito | con lo stesso scheletro è equivalente a B; il contorno può «saltare» quando due parti si scambiano di profondità |
| **Rig 2.5D in codice (concept B)** | **alta** | rotazioni vere del personaggio (fronte ↔ profilo senza ridisegnare), profondità e luce da cinema, aspetto caldo | le sfocature rallentano la resa (la tavola B a doppia risoluzione richiede circa 7 s); gli scambi di profondità vanno controllati posa per posa |
| Three.js / WebGL (concept C) | alta sul piano tecnico | occlusioni e contatti esatti (z-buffer), ombre reali, camera libera | aspetto «giocattolo», volto meno espressivo, pieghe dei vestiti che si compenetrano ai gomiti e alle ginocchia; qui la resa usa WebGL software, più lenta |
| Blender | non proposto | massimo controllo | tempi di resa e di lavorazione molto più alti; non serve per questo aspetto |

Affidabilità per concept, in una riga:
- **A** → Canvas 2D con lo scheletro condiviso: affidabile, la resa più rapida.
- **B** → rig 2.5D in codice: affidabile, è il miglior equilibrio tra recitazione e profondità.
- **C** → three.js: affidabile per contatti e rotazioni, meno adatto al tono caldo e quotidiano.

**Keyframe Coach** (skill per Blender): non installata. Serve solo se si sceglie Blender; con Canvas o three.js non va
installata, come da indicazione. Le regole che ci interessano (tempi, pose, contatti, articolazioni) si applicano
comunque come controlli nel codice.

## 3. Tecniche prese dalle guide Lemo-Opuscar

Lette: `styles/scifi-toon/STYLE.md`, `styles/cel-anime-80s/STYLE.md`, `styles/city-symphony/STYLE.md`,
`TECHNIQUE.md`, `DIRECTOR.md`, `MY-STYLES.md`. Dai film dimostrativi non si riprende nulla: storia, personaggi,
inquadrature e oggetti sono nostri.

**Da Sci-Fi Sitcom Toon → recitazione del personaggio**
- volto parametrico: bocca (apertura, larghezza, curva, inclinazione), palpebre, sguardo; le sopracciglia portano l'emozione;
- recitare più che muoversi: pose tenute con piccoli cambi (battito, pupille che scivolano, respiro);
- anticipazione → azione → assestamento prima di ogni gesto;
- primo piano di reazione dopo ogni momento che conta.
- *Escluso*: contorno spesso che «bolle», animazione a 12 fps, occhi bianchi enormi, tono grottesco, il portale.

**Da 80s Cel Anime → cinema**
- contrasto tra personaggio a forme semplici e ambiente dipinto morbido;
- contorni colorati, mai neri (concept A); ombre a forma netta (A) o morbida (B);
- luce in controluce (finestre, schermo del telefono) come elemento di regia;
- il piccolo personaggio in un ambiente grande; il primo piano tenuto fermo nei momenti importanti;
- stessa stanza in un'altra ora del giorno cambiando solo i colori.
- *Escluso, come richiesto*: aspetto VHS/CRT (righe, aberrazioni, rumore), animazione volutamente a scatti (12 e 8 fps),
  fotogrammi d'impatto, linee di velocità.

**Da City Symphony → montaggio**
- la musica si scrive prima e fa da copione: ogni taglio cade su un tempo o su una sua suddivisione;
- una sola linea del tempo per musica e tagli: le durate non si scrivono a mano in secondi;
- compressione del tempo (la routine della mattina in pochi secondi), densità dei tagli che cresce con la musica;
- stacchi per somiglianza di forma (cerchio → cerchio) e chiusura su un tempo forte.
- *Adattato*: quella guida monta riprese reali e non prevede narratore; noi ne prendiamo solo la grammatica del
  montaggio, su immagini disegnate, e l'episodio avrà il narratore italiano.

**Da TECHNIQUE e DIRECTOR → metodo**
- immagine come funzione deterministica del tempo (`render(t)`), Canvas 2D per il 2D e three.js per il 3D;
- scheda del personaggio prima di tutto (viste, espressioni, pose, palette): è questa fase;
- spalla con abduzione prima della flessione; mai cambiare posa con un salto, sempre interpolare;
- oggetti tenuti in mano agganciati alla mano (il telefono sta sul palmo, mai sospeso);
- controlli prima della consegna: contatti dei piedi, mani sugli oggetti, fotogrammi consecutivi.

## 4. Confronto sulla complessità dei rig

Lo scheletro è lo stesso per tutti e tre: 17 articolazioni animate (bacino, colonna, petto, collo, testa; per lato
spalla, gomito, polso, anca, ginocchio, caviglia) e 4 espressioni parametriche. Cambia il costo del disegno.

| | A — 2D cel | B — 2.5D | C — 3D |
|---|---|---|---|
| Scheletro e pose | condivisi | condivisi | condivisi |
| Codice di disegno oggi | 740 righe, in comune con B | 740 righe, in comune con A | 305 righe |
| Rotazione del personaggio | automatica; contorni da controllare | automatica | automatica ed esatta |
| Ordine delle parti (chi copre chi) | calcolato per profondità, da verificare posa per posa | come A | esatto, nessun lavoro |
| Volto | disegnato sulla testa, molto leggibile | come A, con volume | oggetti 3D, meno elastico |
| Mani sugli oggetti | regola di disegno (palmo, oggetto, pollice) | come A | esatta, ma le dita non esistono |
| Vestiti alle pieghe | forme che si fondono in una sagoma | come A | i pezzi si compenetrano, si vede |
| Ambienti | fondali piatti | livelli con parallasse e sfocatura | scene 3D da modellare |
| Tempo di resa per fotogramma | basso | medio (sfocature) | medio-alto (WebGL software) |
| Lavoro per un nuovo personaggio | medio | medio | medio-alto |
| Rischio principale | aspetto da presentazione se l'ambiente è povero | scambi di profondità | aspetto freddo, da giocattolo |

Nessuna misura dei tempi di resa a 30 FPS è stata ancora fatta: i giudizi «basso / medio» vengono dalla resa delle tavole.

## 5. Stile personalizzato: `mina-cinematic-slice-of-life`

**Essenza.** Piccoli momenti di vita quotidiana raccontati come cinema: un personaggio semplice e caldo che recita in
ambienti riconoscibili e profondi, con un montaggio che segue la musica.
**Non è**: fotorealismo, cartone per bambini, video esplicativo con figure piatte, immagini ferme mosse dalla camera.

**Materiali e resa**
- personaggi a forme morbide, senza anatomia realistica; nessun contorno nero pesante;
- un'ombra e una luce per forma, sempre dalla stessa direzione della luce di scena;
- ambienti a tre livelli almeno (fondo, piano d'azione, primo piano sfocato); una fonte di luce motivata per scena;
- effetti 2D contestuali e rari: punto interrogativo, vapore, lineette di sorpresa.

**Colore**
- base calda (crema, legno, terracotta) con la felpa blu di Luca come accento freddo riconoscibile;
- una palette per ora del giorno: mattina fredda e chiara, pomeriggio dorato, sera blu con luci calde;
- il verde di Mina compare solo con l'app e la mascotte.

**Movimento**
- **30 FPS reali**, mai a scatti; anticipazione, azione, assestamento;
- il peso si vede: il bacino scende quando Luca si siede, lo zaino cade prima della spalla;
- pose tenute con vita minima (respiro, battito, sguardo);
- contatti obbligatori: piedi a terra senza scivolare, mano sulla maniglia, corpo sul divano, telefono sul palmo.

**Camera**
- inquadrature da teleobiettivo, poca prospettiva; totale d'ambiente → piano medio → primo piano di reazione;
- movimenti lenti (carrello, lieve parallasse), mai camera che gira su un'immagine ferma;
- dettagli sugli oggetti (maniglia del frigo, schermo del telefono).

**Montaggio e suono**
- musica scritta prima; tagli sui tempi; ritmo che cresce nelle sequenze di routine;
- voce narrante esterna in italiano negli episodi; nessun dialogo nei test;
- rumori motivati dall'azione (porta, zaino, frigo, divano).

**Errori da evitare**
- scambi di profondità tra braccia e busto nelle rotazioni;
- oggetti sospesi vicino alla mano; piedi che scivolano;
- ambienti vuoti che danno l'aspetto da presentazione;
- troppe sfocature, che rallentano la resa e impastano l'immagine.

## Prossimo passo (solo dopo l'approvazione)

Fase 2 — test di 12–15 s a 30 FPS nel concept scelto: Luca entra in casa, appoggia lo zaino, apre il frigo, guarda
dentro, esita, chiude, si siede sul divano, prende il telefono. Senza parole, con il controllo dei contatti.
