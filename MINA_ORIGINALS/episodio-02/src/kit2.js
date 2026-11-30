/**
 * Kit dell'episodio 2 (verticale 1080×1920, 30 FPS). Riusa SENZA modifiche il rig di Luca (scheletro, disegno 2.5D,
 * espressioni), l'animazione (tracce, cinematica inversa, camminata con passi veri) e gli strumenti dell'EP01
 * (mani in primo piano, telefono). Cambia solo il fotogramma: camera e livelli sono ricalcolati per il 9:16.
 */
export {
  EASE, FACE, P, PAL, blink, breathe, clamp, constrain, drawLuca, feetDbg, fk, hand, hermite, lerp, makeRenderer,
  makeWalk, mix, phone, pulse, ramp, rad, smooth, statusBar, toChar, toStage, track, wrap, DBG, note, fullPose, arm, leg,
} from '../../episodio-01/src/kit.js';
export { rr, vgrad, hgrad, glow } from '../../test-animazione/src/stage.js';
import { drawLuca } from '../../luca-concepts/src/draw2d.js';
import { rr } from '../../test-animazione/src/stage.js';

export const W = 1080;
export const H = 1920;
export const MARGIN = 260;

/** Zone sicure dei social (Reels/TikTok): niente di importante qui. */
export const SAFE = { top: 220, bottom: 1920 - 420, right: 1080 - 150, left: 60 };

/**
 * Livello dipinto una volta sola. `extraL` / `extraR` = pixel in più a sinistra e a destra (per le carrellate
 * lunghe): il livello ricorda lo spostamento in `ox` e `drawLayer` ne tiene conto.
 */
export function makeLayer(draw, blur = 0, extraL = 0, extraR = 0) {
  const raw = document.createElement('canvas');
  raw.width = W + MARGIN * 2 + extraL + extraR;
  raw.height = H + MARGIN * 2;
  const c = raw.getContext('2d');
  c.translate(MARGIN + extraL, MARGIN);
  draw(c);
  let out = raw;
  if (blur) {
    out = document.createElement('canvas');
    out.width = raw.width;
    out.height = raw.height;
    const o = out.getContext('2d');
    o.filter = `blur(${blur}px)`;
    o.drawImage(raw, 0, 0);
  }
  out.ox = extraL;
  return out;
}

/**
 * Camera: inquadratura base `shot` = { x0 (cm al centro), S0 (px/cm), gy (pixel del pavimento), cx, cy (centro dello
 * zoom) } e camera animata `cam` = { dx, dy (cm), z (zoom) }. `par` = parallasse del livello (1 = piano dell'azione).
 */
export function mapper(shot, cam = {}, par = 1) {
  const zz = cam.z ?? 1;
  const z = 1 + (zz - 1) * par;
  const cx = shot.cx ?? W / 2;
  const cy = shot.cy ?? H * 0.5;
  const shift = (cam.dx ?? 0) * shot.S0 * par;
  const sx = (px) => (px - cx) * z + cx - shift * z;
  const sy = (py) => (py - cy) * z + cy + (cam.dy ?? 0) * shot.S0 * par * z;
  return {
    S: shot.S0 * z,
    z,
    x: (X) => sx(W / 2 + (X - shot.x0) * shot.S0),
    y: (Y) => sy(shot.gy - Y * shot.S0),
    apply: (ctx) => ctx.setTransform(z, 0, 0, z, sx(0), sy(0)),
  };
}
export const baseMap = (shot) => ({ S: shot.S0, x: (X) => W / 2 + (X - shot.x0) * shot.S0, y: (Y) => shot.gy - Y * shot.S0 });

export function drawLayer(ctx, layer, shot, cam, par = 1) {
  const m = mapper(shot, cam, par);
  ctx.save();
  m.apply(ctx);
  ctx.drawImage(layer, -MARGIN - (layer.ox ?? 0), -MARGIN);
  ctx.restore();
}

/** Disegna Luca in scena (X in cm). */
export function luca(R, m, X, yaw, pose, face, extra = {}) {
  return drawLuca(R, { x: m.x(X), groundY: m.y(extra.Y ?? 0), yaw, pose, expr: face, scale: m.S, mark: false, shadowRx: 24, ...extra });
}

export function box(ctx, m, X, Y, w, h, r, fill) {
  rr(ctx, m.x(X), m.y(Y + h), w * m.S, h * m.S, r * m.S);
  ctx.fillStyle = fill;
  ctx.fill();
}
export function poly(ctx, m, pts, fill) {
  ctx.beginPath();
  pts.forEach(([X, Y], i) => (i ? ctx.lineTo(m.x(X), m.y(Y)) : ctx.moveTo(m.x(X), m.y(Y))));
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
}

/** Velatura finale dell'EP01 (vignettatura calda + luce morbida), sul formato verticale. */
export function grade(ctx, warm = 0.2, vig = 0.34) {
  const v = ctx.createRadialGradient(W / 2, H * 0.46, W * 0.55, W / 2, H * 0.5, H * 0.78);
  v.addColorStop(0, 'rgba(40,24,18,0)');
  v.addColorStop(1, `rgba(40,24,18,${vig})`);
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  ctx.fillStyle = `rgba(255,190,120,${warm})`;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/** Generatore pseudo-casuale deterministico (stesso seme, stessi valori). */
export const rand = (i) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
