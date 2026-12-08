/**
 * EP07 «Ma tu come fai?» — una sola linea temporale per immagini, voce e sottotitoli.
 * Pausa pranzo con un amico: lui lotta con il tramezzino confezionato, Luca apre il suo contenitore. Il narratore
 * racconta Luca come «quell'amico»; l'amico (muto come Luca) guarda, sospetta, alla fine si prende il telefono.
 * La voce non si accelera mai: il montaggio segue la recitazione.
 */
import { makeTimeline } from '../../src/base.js';

export const TL = makeTimeline([
  ['pranzo', 3.9],
  ['amico', 2.8],
  ['luca', 3.2],
  ['settimana', 5.0],
  ['oggi_spesa', 4.0],
  ['amico2', 1.7],
  ['prende', 3.2],
  ['outro', 2.0],
]);

/** Voce: prese intere ritagliate [a, b] (secondi nel file), inizio a `da` nel montaggio. */
export const VOCE = [
  { id: 'D1', file: 'D1_cont_1.wav', a: 0.85, b: 4.3, da: 0.35 },
  { id: 'D2', file: 'D2_cont_5.wav', a: 0.7, b: 3.25, da: 4.1 },
  { id: 'D3', file: 'D3_cont_1.wav', a: 0.5, b: 3.45, da: 6.95 },
  { id: 'D4', file: 'D4_cont_2.wav', a: 0.0, b: 4.6, da: 10.25 },
  { id: 'D5', file: 'D5_cont_1.wav', a: 0.0, b: 3.2, da: 15.2 },
  { id: 'D6', file: 'D6_cont_5.wav', a: 0.65, b: 3.5, da: 19.1 },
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
  { t0: P('D1', 0.98), t1: P('D1', 2.18), testo: "Tutti abbiamo quell'amico", chiave: ['amico'] },
  { t0: P('D1', 2.18), t1: P('D1', 4.3), testo: 'che sembra sapere sempre cosa cucinare.', righe: ['che sembra sapere sempre', 'cosa cucinare.'], chiave: ['cucinare'] },
  { t0: P('D2', 0.82), t1: P('D2', 1.7), testo: 'No,', chiave: [] },
  { t0: P('D2', 1.92), t1: P('D2', 3.25), testo: 'non è diventato uno chef.', chiave: ['chef'] },
  { t0: P('D3', 0.63), t1: P('D3', 1.35), testo: 'E no,', chiave: [] },
  { t0: P('D3', 1.48), t1: P('D3', 3.45), testo: 'non passa la domenica a cercare ricette.', righe: ['non passa la domenica', 'a cercare ricette.'], chiave: ['ricette'] },
  { t0: P('D4', 0.04), t1: P('D4', 2.22), testo: 'Ha semplicemente organizzato la settimana', righe: ['Ha semplicemente organizzato', 'la settimana'], chiave: ['settimana'] },
  { t0: P('D4', 2.22), t1: P('D4', 4.6), testo: 'prima di ritrovarsi ogni sera davanti al frigorifero.', righe: ['prima di ritrovarsi ogni sera', 'davanti al frigorifero.'], chiave: ['frigorifero'] },
  { t0: P('D5', 0.05), t1: P('D5', 1.9), testo: 'Sa cosa cucinare e cosa gli serve', righe: ['Sa cosa cucinare', 'e cosa gli serve'], chiave: ['cucinare', 'serve'] },
  { t0: P('D5', 1.9), t1: P('D5', 3.2), testo: 'quando va a fare la spesa.', chiave: ['spesa'] },
  { t0: P('D6', 0.79), t1: P('D6', 2.28), testo: 'Mi sa che abbiamo trovato qualcuno', righe: ['Mi sa che abbiamo', 'trovato qualcuno'], chiave: ['qualcuno'] },
  { t0: P('D6', 2.28), t1: P('D6', 3.5), testo: 'a cui potrebbe servire.', chiave: ['servire'] },
];

/** Variante di voce «giuseppe» (?voce=giuseppe, MINA_VOCE=giuseppe): da adattare con voce/tools/adatta_voce.py. */
export const VOCE_G = [
  { id: 'D1', file: 'D1_cont_3.wav', a: 0.048, b: 3.66, da: 0.42 },
  { id: 'D2', file: 'D2_cont_3.wav', a: 0.048, b: 0.608, da: 4.16 },
  { id: 'D2', file: 'D2_cont_3.wav', a: 0.608, b: 2.24, da: 5.212 },
  { id: 'D3', file: 'D3_cont_2.wav', a: 0.016, b: 0.608, da: 7.02 },
  { id: 'D3', file: 'D3_cont_2.wav', a: 0.608, b: 3.04, da: 7.822 },
  { id: 'D4', file: 'D4_ctl_1.wav', a: 0.0, b: 4.46, da: 10.278 },
  { id: 'D5', file: 'D5_cont_3.wav', a: 0.144, b: 3.68, da: 15.19 },
  { id: 'D6', file: 'D6_cont_2.wav', a: 0.0, b: 3.36, da: 19.196 },
];
export const SOTTOTITOLI_G = [
  {"t0": 0.48, "t1": 1.69, "testo": "Tutti abbiamo quell'amico", "chiave": ["amico"]},
  {"t0": 1.69, "t1": 4.01, "testo": "che sembra sapere sempre cosa cucinare.", "righe": ["che sembra sapere sempre", "cosa cucinare."], "chiave": ["cucinare"]},
  {"t0": 4.22, "t1": 4.71, "testo": "No,", "chiave": []},
  {"t0": 5.32, "t1": 6.94, "testo": "non è diventato uno chef.", "chiave": ["chef"]},
  {"t0": 7.08, "t1": 7.6, "testo": "E no,", "chiave": []},
  {"t0": 7.93, "t1": 10.29, "testo": "non passa la domenica a cercare ricette.", "righe": ["non passa la domenica", "a cercare ricette."], "chiave": ["ricette"]},
  {"t0": 10.29, "t1": 12.08, "testo": "Ha semplicemente organizzato la settimana", "righe": ["Ha semplicemente organizzato", "la settimana"], "chiave": ["settimana"]},
  {"t0": 12.08, "t1": 14.72, "testo": "prima di ritrovarsi ogni sera davanti al frigorifero.", "righe": ["prima di ritrovarsi ogni sera", "davanti al frigorifero."], "chiave": ["frigorifero"]},
  {"t0": 15.25, "t1": 17.17, "testo": "Sa cosa cucinare e cosa gli serve", "righe": ["Sa cosa cucinare", "e cosa gli serve"], "chiave": ["cucinare", "serve"]},
  {"t0": 17.17, "t1": 18.72, "testo": "quando va a fare la spesa.", "chiave": ["spesa"]},
  {"t0": 19.24, "t1": 21.06, "testo": "Mi sa che abbiamo trovato qualcuno", "righe": ["Mi sa che abbiamo", "trovato qualcuno"], "chiave": ["qualcuno"]},
  {"t0": 21.06, "t1": 22.58, "testo": "a cui potrebbe servire.", "chiave": ["servire"]},
];
