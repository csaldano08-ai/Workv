/**
 * Mina Originals · Episodio 2 — «Quando fai la spesa senza una lista».
 * `render(t)` disegna il fotogramma al tempo t (secondi): stesso t, stessa immagine. 30 FPS, 1080×1920.
 */
import { DBG, H, W, clamp, makeRenderer } from './kit2.js';
import { DUR, FPS, SHOTS as TL, shotAt } from './timeline.js';
import { drawCaption, drawWords } from './captions.js';
import { BLOCCHI } from './parole_v7.js';
import * as spesa1 from './spesa1.js';
import * as cassa from './cassa.js';
import * as casa from './casa.js';
import * as spesa2 from './spesa2.js';
import * as cucina from './cucina2.js';

const MODS = [spesa1, cassa, casa, spesa2, cucina];
export { DUR, FPS };
const SHOT_FN = {};
let R;
let env;
/** Sottotitoli bruciati (si spengono con ?sub=0 per la versione pulita). */
const Q = new URLSearchParams(location.search);
const CAPTIONS_ON = Q.get('sub') !== '0';
/** ?cap=parole: sottotitoli a blocchi di 2–3 parole (tempi della voce V7). */
const CAP_WORDS = Q.get('cap') === 'parole';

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
    new Promise((res) => {
      const im = new Image();
      im.onload = () => res(im);
      im.src = src;
    });
  env = { mina: await Promise.all(data.finale.frames.map(svgImg)), logo: await svgImg(data.logo), ui: {} };
  const UI = ['settimana', 'spesa', 'lista_broccolo_prima', 'lista_broccolo_dopo', 'lista_carota_prima', 'lista_carota_dopo', 'lista_pasta_prima', 'lista_pasta_dopo'];
  for (const k of UI) env.ui[k] = await png(`assets/ui/${k}.png`);
  for (const k of ['ricetta', 'cucina_ora']) env.ui[k] = await png(`../episodio-01/assets/ui/${k}.png`);
  for (const mod of MODS) {
    mod.build?.(env);
    Object.assign(SHOT_FN, mod.SHOTS);
  }
}

function placeholder(s) {
  const { ctx } = R;
  ctx.fillStyle = '#2B2F3A';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#FFF';
  ctx.font = '800 64px Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(s.id, W / 2, H / 2 - 20);
  ctx.font = '600 30px Nunito, sans-serif';
  ctx.fillText(s.what, W / 2, H / 2 + 40, W - 80);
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
  const fn = SHOT_FN[s.id];
  if (fn) fn(R, s.u, s.d, env, tt);
  else placeholder(s);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.filter = 'none';
  if (CAPTIONS_ON) {
    // nella chiusura il logo e lo slogan sono già scritti sullo schermo: niente sottotitoli sopra
    if (CAP_WORDS) { if (s.id !== 'finale') drawWords(ctx, tt, BLOCCHI); }
    else drawCaption(ctx, tt);
  }
  return DBG.cur;
}

export function probe(t) {
  const s = shotAt(clamp(t, 0, DUR - 1e-6));
  return { shot: s.id, u: s.u };
}
export { TL as SHOTS };
