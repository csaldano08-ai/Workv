/**
 * EP04 — una sola linea temporale per immagini, voce e sottotitoli. Le durate delle inquadrature seguono la
 * recitazione (la voce non si accelera mai: si adatta il montaggio).
 */
import { makeTimeline } from '../../src/base.js';

export const TL = makeTimeline([
  ['confronto', 1.7],
  ['serio', 1.6],
  ['snack', 1.6],
  ['corsia', 2.6],
  ['prezzi', 1.6],
  ['pasta', 1.7],
  ['verdure', 1.7],
  ['dolci', 4.3],
  ['guarda', 1.6],
  ['prende', 2.2],
  ['lista', 3.0],
  ['completa', 2.4],
  ['carrello', 1.4],
  ['casa', 3.4],
  ['biscotto', 2.6],
  ['morso', 2.4],
  ['largo', 4.5],
  ['outro', 1.8],
]);

/**
 * Voce: le prese scelte entrano intere, con le loro pause (nessun taglio, nessuna accelerazione). `da` = istante nel
 * montaggio dell'inizio del ritaglio [a, b] della presa (secondi nel file).
 */
export const VOCE = [
  { id: 'A1', file: 'A1_cont_1.wav', a: 0.84, b: 5.25, da: 0.3 },
  { id: 'A2', file: 'A2_cont_1.wav', a: 0.71, b: 5.55, da: 5.1 },
  { id: 'A3', file: 'A3_cont_4.wav', a: 0.33, b: 2.85, da: 16.95 },
  { id: 'A4', file: 'A4_cont_1.wav', a: 0.77, b: 5.71, da: 27.62 },
];

/** Sottotitoli: tempi dalle parole riconosciute nelle prese (Whisper) e dai confini della voce (VAD), parole chiave in giallo. */
export const SOTTOTITOLI = [
  { t0: 0.33, t1: 3.4, testo: 'Oggi Luca ha deciso di fare una spesa intelligente.', righe: ['Oggi Luca ha deciso di fare', 'una spesa intelligente.'], chiave: ['intelligente'] },
  { t0: 4.01, t1: 4.85, testo: 'Più o meno.', chiave: [] },
  { t0: 5.16, t1: 8.12, testo: 'Il bello è che quando entri al supermercato', righe: ['Il bello è che quando', 'entri al supermercato'], chiave: [] },
  { t0: 8.12, t1: 10.05, testo: 'hai sempre delle ottime intenzioni.', righe: ['hai sempre delle', 'ottime intenzioni.'], chiave: ['ottime', 'intenzioni'] },
  { t0: 17.05, t1: 19.47, testo: 'Poi incontri qualcosa che non era previsto.', righe: ['Poi incontri qualcosa', 'che non era previsto.'], chiave: ['previsto'] },
  { t0: 27.68, t1: 31.2, testo: 'Comunque, organizzarsi non significa rinunciare a tutto.', righe: ['Comunque, organizzarsi', 'non significa rinunciare a tutto.'], chiave: ['rinunciare'] },
  { t0: 31.78, t1: 32.75, testo: 'Per fortuna.', chiave: [] },
];

/** Variante di voce «giuseppe» (?voce=giuseppe, MINA_VOCE=giuseppe): da adattare con voce/tools/adatta_voce.py. */
export const VOCE_G = [
  { id: 'A1', file: 'A1_cont_1.wav', a: 0.048, b: 3.168, da: 0.27 },
  { id: 'A1', file: 'A1_cont_1.wav', a: 3.168, b: 4.16, da: 3.806 },
  { id: 'A2', file: 'A2_cont_2.wav', a: 0.048, b: 4.48, da: 5.1 },
  { id: 'A3', file: 'A3_ctl_1.wav', a: 0.0, b: 1.9, da: 17.038 },
  { id: 'A4', file: 'A4_cont_3.wav', a: 0.048, b: 3.616, da: 27.62 },
  { id: 'A4', file: 'A4_cont_3.wav', a: 3.616, b: 4.64, da: 31.672 },
];
export const SOTTOTITOLI_G = [
  {"t0": 0.33, "t1": 3.29, "testo": "Oggi Luca ha deciso di fare una spesa intelligente.", "righe": ["Oggi Luca ha deciso di fare", "una spesa intelligente."], "chiave": ["intelligente"]},
  {"t0": 4.01, "t1": 4.79, "testo": "Più o meno.", "chiave": []},
  {"t0": 5.16, "t1": 7.47, "testo": "Il bello è che quando entri al supermercato", "righe": ["Il bello è che quando", "entri al supermercato"], "chiave": []},
  {"t0": 7.47, "t1": 9.56, "testo": "hai sempre delle ottime intenzioni.", "righe": ["hai sempre delle", "ottime intenzioni."], "chiave": ["ottime", "intenzioni"]},
  {"t0": 17.05, "t1": 18.92, "testo": "Poi incontri qualcosa che non era previsto.", "righe": ["Poi incontri qualcosa", "che non era previsto."], "chiave": ["previsto"]},
  {"t0": 27.68, "t1": 31.18, "testo": "Comunque, organizzarsi non significa rinunciare a tutto.", "righe": ["Comunque, organizzarsi", "non significa rinunciare a tutto."], "chiave": ["rinunciare"]},
  {"t0": 31.78, "t1": 32.69, "testo": "Per fortuna.", "chiave": []},
];
