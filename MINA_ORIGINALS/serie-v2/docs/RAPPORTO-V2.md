# Mina Cinematic V2 — rapporto finale (EP04–EP07)

Quattro cortometraggi verticali completi, indipendenti, **non pubblicati**. Stesso Luca, stesso sistema di animazione,
stessa voce V7 del narratore. Ogni episodio ha la sua scheda con copione definitivo, storyboard, traccia della voce,
direzione artistica, copertina, descrizione per i social e controllo qualità.

| Ep | Titolo | Video | Durata reale | Scheda |
|---|---|---|---|---|
| 04 | La spesa da adulto responsabile | `ep04/video/MINA_004_Spesa_Responsabile.mp4` | 42,1 s (1263 fotogrammi) | `docs/EP04.md` |
| 05 | Sono solo le 19:42 | `ep05/video/MINA_005_Sono_solo_le_1942.mp4` | 40,4 s (1212) | `docs/EP05.md` |
| 06 | Domenica sera contro lunedì mattina | `ep06/video/MINA_006_Domenica_sera_contro_lunedi_mattina.mp4` | 33,1 s (993) | `docs/EP06.md` |
| 07 | Ma tu come fai? | `ep07/video/MINA_007_Ma_tu_come_fai.mp4` (+ `…_senza_lista.mp4`) | 25,8 s (774) | `docs/EP07.md` |

Tutti 1080×1920, 30 FPS, H.264 + AAC con audio sincronizzato, sottotitoli bruciati, nessuna filigrana, chiusura di
1,8–2,0 s con logo e «Un pensiero in meno.» (solo testo, nessun invito a voce).

## Cosa è migliorato

**Scrittura e regia.** Quattro strutture diverse; nessun episodio segue lo schema «problema → Mina → soluzione».
- EP04 è una commedia di comportamento: la «spesa intelligente» viene smentita dopo 3,3 s da uno stacco in avanti sul
  carrello pieno di snack; poi il racconto in ordine, il silenzio davanti ai dolci come battuta. Mina è la lista vera a
  metà spesa, non la soluzione finale, e non promette risparmi: i biscotti restano nel carrello.
- EP05 lavora sull'empatia: la giornata torna in frammenti sempre più corti, la calma arriva di colpo con
  l'interruttore, la cena è già nel piano. Nessuna celebrazione: l'episodio finisce in silenzio.
- EP06 è costruito a coppie speculari (stessa inquadratura, giorno diverso) con l'etichetta del giorno; Mina è il piano
  fatto dal Luca della domenica che salva la cena del Luca del lunedì.
- EP07 introduce un personaggio secondario muto e un campo/controcampo di sguardi; il finale è dell'amico, che si tira
  il telefono davanti.

**Aggancio nei primi 3 s, leggibile senza audio.** EP04: due confezioni alzate a confronto dal primo fotogramma. EP05:
lo zaino che cade a 0,6 s e Luca contro la porta. EP06: «DOMENICA 18:40» e la porta spinta con la schiena da 0,3 s.
EP07: il coperchio che si stacca e la pellicola che non si apre, tre strattoni, dal primo secondo.

**Inquadrature e montaggio.** Soggettive, dettagli dall'alto sulle mani, mezzi primi piani, campi larghi, campo e
controcampo; 18, 17, 15 e 8 inquadrature (chiusura compresa). La musica si ferma come battuta (EP04 davanti ai dolci,
EP07 su «No,»), in EP06 la sveglia vera è l'unico suono fino allo schiaffo su «Posticipa», i campi larghi finali di
EP04 ed EP05 sono in silenzio vero.

**Recitazione fisica.** Mai un personaggio fermo mentre il narratore parla: respiro, sguardi che scivolano,
sopracciglia, spalle; la camminata che rallenta e torna indietro (EP04), il peso contro la porta (EP05, EP06), la mano
che cade sulla sveglia e lo sbadiglio muto (EP06), il sospetto, la scrollata di spalle e il sospiro (EP07).

**App integrata nel racconto.** Solo schermate vere di Mina, catturate dalla build web dell'app senza modificarla
(`spesora/` intatta), con date simulate coerenti con ogni storia; il dito cade sui punti reali degli elementi toccati;
nessun sottotitolo sopra uno schermo (misurato).

## Mani

