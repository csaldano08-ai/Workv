/**
 * Mina Originals · EP07 «Ma tu come fai?». `render(t)` disegna il fotogramma al tempo t (s):
 * stesso t, stessa immagine. 1080×1920, 30 FPS. Timeline, voce e sottotitoli in `timeline.js`.
 */
import { DBG, H, W, clamp } from '../../../episodio-02/src/kit2.js';
import { FPS, drawCaption, frameStart, loadEnv, outro, renderer } from '../../src/base.js';
import { TL, SOTTOTITOLI as SOTT_V7, SOTTOTITOLI_G } from './timeline.js';
import * as amico from './amico.js';
import * as tavolo7 from './tavolo7.js';

const SHOTS = { ...amico.SHOTS, ...tavolo7.SHOTS };

export const DUR = TL.DUR;
export { FPS };
let R;
let env;
const Q = new URLSearchParams(location.search);
// ?voce=giuseppe: sottotitoli posati sulla variante di voce (stesse inquadrature)
const SOTTOTITOLI = Q.get('voce') === 'giuseppe' ? SOTTOTITOLI_G : SOTT_V7;
const CAPTIONS_ON = Q.get('sub') !== '0';
// ?lista=0: chiusura senza la riga della lista d'attesa (finché la lista non è aperta).
const LISTA_ON = Q.get('lista') !== '0';

export async function init(canvas) {
  R = renderer(canvas);
  env = await loadEnv({ settimana: '../assets/ui/ep07/settimana.png', oggi: '../assets/ui/ep07/oggi.png', spesa: '../assets/ui/ep07/spesa.png', spesaGiu: '../assets/ui/ep07/spesa_giu.png' });
  amico.build(env);
  tavolo7.build(env);
}

function placeholder(s) {
  const { ctx } = R;
  ctx.fillStyle = '#2B2F3A';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#FFF';
  ctx.font = '800 64px Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(s.id, W / 2, H / 2);
}

export function render(t) {
  const s = TL.at(clamp(t, 0, DUR - 1e-6));
  frameStart(R, s);
  const fn = s.id === 'outro' ? (r, u, d, e) => outro(r, u, d, e, LISTA_ON ? ['In arrivo — Lista d\'attesa nel link in bio.'] : []) : SHOTS[s.id];
  if (fn) fn(R, s.u, s.d, env, t);
  else placeholder(s);
  const { ctx } = R;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.filter = 'none';
  if (CAPTIONS_ON && s.id !== 'outro') drawCaption(ctx, t, SOTTOTITOLI);
  return DBG.cur;
}
export function probe(t) {
  const s = TL.at(clamp(t, 0, DUR - 1e-6));
  return { shot: s.id, u: s.u };
}
