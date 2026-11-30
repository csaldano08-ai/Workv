/**
 * Una sola linea temporale per immagini, musica, effetti e voce (letta anche da tools/audio.py).
 * 100 BPM: un tempo = 0,6 s, una battuta (4/4) = 2,4 s. I tagli cadono sempre su un tempo.
 */
export const BPM = 100;
export const BEAT = 60 / BPM;
export const BAR = BEAT * 4;
/** Istante della battuta `bar` più `beat` tempi. */
export const at = (bar, beat = 0) => +(bar * BAR + beat * BEAT).toFixed(4);
export const FPS = 30;

/** Inquadrature: inizio in battute/tempi. `src` = da dove arriva (nuova o dal test della Fase 2, con il suo tempo). */
const S = [
  ['sveglia', 0, 0, 'Macro: la sveglia sul comodino, la mano la spegne'],
  ['letto', 1, 0, 'Luca seduto sul letto si stira e sbadiglia'],
  ['denti', 1, 3, 'Allo specchio: lavaggio dei denti'],
  ['acqua', 2, 2, 'Macro: il bicchiere si riempie'],
  ['zaino', 3, 0, 'Macro: libro e portatile nello zaino, cerniera'],
  ['uscita', 3, 2, "Esce di casa: la porta si chiude (stessa inquadratura del rientro)"],
  ['giornata', 4, 2, 'Compressione del tempo: lezioni, laboratorio, biblioteca'],
  ['strada', 5, 2, 'Torna a casa al tramonto, si accendono i lampioni'],
  ['ingresso', 6, 2, 'Sera: rientra e appoggia lo zaino (test Fase 2)'],
  ['frigo', 8, 1, 'Frigo: guarda, esita, richiude (test Fase 2)'],
  ['divano', 10, 1, 'Si lascia cadere sul divano (test Fase 2)'],
  ['ricerca', 11, 2, 'Schermo: ricette, video, altre ricette; il tempo passa'],
  ['volto', 13, 0, 'Primo piano: la luce del telefono, lo sguardo che scorre'],
  ['notifica', 13, 3, 'Arriva la notifica vera di Mina'],
  ['app', 15, 1, "Si apre la ricetta pianificata nell'app"],
  ['pentola', 16, 2, "Macro: l'acqua bolle, il telefono in Modalità Cucina"],
  ['tagliere', 17, 0, 'Macro: le cimette di broccolo'],
  ['pasta', 17, 2, 'Macro: pasta e cimette nella pentola'],
  ['fornello', 18, 0, 'Luca ai fornelli, contento'],
  ['padella', 19, 0, 'Macro: la padella, la crema verde'],
  ['piatto', 19, 2, 'Macro: il piatto servito'],
  ['tavola', 20, 0, 'Mangia, guarda l’ora: 20:14'],
  ['esce', 21, 0, 'Esce per il gruppo di studio: la porta si chiude'],
  ['finale', 21, 3, 'Chiusura: Mina e lo slogan'],
];
export const END = at(23, 2);
export const SHOTS = S.map(([id, bar, beat, what], i) => ({ id, what, t0: at(bar, beat), t1: i + 1 < S.length ? at(S[i + 1][1], S[i + 1][2]) : END }));
export const DUR = END;

/** Effetti sonori (sintetizzati in tools/audio.py): [tempo, nome, parametri]. */
export const SFX = [];
const fx = (t, name, p = {}) => SFX.push({ t: +t.toFixed(4), name, ...p });
// mattina
for (let k = 0; k < 3; k++) fx(at(0, 0.25 + k * 1.0), 'vibra', { dur: 0.42 });
fx(at(0, 3.15), 'tocco');
fx(at(1, 1.3), 'sbadiglio_aria', { dur: 0.9 }); // sotto la voce: leggerissimo
for (let k = 0; k < 5; k++) fx(at(1, 3) + 0.18 + k * 0.3, 'spazzolino', { dur: 0.26 });
fx(at(2, 2), 'acqua', { dur: 1.15 });
fx(at(3, 0) + 0.15, 'libro');
fx(at(3, 0) + 0.55, 'cerniera', { dur: 0.5 });
fx(at(4, 1.0) + 0.35, 'porta_chiude');
// giornata e strada
for (let k = 0; k < 4; k++) fx(at(4, 2 + k), 'pop', { k });
// sera (test): porta, zaino, frigo
fx(at(6, 2) + 0.05, 'porta_apre');
fx(at(6, 2) + 3.55, 'zaino_terra');
fx(at(8, 1) + 0.6, 'frigo_apre');
fx(at(8, 1) + 4.55, 'frigo_chiude');
fx(at(10, 1) + 0.6, 'divano');
// ricerca
for (let k = 0; k < 6; k++) fx(at(11, 2) + 0.35 + k * 0.6, 'scorri');
for (let k = 0; k < 3; k++) fx(at(13, 3) + 0.2 + k * 0.45, 'scorri');
// Mina
fx(at(14, 0), 'notifica_mina');
fx(at(15, 0) + 0.3, 'tocco');
fx(at(16, 1) + 0.15, 'tocco');
// cucina
fx(at(16, 2), 'bolle', { dur: 1.2 });
for (let k = 0; k < 2; k++) fx(at(17, 0) + k * 0.6 + 0.05, 'taglio');
fx(at(17, 2) + 0.2, 'tuffo');
fx(at(18, 0), 'sfrigola', { dur: 2.4 });
fx(at(19, 0) + 0.25, 'salto_padella');
fx(at(19, 2) + 0.2, 'piatto');
fx(at(20, 0) + 0.9, 'forchetta');
fx(at(21, 0) + 1.3, 'porta_chiude');
fx(at(21, 3) + 0.1, 'firma_mina');
// passi: gli appoggi del tallone calcolati dalle camminate (uscita, strada, rientro del test, uscita di sera)
for (const t of [8.7, 9.2, 9.7, 13.4, 13.9, 14.4, 14.9, 15.4, 15.8, 16.3, 16.8, 17.3, 17.8, 50.7, 51.2]) fx(t, 'passo', { strada: t > 13 && t < 15.6 });

/** Battute della voce narrante: inizio previsto (poi allineato alla presa scelta). */
export const VO = [
  { id: 'N1', t: 2.65 },
  { id: 'N2', t: 7.0 },
  { id: 'N3', t: 10.85 },
  { id: 'N4', t: 20.0 },
  { id: 'N5', t: 27.7 },
  { id: 'N6', t: 36.75 },
  { id: 'N7', t: 48.2 },
  { id: 'N8', t: 52.3 },
];

/** Inquadratura al tempo t. */
export function shotAt(t) {
  for (let i = SHOTS.length - 1; i >= 0; i--) if (t >= SHOTS[i].t0) return { ...SHOTS[i], i, u: t - SHOTS[i].t0, d: SHOTS[i].t1 - SHOTS[i].t0 };
  return { ...SHOTS[0], i: 0, u: t, d: SHOTS[0].t1 };
}
