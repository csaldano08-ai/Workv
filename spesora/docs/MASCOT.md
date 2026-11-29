# Mina, la mascotte dell'app

> **Mina V3 in approvazione.** Un prototipo 2D animabile (rig con braccia a curva, volto parametrico, libreria di
> animazioni e macchina a stati) è nella pagina isolata `/mina-v3`: vedi [`mascotte-v3/`](mascotte-v3/README.md).
> Finché non viene approvato, l'app continua a usare Mina C, descritta qui sotto.

Mina è la borsetta della spesa dell'app, nella versione **concept C**, scelta e approvata a novembre 2026 (schede,
rig e prove in [`proposte/concept/`](proposte/concept/README.md)). Sostituisce Mina 2.0 ovunque: schermate,
animazioni, icone e splash.

## Com'è fatta

- **Borsa a sacchetto**, tonda e un po' svasata in basso, color crema. **Finitura opaca:** colori pieni e una sola
  ombra morbida in basso a destra per il volume. Niente riflessi lucidi, strisce chiare o contorni scuri.
- **Manico verde** e, sopra, carota, pomodoro e insalata. Foglia del marchio in basso a destra sul corpo.
- **Viso:** occhi grandi con due riflessi, guance rosa, bocca sorridente.
- **Arti:** braccia e gambe verdi a tubo, mani a muffola con il pollice, scarpe verde scuro. Gambe corte.
- **Mina Chef:** la stessa figura con il **cappello da chef grande** (fascia svasata e sbuffo largo) al posto delle
  verdure; il manico resta nascosto sotto il cappello. Compare solo in ricette e cucina.

## Rig

Uno scheletro 2D con sei punti per lato: spalla, gomito, polso, anca, ginocchio, caviglia.
- **Pose:** una posa dice solo dove va la mano. Il gomito lo calcola una cinematica inversa a due segmenti, **sempre
  verso l'esterno**, e il braccio è un tubo morbido che passa esattamente per il gomito. Il braccio non si piega mai al
  contrario e non si spezza.
- **Proporzioni:** braccio e avambraccio hanno lunghezza fissa. Con le mani a riposo le braccia scendono quasi
  distese lungo i fianchi.

## Dove vive nel codice

| File | Cosa contiene |
| --- | --- |
| `src/ui/mascot/minaC/art.ts` | Disegno in SVG: geometria, rig, livelli `base` (ombra, gambe, verdure o cappello, corpo) e `front` (viso, braccia, mani, oggetti, segni), badge |
| `src/ui/mascot/minaC/poses.ts` | Le 27 pose con il loro gesto; i gesti come fotogrammi chiave calcolati dal rig |
| `src/ui/mascot/minaC/MinaC.tsx` | Componente animato e badge |
| `src/ui/mascot/MinaChefTransform.tsx` | Mina che diventa Mina Chef |
| `src/ui/mascot/Mina.tsx` | Ingresso usato dalle schermate (`MinaMascot`, `MinaBadge`, `MINA_RATIO`) |
| `src/ui/mascot/MinaAnimated.tsx` | Variante per stati di recitazione (`minaC/states.ts`) |

**Nessun id SVG.** Niente gradienti né clipPath: sul web un id ripetuto in pagina rendeva Mina trasparente. Luci e
ombre sono copie rimpicciolite della stessa sagoma, quindi restano sempre dentro il contorno. Un test lo verifica per
ogni posa e ogni fotogramma (`src/test/minaC.test.ts`).

**Dimensioni.** `size` è la larghezza della figura a riposo; l'altezza è `MINA_RATIO` × `size` (1,28). Mani alzate,
trattini e cappello possono uscire da questo riquadro: il disegno completo è più largo e non viene ritagliato.

## Pose

I nomi sono quelli di prima, quindi le schermate non sono cambiate. I vecchi nomi italiani (`saluto`, `felice`, …)
restano validi.

