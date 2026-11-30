/**
 * Scene 01–02: l'ingresso (due cose… e mezzo supermercato) e le offerte, con l'accumulo nel carrello.
 * Stato degli oggetti (registro di continuità in docs/EPISODIO-02.md): il carrello entra vuoto, la prima confezione
 * che vi entra sono i biscotti (presa dalla testata), poi le patatine e il resto; i prodotti presi spariscono dallo
 * scaffale nell'istante della presa e restano nel carrello in tutte le inquadrature successive.
 */
import { H, W, drawLayer, glow, grade, hand, luca, makeLayer, mapper, note, rr, vgrad, rand, baseMap, feetDbg } from './kit2.js';
import { SUP, PROD, PROMO, buildAisle, drawCart, drawDoors, drawProduct, drawPromo, floorTiles, priceTag } from './super.js';
import {
  CART_FULL, F2, TOP_SLOTS, EASE, P, blink, breathe, buildBokehSuper, cartPush, clamp, closeup, constrain, drawPusher, fk, lerp,
  lightSuper, mix, ramp, smooth, toChar, toStage, topBasket, track,
} from './common.js';

let L = {};

const SHOT_IN = { x0: 0, S0: 5.6, gy: 1480 };
const SHOT_AISLE = { x0: 0, S0: 5.4, gy: 1470 };

