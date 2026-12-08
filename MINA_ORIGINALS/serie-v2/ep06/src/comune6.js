/**
 * EP06 — pezzi comuni: etichetta del giorno (DOMENICA / LUNEDÌ, a ogni stacco speculare), piano di appoggio visto
 * dall'alto (cm → pixel), tavolozze dei vestiti (felpa blu della domenica, pigiama, felpa di casa).
 */
import { H, W, clamp, lerp } from '../../../episodio-02/src/kit2.js';
import { EASE } from '../../../episodio-02/src/common.js';
import { oggetto } from '../../src/mani.js';
import { M4 } from '../../src/primipiani.js';
import { THREE, PAL } from '../../../luca-concepts/src/model.js';
import { vieta } from '../../src/base.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const D = Math.PI / 180;
export { PAL };
export const PAL_PIGIAMA = { ...PAL, hoodie: '#7D8AA6', hoodieShade: '#667290', hoodieLight: '#98A4BE' };

/**
 * Etichetta del giorno in alto a sinistra (fuori dalle zone dell'interfaccia dei social): il nome del giorno grande,
 * l'ora sotto. Entra con un colpo secco allo stacco (niente dissolvenza lunga), resta, se ne va in 0,15 s.
 */
export function etichetta(ctx, giorno, ora, u, d, { scuro = false } = {}) {
  const kin = EASE.o(clamp(u / 0.16));
  const kout = clamp((d - u) / 0.15);
  const a = Math.min(kin, kout);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  const x = 72;
  const y = 330 - (1 - kin) * 14;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '800 76px Nunito, sans-serif';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 9;
  ctx.strokeStyle = scuro ? 'rgba(6,8,16,0.55)' : 'rgba(26,20,16,0.5)';
  ctx.shadowColor = 'rgba(10,8,6,0.45)';
  ctx.shadowBlur = 18;
  ctx.strokeText(giorno, x, y);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(giorno, x, y);
  if (ora) {
    ctx.font = '700 40px Nunito, sans-serif';
    ctx.lineWidth = 7;
    ctx.strokeText(ora, x + 4, y + 58);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.fillText(ora, x + 4, y + 58);
  }
  const w = ctx.measureText(giorno).width;
  ctx.restore();
  vieta([x - 10, y - 70, x + Math.max(w, 380), y + 72], 'etichetta');
}

/** Disegna sul piano z = 0 in centimetri (x a destra, y in alto) con il proiettore `Pj` di un'inquadratura dall'alto. */
export function piano(ctx, Pj, fn) {
  const o = Pj.p(V(0, 0, 0));
  ctx.save();
  ctx.transform(Pj.S, 0, 0, -Pj.S, o[0], o[1]);
  fn(ctx);
  ctx.restore();
}

/** Ombra morbida di un oggetto appoggiato (rettangolo arrotondato in cm sul piano). */
export function ombraPiano(ctx, Pj, x, y, w, h, r, rot = 0, a = 0.4, blurCm = 0.6) {
  const c = Pj.p(V(x, y, 0));
  ctx.save();
  ctx.filter = `blur(${blurCm * Pj.S}px)`;
  ctx.fillStyle = `rgba(28,16,8,${a})`;
  ctx.translate(c[0], c[1]);
  ctx.rotate(-rot);
  ctx.beginPath();
  ctx.roundRect((-w / 2) * Pj.S, (-h / 2) * Pj.S, w * Pj.S, h * Pj.S, r * Pj.S);
  ctx.fill();
  ctx.restore();
}

/** Piano d'appoggio (scrivania, comodino, tavolo) come solido per i contatti: superficie a z = 0. */
export const PIANO = oggetto({ forma: 'box', half: [300, 300, 2] }, M4([0, 0, -2]));

export { clamp, lerp, W, H };
