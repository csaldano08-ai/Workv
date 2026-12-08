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
  ['casa', 3.0],
  ['biscotto', 2.6],
  ['morso', 2.4],
  ['largo', 4.5],
  ['outro', 1.8],
]);

/** Sottotitoli: frasi intere, parole chiave in giallo. Tempi provvisori fino alla scelta delle prese. */
export const SOTTOTITOLI = [
  { t0: 0.3, t1: 3.2, testo: 'Oggi Luca ha deciso di fare una spesa intelligente.', righe: ['Oggi Luca ha deciso di fare', 'una spesa intelligente.'], chiave: ['intelligente'] },
  { t0: 3.45, t1: 4.8, testo: 'Più o meno.', chiave: [] },
];