Sistema V2 (`src/mani.js`): cinque dita con tre falangi, pollice a base mobile, prese che si chiudono fino al contatto
con la forma dell'oggetto, cinematica inversa del dito sul punto dell'interfaccia, misura di penetrazione e contatti in
ogni fotogramma. Su 37 coppie inquadratura-mano misurate (2873 fotogrammi-mano) **nessun fotogramma supera 0,05 cm
dentro un oggetto**. Prese diverse per ogni oggetto: manico del carrello, confezioni, cavolo nero per i gambi, scatola
dall'alto, limone e carciofo a coppa, finestrella sollevata dal polpastrello, biscotto a pinza (EP04); coltello in presa
diagonale, mano ad artiglio sul radicchio, forchetta a tre dita con il braccio in cinematica inversa (EP05); calzino a
pinza, tempeh, sveglia, calendario (EP06); linguette, telefono, due dita sul vetro (EP07).

Correzioni nate dalle misure o dai provini:
- EP06, calzino del lunedì: la pinza sembrava un palmo ed entrava di 2,7 cm nel calzino → mano costruita dall'alto con
  beccheggio e rollio cercati per misura; sparito anche un medio teso innaturale.
- EP06, frigo del lunedì: l'avvicinamento a palmo aperto (un «alt») entrava di 0,37 cm → mano già sagomata e contatto
  col contenitore: 0,02 cm.
- EP06, domenica: la mano copriva il paio di calzini → ora sono i polpastrelli a raddrizzarlo e il paio resta in vista.
- EP07, «prende»: la mano dell'amico, girata col palmo in su, entrava di 2,1 cm nel telefono → mano dall'alto con
  rollio di 25°: 0,002 cm.
- EP07, «settimana»: la mano copriva l'interfaccia → il dito scorre sulle frecce a destra delle righe.
- EP07, «pranzo»: la mano dell'amico usciva dall'inquadratura → oggetti e camera ridisposti.

## Narratore

- Copione unico con direzione per battuta (`voce/copione/copione_v2.json`: recitazione e istruzione di stile); un
  amico che racconta, mai un venditore: le battute non descrivono ciò che si vede («Più o meno.», «Certo.», «Abbiamo
  imparato qualcosa.», «Mi sa che abbiamo trovato qualcuno a cui potrebbe servire.»).
- **108 prese** per 21 battute, scelte per misura (`voce/analisi_prese_v2.json`): testo esatto (Whisper; 9 prese
  scartate per testo sbagliato), identità col riferimento V7 0,952–0,988, escursione di intonazione 5,7–11,9 semitoni,
  pause interne. Nessuna accelerazione, nessun cambio di intonazione: solo ritagli nei silenzi.
- Dopo le prime rese: EP04 A3 sostituita con una presa più sospesa e musica abbassata (voce sul fondo da 9,5 a
  14,4 dB di mediana); EP06 «Certo.» spostato dopo lo schiaffo sulla sveglia e musica del lunedì fatta partire dopo;
  EP07 musica ferma su «No,».

## Controlli eseguiti (misure sui file finali)

<!-- TABELLA -->
| Misura | EP04 | EP05 | EP06 | EP07 |
|---|---|---|---|---|
| Durata (ffprobe) | 42,1 s · 1263 fot. | 40,4 s · 1212 fot. | 33,1 s · 993 fot. | 25,8 s · 774 fot. |
| Volume integrato | −14,1 LUFS | −14,0 LUFS | −14,1 LUFS | −14,1 LUFS |
| Picco vero | −1,2 dBTP | −1,6 dBTP | −1,7 dBTP | −1,7 dBTP |
| Fotogrammi neri | 0 | 0 | 0 | 0 |
| Whisper sul mix | 41/41 | 59/59 | 51/51 | 57/57 + 4 allucinate |
| Voce in musica/effetti (VAD) | 0,0 / 0,0 s | 0,0 / 0,0 s | 0,0 / 0,0 s | 0,0 / 0,0 s |
| Voce sopra il fondo: mediana (10° perc.) | 14,4 dB (2,1) | 15,6 dB (3,1) | 19,3 dB (6,1) | 19,8 dB (11,7) |
| Sottotitoli: scarto max dopo una pausa | 0,04 s | 0,05 s | 0,05 s | 0,01 s |
| Sottotitoli su volti/schermi | 0 fot. | 0 fot. | 0 fot. | 0 fot. |
| Sottotitoli: bordo basso max | 1412 px | 1503 px | 1503 px | 1503 px |
| Mani oltre 0,05 cm dentro gli oggetti | 0 su 685 | 0 su 1033 | 0 su 555 | 0 su 600 |
| Immagine ferma più lunga sotto la voce | 0,30 s | 0,43 s | 0,70 s | 0,33 s |