| Gruppo | Pose |
| --- | --- |
| Base | `neutral`, `welcome`, `wave`, `waveLeft`, `goodbye`, `explaining`, `pointing` |
| Stati d'animo | `happy`, `success`, `savings`, `jumping`, `satisfied`, `sleepy` |
| Pensiero e avvisi | `thinking`, `empty`, `reminder`, `missing`, `concerned` |
| Con un oggetto in mano | `calendar` (telefono), `shopping` (lista), `lifting` (lista alzata) |
| Mina Chef | `cooking` (mestolo e occhiolino), `recipe`, `mixing` (frusta), `serving` (cloche), `checklist` (cartellina) |

Note:
- `concerned` è gentile: mani alle guance, sopracciglia in su, goccia. Si usa per errori e avvisi, **mai in Home**,
  dove Mina resta sempre allegra.
- `hmm` è una linea appena sorridente, mai una smorfia triste.

## Animazioni

Restano semplici, come deciso:
- **Entrata morbida:** dissolvenza con un piccolo spostamento e un po' di scala.
- **Intro (`emerge`):** Mina sale dal basso con l'intro e saluta con un gesto più breve, che finisce prima che lei
  prenda il suo posto nel Benvenuto: le due Mine coincidono e non si vede uno sdoppiamento.
- **Gesti a fotogrammi chiave:** saluto, felice, pensierosa, indica, mescola… Per ogni gesto il rig calcola 5–6 pose
  intermedie, mostrate una alla volta e nette, senza dissolvenze. Le dissolvenze tra fotogrammi rendevano viso e
  braccia semitrasparenti a metà passaggio e facevano sfarfallare Mina.
- **Cambio posa:** dissolvenza breve dalla posa precedente.
- **Respiro e battito di ciglia:** solo per la Mina principale di una schermata (`idle`). Il battito è netto.
- **Saltello al tocco** (`interactive`): alza le braccia felice, salta e torna in posa.
- **Mina Chef:** guarda in alto, sbuffo di vapore, le verdure spariscono e il cappello scende con un piccolo rimbalzo,
  poi mestolo, occhiolino e saltello (circa 1,4 s).

Tutto gira sul driver nativo (solo opacità e trasformazioni): nessun ridisegno a ogni fotogramma. Con "Riduci
movimento" resta un solo disegno fermo nella posa finale.

Anteprima nella demo web:
- `/mina` mostra tutte le pose;
- `&lento=3` rallenta tutto.

Video dall'app reale: [`proposte/concept/mina_animazioni_app.mp4`](proposte/concept/mina_animazioni_app.mp4),
registrato con `node scripts/screenshots/record-minaC.cjs <url> <cartella>`.

## Dove compare

Le schermate usano le stesse pose di prima. Mina non copre mai le informazioni principali, non parla di continuo e non
è un chatbot: reagisce a eventi già esistenti con regole fisse.

- **Home:** saluta nel banner e resta allegra.
- **Questionario:** saluta all'inizio; in alcuni passi reagisce alle scelte con una frase breve («Perfetto, terrò
  conto dei tuoi gusti!», «Puntiamo su ricette veloci!», «Organizziamo la spesa con attenzione!»). Compare solo se
  c'è spazio sotto le risposte: non copre mai pulsanti o scelte (controllato dallo script delle schermate).
- **Caricamento della settimana:** Mina Chef mescola per il tempo del calcolo vero, senza percentuali e senza
  attese aggiunte; se il calcolo si bloccasse, dopo 20 secondi il caricamento si chiude con un avviso.
- **Spesa:** tiene la lista e festeggia una sola volta, a lista completata (nessun gesto a ogni spunta).
- **Ricette:** diventa Mina Chef alla prima apertura.
- **Modalità Cucina:** Mina Chef reagisce al passaggio.
- **Dispensa:** sorpresa o pensierosa sugli avvisi.

## Immagini per grafica e video

`npm run mascot:export` rigenera:
- la tavola `proposte/concept/minaC_tavola.png`;
- un PNG trasparente da 1024 px per posa in `assets/mascot/minaC/`.

L'app non usa questi file, ma sono lo stesso disegno del codice. `npx tsx scripts/brand/icons.ts` rigenera le icone e
lo splash.
