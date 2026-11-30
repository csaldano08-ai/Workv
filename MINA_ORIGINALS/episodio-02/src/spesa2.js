/**
 * Scena 06: la spesa con la lista. Stesso supermercato della prima visita, luce più ordinata. Luca consulta la
 * lista vera, prende il broccolo, lo mette nel carrello, spunta la voce (il pollice tocca la casella vera e solo
 * allora la voce passa negli «Acquistati»), poi la pasta. Ripassa davanti agli stessi biscotti, sorride e prosegue.
 * Il carrello della seconda visita contiene solo ciò che è nella lista: broccolo e pasta.
 */
import { H, W, drawLayer, grade, hand, luca, makeLayer, mapper, note, phone, rr, vgrad, glow } from './kit2.js';
import { PROD, buildAisle, drawCart, drawProduceSide, drawProduct, drawPromo, priceTag, SUP } from './super.js';
import { F2, EASE, P, blink, breathe, buildBokehSuper, cartPush, clamp, closeup, constrain, drawPusher, fk, lerp, lightSuper, mix, ramp, toChar, toStage, track } from './common.js';

let L = {};
const SHOT_V = { x0: 0, S0: 5.4, gy: 1470 };

export function build() {
  L.verdura = buildAisle(SHOT_V, -300, 500, { sign: 'Frutta e verdura', signX: 60, signColor: '#7FA36B', seed: 9 });
  L.corsia = buildAisle(SHOT_V, -300, 700, { sign: 'Dolci e snack', signX: 200, seed: 5 });
  L.bokeh = buildBokehSuper(8, 'rgba(255,255,250,0.3)');
}

// ─────────────────────────────── telefono in mano (dettaglio) ───────────────────────────────

/** Punto dell'immagine dell'app (pixel 780×1688) → schermo, per un telefono disegnato con `phone()`. */
function screenPt(cx, cy, h, rot, ix, iy) {
  const w = h * 0.4855;
  const b = h * 0.022;
  const sw = w - b * 2;
  const lx = -w / 2 + b + (ix * sw) / 780;
  const ly = -h / 2 + b + (iy * sw) / 780;
  return [cx + lx * Math.cos(rot) - ly * Math.sin(rot), cy + lx * Math.sin(rot) + ly * Math.cos(rot)];
}

/** Punta del pollice della mano `hand(..., 'pollice')` rispetto al centro del palmo. */
function thumbTip(s, rot, th, mirror = false) {
  const a = -0.55 + th;
  let lx = -3.2 + (0 * Math.cos(a) - -6.2 * Math.sin(a));
  const ly = 0.6 + (0 * Math.sin(a) + -6.2 * Math.cos(a));
  if (mirror) lx = -lx;
  return [s * (lx * Math.cos(rot) - ly * Math.sin(rot)), s * (lx * Math.sin(rot) + ly * Math.cos(rot))];
}

/**
 * Telefono tenuto nella mano sinistra, il pollice destro tocca la casella vera della voce all'istante `uTouch`:
 * prima del contatto si vede la schermata «prima», dal contatto in poi quella «dopo» (catturate dall'app).
 */
