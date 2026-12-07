# Mina Originals · Format ufficiali e regole creative permanenti

In vigore dall'EP03 per tutta la produzione social di Mina.

## Format

- **Format A — cortometraggi narrativi cinematografici**: problemi quotidiani, ironia situazionale, l'app entra nella
  storia in modo naturale (come EP01 ed EP02).
- **Format B — brevi video problema → soluzione**: dinamici, mostrano come funziona davvero Mina, senza sembrare spot
  pubblicitari tradizionali (primo episodio: EP03 «Il frigo pieno», 25,5 s).

## Baseline approvata (invariata)

Stesso Luca (`luca-concepts/src/model.js`, `draw2d.js`), stesso character design, stessa voce maschile italiana del
narratore (VoxCPM2, riferimento «voce V7»), stesso sistema di animazione (`test-animazione/src/anim.js`,
`episodio-01/src/kit.js`, `episodio-02/src/kit2.js` e `common.js`), guide Lemo-Opuscar, stessa resa (pagina con
`render(t)` → Chromium → PNG → H.264), 1080×1920, 30 FPS.

## Regole creative permanenti

1. Aggancio narrativo e visivo entro i primi 3 secondi.
2. Nessuna introduzione del protagonista o del marchio.
3. Un solo problema centrale per video.
4. Ironia naturale, mai battute forzate.
5. Movimenti e inquadrature motivati.
6. Sottotitoli moderni, leggibili e dinamici.
7. Nessuna promessa relativa a funzionalità non implementate.
8. Mostrare esclusivamente l'interfaccia autentica di Mina.
9. Nessuna seconda voce: Luca rimane muto.
10. Narratore espressivo, con cambi di intenzione e ritmo.
11. Nessun rumore bianco o effetto sonoro ripetitivo.

## Come si verificano (misure, non ascolto)

- Regola 1: istante del primo movimento e del primo attacco della voce (energia della traccia del narratore).
- Regola 6: tempi di ogni parola dalla voce posata (Whisper + attacco reale), blocchi di 2–3 parole.
- Regola 8: le schermate di Mina sono catture dell'app vera (build web di `spesora/`, non modificata), con uno stato
  ottenuto usando l'app; nessuna schermata di Mina disegnata a mano.
- Regola 9: rilevatore di voce (Silero VAD) su musica ed effetti: 0 s di voce attesi.
- Regola 10: altezza (semitoni) e velocità (sillabe/s) per frase della presa scelta.
- Regola 11: energia sopra 4 kHz di effetti e musica, livello degli effetti fuori dagli eventi (silenzio digitale),
  numero e varietà degli effetti.
