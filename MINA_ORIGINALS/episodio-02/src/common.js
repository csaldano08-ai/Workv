/**
 * Strumenti comuni delle scene dell'EP02: espressioni in più (stesso sistema parametrico dell'EP01), Luca che
 * spinge il carrello con passi veri e mani sulla maniglia (cinematica inversa), primo piano di reazione, vista
 * dall'alto del cestello, sfondi sfocati.
 */
import {
  EASE, FACE, H, P, W, blink, breathe, clamp, constrain, feetDbg, fk, lerp, luca, makeLayer, makeWalk, mapper, mix,
  note, ramp, rr, toChar, toStage, track, vgrad, rand, smooth, drawLayer,
} from './kit2.js';
import { CART, drawCart, drawProduct, PROD, SUP } from './super.js';

/** Espressioni dell'EP02 (stessi parametri del volto dell'EP01: sopracciglia, palpebre, sguardo, bocca). */
export const F2 = {
  ...FACE,
  sicuro: { ...FACE.neutra, browL: [0.3, 0.4], browR: [0.3, 0.4], lid: 0.12, mouth: { curve: 0.62, open: 0, w: 1.05, skew: 0.15 }, bags: 0 },
  illuminato: { ...FACE.neutra, browL: [2.4, 2.0], browR: [2.4, 2.0], lid: -0.04, gaze: [0, 0], mouth: { curve: 0.95, open: 0.55, w: 1.15, skew: 0 }, bags: 0, blush: 0.6 },
  tentato: { ...FACE.neutra, browL: [1.6, 2.2], browR: [0.4, 0.2], lid: 0.12, gaze: [0.5, 0], mouth: { curve: 0.55, open: 0, w: 0.95, skew: 0.5 }, bags: 0, blush: 0.2 },
  sorpresa: { ...FACE.neutra, browL: [3.0, 2.4], browR: [3.0, 2.4], lid: -0.08, gaze: [0, 0], mouth: { curve: -0.1, open: 0.7, w: 0.65, skew: 0 }, bags: 0 },
  sgomento: { ...FACE.neutra, browL: [3.2, 1.0], browR: [3.2, 1.0], lid: -0.06, gaze: [0, -0.3], mouth: { curve: -0.55, open: 0.35, w: 0.7, skew: 0.2 }, bags: 0 },
  sconsolato: { ...FACE.neutra, browL: [1.8, -1.2], browR: [1.8, -1.2], lid: 0.45, gaze: [0, 0], mouth: { curve: -0.6, open: 0, w: 0.85, skew: 0.25 }, bags: 0.6 },
  soddisfatto: { ...FACE.neutra, browL: [0.8, 0.6], browR: [0.8, 0.6], lid: 0.2, gaze: [0, 0], mouth: { curve: 0.85, open: 0.12, w: 1.1, skew: 0.1 }, bags: 0, blush: 0.35 },
  concentrato: { ...FACE.neutra, browL: [0.4, -0.2], browR: [0.4, -0.2], lid: 0.22, gaze: [0, -0.7], mouth: { curve: 0.2, open: 0, w: 0.85, skew: 0 }, bags: 0 },
};

/** Luci di scena (stessa grammatica dell'EP01): supermercato bianco caldo, casa la sera calda. */
export function lightSuper(R) {
  R.lightDir = [-0.55, -0.85];
  R.rimColor = '#FFF4DE';
  R.rimAlpha = 0.5;
  R.rimWidth = undefined;
}
export function lightCasa(R) {
  R.lightDir = [-0.7, -0.7];
  R.rimColor = '#FFD9A8';
  R.rimAlpha = 0.6;
  R.rimWidth = undefined;
}

/**
 * Luca che spinge il carrello: camminata a velocità V con passi veri, mani sulla maniglia (vincolo), carrello che
 * avanza della stessa distanza (ruote che girano per distanza / raggio). `yaw` ±80: verso destra o sinistra.
 * Restituisce una funzione di stato al tempo locale.
 */
export function cartPush({ V = 105, tStop = 40, dStop, t0 = 0, X0 = 0, yaw = 80, handle = 44 }) {
  const walk = makeWalk({ V, tStop, dStop: dStop ?? V * tStop, t0 });
  const dir = Math.sign(Math.sin((yaw * Math.PI) / 180));
  return (u, extra = {}) => {
    const w = walk.state(u);
    const X = X0 + Math.sin((yaw * Math.PI) / 180) * w.d;
    const hx = X + dir * handle;
    // mani sulla maniglia: la barra corre trasversale, le mani a 19 cm dal centro
    const hands = {
      L: { pos: toChar([hx, CART.handleY, -17 * dir], X, yaw), w: 1, local: [0, -3.6, 1.2] },
      R: { pos: toChar([hx, CART.handleY, 17 * dir], X, yaw), w: 1, local: [0, -3.6, 1.2] },
    };
    const base = walk.body(u, {
      chest: [9, 0, 0],
      spine: [5, 0, 0],
      neck: [0, 0, 0],
      head: extra.head ?? [2, 0, 0],
      armR: { flex: 40, abd: 10, elbow: 40, twist: -10 },
      armL: { flex: 40, abd: 10, elbow: 40, twist: -10 },
    });
    const { pose, err } = constrain(breathe(base, u), { feet: w.feet, hands });
    return { X, yaw, pose, err, w, cartX: hx, dist: w.d, dir };
  };
}