function phoneCheck(ctx, u, d, imgBefore, imgAfter, uTouch, box = [81, 695], bg) {
  ctx.drawImage(bg, -260, -260);
  ctx.fillStyle = 'rgba(255,250,240,0.12)';
  ctx.fillRect(0, 0, W, H);
  const h = 1480;
  const cx = W / 2 - 10;
  const cy = 900;
  const rot = 0.04;
  // mano sinistra che regge il telefono da sotto (dietro il telefono)
  hand(ctx, cx + 40, cy + h * 0.46, 15, 0.1, 'presa', {});
  const touched = u >= uTouch;
  phone(ctx, cx, cy, h, rot, (c, x, y, w, hh) => {
    c.fillStyle = '#FBF7EF';
    c.fillRect(x, y, w, hh);
    c.drawImage(touched ? imgAfter : imgBefore, x, y, w, (1688 * w) / 780);
  });
  // il pollice: entra, tocca la casella (contatto all'istante del cambio), si alza
  const target = screenPt(cx, cy, h, rot, box[0], box[1]);
  // la mano destra entra da sinistra in basso: il palmo resta fuori dal bordo del telefono, solo il pollice
  // arriva sulla casella (il testo della voce resta leggibile)
  const s = 13;
  const hr = 0.55;
  const th = 0.25;
  const tip = thumbTip(s, hr, th, true);
  const approach = EASE.io(clamp((u - (uTouch - 0.28)) / 0.28));
  const leave = EASE.io(clamp((u - (uTouch + 0.12)) / 0.3));
  const off = [lerp(-260, 0, approach) - leave * 180, lerp(300, 0, approach) + leave * 220];
  const press = Math.exp(-Math.pow((u - uTouch) / 0.05, 2));
  const px = target[0] - tip[0] + off[0];
  const py = target[1] - tip[1] + off[1] + press * 4;
  hand(ctx, px, py, s, hr, 'pollice', { thumb: th, mirror: true });
  return target;
}

// ─────────────────────────────── lista2: in corsia con la lista ───────────────────────────────

const LISTA = (() => {
  const X = -20;
  const YAW = 70;
  const CART_X = X + 46;
  const base = P({ rootY: -1, root: [2, 0, 1.5], spine: [3, 0, -1.5], chest: [5, 0, -1], neck: [10, 0, 0], head: [14, -8, 0], armR: { flex: 14, abd: 4, elbow: 112, twist: -14, wrist: 0 }, armL: { flex: 40, abd: 10, elbow: 40, twist: -10 }, prop: 'phone' });
  const FEET = { L: [X - 2, 8, -9.5], R: [X + 6, 8, 9.5] };
  const state = (u) => {
    const pose0 = breathe(P(base, { head: [14 + 2 * Math.sin(u * 2), -8, 0] }), u);
    const feet = { L: { ankle: toChar(FEET.L, X, YAW), pitch: 0 }, R: { ankle: toChar(FEET.R, X, YAW), pitch: 0 } };
    const hands = { L: { pos: toChar([CART_X, 100, -17], X, YAW), w: 1, local: [0, -3.6, 1.2] } };
    const { pose, err } = constrain(pose0, { feet, hands });
    return { X, YAW, pose, err, CART_X };
  };
  return { state };
})();

function lista2(R, u, d) {
  const { ctx } = R;
  const s = LISTA.state(u);
  const k = EASE.io(clamp(u / d));
  const cam = { dx: lerp(10, 22, k), z: lerp(1.08, 1.14, k), dy: -4 };
  drawLayer(ctx, L.verdura, SHOT_V, cam);
  const m = mapper(SHOT_V, cam);
  lightSuper(R);
  note({ ikMano: s.err.handL ?? 0, ikFoot: Math.max(s.err.footL ?? 0, s.err.footR ?? 0) });
  drawProduceSide(ctx, m, 120, 4);
  drawCart(ctx, m, s.CART_X, 1, 0, [], 'back');
  luca(R, m, s.X, s.YAW, { ...s.pose, pack: false }, blink(F2.concentrato, u, [0.7]), { shadowRx: 22 });
  drawCart(ctx, m, s.CART_X, 1, 0, [], 'front');
  grade(ctx, 0.1, 0.28);
}

// ─────────────────────────────── spalla: da dietro la spalla ───────────────────────────────

