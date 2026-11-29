# Mina, la mascotte dell'app

Mina è la borsetta della spesa dell'app, nella versione **V3**: una mascotte 2D ricostruita sulla scheda «Mascotte 2D –
Reference Ufficiale», con un rig delle braccia a curva, un volto parametrico e una libreria di animazioni. Sostituisce
Mina C ovunque: schermate, animazioni, icone e splash. Documentazione tecnica completa, sorgente a livelli, tavole e
video: [`mascotte-v3/`](mascotte-v3/README.md).

## Com'è fatta

- **Borsa a sacchetto** color crema, più larga che alta, con la base un poco più larga e l'apertura in alto con un
  leggero avvallamento. Contorno verde scurissimo, colori piatti e una sola ombra morbida sul fondo.
- **Manico verde** e, nella borsa, pane, pomodoro, carota con il ciuffo e lattuga.
- **Viso:** occhi ovali pieni, guance rosa, bocca semplice. Occhi felici e occhiolino per le espressioni.
- **Arti:** braccia verdi a curva con spessore costante, mani a muffola (anche pugno e indice teso), gambe corte e scarpe
  arrotondate.
- **Mina Chef:** la stessa figura, con cappello da chef calzato sulla testa, grembiule con la foglia del marchio e
  cucchiaio di legno. Compare solo in ricette e cucina.

## Dove vive nel codice

| File | Cosa contiene |
| --- | --- |
| `src/ui/mascot/v3/art.ts` · `face.ts` · `rig.ts` · `scene.ts` · `geometry.ts` | Disegno a parti separate, volto, rig (braccia, gambe, corpo) e scena vettoriale |
| `src/ui/mascot/v3/poses.ts` · `clips.ts` · `motion.ts` · `director.ts` | Espressioni, pose, 12 animazioni, curve e macchina a stati |
| `src/ui/mascot/v3/MinaV3.tsx` | Componente animato (`MinaV3`) e posa ferma (`MinaV3Pose`) |
| `src/ui/mascot/poseMap.ts` | Le 27 pose storiche delle schermate → stati V3 e variante Chef |
| `src/ui/mascot/Mina.tsx` | Ingresso usato dalle schermate (`MinaMascot`, `MinaBadge`, `MINA_RATIO`) |
| `src/ui/mascot/MinaAnimated.tsx` | Variante per stati di recitazione |
| `src/ui/mascot/MinaChefTransform.tsx` | Mina che diventa Mina Chef |
| `app/mina.tsx` | Pagina di prova (non collegata): tutti gli stati, pose ed espressioni |

**Nessun id SVG.** Niente gradienti né clipPath: sul web un id ripetuto in pagina rende Mina trasparente. Un test lo
verifica per ogni posa.

**Dimensioni.** `size` è la larghezza della figura a riposo; l'altezza è `MINA_RATIO` × `size` (1,17). Mani alzate,
trattini e cappello possono uscire da questo riquadro e non vengono ritagliati.

## Pose delle schermate

Le schermate chiedono le pose per nome, come prima; `poseMap.ts` le traduce in uno stato V3.

| Pose | Stato V3 |
| --- | --- |
| `neutral`, `sleepy`, `calendar`, `shopping`, `pantry` | riposo |
| `welcome`, `wave`, `goodbye`, `waveLeft` | saluto destro o sinistro (il benvenuto fermo è a riposo) |
| `pointing`, `explaining`, `reminder` | indica a destra |
| `happy`, `satisfied`, `savings`, `jumping` | felice (saltello) |
| `success`, `lifting` | successo |
| `thinking`, `empty`, `missing` | pensierosa |
| `concerned` | preoccupata |
| `cooking`, `recipe`, `checklist` | Mina Chef |
| `mixing` | Mina Chef, caricamento (sistema gli ingredienti) |
| `serving` | Mina Chef, indica |

Nelle pose normali Mina non tiene più telefono, lista o altri oggetti: la reference non li prevede.
`concerned` è gentile (sopracciglia ferme, goccia): si usa per errori e avvisi, **mai in Home**, dove Mina resta allegra.

## Animazioni

Dodici stati: riposo, saluto destro e sinistro, indica a destra e a sinistra, felice, pensierosa, preoccupata,
caricamento, successo, reazione al tocco, Mina Chef. Durate, regole di interruzione e uscita sicura sono nella
documentazione V3.

- **Una sola Mina animata per ruolo:** la Mina principale di una schermata resta viva (respiro, battito, sguardo che
  vaga); le Mine secondarie fanno il gesto e poi si fermano, senza ciclo attivo.
- **Entrata:** il gesto della posa parte quando Mina compare; `animated={false}` la mostra già ferma.
- **Intro:** Mina esce dal basso e fa un saluto più breve; finisce a riposo, così coincide con quella del Benvenuto.
- **Caricamento:** Mina Chef sistema gli ingredienti per il tempo del calcolo vero, senza percentuali e senza attese
  aggiunte; si ferma appena finisce il calcolo.
- **Tocco** (`interactive`): sorpresa, piccolo «boing» e sorriso; ignorato durante un gesto.
- **«Riduci movimento»:** una sola posa ferma per stato. L'app si ferma anche quando la schermata non è in primo piano
  o va in background.

Anteprima nella demo web: `/mina` (tutti gli stati), `?stato=greeting`, `&chef=1`, `&lento=3`, `&regia=1`.

## Dove compare

Le schermate usano le stesse pose di prima. Mina non copre mai le informazioni principali, non parla di continuo e non
è un chatbot: reagisce a eventi già esistenti con regole fisse (`src/ui/mascot/director.ts`).

- **Home:** saluta nel banner e resta allegra.
- **Questionario:** saluta all'inizio; in alcuni passi reagisce alle scelte con una frase breve. Compare solo se c'è
  spazio sotto le risposte: non copre mai pulsanti o scelte.
- **Caricamento della settimana:** Mina Chef sistema gli ingredienti; se il calcolo si bloccasse, dopo 20 secondi il
  caricamento si chiude con un avviso.
- **Spesa:** tiene il titolo e festeggia una sola volta, a lista completata (nessun gesto a ogni spunta).
- **Ricette:** diventa Mina Chef alla prima apertura.
- **Modalità Cucina:** Mina Chef reagisce al passaggio.
- **Dispensa:** pensierosa o preoccupata sugli avvisi.

## Immagini per grafica e video

`npm run mascot:export` rigenera in `docs/mascotte-v3/`: sorgente SVG a livelli per posa, PNG da 1024 px, tavole di pose
ed espressioni e fotogrammi di controllo di ogni animazione. `npx tsx scripts/brand/icons.ts` rigenera icone e splash
dalla stessa Mina.
