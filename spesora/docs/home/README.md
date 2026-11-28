# Home — riproduzione della reference approvata

28 novembre 2026. Branch `claude/bold-darwin-lfb2pr`. Codice: `app/(tabs)/index.tsx`, forme in `src/ui/mina/HomeArt.tsx`.

## Cosa è cambiato

La Home ora segue la composizione della reference (`riferimento/home_reference.webp`), dall'alto in basso:

1. **Intestazione.** Logo Mina, notifiche e impostazioni in due riquadri salvia arrotondati. La data passa nel banner.
2. **Banner verde di benvenuto** (`WelcomeBackdrop`):
   - fondo salvia tenue, con il bordo superiore ondulato: alto a sinistra, avvallamento al centro, di nuovo alto dietro Mina;
   - due onde più scure in basso: un lobo a sinistra e la collina su cui appoggia Mina;
   - a sinistra la data breve, il saluto grande con i trattini arancioni e il sottotitolo sul pasto vero («Ecco il tuo pranzo di
     oggi.», «…la tua cena di domani.»), con il tratto arancione;
   - a destra Mina 2.0 (borsetta) grande, con manico e braccia mai tagliati: è ritagliato solo il fondo, non la mascotte.
3. **Card del pasto:**
   - foto a tutta larghezza in alto, leggermente ingrandita perché il piatto riempia la card;
   - la superficie della card risale sulla foto con il **bordo curvo** della reference (`PhotoCurve`, misurato colonna per
     colonna): alto a sinistra, S verso il punto più basso a circa due terzi, poi risale appena;
   - sotto: etichetta del pasto, nome, tempo e porzioni a sinistra, «Cucina ora» a destra;
   - se il titolo non sta in 3 righe o la riga dei tempi non ci sta intera (nomi lunghi, tedesco, schermi stretti), il titolo
     va a tutta larghezza e tempi e pulsante sotto.
4. **Riga «Ingredienti»:** cestino, stato vero dalla dispensa (mancanti o tutto in casa, stima) e poi una spunta o il numero
   dei mancanti.
   - Se manca qualcosa apre la spesa, altrimenti gli ingredienti della ricetta.
5. **«La tua settimana»:** riquadro pesca con il calendario e l'onda in basso. Apre la settimana.
6. **«Lista della spesa»:** riquadro salvia con il carrello. Apre la spesa del giorno.
7. **Barra in basso originale:** Oggi, Settimana, Spesa, Dispensa, Ricette (invariata).

Sotto i riquadri compaiono, solo quando servono, i blocchi che hanno una funzione: avvisi sui pasti senza ricetta,
preparazioni per domani, «Com'è andata?» per confermare i pasti passati.

Tolti perché descrittivi o doppi:
- la fila dei giorni (c'è il riquadro «La tua settimana»);
- «Poi, cena: …»;
- il riquadro Dispensa (è nella barra in basso);
- la stima della spesa settimanale (è nella pagina Spesa).

Invariati: funzioni, navigazione, dati delle ricette, mascotte ufficiale, stile dei pulsanti. «Cucina ora» usa la misura
compatta già esistente del pulsante dell'app: 146 × 44 pt, quella della reference.

## Spazio vuoto in fondo alla Home (corretto)

- **Era reale**, non un effetto dell'anteprima: a 390×844 restavano circa 120 pt vuoti tra i riquadri e la barra in basso.
- **Causa:** tutti i blocchi avevano un'altezza fissa (somma dei contenuti) e la pagina non distribuiva l'altezza che
  avanza sugli schermi alti; in più c'erano 56 pt di margine in fondo. Aree sicure e barra in basso erano corrette.
- **Correzione:** la pagina occupa almeno tutta l'altezza visibile (`Screen fill`) e la foto del piatto cresce per
  prendere lo spazio libero (dal minimo della reference fino al doppio); il margine in fondo è 16 pt. Il bordo curvo è
  ancorato al fondo della foto, quindi non si deforma. Sugli schermi bassi nulla cambia: si scorre.
- Prova su tre schermi: `home_tre_schermi.jpg` (375×667, 390×844, 430×932).

## Forme senza deformazioni

Tutte le misure sono prese dalla reference (941 px di larghezza, circa 2,41 px per punto) in uno spazio di 900 unità per la
larghezza della card. Le forme si disegnano con scala **uniforme** (k = larghezza reale / 900), quindi le curve hanno le
stesse proporzioni su ogni telefono:
- nel banner, le onde in basso sono ancorate al fondo e il bordo ondulato alla cima, così il banner può crescere con i testi
  lunghi senza stirarle;
- nessun id SVG (vedi il problema della Mina trasparente sul web).

## Confronto con la reference (390 pt di larghezza)

`confronto_reference_app.jpg` mette affiancate reference, app reale, sovrapposizione al 50% e contorni della reference in
rosso sull'app. Script: `scripts/screenshots/compare-home.py`.

| Misura | Reference | App |
| --- | --- | --- |
| Banner: inizio / fine | 66 / 194 pt | 65 / 190 pt |
| Card del pasto: inizio | 206 pt | 208 pt |
| Etichetta «Pranzo»: inizio | 374 pt | 374 pt |
| «Cucina ora»: larghezza × altezza | 146 × 42 pt | 146 × 44 pt |
| Riga ingredienti: altezza | 51 pt | 52 pt |
| Riquadri rapidi: altezza | 72 pt | 74 pt |
| Spazio tra i blocchi | 10–13 pt | 12 pt |

**Differenze che restano, volute:**
- **Ricetta e data.** La ricetta del giorno nel confronto è un'altra («Crostoni con cavolo nero e cannellini», titolo su 3
  righe invece di 2), quindi la card è più alta di una riga. Anche la data è diversa.