/** Disegna Luca con il carrello (carrello in primo piano rispetto al corpo, mani sopra la maniglia). */
export function drawPusher(R, m, s, face, contents = [], opts = {}) {
  const { ctx } = R;
  note({ ikFoot: Math.max(s.err.footL ?? 0, s.err.footR ?? 0), ikMano: Math.max(s.err.handL ?? 0, s.err.handR ?? 0), ...feetDbg(s.pose, s.X, s.yaw, s.w), visibile: true });
  drawCart(ctx, m, s.cartX, s.dir, s.dist, contents, 'back');
  luca(R, m, s.X, s.yaw, { ...s.pose, pack: false }, face, { shadowRx: 22, ...opts });
  drawCart(ctx, m, s.cartX, s.dir, s.dist, contents, 'front');
}

/**
 * Primo piano di reazione (mezzo primo piano): Luca a grande scala, sfondo sfocato già dipinto, camera con un
 * leggero dolly. `pose(u)` e `face(u)` sono tracce; `cam(u)` = { dx, dy, z }.
 */
export function closeup(R, u, { bg, shot, cam, pose, face, X = 0, yaw = 18, blinks = [], extras, light = lightSuper, after }) {
  const { ctx } = R;
  const c = cam(u);
  if (bg) drawLayer(ctx, bg, shot, { dx: c.dx * 0.4, dy: c.dy * 0.4, z: 1 + (c.z - 1) * 0.5 }, 0.5);
  const m = mapper(shot, c);
  light(R);
  const out = luca(R, m, X, yaw, { ...pose(u), pack: false }, blink(face(u), u, blinks), { groundShadow: false, extras: extras ? (o) => extras(o, m, u) : undefined });
  after?.(m, out, u);
  return { m, out };
}

/** Sfondo sfocato del supermercato (per i primi piani): scaffali colorati fuori fuoco e luci. */
export function buildBokehSuper(seed = 1, tint = 'rgba(255,250,240,0.25)') {
  return makeLayer((ctx) => {
    ctx.fillStyle = vgrad(ctx, -260, H + 260, [[0, '#F4EDE2'], [0.55, '#E6DCCB'], [1, '#D9CCB6']]);
    ctx.fillRect(-260, -260, W + 520, H + 520);
    const cols = ['#E9A23B', '#D9443A', '#4E7FC1', '#F2B9C6', '#F5B13D', '#2F5C9E', '#D7A954', '#F08A24'];
    for (let r = 0; r < 6; r++) {
      const y = 200 + r * 260;
      ctx.fillStyle = 'rgba(185,168,142,0.7)';
      ctx.fillRect(-260, y + 120, W + 520, 16);
      for (let i = 0; i < 16; i++) {
        const x = -200 + i * 100 + rand(seed * 31 + r * 17 + i) * 30;
        ctx.fillStyle = cols[Math.floor(rand(seed * 7 + r * 13 + i) * cols.length)];
        rr(ctx, x, y + 20 + rand(i + r) * 20, 70, 100, 8);
        ctx.fill();
      }
    }
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = 'rgba(255,252,240,0.9)';
      rr(ctx, -100 + i * 260, -40, 200, 26, 10);
      ctx.fill();
    }
    ctx.fillStyle = tint;
    ctx.fillRect(-260, -260, W + 520, H + 520);
  }, 30);
}

/**
 * Cestello del carrello visto dall'alto (dettaglio): rete in prospettiva leggera, prodotti visti da sopra.
 * `items` = [{ kind, x, y, rot, drop }] in coordinate del cestello 0..1; `drop` 0..1 = in arrivo dall'alto (più
 * grande e un poco sfocato finché non tocca il fondo).
 */