Il bordo basso a 1503 px è l'entrata del sottotitolo (0,12 s, 10 px più in basso); a regime il limite è 1493 px.
<!-- /TABELLA -->

Strumenti: `ffprobe`, `ffmpeg ebur128` e `blackdetect` sui file MP4 finali; `tools/qa_audio.py` (Whisper sul mix,
rilevatore di voce, energia sopra 4 kHz, voce sopra il fondo); `tools/attacchi.py` (attacco reale della voce sotto ogni
sottotitolo); `tools/qa_frames.py` (mani e sottotitoli su ogni fotogramma). I fotogrammi sono stati controllati su
fogli di provini e strisce consecutive.

**Non eseguiti**: non ho guardato i film in movimento né li ho ascoltati (recitazione, ritmo, naturalezza della voce e
musica vanno giudicati da te); nessuna prova sul telefono né dentro Instagram o TikTok (le zone sicure sono stimate con
il limite di 1500 px per i sottotitoli); nessun test con un pubblico e nessuna previsione di risultati.

## Correzioni dell'ultima passata

- EP04: presa A3 più sospesa, musica più bassa, sottotitolo «hai sempre delle ottime intenzioni» allineato
  all'attacco reale (era 0,29 s in anticipo).
- EP05, EP06, EP07: sottotitoli alzati in sette inquadrature che scendevano fino a 1511–1550 px; rifatti solo quei
  fotogrammi e ricontrollate le sovrapposizioni (in EP07 il telefono di «oggi_spesa» è salito di 25 px per non toccare
  il sottotitolo).
- EP06: la scritta «Suona tra…» ora segue l'ora sulle rotelle (l'errore era coperto dalla mano: immagine invariata).
- EP07: l'amico non mastica più nel primo piano (nella scena prima non riesce ad aprire il tramezzino); nel «pranzo»,
  dopo essersi arreso, riprende la linguetta e si trascina davanti il tramezzino chiuso (prima le mani restavano
  quasi ferme per 0,7 s sotto la voce), con due piccoli effetti per quel gesto; l'ombra del tramezzino ha ora la sua
  forma triangolare (era un rettangolo che sporgeva come una macchia grigia); variante del video senza la riga della
  lista d'attesa.
- EP05, file di controllo: il `controllo-fotogrammi.json` salvato nel commit precedente leggeva misure vecchie
  (precedenti alle correzioni) per tre inquadrature, a causa dell'ordine dei file di misura. Rifatti quei
  fotogrammi (372–426, 546–655, 1012–1159): immagini identiche pixel per pixel, quindi il video era già giusto;
  ora il controllo riporta 0 mani oltre soglia e nessun fotogramma misurato due volte in nessun episodio.

## Difetti residui

- **EP07**: il contenitore ha la ricetta che nel piano vero è il pranzo di giovedì 17, mentre l'app è a mercoledì 16
  (leggibile solo fermando l'immagine; la correzione richiede di ricatturare l'app). Le prese sulle linguette non sono
  misurate come contatti. L'amico condivide il corpo di Luca. Whisper sul mix aggiunge una seconda volta le prime
  quattro parole (allucinazione: sui primi 6 s isolati la trascrizione è unica e corretta).
- **EP06**: la presa delle chiavi non è misurata (mazzo disegnato in piano).
- **EP05**: 30 piccoli effetti dei post-it in 1,75 s, fitti; interfacce della giornata generiche (non sono Mina).
- **EP04**: code di frase basse sotto la musica in due finestre (−7,9 e −6,9 dB); braccio dritto dal basso nei dettagli
  dello scaffale.
- **Tutti**: musica ed effetti sintetizzati; sottotitoli bruciati (versione senza: `?sub=0`).

## Differenze rispetto al brief

- **Lista d'attesa**: la riga facoltativa dell'EP07 c'è, ma la lista non è ancora aperta (nessuna raccolta di email):
  per pubblicare prima dell'apertura c'è `MINA_007_Ma_tu_come_fai_senza_lista.mp4`.
- **Chiusura**: «Mina.» è il logo, non un testo ripetuto accanto a «Un pensiero in meno.»; 1,8 s (EP04–EP06), 2,0 s
  (EP07, per la riga in più).
- **Nomi dei file**: quelli reali sono in tabella (il piano iniziale ne indicava di diversi; aggiornato).
- **Audio**: musica ed effetti sintetizzati, nessuna libreria di campioni con licenza verificata.
- Nessuna pubblicazione, nessun invio, nessuna modifica all'app Mina.