- **Foto.** Le immagini delle ricette sono le illustrazioni dell'app, non fotografie.
- **Logo e barra in basso:** quelli ufficiali dell'app (la richiesta era di mantenere la barra originale).
- **Cuore e «…» sulla foto.** Preferita e altre azioni (cambia ricetta, sposta, segna come cucinato) sono funzioni
  esistenti: restano, piccole, in alto a destra.
- **Riga ingredienti.** Nel confronto mancano 3 ingredienti, quindi l'app mostra «Ti mancano 3 ingredienti» e il numero
  invece della spunta.
  - Nessun dato inventato: la frase «Quasi tutto disponibile» della reference non corrisponde a un calcolo dell'app.
- **Espressione di Mina.** Dopo il saluto Mina guarda preoccupata il pasto perché mancano ingredienti (regia già
  esistente). Negli screenshot con «Riduci movimento» è ferma in quella posa.

## Animazione

`home_saluto_mina.mp4` (7 s, app reale, animazioni attive) e `saluto_fotogrammi.jpg`. In circa 3 secondi:
1. Mina entra e saluta con il braccio alzato, accanto ai trattini arancioni;
2. torna a riposo;
3. guarda il pasto preoccupata, perché mancano ingredienti.

Con «Riduci movimento» non c'è il gesto.

## Lingue e schermi

`home_6_lingue.jpg` e `screenshot/` contengono la Home in it, en, es, de, fr e pt-BR, a tre dimensioni: 390×844, 375×667
e 430×932.
- **Saluto.** La dimensione si adatta alla lunghezza («Buongiorno!», «Hallo!», «Salut !»). Il sottotitolo può andare su
  2 righe e allora il banner cresce.
- **Titoli dei riquadri.** Stesso corpo nei due riquadri, il più grande con cui entrambi stanno in 2 righe.
- **Controllo automatico** (`misure.json`, generato da `capture-home.cjs`): 0 testi tagliati con «…», 0 errori di pagina in
  tutte le 18 combinazioni.
- **375×667.** Banner, card, riga ingredienti e l'inizio dei riquadri entrano nel primo schermo; il resto si raggiunge
  scorrendo.

## Come rifare le prove

1. Esporta l'app per il web:

   ```bash
   npx expo export -p web --output-dir <cartella>/web
   ```

2. Servi `<cartella>/web` con un server statico che rimandi le rotte a `index.html`.
3. Cattura la Home:

   ```bash
   node scripts/screenshots/capture-home.cjs http://localhost:8131 <uscita> 12:15 it,en,es,de,fr,pt-BR
   ```

4. Confrontala con la reference:

   ```bash
   python3 scripts/screenshots/compare-home.py docs/home/riferimento/home_reference.webp <uscita>/it_390x844.png confronto.jpg
   ```

Non provato su telefono reale (iOS e Android): le prove sono sulla demo web con Chromium.