export function topBasket(ctx, cx, cy, s, items, opts = {}) {
  const w = 56 * s;
  const h = 86 * s;
  ctx.save();
  // pavimento sotto (si vede tra le maglie)
  ctx.fillStyle = opts.floor ?? '#DCD2C1';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(150,130,105,0.25)';
  ctx.lineWidth = 3;
  for (let i = -4; i < 12; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 180 + (opts.floorShift ?? 0), 0);
    ctx.lineTo(i * 180 - 400 + (opts.floorShift ?? 0), H);
    ctx.stroke();
  }
  // fondo del cestello
  rr(ctx, cx - w / 2, cy - h / 2, w, h, 3 * s);
  ctx.fillStyle = 'rgba(120,116,110,0.18)';
  ctx.fill();
  const net = (a, lw) => {
    ctx.strokeStyle = `rgba(150,146,140,${a})`;
    ctx.lineWidth = lw;
    for (let i = 1; i < 10; i++) {
      ctx.beginPath();
      ctx.moveTo(cx - w / 2 + (w * i) / 10, cy - h / 2);
      ctx.lineTo(cx - w / 2 + (w * i) / 10, cy + h / 2);
      ctx.stroke();
    }
    for (let i = 1; i < 16; i++) {
      ctx.beginPath();
      ctx.moveTo(cx - w / 2, cy - h / 2 + (h * i) / 16);
      ctx.lineTo(cx + w / 2, cy - h / 2 + (h * i) / 16);
      ctx.stroke();
    }
  };
  net(0.7, 0.5 * s);
  // ombra interna
  const g = ctx.createRadialGradient(cx, cy, 10 * s, cx, cy, 60 * s);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(40,30,20,0.18)');
  ctx.fillStyle = g;
  rr(ctx, cx - w / 2, cy - h / 2, w, h, 3 * s);
  ctx.fill();
  for (const it of items) {
    const d = it.drop ?? 0;
    const k = 1 + 0.35 * d;
    ctx.save();
    if (d > 0) ctx.filter = `blur(${(d * 6).toFixed(1)}px)`;
    ctx.globalAlpha = it.alpha ?? 1;
    // ombra di appoggio
    if (d < 0.05) {
      ctx.save();
      ctx.filter = 'blur(6px)';
      ctx.fillStyle = 'rgba(30,20,10,0.22)';
      ctx.beginPath();
      ctx.ellipse(cx + (it.x - 0.5) * w + 4 * s, cy + (it.y - 0.5) * h + 4 * s, PROD[it.kind].w * 0.5 * s, PROD[it.kind].h * 0.45 * s, it.rot ?? 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    const px = cx + (it.x - 0.5) * w;
    const py = cy + (it.y - 0.5) * h + (PROD[it.kind].h * s * k) / 2;
    drawProduct(ctx, it.kind, px, py, s * k, it.rot ?? 0);
    ctx.restore();
  }
  // bordo superiore spesso del cestello (più vicino alla camera)
  ctx.strokeStyle = SUP.metalLight;
  ctx.lineWidth = 2.6 * s;
  rr(ctx, cx - w / 2 - 3 * s, cy - h / 2 - 3 * s, w + 6 * s, h + 6 * s, 4 * s);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120,116,110,0.5)';
  ctx.lineWidth = 0.6 * s;
  ctx.stroke();
  // manico rosso in basso (lato di Luca)
  ctx.strokeStyle = '#D4483B';
  ctx.lineWidth = 4 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - w / 2 + 4 * s, cy + h / 2 + 9 * s);
  ctx.lineTo(cx + w / 2 - 4 * s, cy + h / 2 + 9 * s);
  ctx.stroke();
  ctx.restore();
}

/** Contenuto del carrello pieno della prima spesa (ordine = ordine d'acquisto, sempre lo stesso nel film). */
export const CART_FULL = [
  'biscotti', 'patatine', 'bibita', 'cioccolato', 'cereali', 'merendine', 'succo', 'cracker', 'bibita', 'patatine', 'biscotti', 'succo', 'merendine', 'cioccolato', 'cereali', 'bibita',
];
/** Posizioni dall'alto (0..1) dei prodotti del carrello pieno. */
export const TOP_SLOTS = [
  [0.3, 0.25, 0.1], [0.7, 0.3, -0.2], [0.5, 0.55, 1.4], [0.28, 0.72, 0.3], [0.72, 0.7, -0.1], [0.5, 0.18, 0.05],
  [0.2, 0.48, -0.4], [0.78, 0.5, 0.25], [0.6, 0.82, 1.6], [0.38, 0.4, -0.15], [0.62, 0.35, 0.3], [0.3, 0.9, 0.2],
  [0.5, 0.72, -0.3], [0.7, 0.12, 0.1], [0.42, 0.62, 0.4], [0.24, 0.1, -1.2],
];

/** Totale plausibile della prima spesa: somma dei prezzi dei prodotti del carrello pieno. */
export const TOTALE = CART_FULL.reduce((s, k) => s + PROD[k].prezzo, 0);
export const euro = (v) => v.toFixed(2).replace('.', ',') + ' €';

/** Sottotitoli bruciati nell'immagine (stile dell'EP01: Nunito, bianco con ombra morbida, niente riquadri). */
export function caption(ctx, text, alpha = 1, y = 1330) {
  if (alpha <= 0 || !text) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '800 50px Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > 860 && line) {
      lines.push(line);
      line = w;
    } else line = t;
  }
  lines.push(line);
  lines.forEach((l, i) => {
    const yy = y + (i - (lines.length - 1) / 2) * 62;
    ctx.shadowColor = 'rgba(20,14,10,0.55)';
    ctx.shadowBlur = 14;
    ctx.lineWidth = 9;
    ctx.strokeStyle = 'rgba(30,22,18,0.55)';
    ctx.strokeText(l, W / 2 - 40, yy);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(l, W / 2 - 40, yy);
  });
  ctx.restore();
}

export { EASE, clamp, lerp, mix, ramp, smooth, track, P, fk, toStage, toChar, constrain, breathe, blink };
