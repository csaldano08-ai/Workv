/**
 * Scena e camera. Misure di scena in centimetri: X orizzontale, Y altezza da terra.
 * Ogni inquadratura ha una camera base (centro `x0`, scala `S0` in pixel per centimetro, riga del pavimento `gy`);
 * la camera animata si sposta di `dx` centimetri e ingrandisce di `z` attorno al punto `C`.
 * I livelli (fondo, primo piano) sono dipinti una volta sola e poi soltanto spostati: il primo piano scorre di più
 * (parallasse) ed è sfocato.
 */
export const W = 1920;
export const H = 1080;
export const MARGIN = 220;

export function makeLayer(draw, blur = 0) {
  const raw = document.createElement('canvas');
  raw.width = W + MARGIN * 2;
  raw.height = H + MARGIN * 2;
  const c = raw.getContext('2d');
  c.translate(MARGIN, MARGIN);
  draw(c);
  if (!blur) return raw;
  const out = document.createElement('canvas');
  out.width = raw.width;
  out.height = raw.height;
  const o = out.getContext('2d');
  o.filter = `blur(${blur}px)`;
  o.drawImage(raw, 0, 0);
  return out;
}

/** Mappa della scena sullo schermo per il piano dell'azione (parallasse 1) o per un altro livello. */
export function mapper(shot, cam, par = 1) {
  const z = 1 + (cam.z - 1) * par;
  const cx = shot.cx ?? W / 2;
  const cy = shot.cy ?? H * 0.5;
  const shift = cam.dx * shot.S0 * par;
  const sx = (px) => (px - cx) * z + cx - shift * z;
  const sy = (py) => (py - cy) * z + cy + (cam.dy ?? 0) * shot.S0 * par * z;
  return {
    S: shot.S0 * z,
    z,
    x: (X) => sx(W / 2 + (X - shot.x0) * shot.S0),
    y: (Y) => sy(shot.gy - Y * shot.S0),
    /** per i livelli dipinti in coordinate base */
    apply: (ctx) => ctx.setTransform(z, 0, 0, z, sx(0), sy(0)),
  };
}

/** Coordinate base (senza camera): servono a dipingere i livelli. */
export function baseMap(shot) {
  return { S: shot.S0, x: (X) => W / 2 + (X - shot.x0) * shot.S0, y: (Y) => shot.gy - Y * shot.S0 };
}

export function drawLayer(ctx, layer, shot, cam, par = 1) {
  const m = mapper(shot, cam, par);
  ctx.save();
  m.apply(ctx);
  ctx.drawImage(layer, -MARGIN, -MARGIN);
  ctx.restore();
}

// ─────────────────────────────── pennelli semplici ───────────────────────────────

export const rr = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
};
export function vgrad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}
export function hgrad(ctx, x0, x1, stops) {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}
export function glow(ctx, x, y, r, color, alpha = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}
/** Rettangolo in centimetri di scena (x sinistra, y base). */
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

/** Velatura finale comune: vignettatura calda e leggera luce morbida. */
export function grade(ctx, warm = 0.2, vig = 0.34) {
  const v = ctx.createRadialGradient(W / 2, H * 0.46, H * 0.38, W / 2, H * 0.5, H * 1.02);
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
