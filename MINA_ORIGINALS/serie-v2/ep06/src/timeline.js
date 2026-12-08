/**
 * EP06 «Domenica sera contro lunedì mattina» — una sola linea temporale per immagini, voce e sottotitoli.
 * Coppie speculari con stacco netto (stessa inquadratura, giorno diverso): porta, frigo, sveglia, vestiti.
 * La voce non si accelera mai: il montaggio segue la recitazione.
 */
import { makeTimeline } from '../../src/base.js';

export const TL = makeTimeline([
  ['dom_porta', 2.6],
  ['dom_frigo', 1.7],
  ['dom_sveglia', 1.7],
  ['dom_vestiti', 1.5],
  ['dom_piano', 1.9],
  ['lun_sveglia', 2.0],
  ['lun_letto', 1.5],
  ['lun_calzino', 1.2],
  ['lun_chiavi', 2.2],
  ['dom_porta2', 2.6],
  ['lun_porta', 2.8],
  ['lun_frigo', 1.8],
  ['padella', 3.0],
  ['finale', 4.8],
  ['outro', 1.8],
]);

/** Voce: prese intere ritagliate [a, b] (secondi nel file), inizio a `da` nel montaggio. */
export const VOCE = [
  { id: 'C1', file: 'C1_ctl_1.wav', a: 0.0, b: 3.62, da: 0.3 },
  { id: 'C2', file: 'C2_cont_1.wav', a: 0.7, b: 4.6, da: 4.45 },
  { id: 'C3', file: 'C3_cont_5.wav', a: 0.1, b: 0.72, da: 10.95 },
  { id: 'C4', file: 'C4_cont_1.wav', a: 0.7, b: 4.9, da: 12.0 },
  { id: 'C5', file: 'C5_cont_1.wav', a: 0.5, b: 3.92, da: 16.55 },
  { id: 'C6', file: 'C6_cont_1.wav', a: 0.4, b: 1.85, da: 29.3 },
];

/**
 * Sottotitoli: istanti dalle parole riconosciute nelle prese (Whisper), riportati sul montaggio
 * (istante nel file − a + da). Testo = copione; parole chiave in giallo.
 */
const P = (id, t) => {
  const v = VOCE.find((x) => x.id === id);
  return +(t - v.a + v.da).toFixed(2);
};
export const SOTTOTITOLI = [
  { t0: P('C1', 0.02), t1: P('C1', 1.6), testo: 'La domenica sera siamo tutti', righe: ['La domenica sera', 'siamo tutti'], chiave: ['domenica'] },
  { t0: P('C1', 1.6), t1: P('C1', 3.62), testo: 'persone incredibilmente ottimiste.', righe: ['persone', 'incredibilmente ottimiste.'], chiave: ['ottimiste'] },
  { t0: P('C2', 0.81), t1: P('C2', 2.15), testo: 'Domani mi sveglio presto,', chiave: ['presto'] },
  { t0: P('C2', 2.36), t1: P('C2', 3.62), testo: 'faccio tutto con calma,', chiave: ['calma'] },
  { t0: P('C2', 3.9), t1: P('C2', 4.95), testo: 'mangio bene...', chiave: [] },
  { t0: P('C3', 0.16), t1: P('C3', 0.95), testo: 'Certo.', chiave: [] },
  { t0: P('C4', 0.81), t1: P('C4', 2.4), testo: 'Il problema di organizzare il lunedì', righe: ['Il problema di organizzare', 'il lunedì'], chiave: ['lunedì'] },
  { t0: P('C4', 2.4), t1: P('C4', 4.9), testo: 'è che lo fai sempre quando sei ancora di domenica.', righe: ['è che lo fai sempre quando', 'sei ancora di domenica.'], chiave: ['domenica'] },
  { t0: P('C5', 0.57), t1: P('C5', 1.78), testo: 'E il Luca della domenica', chiave: ['domenica'] },
  { t0: P('C5', 1.78), t1: P('C5', 3.95), testo: 'ha molta più energia del Luca del lunedì.', righe: ['ha molta più energia', 'del Luca del lunedì.'], chiave: ['lunedì'] },
  { t0: P('C6', 0.46), t1: P('C6', 1.95), testo: 'Abbiamo imparato qualcosa.', chiave: ['imparato'] },
];

/** Variante di voce «giuseppe» (?voce=giuseppe, MINA_VOCE=giuseppe): da adattare con voce/tools/adatta_voce.py. */
export const VOCE_G = [];
export const SOTTOTITOLI_G = SOTTOTITOLI;