export function build() {
  // ingresso visto dall'interno: parete d'ingresso con le porte aperte a sinistra, poi gli scaffali
  L.ingresso = makeLayer((ctx) => {
    const m = baseMap(SHOT_IN);
    ctx.fillStyle = vgrad(ctx, -260, m.y(0), [[0, SUP.ceiling], [0.3, SUP.wall], [1, SUP.wallLow]]);
    ctx.fillRect(-1800, -260, W + 3600, m.y(0) + 260);
    drawDoors(ctx, m, -150, 1, {
      drawBeyond: (c) => {
        c.fillStyle = vgrad(c, m.y(230), m.y(0), [[0, '#BFD8E6'], [0.7, '#E7EEE8'], [1, '#B9BDB4']]);
        c.fillRect(m.x(-240), m.y(230), 180 * m.S, 230 * m.S);
        c.fillStyle = '#9FB49A';
        for (let i = 0; i < 4; i++) {
          c.beginPath();
          c.ellipse(m.x(-230 + i * 45), m.y(70), 26 * m.S, 40 * m.S, 0, 0, Math.PI * 2);
          c.fill();
        }
      },
    });
    // fila di carrelli accanto all'ingresso (dove Luca ha preso il suo)
    for (let i = 0; i < 3; i++) drawCart(ctx, m, -40 + i * 9, 1, 0, [], 'all');
    // inizio degli scaffali
    ctx.save();
    const a = buildAisle(SHOT_IN, 60, 600, { seed: 3, back: 0 });
    ctx.drawImage(a, -260 - a.ox, -260);
    ctx.restore();
    // insegna di benvenuto (generica)
    rr(ctx, m.x(-230), m.y(268), 160 * m.S, 20 * m.S, 4 * m.S);
    ctx.fillStyle = '#C9785A';
    ctx.fill();
    ctx.fillStyle = '#FFF8EE';
    ctx.font = `800 ${9 * m.S}px Nunito, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Benvenuti', m.x(-150), m.y(258));
    floorTiles(ctx, m, 0, 120, -1800, W + 3600);
  }, 0, 1600, 1600);
  L.corsia = buildAisle(SHOT_AISLE, -300, 600, { sign: 'Dolci e snack', signX: 140, seed: 5 });
  L.bokeh = buildBokehSuper(2);
  L.bokeh2 = buildBokehSuper(5, 'rgba(255,240,220,0.2)');
  // scaffale delle offerte visto di fronte (per i dettagli)
  L.offerte = makeLayer((ctx) => {
    ctx.fillStyle = '#E4DACA';
    ctx.fillRect(-260, -260, W + 520, H + 520);
  });
}

// ─────────────────────────────── 01 · porte ───────────────────────────────

function porte(R, u, d) {
  const { ctx } = R;
  const shot = { x0: 0, S0: 4.6, gy: 1640 };
  const open = EASE.io(ramp(u, 0.25, 1.05));
  const m = mapper(shot, { dx: 0, z: lerp(1.0, 1.06, EASE.io(clamp(u / d))) });
  // facciata del negozio (fuori, mattina di sabato: luce fredda e chiara)
  ctx.fillStyle = vgrad(ctx, 0, H, [[0, '#D9E4EC'], [0.5, '#E8E2D8'], [1, '#C9C2B6']]);
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#E9E3D9';
  ctx.fillRect(m.x(-400), m.y(330), 800 * m.S, 330 * m.S);
  ctx.fillStyle = '#C9785A';
  rr(ctx, m.x(-150), m.y(300), 300 * m.S, 40 * m.S, 6 * m.S);
  ctx.fill();
  ctx.fillStyle = '#FFF8EE';
  ctx.font = `800 ${20 * m.S}px Nunito, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SUPERMERCATO', m.x(0), m.y(280));
  drawDoors(ctx, m, 0, open, {
    drawBeyond: (c) => {
      // dentro: il supermercato caldo e sfocato
      c.save();
      c.globalAlpha = 1;
      c.drawImage(L.bokeh, m.x(-90) - 260 * 0.5, m.y(230) - 200, W * 0.8, H * 0.8);
      c.fillStyle = 'rgba(255,236,200,0.28)';
      c.fillRect(0, 0, W, H);
      c.restore();
    },
  });
  // luce calda che esce quando le porte si aprono
  glow(ctx, m.x(0), m.y(120), 520 * open, 'rgba(255,226,170,0.55)', open);
  // pavimento esterno
  ctx.fillStyle = vgrad(ctx, m.y(0), H, [[0, '#B9B2A6'], [1, '#9F988C']]);
  ctx.fillRect(0, m.y(0), W, H);
  ctx.fillStyle = 'rgba(255,226,170,0.25)';
  ctx.beginPath();
  ctx.moveTo(m.x(-90 * open), m.y(0));
  ctx.lineTo(m.x(90 * open), m.y(0));
  ctx.lineTo(m.x(160 * open), H);
  ctx.lineTo(m.x(-160 * open), H);
  ctx.closePath();
  ctx.fill();
  // il carrello di Luca entra dal basso, fuori fuoco (sta arrivando lui)
  const k = ramp(u, 0.6, d);
  if (k > 0) {
    ctx.save();
    ctx.filter = 'blur(9px)';
    ctx.strokeStyle = '#D4483B';
    ctx.lineWidth = 30;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-60, H + 40 - k * 260);
    ctx.lineTo(W * 0.42, H + 10 - k * 240);
    ctx.stroke();
    ctx.restore();
  }
  grade(ctx, 0.12, 0.3);
}

// ─────────────────────────────── 02 · entra (e ritorno) ───────────────────────────────

const ENTRA = cartPush({ V: 105, X0: -210, yaw: 80, t0: -0.35 });
// ritorno: continua a camminare con la stessa andatura, più avanti nel negozio (il tempo è passato di poco)
const RITORNO = cartPush({ V: 100, X0: 40, yaw: 80, t0: -0.4 });

function entra(R, u, d, env, t, walker = ENTRA, uOff = 0) {
  const { ctx } = R;
  const s = walker(u + uOff, { head: [0, 0, 0] });
  const camX = s.X + 70;
  const cam = { dx: camX, z: 1 };
  drawLayer(ctx, L.ingresso, SHOT_IN, cam);
  const m = mapper(SHOT_IN, cam);
  lightSuper(R);
  const face = blink(mix(F2.neutra, F2.sicuro, 0.85), u, [0.7, 1.9]);
  drawPusher(R, m, s, face);
  grade(ctx, 0.14, 0.3);
}

function ritorno(R, u, d, env, t) {
  const { ctx } = R;
  const s = RITORNO(u + 0.6, { head: [1, 0, 0] });
  const cam = { dx: s.X + 60, z: lerp(1.0, 1.03, u / d) };
  drawLayer(ctx, L.corsia, SHOT_AISLE, cam);
  const m = mapper(SHOT_AISLE, cam);
  lightSuper(R);
  drawPusher(R, m, s, blink(F2.sicuro, u, [0.5]));
  grade(ctx, 0.14, 0.3);
}

function fgEdge(ctx, m, cam, X) {
  const x = W / 2 + (X - cam.dx * 1.5) * SHOT_AISLE.S0 * 1.5;
  if (x < -300 || x > W + 300) return;
  ctx.save();
  ctx.filter = 'blur(16px)';
  ctx.fillStyle = '#CFC6B6';
  ctx.fillRect(x, 0, 120, H);
  ctx.fillStyle = '#E9A23B';
  for (let i = 0; i < 6; i++) ctx.fillRect(x + 10, 200 + i * 230, 100, 120);
  ctx.restore();
}

// ─────────────────────────────── 03 · vuoto / pieno (dall'alto) ───────────────────────────────

function vuoto(R, u, d) {
  const { ctx } = R;
  const z = lerp(1, 1.04, EASE.io(clamp(u / d)));
  topBasket(ctx, W / 2, 900, 9.2 * z, [], { floorShift: -u * 420 });
  grade(ctx, 0.1, 0.35);
}

function pieno(R, u, d) {
  const { ctx } = R;
  // stessa inquadratura, stessa rete: l'anticipazione del finale della spesa (match cut)
  const z = lerp(1.06, 1.16, EASE.o3(clamp(u / d)));
  const items = CART_FULL.map((kind, i) => ({ kind, x: TOP_SLOTS[i][0], y: TOP_SLOTS[i][1], rot: TOP_SLOTS[i][2] }));
  topBasket(ctx, W / 2, 900, 9.2 * z, items, { floorShift: -u * 420 });
  // qualcosa sporge: due confezioni appoggiate sopra le altre
  drawProduct(ctx, 'cereali', W / 2 + 120 * z, 640, 9.2 * z * 1.25, -0.5);
  drawProduct(ctx, 'patatine', W / 2 - 170 * z, 1240, 9.2 * z * 1.25, 0.6);
  grade(ctx, 0.2, 0.45);
}

// ─────────────────────────────── 04 · corsia ───────────────────────────────

const CORSIA = cartPush({ V: 95, X0: -40, yaw: 76, t0: -0.4 });
function corsia(R, u, d) {
  const { ctx } = R;
  const s = CORSIA(u, { head: [0, -14, 0] });
  const cam = { dx: s.X + 40, z: 1.06 };
  drawLayer(ctx, L.corsia, SHOT_AISLE, cam);
  const m = mapper(SHOT_AISLE, cam);
  lightSuper(R);
  // la testata delle offerte compare a destra: Luca gira lo sguardo
  drawPromo(ctx, m, s.X + 330, [3, 3, 3, 3]);
  const look = ramp(u, 0.4, 0.9);
  const face = blink(mix(F2.sicuro, { ...F2.sicuro, gaze: [0.8, 0.1] }, look), u, [0.3]);
  drawPusher(R, m, { ...s, pose: { ...s.pose, head: [s.pose.head[0], s.pose.head[1] - 10 * look, s.pose.head[2]] } }, face);
  fgEdge(ctx, m, cam, s.X + 300);
  grade(ctx, 0.14, 0.3);
}

// ─────────────────────────────── 05 · dettagli delle offerte ───────────────────────────────

/** Ripiano delle offerte visto di fronte, molto vicino: una fila di confezioni e il cartellino giallo. */
function offerDetail(ctx, u, d, kind, prezzo, vecchio, taken = 0) {
  const p = PROD[kind];
  const s = 13.5 * lerp(1, 1.1, EASE.io(clamp(u / d)));
  const cy = 1060;
  ctx.fillStyle = vgrad(ctx, 0, H, [[0, '#EDE4D5'], [1, '#D8CDB9']]);
  ctx.fillRect(0, 0, W, H);
  // fondo dello scaffale e il ripiano superiore sfocato
  ctx.save();
  ctx.filter = 'blur(12px)';
  for (let i = -3; i < 4; i++) drawProduct(ctx, kind, W / 2 + i * (p.w + 2) * s * 0.8, cy - p.h * s - 200, s * 0.8, 0, { dim: 0.18 });
  ctx.restore();
  ctx.fillStyle = '#DCD3C3';
  ctx.fillRect(0, cy - 30, W, 40);
  const n = 5;
  for (let i = 0; i < n; i++) {
    const x = W / 2 + (i - (n - 1) / 2) * (p.w + 1.5) * s;
    if (i < taken) continue;
    drawProduct(ctx, kind, x, cy, s, 0);
  }
  ctx.fillStyle = SUP.lip;
  ctx.fillRect(0, cy, W, 3 * s);
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.fillRect(0, cy + 3 * s, W, 1.4 * s);
  // cartellino: arriva con un piccolo rimbalzo dell'inquadratura, non con un effetto
  priceTag(ctx, W / 2 + 10 * s, cy + 1 * s, s * 1.3, prezzo, true, vecchio);
  grade(ctx, 0.14, 0.38);
}

function biscotti(R, u, d) {
  offerDetail(R.ctx, u, d, 'biscotti', 1.99, 2.89);
}
function patatine(R, u, d) {
  offerDetail(R.ctx, u, d, 'patatine', 1.49, 2.19);
}

// ─────────────────────────────── 06 · occhi / anche (primi piani) ───────────────────────────────

const CU_SHOT = { x0: 0, S0: 13.2, gy: 3020, cy: H * 0.4 };
const CU_BASE = P({ rootY: -1, root: [2, 0, 0], spine: [3, 0, 0], chest: [6, 0, 0], neck: [3, 0, 0], head: [0, 0, 0], armR: { flex: 6, abd: 9, elbow: 18 }, armL: { flex: 6, abd: 9, elbow: 18 } });

function occhi(R, u, d) {
  const face = track([
    [0, F2.sicuro],
    [0.22, mix(F2.sicuro, { gaze: [0.7, 0.1] }, 1)],
    [0.42, F2.illuminato, 'o'],
    [d, F2.illuminato],
  ]);
  const pose = track([
    [0, P(CU_BASE, { head: [0, -12, 0] })],
    [0.3, P(CU_BASE, { head: [-3, -16, 0], neck: [0, -4, 0] })],
    [0.5, P(CU_BASE, { head: [-6, -18, -4], neck: [-2, -6, 0], chest: [4, -4, 0] }), 'back'],
    [d, P(CU_BASE, { head: [-6, -18, -4], neck: [-2, -6, 0], chest: [4, -4, 0] })],
  ]);
  closeup(R, u, {
    bg: L.bokeh, shot: CU_SHOT, X: -6, yaw: 22,
    cam: (k) => ({ dx: lerp(0, 2, k / d), dy: 0, z: lerp(1, 1.08, EASE.io(clamp(k / d))) }),
    pose: (k) => breathe(pose(k), k), face, blinks: [0.12],
  });
  grade(R.ctx, 0.16, 0.36);
}

function anche(R, u, d) {
  const face = track([
    [0, F2.illuminato],
    [0.12, F2.sorpresa],
    [0.45, F2.sorpresa],
    [0.62, F2.tentato, 'o'],
    [d, F2.tentato],
  ]);
  const pose = track([
    [0, P(CU_BASE, { head: [-4, -14, 0] })],
    [0.16, P(CU_BASE, { head: [-8, -10, 4], neck: [-4, 0, 0], chest: [2, 0, 0] }), 'o'],
    [0.62, P(CU_BASE, { head: [2, -6, 9], neck: [0, 2, 0], chest: [6, 4, 0] })],
    [d, P(CU_BASE, { head: [2, -6, 9], neck: [0, 2, 0], chest: [6, 4, 0] })],
  ]);
  closeup(R, u, {
    bg: L.bokeh2, shot: CU_SHOT, X: 4, yaw: -24,
    cam: (k) => ({ dx: lerp(1, -1, k / d), dy: 0, z: lerp(1.04, 1.1, EASE.io(clamp(k / d))) }),
    pose: (k) => breathe(pose(k), k), face, blinks: [0.75],
  });
  grade(R.ctx, 0.16, 0.36);
}

// ─────────────────────────────── 07 · presa (campo medio) ───────────────────────────────

const PRESA = (() => {
  const X = 10;
  const YAW = 84;
  const PROMO_X = 52;
  const CART_X = -46; // manico del carrello parcheggiato in primo piano, punta verso +X
  const base = P({ rootY: -1, root: [2, 0, 0], spine: [3, 0, 0], chest: [5, 0, 0], neck: [2, 0, 0], head: [0, 0, 0], armR: { flex: 6, abd: 9, elbow: 22 }, armL: { flex: 2, abd: 8, elbow: 18 } });
  const look = P(base, { head: [-6, 0, 0], neck: [-4, 0, 0], chest: [4, 0, 0] });
  const reach = P(base, { rootY: -2, root: [10, 0, 0], spine: [5, 0, 0], chest: [8, 0, 0], neck: [-6, 0, 0], head: [-4, 0, 0], armR: { flex: 70, abd: 6, elbow: 20, twist: -10 } });
  const lift = P(base, { rootY: -1.5, root: [6, 0, 0], chest: [6, -10, 0], neck: [0, -6, 0], head: [4, -8, 0], armR: { flex: 46, abd: 22, elbow: 70, twist: -20 } });
  const lower = P(base, { rootY: -4, root: [12, 0, -4], spine: [8, 0, -6], chest: [8, -18, -6], neck: [6, -8, 0], head: [14, -10, 0], armR: { flex: 30, abd: 30, elbow: 30, twist: -20 } });
  const after = P(base, { rootY: -1, root: [3, 0, 0], chest: [6, -8, 0], neck: [2, -4, 0], head: [2, -6, 0] });
  const body = track([
    [0, look],
    [0.28, look],
    [0.58, reach, 'io'],
    [0.66, P(reach, { root: [12, 0, 0] })],
    [0.98, lift, 'io'],
    [1.26, lower, 'io'],
    [1.34, lower],
    [1.5, after, 'o'],
  ]);
  const U_GRAB = 0.62;
  const U_DROP = 1.3;
  const shelf = 2; // ripiano dei biscotti
  const grabPt = (() => {
    const p = PROD.biscotti;
    return [PROMO_X + 4 + (p.w * 0.45) / 2, PROMO.shelves[shelf] + p.h * 0.5, 0];
  })();
  // punto di rilascio raggiungibile, appena dentro il bordo del cestello: poi la confezione cade sul fondo
  const dropPt = [CART_X + 48, 88, 26];
  const FEET = { L: [X - 2, 8, -9.5], R: [X - 10, 8, 9.5] };
  const state = (u) => {
    const pose0 = breathe(body(u), u);
    const feet = { L: { ankle: toChar(FEET.L, X, YAW), pitch: 0 }, R: { ankle: toChar(FEET.R, X, YAW), pitch: 0 } };
    const wGrab = ramp(u, 0.38, U_GRAB) * (1 - ramp(u, U_GRAB + 0.05, 0.86));
    const wDrop = ramp(u, 1.02, 1.24) * (1 - ramp(u, U_DROP + 0.02, 1.48));
    const hands = {};
    if (wGrab > 0) hands.R = { pos: toChar(grabPt, X, YAW), w: wGrab };
    else if (wDrop > 0) hands.R = { pos: toChar(dropPt, X, YAW), w: wDrop };
    const { pose, err } = constrain(pose0, { feet, hands });
    const f = fk(pose);
    const palm = toStage(f('wrR', [0, -4.6, 1.5]), X, YAW);
    const held = u >= U_GRAB && u < U_DROP;
    const d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    return {
      X, YAW, pose, err, palm, held, inCart: u >= U_DROP, onShelf: u < U_GRAB, CART_X, PROMO_X,
      dbg: { ikFoot: Math.max(err.footL ?? 0, err.footR ?? 0), mano_prodotto: wGrab > 0.999 ? d3(palm, grabPt) : wDrop > 0.999 ? d3(palm, dropPt) : null },
    };
  };
  return { state, U_GRAB, U_DROP };
})();

function presa(R, u, d) {
  const { ctx } = R;
  const s = PRESA.state(u);
  const k = EASE.io(clamp(u / d));
  const cam = { dx: lerp(8, 14, k), z: lerp(1.12, 1.16, k), dy: -6 };
  drawLayer(ctx, L.corsia, SHOT_AISLE, { dx: cam.dx + 120, z: cam.z, dy: cam.dy }, 0.8);
  const m = mapper(SHOT_AISLE, cam);
  lightSuper(R);
  note({ ...s.dbg, visibile: true });
  // testata: i biscotti diminuiscono di uno nell'istante della presa
  drawPromo(ctx, m, s.PROMO_X, [3, 3, s.onShelf ? 3 : 2, 3]);
  const face = blink(s.onShelf ? F2.illuminato : F2.soddisfatto, u, [1.1]);
  luca(R, m, s.X, s.YAW, { ...s.pose, pack: false }, face, { shadowRx: 22 });
  // carrello parcheggiato in primo piano: rete di fondo, contenuto, confezione in mano, rete davanti
  // dopo il rilascio la confezione cade dal palmo al fondo del cestello (0,16 s, accelerando)
  const fall = clamp((u - PRESA.U_DROP) / 0.16);
  const rel = PRESA.state(PRESA.U_DROP - 1e-3).palm;
  const slotAt = [s.CART_X + 44, 52];
  const contents = s.inCart ? [{ kind: 'biscotti', slot: 1, at: [lerp(rel[0], slotAt[0], EASE.i(fall)), lerp(rel[1] - 6, slotAt[1], EASE.i(fall))], rot: lerp(-0.4, 0.04, fall) }] : [];
  drawCart(ctx, m, s.CART_X, 1, 0, contents, 'back');
  if (s.held) {
    const rot = lerp(0, -0.4, ramp(u, PRESA.U_GRAB, PRESA.U_DROP));
    drawProduct(ctx, 'biscotti', m.x(s.palm[0]), m.y(s.palm[1] - 6), m.S, rot, { side: u < 0.9 });
  }
  drawCart(ctx, m, s.CART_X, 1, 0, contents, 'front');
  grade(ctx, 0.14, 0.3);
}

// ─────────────────────────────── 08 · dentro (dall'alto, con la mano) ───────────────────────────────

function dentro(R, u, d) {
  const { ctx } = R;
  const s = 9.2;
  const k = EASE.io(ramp(u, 0, 0.5));
  const drop = 1 - k;
  const items = [{ kind: 'biscotti', x: TOP_SLOTS[0][0], y: TOP_SLOTS[0][1], rot: TOP_SLOTS[0][2], drop }];
  topBasket(ctx, W / 2, 900, s, items, {});
  // la mano accompagna la confezione e poi si ritira (resta sopra finché la confezione non tocca il fondo)
  const bx = W / 2 + (TOP_SLOTS[0][0] - 0.5) * 56 * s;
  const by = 900 + (TOP_SLOTS[0][1] - 0.5) * 86 * s;
  const away = ramp(u, 0.5, 0.85);
  const hx = bx + 40 + away * 120;
  const hy = by + 90 * (1 + 0.35 * drop) + away * 700;
  hand(ctx, hx, hy, 11 * (1 + 0.35 * drop), Math.PI + 0.25, k < 1 ? 'presa' : 'aperta', {});
  grade(ctx, 0.12, 0.36);
}

// ─────────────────────────────── 09 · accumulo (dall'alto) ───────────────────────────────

function accumulo(R, u, d) {
  const { ctx } = R;
  const s = 9.2;
  // undici prodotti in 1,2 s, sempre più fitti (il ritmo della musica accelera con loro)
  const n = 12;
  const times = Array.from({ length: n - 1 }, (_, i) => 0.05 + Math.pow(i / (n - 2), 0.8) * (d - 0.25));
  const items = [];
  for (let i = 0; i < n; i++) {
    const tIn = i === 0 ? -1 : times[i - 1];
    const k = clamp((u - tIn) / 0.18);
    if (k <= 0) continue;
    items.push({ kind: CART_FULL[i], x: TOP_SLOTS[i][0], y: TOP_SLOTS[i][1], rot: TOP_SLOTS[i][2], drop: 1 - EASE.o(k) });
  }
  topBasket(ctx, W / 2, 900, s * lerp(1, 0.96, u / d), items, {});
  grade(ctx, 0.14, 0.38);
}

// ─────────────────────────────── 10 · colmo (dolly-out) ───────────────────────────────

const COLMO = cartPush({ V: 90, tStop: 0.9, dStop: 70, X0: -20, yaw: 80, t0: -0.2 });
function colmo(R, u, d) {
  const { ctx } = R;
  const s = COLMO(u, { head: [-2, 0, 0] });
  const k = EASE.io(clamp(u / d));
  const cam = { dx: lerp(70, 50, k), z: lerp(1.5, 1.04, k), dy: lerp(-28, 0, k) };
  drawLayer(ctx, L.corsia, SHOT_AISLE, { dx: cam.dx + 200, z: cam.z, dy: cam.dy }, 0.9);
  const m = mapper(SHOT_AISLE, cam);
  lightSuper(R);
  const contents = CART_FULL.map((kind, i) => ({ kind, slot: i }));
  const face = blink(track([[0, F2.soddisfatto], [0.6, F2.soddisfatto], [1.0, F2.sicuro]])(u), u, [0.9]);
  drawPusher(R, m, s, face, contents);
  grade(ctx, 0.14, 0.3);
}

export const SHOTS = {
  porte, entra, vuoto, pieno, ritorno, corsia, biscotti, occhi, presa, dentro, patatine, anche, accumulo, colmo,
};
