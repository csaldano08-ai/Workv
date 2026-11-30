/**
 * Mina Originals · Episodio 1 — «Stasera è già deciso».
 * `render(t)` disegna il fotogramma al tempo t (secondi): stesso t, stessa immagine. 30 FPS, 1920×1080.
 */
import * as test from '../../test-animazione/src/film.js';
import { DBG, H, W, clamp, makeRenderer } from './kit.js';
import { DUR, FPS, SHOTS as TL, shotAt } from './timeline.js';
import * as mattina from './mattina.js';
import * as sera from './sera.js';
import * as cucina from './cucina.js';

/** Moduli delle altre scene (si aggiungono man mano). */
const EXTRA = [sera, cucina];

export { DUR, FPS };
const SHOT_FN = {};
let R;
let env;

/** Inquadrature riprese dal test della Fase 2: il tempo locale si traduce nel tempo del test. */
const FROM_TEST = { ingresso: (u) => 0.3 + u, frigo: (u) => 4.8 + 0.25 + u, divano: (u) => 10 + 0.45 + u };

export async function init(canvas) {
  test.init(canvas);
  R = makeRenderer(canvas, 'soft', W, H, 1);
  const data = await (await fetch('build/mina_frames.json')).json();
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
  env = {
    mina: await Promise.all(data.finale.frames.map(svgImg)),
    logo: await svgImg(data.logo),
    ui: {},
  };
  for (const k of ['ricetta', 'cucina_ora', 'cucina_passo2', 'cucina_passo4', 'cucina_passo5', 'oggi', 'app-icon']) env.ui[k] = await png(`assets/ui/${k}.png`);
  mattina.build(env);
  Object.assign(SHOT_FN, mattina.SHOTS);
  for (const mod of EXTRA) {
    mod.build(env);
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
  ctx.font = '600 32px Nunito, sans-serif';
  ctx.fillText(s.what, W / 2, H / 2 + 40);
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
  DBG.cur = { shot: s.id, u: +s.u.toFixed(4) };
  if (FROM_TEST[s.id]) {
    const tt2 = FROM_TEST[s.id](s.u);
    test.render(tt2);
    return { ...DBG.cur, test: test.probe(tt2) };
  }
  const fn = SHOT_FN[s.id];
  if (fn) fn(R, s.u, s.d, env, tt);
  else placeholder(s);
  return DBG.cur;
}

export function probe(t) {
  const s = shotAt(clamp(t, 0, DUR - 1e-6));
  return { shot: s.id, u: s.u };
}
export { TL as SHOTS };
