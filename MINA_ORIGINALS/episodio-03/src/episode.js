/**
 * Mina Originals · Episodio 3 — «Il frigo pieno» (Format B). `render(t)` disegna il fotogramma al tempo t:
 * stesso t, stessa immagine. 30 FPS, 1080×1920.
 */
import { DBG, H, W, clamp, makeRenderer } from '../../episodio-02/src/kit2.js';
import { DUR, FPS, SHOTS as TL, shotAt } from './timeline.js';
import { drawWords } from './captions3.js';
import * as frigo from './frigo3.js';
import * as tel from './telefono3.js';
import * as pasto from './pasto3.js';

export { DUR, FPS };
const SHOT_FN = {};
let R;
let env;
const Q = new URLSearchParams(location.search);
/** Sottotitoli bruciati (si spengono con ?sub=0 per la versione pulita). */
const CAPTIONS_ON = Q.get('sub') !== '0';

export async function init(canvas) {
  R = makeRenderer(canvas, 'soft', W, H, 1);
  const data = await (await fetch('../episodio-01/build/mina_frames.json')).json();
  const svgImg = (svg) =>
    new Promise((res) => {
      const im = new Image();
      im.onload = () => res(im);
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  const png = (src) =>
    new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => rej(new Error('immagine mancante: ' + src));
      im.src = src;
    });
  env = { mina: await Promise.all(data.finale.frames.map(svgImg)), logo: await svgImg(data.logo), ui: {}, ui3: {} };
  for (const k of ['oggi', 'ricetta', 'ricetta_giu']) env.ui3[k] = await png(`assets/ui/${k}.png`);
  frigo.build(env);
  tel.build(env);
  pasto.build(env);
  frigo.setPhone(tel.phoneGuarda);
  for (const mod of [frigo, tel, pasto]) Object.assign(SHOT_FN, mod.SHOTS);
}

export function render(t) {
  const tt = clamp(t, 0, DUR - 1e-6);
  const s = shotAt(tt);
  const { ctx } = R;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.filter = 'none';
  ctx.clearRect(0, 0, W, H);
  R.lightDir = undefined;
  R.rimColor = undefined;
  R.rimAlpha = undefined;
  R.rimWidth = undefined;
  DBG.cur = { shot: s.id, u: +s.u.toFixed(4) };
  SHOT_FN[s.id](R, s.u, s.d, env, tt);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.filter = 'none';
  // nella chiusura il logo e lo slogan sono già scritti sullo schermo: niente sottotitoli sopra
  if (CAPTIONS_ON && s.id !== 'finale') drawWords(ctx, tt);
  return DBG.cur;
}

export function probe(t) {
  const s = shotAt(clamp(t, 0, DUR - 1e-6));
  return { shot: s.id, u: s.u };
}
export { TL as SHOTS };
