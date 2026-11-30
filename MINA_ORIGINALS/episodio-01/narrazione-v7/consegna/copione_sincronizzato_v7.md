# EP01 — Copione sincronizzato V7 (unico narratore)

Voce: un solo narratore maschile italiano, una sola identità vocale (stessa generazione, un'unica presa per tutto il racconto). Luca non parla, Mina non parla, nessuna seconda voce. Le note di recitazione non sono pronunciate.

| Tempo | Frase | Testo narrato |
|---|---|---|
| 00:02,65 – 00:10,29 | B1.0 | Luca è un universitario fuori sede. Ha un talento particolare: incastra mille impegni in una sola giornata. |
| 00:10,55 – 00:18,09 | B2.0 | Lezioni, laboratorio, appuntamenti, lavoro… A guardare la sua agenda, viene voglia di tornare a dormire. |
| 00:18,35 – 00:19,55 | B3.0 | Finalmente a casa! |
| 00:20,00 – 00:22,66 | B3.1 | Ma aspetta… la cena? |
| 00:22,95 – 00:25,59 | B3.2 | Possibile che ogni sera debba diventare un problema? |
| 00:25,80 – 00:29,22 | B4.0 | Questa richiede un'ora, quella mezzo supermercato… |
| 00:29,45 – 00:33,45 | B4.1 | Luca, ormai cercare una ricetta è diventato un secondo lavoro! |
| 00:34,40 – 00:34,96 | B5.0 | Oh! |
| 00:35,40 – 00:36,76 | B5.1 | Ecco la notifica di Mina. |
| 00:37,15 – 00:38,15 | B5.2 | Pasta e broccoli. |
| 00:38,55 – 00:40,49 | B5.3 | La cena era già in programma! |
| 00:41,00 – 00:48,40 | B6.0 | Pochi ingredienti, una ricetta da seguire e finalmente Luca cucina, invece di guardare qualcuno cucinare. |
| 00:48,80 – 00:52,66 | B7.0 | La cena è pronta. E la serata è ancora tutta sua. |
| 00:53,00 – 00:53,60 | B8.0 | Mina. |
| 00:54,15 – 00:55,21 | B8.1 | Un pensiero in meno. |

Suono della notifica di Mina: 00:33,60 (prima del «Oh!» del narratore a 00:34,40).

## Perché la V6 sembrava avere un secondo personaggio
La voce della V6 era costruita da 8 generazioni separate, ciascuna con una propria descrizione di timbro/stile e un proprio seed: ogni blocco nasceva come una voce leggermente diversa. Similarità tra blocchi misurata (stessa persona > 0,95): B3–B4 0,74, B3–B5 0,78, B4–B7 0,80, B4–B8 0,81, B5–B8 0,82. In musica ed effetti non c'era parlato. In più alcune battute («Aspetta!», «Ma certo, Mina!», «Oh!») erano scritte come battute di Luca.

## V7
Tutto il copione generato in una sola chiamata, con una sola istruzione di voce; poi solo ritagli nei silenzi, guadagno e dissolvenze di 20 ms: nessun cambio di velocità o di intonazione. Similarità tra le frasi della traccia finale: 0,86–0,98 (tipicamente 0,92–0,98).
