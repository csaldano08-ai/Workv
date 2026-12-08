/**
 * EP05 «Sono solo le 19:42» — una sola linea temporale per immagini, voce e sottotitoli. Le inquadrature seguono la
 * recitazione (la voce non si accelera mai): la giornata accelera con i tagli, poi la calma arriva di colpo.
 */
import { makeTimeline } from '../../src/base.js';

export const TL = makeTimeline([
  ['zaino', 1.3],
  ['porta', 4.3],
  ['ora', 1.3],
  ['messaggi', 2.35],
  ['decidi', 1.4],
  ['ricordi', 1.75],
  ['interruttore', 1.8],
  ['cucina', 3.0],
  ['felpa', 1.0],
  ['telefono', 3.6],
  ['acqua', 2.2],
  ['tagliere', 2.4],
  ['padella', 2.5],
  ['siede', 2.7],
  ['mangia', 3.0],
  ['finale', 4.0],
  ['outro', 1.8],
]);

/** Voce: prese intere ritagliate [a, b] (secondi nel file), inizio a `da` nel montaggio. */
export const VOCE = [
  { id: 'B1', file: 'B1_cont_1.wav', a: 0.75, b: 4.62, da: 1.67 },
  { id: 'B2', file: 'B2_cont_1.wav', a: 0.7, b: 5.78, da: 6.94 },
  { id: 'B3', file: 'B3_cont_1.wav', a: 0.55, b: 4.32, da: 12.92 },
  { id: 'B4', file: 'B4_cont_1.wav', a: 0.5, b: 3.94, da: 22.11 },
  { id: 'B5', file: 'B5_cont_1.wav', a: 0.35, b: 3.2, da: 29.8 },
];

/**
 * Sottotitoli: istanti dalle parole riconosciute nelle prese (Whisper, inizio corretto sulla voce) riportati sul
 * montaggio (istante nel file − a + da). Testo = copione; parole chiave in giallo.
 */
const P = (id, t) => {
  const v = VOCE.find((x) => x.id === id);
  return +(t - v.a + v.da).toFixed(2);
};
export const SOTTOTITOLI = [
  { t0: P('B1', 0.83), t1: P('B1', 2.28), testo: 'Hai presente quando torni a casa', righe: ['Hai presente quando', 'torni a casa'], chiave: [] },
  { t0: P('B1', 2.28), t1: P('B1', 4.62), testo: 'e non vuoi più prendere nemmeno una decisione?', righe: ['e non vuoi più prendere', 'nemmeno una decisione?'], chiave: ['decisione'] },
  { t0: P('B2', 0.81), t1: P('B2', 2.85), testo: 'Durante il giorno rispondi a tutti.', righe: ['Durante il giorno', 'rispondi a tutti.'], chiave: ['tutti'] },
  { t0: P('B2', 3.12), t1: P('B2', 4.2), testo: 'Decidi tutto.', chiave: ['tutto'] },
  { t0: P('B2', 4.57), t1: P('B2', 5.95), testo: 'Ti ricordi mille cose.', chiave: ['mille'] },
  { t0: P('B3', 0.63), t1: P('B3', 2.7), testo: 'E quando finalmente arrivi a casa,', righe: ['E quando finalmente', 'arrivi a casa,'], chiave: [] },
  { t0: P('B3', 2.92), t1: P('B3', 4.55), testo: 'devi ancora pensare alla cena.', righe: ['devi ancora pensare', 'alla cena.'], chiave: ['cena'] },
  { t0: P('B4', 0.59), t1: P('B4', 2.3), testo: 'Ci sono giornate in cui non hai bisogno', righe: ['Ci sono giornate', 'in cui non hai bisogno'], chiave: [] },
  { t0: P('B4', 2.3), t1: P('B4', 4.15), testo: 'di fare qualcosa di straordinario.', righe: ['di fare qualcosa', 'di straordinario.'], chiave: ['straordinario'] },
  { t0: P('B5', 0.45), t1: P('B5', 2.0), testo: 'Ti basta mangiare qualcosa di buono', righe: ['Ti basta mangiare', 'qualcosa di buono'], chiave: ['buono'] },
  { t0: P('B5', 2.0), t1: P('B5', 3.45), testo: 'e finalmente staccare.', chiave: ['staccare'] },
];

/** Variante di voce «giuseppe» (?voce=giuseppe, MINA_VOCE=giuseppe): da adattare con voce/tools/adatta_voce.py. */
export const VOCE_G = [
  { id: 'B1', file: 'B1_cont_3.wav', a: 0.048, b: 4.48, da: 1.69 },
  { id: 'B2', file: 'B2_cont_1.wav', a: 0.048, b: 2.208, da: 6.99 },
  { id: 'B2', file: 'B2_cont_1.wav', a: 2.208, b: 3.552, da: 9.188 },
  { id: 'B2', file: 'B2_cont_1.wav', a: 3.552, b: 5.196, da: 10.638 },
  { id: 'B3', file: 'B3_cont_2.wav', a: 0.048, b: 2.048, da: 12.94 },
  { id: 'B3', file: 'B3_cont_2.wav', a: 2.048, b: 3.98, da: 15.182 },
  { id: 'B4', file: 'B4_cont_3.wav', a: 0.08, b: 4.14, da: 22.14 },
  { id: 'B5', file: 'B5_cont_2.wav', a: 0.048, b: 3.18, da: 29.84 },
];
export const SOTTOTITOLI_G = [
  {"t0": 1.75, "t1": 3.48, "testo": "Hai presente quando torni a casa", "righe": ["Hai presente quando", "torni a casa"], "chiave": []},
  {"t0": 3.48, "t1": 6.11, "testo": "e non vuoi più prendere nemmeno una decisione?", "righe": ["e non vuoi più prendere", "nemmeno una decisione?"], "chiave": ["decisione"]},
  {"t0": 7.05, "t1": 9.08, "testo": "Durante il giorno rispondi a tutti.", "righe": ["Durante il giorno", "rispondi a tutti."], "chiave": ["tutti"]},
  {"t0": 9.36, "t1": 10.46, "testo": "Decidi tutto.", "chiave": ["tutto"]},
  {"t0": 10.81, "t1": 12.26, "testo": "Ti ricordi mille cose.", "chiave": ["mille"]},
  {"t0": 13, "t1": 14.93, "testo": "E quando finalmente arrivi a casa,", "righe": ["E quando finalmente", "arrivi a casa,"], "chiave": []},
  {"t0": 15.29, "t1": 17.09, "testo": "devi ancora pensare alla cena.", "righe": ["devi ancora pensare", "alla cena."], "chiave": ["cena"]},
  {"t0": 22.2, "t1": 24.12, "testo": "Ci sono giornate in cui non hai bisogno", "righe": ["Ci sono giornate", "in cui non hai bisogno"], "chiave": []},
  {"t0": 24.12, "t1": 26.18, "testo": "di fare qualcosa di straordinario.", "righe": ["di fare qualcosa", "di straordinario."], "chiave": ["straordinario"]},
  {"t0": 29.9, "t1": 31.59, "testo": "Ti basta mangiare qualcosa di buono", "righe": ["Ti basta mangiare", "qualcosa di buono"], "chiave": ["buono"]},
  {"t0": 31.59, "t1": 32.95, "testo": "e finalmente staccare.", "chiave": ["staccare"]},
];
