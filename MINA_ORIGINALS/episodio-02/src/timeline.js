/**
 * EP02 «Quando fai la spesa senza una lista» — una sola linea temporale per immagini, musica, effetti e voce.
 * 100 BPM come l'EP01: un tempo = 0,6 s, una battuta = 2,4 s. I tagli cadono su un tempo (o mezzo tempo nei
 * montaggi rapidi). Formato verticale 1080×1920, 30 FPS.
 */
export const BPM = 100;
export const BEAT = 60 / BPM;
export const BAR = BEAT * 4;
export const FPS = 30;
/** Istante in tempi (beat) dall'inizio. */
const b = (n) => +(n * BEAT).toFixed(4);

/** Inquadrature: [id, inizio in tempi, scena, descrizione]. */
const S = [
  // 01 · dovevo comprare due cose
  ['porte', 0, 1, 'Dettaglio: le porte automatiche si aprono'],
  ['entra', 2.5, 1, 'Campo medio: Luca entra sicuro spingendo il carrello vuoto (tracking laterale)'],
  ['vuoto', 6, 1, 'Dall\'alto: il cestello del carrello vuoto'],
  ['pieno', 8.5, 1, 'Anticipazione (match cut): lo stesso cestello stracolmo'],
  ['ritorno', 10.5, 1, 'Ritorno: Luca tranquillo con il carrello vuoto entra in corsia'],
  // 02 · le offerte
  ['corsia', 12, 2, 'Tre quarti: Luca cammina lungo la corsia (parallasse)'],
  ['biscotti', 14, 2, 'Dettaglio: biscotti in offerta'],
  ['occhi', 15.5, 2, 'Mezzo primo piano: gli occhi si illuminano'],
  ['presa', 17, 2, 'Campo medio: allunga la mano, prende, solleva, porta al carrello'],
  ['dentro', 19.5, 2, 'Dall\'alto: la confezione appoggiata nel carrello'],
  ['patatine', 21, 2, 'Dettaglio: patatine in offerta'],
  ['anche', 22, 2, 'Mezzo primo piano: «Anche questi?»'],
  ['accumulo', 23.5, 2, 'Dall\'alto: montaggio dell\'accumulo'],
  ['colmo', 25.5, 2, 'Campo medio, dolly-out: il carrello ormai pieno'],
  // 03 · il momento della verità
  ['nastro', 28, 3, 'Dettaglio: i prodotti sul nastro'],
  ['scanner', 30, 3, 'Dettaglio: lo scanner legge'],
  ['display', 31, 3, 'Il display completa il totale'],
  ['reazione', 33, 3, 'Mezzo primo piano: la sorpresa di Luca'],
  ['scontrino', 35.5, 3, 'Lo scontrino esce dalla stampante'],
  ['incredulo', 36.5, 3, 'Luca guarda lo scontrino, incredulo'],
  // 04 · tutto tranne la cena
  ['borsa', 39, 4, 'Transizione: la borsa della spesa passa davanti alla camera'],
  ['tavolo', 40, 4, 'Luca appoggia le borse sul tavolo'],
  ['estrae', 42, 4, 'Montaggio: i prodotti escono dalle borse'],
  ['alto', 44, 4, 'Dall\'alto: il tavolo pieno di snack'],
  ['frigo', 46, 4, 'Luca apre il frigorifero'],
  ['interno', 48, 4, 'Dall\'interno del frigo verso Luca'],
  ['sconsolato', 50.5, 4, 'Mezzo primo piano: sconsolato verso la camera'],
  // 05 · e se organizzassimo prima la spesa?
  ['solleva', 54, 5, 'Match cut: la stessa borsa sollevata prima della spesa successiva'],
  ['consulta', 55.5, 5, 'Luca consulta il piano sul telefono'],
  ['settimana', 57, 5, 'Schermata vera: la settimana di Mina'],
  ['lista', 59.5, 5, 'Schermata vera: la lista della spesa'],
  ['soddisfatto', 61.5, 5, 'Reazione soddisfatta'],
  // 06 · prendi, spunti, fatto
  ['lista2', 63, 6, 'Campo medio: in corsia con la lista'],
  ['spalla', 65, 6, 'Da dietro la spalla: il telefono leggibile'],
  ['broccolo', 66.5, 6, 'Dettaglio: il broccolo indicato'],
  ['prende', 67.5, 6, 'Luca prende il broccolo e lo mette nel carrello'],
  ['spunta', 69.5, 6, 'Il pollice spunta la voce (schermata vera)'],
  ['pasta', 71, 6, 'Match cut: la pasta, presa e spuntata'],
  ['ripassa', 73.5, 6, 'Passa davanti agli stessi biscotti, sorride e prosegue'],
  // 07 · finalmente una spesa utile
  ['piano', 77, 7, 'Gli ingredienti sul piano della cucina'],
  ['cuoce', 79, 7, 'Montaggio breve della preparazione'],
  ['piatto', 81, 7, 'Il piatto pronto'],
  ['tavola', 82.5, 7, 'Luca soddisfatto a tavola'],
  // chiusura
  ['finale', 87, 8, 'Mina V3, logo e «Un pensiero in meno.»'],
];
export const END = b(92);
export const SHOTS = S.map(([id, beat, scene, what], i) => ({ id, scene, what, t0: b(beat), t1: i + 1 < S.length ? b(S[i + 1][1]) : END }));
export const DUR = END;

/** Inquadratura al tempo t. */
export function shotAt(t) {
  for (let i = SHOTS.length - 1; i >= 0; i--) if (t >= SHOTS[i].t0) return { ...SHOTS[i], i, u: t - SHOTS[i].t0, d: SHOTS[i].t1 - SHOTS[i].t0 };
  return { ...SHOTS[0], i: 0, u: t, d: SHOTS[0].t1 };
}
export const T = Object.fromEntries(SHOTS.map((s) => [s.id, s.t0]));
