/**
 * EP03 «Il frigo pieno» (Format B, problema → soluzione) — una sola linea temporale per immagini, musica, effetti e
 * voce. 100 BPM come EP01 ed EP02: un tempo = 0,6 s. I tagli cadono su un tempo o su mezzo tempo.
 * Formato verticale 1080×1920, 30 FPS. Aggancio narrativo e visivo dal primo fotogramma (lo sportello si sta già
 * aprendo sul frigo pieno), nessuna presentazione del protagonista o del marchio.
 */
export const BPM = 100;
export const BEAT = 60 / BPM;
export const BAR = BEAT * 4;
export const FPS = 30;
const b = (n) => +(n * BEAT).toFixed(4);

/** Inquadrature: [id, inizio in tempi, scena, descrizione]. */
const S = [
  // 1 · il frigo pieno
  ['apre', 0, 1, 'Dall\'interno del frigo pieno: lo sportello si sta aprendo, la luce sul volto di Luca'],
  ['ripiani', 3, 1, 'Soggettiva: i ripiani pieni; la mano esita tra yogurt, formaggio, uova e si ritira'],
  ['indeciso', 5, 1, 'Campo medio di lato: guarda in basso, in alto, si gratta la testa'],
  // 2 · la ricerca
  ['cerca', 7, 2, 'Telefono: scrive «ricetta veloce», tocca il primo risultato'],
  ['mancano', 10, 2, 'Telefono: la ricetta; due ingredienti mancano (menta, pecorino)'],
  ['guarda', 13, 2, 'Primo piano: guarda il frigo pieno, impassibile'],
  ['altra', 14.5, 2, 'Telefono: indietro, un\'altra ricetta, un\'altra ancora; l\'ora corre'],
  ['stanco', 17.5, 2, 'Primo piano: la testa appoggiata allo sportello, sospiro (silenzio)'],
  // 3 · Mina
  ['idea', 19, 3, 'Primo piano: la domanda del narratore, lo sguardo si accende, apre Mina'],
  ['oggi', 21, 3, 'Schermata vera: Oggi, la cena di stasera, «Hai tutto in casa»; il pollice tocca la cena'],
  ['ricetta', 25, 3, 'Schermata vera: la ricetta, gli ingredienti «in dispensa»'],
  ['prende', 29, 3, 'Soggettiva (rima con i ripiani): prende salsiccia e funghi senza esitare; lo sportello si chiude'],
  // 4 · più tempo per te
  ['piatto', 32, 4, 'Dall\'alto: pasta funghi e salsiccia'],
  ['mangia', 33.5, 4, 'Luca mangia tranquillo, il telefono a faccia in giù'],
  // chiusura
  ['finale', 37.5, 5, 'Mina V3, logo e «Un pensiero in meno.»'],
];
export const END = b(42.5);
export const SHOTS = S.map(([id, beat, scene, what], i) => ({ id, scene, what, t0: b(beat), t1: i + 1 < S.length ? b(S[i + 1][1]) : END }));
export const DUR = END;

export function shotAt(t) {
  for (let i = SHOTS.length - 1; i >= 0; i--) if (t >= SHOTS[i].t0) return { ...SHOTS[i], i, u: t - SHOTS[i].t0, d: SHOTS[i].t1 - SHOTS[i].t0 };
  return { ...SHOTS[0], i: 0, u: t, d: SHOTS[0].t1 };
}
export const T = Object.fromEntries(SHOTS.map((s) => [s.id, s.t0]));
