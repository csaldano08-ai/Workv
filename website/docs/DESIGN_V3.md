# Waitlist Mina — design V3: decisioni artistiche

Riferimento: il concept approvato (ricchezza cromatica, decorazioni, spazi pieni). Adattato, non copiato: niente
foto, niente piante e barattoli realistici; solo forme vettoriali leggere disegnate nello stile dell'app.

## Cosa resta identico

Logo vero, mascotte Mina V3 (fotogrammi della regia dell'app), Nunito, schermate vere dell'app, testi, modulo,
modalità demo/produzione/chiusa, predisposizione Brevo, CSP e intestazioni di sicurezza, IT/EN, accessibilità.
Nessun file dell'app modificato.

## Scelte

- **Meno beige.** Fondo in bianco caldo luminoso (`#FFFCF7`); hero in velatura menta → lime; il crema resta solo nei
  dettagli. Il colore entra anche negli sfondi: grandi forme organiche menta e lime, un sole tenue (giallo caldo).
- **Palette del marchio.** Verde Mina per titoli e azioni, verde più luminoso per l'accento del titolo, arancio del
  cestino del logo (`#F59B0C`) per sottolineature, scintille e il pulsante della chiusura, lime delle scintille del
  logo, pesca e corallo tenui per le schede.
- **Hero più ricco ma ordinato.** Rametti che scendono dagli angoli, ciuffo di foglie a sinistra, sottolineatura
  arancio sotto l'ultima parola del titolo, tre etichette con icone (pianifica, spesa, cucina), campo email con
  icona, pulsante con freccia. A destra: i due telefoni con le schermate vere su un disco chiaro, appoggiati su una
  tovaglia a quadretti verdi, con pomodoro, mezzo pomodoro e basilico; il foglietto adesivo «Pianifica · Spesa ·
  Cucina» (tradotto in inglese); la mascotte davanti ai telefoni, con una scintilla lime, che saluta all'avvio.
- **Funzionalità.** Tre schede di colore diverso (menta/verde, giallo sole, pesca/corallo), ognuna con la propria
  icona e i suoi dettagli: foglie e scintilla (pianificazione), carota e basilico (spesa), cappello da chef, cucchiaio
  di legno e pasta corta (ricette). I telefoni escono dal bordo basso della scheda; nessuna decorazione copre testi o
  schermate (spazio riservato a destra dei titoli).
- **Chiusura.** Fascia verde intenso con forme organiche più chiare, mascotte grande, foglie, carota, pomodoro,
  testo bianco «Mina. / Un pensiero in meno.», riga di accompagnamento e pulsante arancio ad alto contrasto (testo
  scuro su arancio).
- **Movimento.** Ingresso morbido dei telefoni e del foglietto, foglie che ondeggiano piano, foglietto che galleggia,
  respiro della mascotte. Tutto spento con «riduci movimento».
- **Mobile progettato a parte.** Modulo subito dopo il titolo (le etichette delle funzioni passano sotto il modulo per
  non spingerlo fuori dalla prima schermata); telefoni, foglietto, mascotte e ingredienti ridimensionati; foglie solo
  negli angoli; nessuno scorrimento orizzontale da 320 a 1440 px.

## Tecnica

Decorazioni in `src/components/Deco.astro` (SVG in linea, senza attributi `style`, compatibili con la CSP senza
`unsafe-inline`); icone di campo e pulsante come immagini `data:` nel CSS (ammesse da `img-src`). Nessuna libreria,
nessuna immagine stock, nessuna emoji.