function spalla(R, u, d, env) {
  const { ctx } = R;
  ctx.drawImage(L.bokeh, -260, -260);
  const k = EASE.io(clamp(u / d));
  // il telefono leggibile, la lista vera: «Broccolo 330 g · SERVE OGGI»
  const h = lerp(1400, 1460, k);
  phone(ctx, W / 2 + 120, 860, h, 0.08, (c, x, y, w, hh) => {
    c.fillStyle = '#FBF7EF';
    c.fillRect(x, y, w, hh);
    c.drawImage(env.ui.lista_broccolo_prima, x, y, w, (1688 * w) / 780);
  });
  hand(ctx, W / 2 + 170, 860 + h * 0.46, 15, 0.15, 'presa', {});
  // spalla e capelli di Luca in primo piano, fuori fuoco (in basso a sinistra)
  ctx.save();
  ctx.filter = 'blur(14px)';
  ctx.fillStyle = '#5B6E9C';
  ctx.beginPath();
  ctx.ellipse(40, 1900, 520, 520, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5A3A2A';
  ctx.beginPath();
  ctx.ellipse(-60, 1180, 300, 330, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F2B48F';
  ctx.beginPath();
  ctx.ellipse(150, 1360, 70, 110, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  grade(ctx, 0.08, 0.32);
}

// ─────────────────────────────── broccolo (dettaglio) ───────────────────────────────

function broccolo(R, u, d) {
  const { ctx } = R;
  const s = 15 * lerp(1, 1.08, EASE.io(clamp(u / d)));
  ctx.drawImage(L.bokeh, -260, -260);
  ctx.fillStyle = vgrad(ctx, 1000, H, [[0, '#C79D6E'], [1, '#A47A50']]);
  ctx.fillRect(0, 1160, W, H);
  rr(ctx, -40, 1040, W + 80, 140, 20);
  ctx.fillStyle = '#D6B48A';
  ctx.fill();
  for (let i = 0; i < 4; i++) drawProduct(ctx, 'broccolo', 200 + i * 230, 1120 - (i % 2) * 30, s, (i - 1.5) * 0.12, { dim: i % 2 ? 0.08 : 0 });
  priceTag(ctx, W / 2 + 40, 1190, s * 1.1, PROD.broccolo.prezzo);
  grade(ctx, 0.1, 0.34);
}

// ─────────────────────────────── prende (il broccolo nel carrello) ───────────────────────────────

const PRENDE = (() => {
  const X = 10;
  const YAW = 84;
  const STAND_X = 54;
  const CART_X = -46;
  const base = P({ rootY: -1, root: [2, 0, 0], spine: [3, 0, 0], chest: [5, 0, 0], neck: [2, 0, 0], head: [0, 0, 0], armR: { flex: 6, abd: 9, elbow: 22 }, armL: { flex: 2, abd: 8, elbow: 40, twist: -20 } });
  const reach = P(base, { rootY: -5, root: [16, 0, 0], spine: [8, 0, 0], chest: [10, 0, 0], neck: [-2, 0, 0], head: [6, 0, 0], armR: { flex: 60, abd: 6, elbow: 20, twist: -10 } });
  const lift = P(base, { rootY: -2, root: [6, 0, 0], chest: [6, -10, 0], neck: [0, -6, 0], head: [4, -8, 0], armR: { flex: 40, abd: 22, elbow: 70, twist: -20 } });
  const lower = P(base, { rootY: -4, root: [12, 0, -4], spine: [8, 0, -6], chest: [8, -18, -6], neck: [6, -8, 0], head: [14, -10, 0], armR: { flex: 30, abd: 30, elbow: 30, twist: -20 } });
  const after = P(base, { root: [3, 0, 0], chest: [6, -6, 0], head: [2, -4, 0] });
  const body = track([[0, base], [0.3, reach, 'io'], [0.42, reach], [0.7, lift, 'io'], [0.95, lower, 'io'], [1.02, lower], [1.2, after, 'o']]);
  const U_GRAB = 0.36;
  const U_DROP = 1.0;
  const FEET = { L: [X - 2, 8, -9.5], R: [X - 10, 8, 9.5] };
  const state = (u, grabPt) => {
    const pose0 = breathe(body(u), u);
    const dropPt = [CART_X + 48, 88, 26];
    const feet = { L: { ankle: toChar(FEET.L, X, YAW), pitch: 0 }, R: { ankle: toChar(FEET.R, X, YAW), pitch: 0 } };
    const wGrab = ramp(u, 0.12, U_GRAB) * (1 - ramp(u, U_GRAB + 0.05, 0.6));
    const wDrop = ramp(u, 0.75, 0.94) * (1 - ramp(u, U_DROP + 0.02, 1.18));
    const hands = {};
    const g = [grabPt[0], grabPt[1], 0];
    if (wGrab > 0) hands.R = { pos: toChar(g, X, YAW), w: wGrab };
    else if (wDrop > 0) hands.R = { pos: toChar(dropPt, X, YAW), w: wDrop };
    const { pose, err } = constrain(pose0, { feet, hands });
    const palm = toStage(fk(pose)('wrR', [0, -4.6, 1.5]), X, YAW);
    const d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const mp = wGrab > 0.999 ? d3(palm, g) : wDrop > 0.999 ? d3(palm, dropPt) : null;
    return { X, YAW, pose, err, palm, mp, held: u >= U_GRAB && u < U_DROP, inCart: u >= U_DROP, onStand: u < U_GRAB, STAND_X, CART_X };
  };
  return { state, U_GRAB, U_DROP };
})();

function prende(R, u, d) {
  const { ctx } = R;
  const k = EASE.io(clamp(u / d));
  const cam = { dx: lerp(6, 12, k), z: lerp(1.12, 1.16, k), dy: -6 };
  drawLayer(ctx, L.verdura, SHOT_V, { dx: cam.dx + 80, z: cam.z, dy: cam.dy }, 0.85);
  const m = mapper(SHOT_V, cam);
  lightSuper(R);
  // stato del banco: un broccolo in meno dall'istante della presa
  const grabPt = drawProduceSide(ctx, m, PRENDE.state(0, [0, 0]).STAND_X, 4);
  const s = PRENDE.state(u, grabPt);
  drawProduceSide(ctx, m, s.STAND_X, s.onStand ? 4 : 3);
  note({ ikFoot: Math.max(s.err.footL ?? 0, s.err.footR ?? 0), mano_prodotto: s.mp, visibile: true });
  const face = blink(s.onStand ? F2.concentrato : F2.soddisfatto, u, [0.8]);
  luca(R, m, s.X, s.YAW, { ...s.pose, pack: false }, face, { shadowRx: 22 });
  const fall = clamp((u - PRENDE.U_DROP) / 0.16);
  const rel = PRENDE.state(PRENDE.U_DROP - 1e-3, grabPt).palm;
  const contents = s.inCart ? [{ kind: 'broccolo', slot: 1, at: [lerp(rel[0], s.CART_X + 44, EASE.i(fall)), lerp(rel[1] - 8, 52, EASE.i(fall))], rot: lerp(0.1, 0.05, fall) }] : [];
  drawCart(ctx, m, s.CART_X, 1, 0, contents, 'back');
  if (s.held) drawProduct(ctx, 'broccolo', m.x(s.palm[0]), m.y(s.palm[1] - 8), m.S, lerp(-0.3, 0.1, ramp(u, PRENDE.U_GRAB, PRENDE.U_DROP)));
  drawCart(ctx, m, s.CART_X, 1, 0, contents, 'front');
  grade(ctx, 0.1, 0.28);
}

// ─────────────────────────────── spunta (il pollice sulla casella vera) ───────────────────────────────

function spunta(R, u, d, env) {
  // «spunti…» cade a 42,0 s: il pollice tocca la casella a 0,3 s dall'inizio dell'inquadratura (41,7 s)
  phoneCheck(R.ctx, u, d, env.ui.lista_broccolo_prima, env.ui.lista_broccolo_dopo, 0.3, [81, 695], L.bokeh);
  grade(R.ctx, 0.08, 0.32);
}

// ─────────────────────────────── pasta (match cut: presa e spunta) ───────────────────────────────

function pasta(R, u, d, env) {
  const { ctx } = R;
  if (u < 0.55) {
    // la mano prende la pasta dallo scaffale (vista di fronte, fila di confezioni uguali)
    const s = 14;
    ctx.drawImage(L.bokeh, -260, -260);
    ctx.fillStyle = '#DCD3C3';
    ctx.fillRect(0, 1130, W, 40);
    const v = u / 0.55;
    const grab = 0.4;
    for (let i = 0; i < 5; i++) {
      const x = W / 2 + (i - 2) * 13.5 * s;
      if (i === 2) continue;
      drawProduct(ctx, 'pasta', x, 1130, s, 0);
    }
    const lift = EASE.io(clamp((v - grab) / (1 - grab)));
    const reach = EASE.o3(clamp(v / grab));
    const bx = W / 2 + lift * 120;
    const by = 1130 - lift * 260;
    drawProduct(ctx, 'pasta', bx, by, s, lift * -0.15);
    ctx.fillStyle = SUP.lip;
    ctx.fillRect(0, 1130, W, 3 * s);
    hand(ctx, lerp(W + 200, bx + 90, reach) + (v > grab ? lift * 0 : 0), lerp(900, by - 160, reach), s * 1.05, -1.2, v > grab * 0.95 ? 'presa' : 'aperta', {});
    priceTag(ctx, W / 2 - 13.5 * s * 1.5, 1134 + 3 * s, s * 1.1, PROD.pasta.prezzo);
    grade(ctx, 0.1, 0.32);
    return;
  }
  // «fatto!» a 43,3 s: il pollice tocca «Pasta di semola» a 0,7 s dall'inizio dell'inquadratura (42,6 s)
  phoneCheck(ctx, u, d, env.ui.lista_pasta_prima, env.ui.lista_pasta_dopo, 0.7, [81, 695], L.bokeh);
  grade(ctx, 0.08, 0.32);
}

// ─────────────────────────────── ripassa davanti ai biscotti ───────────────────────────────

const RIPASSA = cartPush({ V: 82, X0: -60, yaw: 80, t0: -0.4 });
function ripassa(R, u, d) {
  const { ctx } = R;
  // la testa si gira verso l'offerta (breve esitazione), un piccolo sorriso, e torna avanti: prosegue
  const look = track([[0, 0], [0.45, 0], [0.75, 1, 'io'], [1.25, 1], [1.6, 0, 'io'], [d, 0]])(u);
  const s = RIPASSA(u, { head: [0, -20 * look, 0] });
  const cam = { dx: s.X + 50, z: 1.06 };
  drawLayer(ctx, L.corsia, SHOT_V, cam);
  const m = mapper(SHOT_V, cam);
  lightSuper(R);
  // stessa testata delle offerte della prima visita: i biscotti sono ancora lì (ne manca uno: quello della prima spesa)
  // la testata sta in fondo, dietro il piano dove cammina Luca (ci passa davanti)
  drawPromo(ctx, mapper({ ...SHOT_V, gy: SHOT_V.gy - 34 * SHOT_V.S0 }, cam), 90, [3, 3, 2, 3]);
  const face = blink(mix(F2.sicuro, mix(F2.tentato, F2.soddisfatto, ramp(u, 1.0, 1.3)), look), u, [0.3, 1.7]);
  // nella lista vera risultano acquistati broccolo, carote e pasta: sono gli stessi tre prodotti nel carrello
  const contents = [{ kind: 'broccolo', slot: 1 }, { kind: 'carote', slot: 0 }, { kind: 'pasta', slot: 2 }];
  drawPusher(R, m, { ...s, pose: { ...s.pose, head: [s.pose.head[0], s.pose.head[1] - 22 * look, s.pose.head[2]] } }, face, contents);
  grade(ctx, 0.1, 0.28);
}

export const SHOTS = { lista2, spalla, broccolo, prende, spunta, pasta, ripassa };
