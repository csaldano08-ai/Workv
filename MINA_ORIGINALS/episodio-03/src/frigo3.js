/**
 * EP03 · il frigo pieno. Riusa senza modifiche la cucina verticale dell'EP02 (`buildKitchenV`), il frigo e lo sportello
 * approvati (`drawFridge`, `fridgeLight`, animazione `S2` del test: apre, guarda, esita), Luca e i primi piani
 * (`closeup`). Nuovo: l'interno del frigo visto di fronte, pieno (nessun marchio), e la soggettiva dall'interno.
 *
 * Coerenza degli oggetti: nel frigo ci sono uova e zucchine (le ha) ma non menta né pecorino (mancano alla prima
 * ricetta), né pollo né avocado (mancano alla seconda); ci sono salsiccia, champignon e parmigiano, gli ingredienti
 * «in dispensa» della cena vera del piano di Mina (pasta funghi e salsiccia). Luca prende proprio quelli.
 */
import { H, W, drawLayer, glow, grade, hand, luca, makeLayer, mapper, note, rr, vgrad, hgrad, rand } from '../../episodio-02/src/kit2.js';
import { buildKitchenV, KIT } from '../../episodio-02/src/casa.js';
import { F2, EASE, P, blink, breathe, clamp, closeup, lerp, mix, ramp, track, lightCasa } from '../../episodio-02/src/common.js';
import { FRIDGE, drawFridge, fridgeLight } from '../../test-animazione/src/sets.js';
import { S2 } from '../../test-animazione/src/film.js';
import { FACE, pulse } from '../../test-animazione/src/anim.js';
import { food, SIZE } from './cibo.js';

export const L = {};

// ─────────────────────────────── interno del frigo (vista frontale) ───────────────────────────────

/** Ripiani (cm da terra del vano) e contenuto: [tipo, X cm, opzioni]. Fila di dietro più piccola e meno illuminata. */
export const SHELVES = [30, 62, 94, 126];
const CEIL = 152;
const HALF = 28; // metà larghezza del vano
const CONTENT = {
  126: {
    back: [['succo', -19], ['latte', -9], ['salsa', 4], ['marmellata', 13], ['latte', 21]],
    front: [['yogurt', -23, { col: '#E98AA6' }], ['yogurt', -16.5, { col: '#F2C84B' }], ['yogurt', -10, { col: '#8BBF6A' }], ['burro', 1.5], ['marmellata', 11], ['salsa', 19.5]],
  },
  94: {
    back: [['prosciutto', -17], ['uova', 2], ['mozzarella', 18]],
    // salsiccia (-14) e funghi (5) si disegnano a parte: Luca li prende
    front: [['parmigiano', 20]],
  },
  62: {
    back: [['lattuga', -15], ['avanzi', 11]],
    front: [['pomodoro', -24], ['pomodoro', -17.5], ['pomodoro', -21, { up: 5.4 }], ['peperone', -9], ['peperone', -1.5, { col: '#F2BE2F' }], ['zucchina', 16.5], ['zucchina', 15, { up: 4.3 }]],
  },
  30: {
    back: [['acqua', -21], ['acqua', -12.5]],
    front: [['carote', -2], ['limone', 9], ['limone', 15.5], ['yogurt', 22, { col: '#9FB7E0' }]],
  },
};
/** I due ingredienti della cena che Luca prende (posizione sul ripiano 94, fila davanti). */
export const PICK = { salsiccia: { X: -13.5, Y: 94 }, funghi: { X: 5.5, Y: 94 } };

const LS = 24; // pixel per cm del livello dipinto
const LX0 = -36;
const LY1 = 180;
const LWcm = 72;
const LHcm = 188;

function paintInterior(ctx) {
  const s = LS;
  const x = (X) => (X - LX0) * s;
  const y = (Y) => (LY1 - Y) * s;
  // parete di fondo: plastica bianca fredda, più luminosa in alto (la lampada)
  ctx.fillStyle = vgrad(ctx, 0, y(-8), [[0, '#EEF4F7'], [0.5, '#DCE6EC'], [1, '#C8D4DC']]);
  ctx.fillRect(0, 0, LWcm * s, LHcm * s);
  // pareti laterali (in prospettiva: più scure)
  for (const side of [-1, 1]) {
    const xe = x(side * HALF);
    const xo = x(side * (HALF + 8));
    ctx.fillStyle = hgrad(ctx, Math.min(xe, xo), Math.max(xe, xo), side < 0 ? [[0, '#B9C6CF'], [1, '#E3EAEE']] : [[0, '#E3EAEE'], [1, '#B9C6CF']]);
    ctx.fillRect(Math.min(xe, xo), 0, Math.abs(xo - xe), LHcm * s);
    // guide dei ripiani sulle pareti
    for (const Y of SHELVES) {
      ctx.fillStyle = 'rgba(150,168,180,0.5)';
      ctx.fillRect(Math.min(xe, xo), y(Y) - 0.4 * s, Math.abs(xo - xe), 1.1 * s);
    }
  }
  // soffitto e lampada
  ctx.fillStyle = vgrad(ctx, y(CEIL + 8), y(CEIL), [[0, '#C7D2D9'], [1, '#E9F0F3']]);
  ctx.fillRect(0, 0, LWcm * s, y(CEIL));
  rr(ctx, x(-6), y(CEIL) - 1.6 * s, 12 * s, 1.8 * s, 0.8 * s);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  // cassetto delle verdure (vetro satinato) sotto il primo ripiano
  rr(ctx, x(-HALF + 1), y(28), (HALF * 2 - 2) * s, 26 * s, 1.6 * s);
  ctx.fillStyle = 'rgba(214,228,236,0.9)';
  ctx.fill();
  ctx.save();
  ctx.filter = `blur(${0.5 * s}px)`;
  food(ctx, 'broccolo', x(-15), y(3), s * 0.9);
  food(ctx, 'lattuga', x(2), y(3), s * 0.9);
  food(ctx, 'carote', x(16), y(3), s * 0.9);
  food(ctx, 'peperone', x(-3), y(3), s * 0.9, { col: '#E0602E' });
  ctx.restore();
  ctx.fillStyle = 'rgba(236,244,248,0.55)';
  rr(ctx, x(-HALF + 1), y(28), (HALF * 2 - 2) * s, 26 * s, 1.6 * s);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillRect(x(-HALF + 1), y(28), (HALF * 2 - 2) * s, 0.5 * s);
  rr(ctx, x(-8), y(25.5), 16 * s, 1.6 * s, 0.8 * s);
  ctx.fillStyle = 'rgba(150,170,182,0.6)';
  ctx.fill();
  for (const Y of SHELVES) {
    const row = CONTENT[Y];
    // ombra del ripiano sopra sulla parete (luce dall'alto)
    ctx.fillStyle = vgrad(ctx, y(Y + 32) + 1.2 * s, y(Y + 32) + 6 * s, [[0, 'rgba(90,110,125,0.22)'], [1, 'rgba(90,110,125,0)']]);
    if (Y + 32 <= CEIL) ctx.fillRect(x(-HALF), y(Y + 32) + 1.2 * s, HALF * 2 * s, 5 * s);
    // piano di vetro (superficie vista appena dall'alto)
    ctx.fillStyle = 'rgba(205,224,234,0.75)';
    ctx.fillRect(x(-HALF), y(Y + 3.4), HALF * 2 * s, 3.4 * s);
    for (const [k, X, o = {}] of row.back) food(ctx, k, x(X), y(Y + 2.6 + (o.up ?? 0)), s * 0.9, { ...o, dim: 0.45 });
    for (const [k, X, o = {}] of row.front) food(ctx, k, x(X), y(Y + 0.4 + (o.up ?? 0)), s, o);
  }
}

/** Bordo anteriore dei ripiani (sopra le confezioni appoggiate: lo spessore del vetro). */
function shelfLips(ctx, m) {
  for (const Y of SHELVES) {
    const y0 = m.y(Y + 0.6);
    ctx.fillStyle = 'rgba(190,212,224,0.85)';
    ctx.fillRect(m.x(-HALF), y0, HALF * 2 * m.S, 1.2 * m.S);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(m.x(-HALF), y0, HALF * 2 * m.S, 0.25 * m.S);
  }
}

/** Mappa della vista frontale: `cam` = { x, y (cm al centro dello schermo), S (px/cm) }. */
export function imap(cam) {
  return { S: cam.S, x: (X) => W / 2 + (X - cam.x) * cam.S, y: (Y) => H / 2 - (Y - cam.y) * cam.S };
}
export function drawInterior(ctx, cam, picked = {}) {
  const m = imap(cam);
  ctx.drawImage(L.interior, m.x(LX0), m.y(LY1), LWcm * m.S, LHcm * m.S);
  for (const k of ['salsiccia', 'funghi']) if (!picked[k]) food(ctx, k, m.x(PICK[k].X), m.y(PICK[k].Y + 0.4), m.S);
  shelfLips(ctx, m);
  glow(ctx, m.x(0), m.y(CEIL), 60 * m.S, 'rgba(255,255,255,0.55)', 0.7);
  return m;
}

// ─────────────────────────────── soggettiva dall'interno (cornice in primo piano) ───────────────────────────────

/** Cornice dell'interno vista da dentro: pareti, ripiano sopra (dal basso), confezioni di spalle in basso. */
function paintPovFrame(ctx) {
  // pareti laterali
  ctx.fillStyle = hgrad(ctx, -40, 140, [[0, '#C9D5DC'], [1, '#EEF3F6']]);
  ctx.fillRect(-260, -260, 400, H + 520);
  ctx.fillStyle = hgrad(ctx, W - 140, W + 40, [[0, '#EEF3F6'], [1, '#C9D5DC']]);
  ctx.fillRect(W - 140, -260, 400, H + 520);
  // ripiano sopra, visto da sotto: vetro satinato con i fondi delle confezioni
  ctx.fillStyle = 'rgba(214,228,236,0.97)';
  ctx.fillRect(-260, -260, W + 520, 470);
  const cols = ['#F7F8F6', '#E98AA6', '#F2C84B', '#C43A24', '#F7F8F6', '#8BBF6A', '#A0283A', '#F2D46E'];
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = cols[i % cols.length];
    rr(ctx, 60 + i * 112 + rand(i) * 20, 40 + rand(i + 9) * 50, 80 + rand(i + 3) * 40, 120, 18);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(214,228,236,0.55)';
  ctx.fillRect(-260, -260, W + 520, 470);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(-260, 196, W + 520, 10);
  ctx.fillStyle = 'rgba(170,192,205,0.9)';
  ctx.fillRect(-260, 206, W + 520, 18);
  // ripiano sotto: la superficie di vetro che va verso l'apertura
  ctx.fillStyle = vgrad(ctx, 1440, H + 260, [[0, 'rgba(200,220,230,0.9)'], [1, 'rgba(225,236,242,1)']]);
  ctx.beginPath();
  ctx.moveTo(-260, 1440);
  ctx.lineTo(W + 260, 1440);
  ctx.lineTo(W + 260, H + 260);
  ctx.lineTo(-260, H + 260);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(-260, 1436, W + 520, 6);
  // confezioni vicine alla camera, di spalle (niente etichette): latte, yogurt, barattolo, uova
  food(ctx, 'avanzi', 520, 1560, 26);
  food(ctx, 'burro', 300, 1580, 26);
  food(ctx, 'salsa', 790, 1610, 30, { back: true });
  food(ctx, 'mozzarella', 655, 1640, 30, { back: true });
  food(ctx, 'latte', 150, 1990, 62, { back: true });
  food(ctx, 'yogurt', 395, 1720, 34, { back: true, col: '#E98AA6' });
  food(ctx, 'yogurt', 560, 1740, 36, { back: true, col: '#F2C84B' });
  food(ctx, 'uova', 660, 1960, 30);
  food(ctx, 'marmellata', 930, 1930, 48, { back: true });
}

/** Sportello visto da dentro (scaffali pieni di bottiglie): copre l'apertura finché si apre. */
function drawDoorInside(ctx, xLeft) {
  if (xLeft >= W) return;
  ctx.save();
  ctx.filter = 'blur(4px)';
  ctx.fillStyle = vgrad(ctx, 0, H, [[0, '#DCE4E8'], [1, '#C4CFD6']]);
  ctx.fillRect(xLeft, -20, W - xLeft + 40, H + 40);
  const bcol = ['#3E7CC0', '#C43A24', '#F2D46E', '#8BBF6A', '#E9DCC6', '#2F3237'];
  for (const [yy, n] of [[520, 4], [900, 5], [1280, 4]]) {
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = bcol[(i + yy) % bcol.length];
      rr(ctx, xLeft + 40 + i * 110, yy - 240 + (i % 2) * 40, 70, 240 - (i % 2) * 40, 18);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(225,236,242,0.92)';
    ctx.fillRect(xLeft, yy - 60, W, 80);
  }
  ctx.restore();
  // ombra del bordo dello sportello
  ctx.fillStyle = hgrad(ctx, xLeft - 60, xLeft, [[0, 'rgba(20,30,40,0)'], [1, 'rgba(20,30,40,0.35)']]);
  ctx.fillRect(xLeft - 60, 0, 60, H);
}

const IN = { x0: 0, S0: 12.5, gy: 2900, cy: H * 0.45 };
const lightFridge = (R) => {
  R.lightDir = [0.2, -0.95];
  R.rimColor = '#E6F4FF';
  R.rimAlpha = 0.72;
  R.rimWidth = 5.6;
};

/** 1 · aggancio: lo sportello si sta già aprendo sul frigo pieno; la luce fredda sul volto, lo sguardo che vaga. */
function apre(R, u, d) {
  const { ctx } = R;
  const open = EASE.o3(clamp(u / 0.42));
  // la lampada è accesa dal primo fotogramma (lo sportello è già socchiuso): la stanza resta calda e scura
  ctx.fillStyle = '#2A2220';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.globalAlpha = lerp(0.55, 1, open);
  ctx.drawImage(L.seraBlur, -260, -260);
  ctx.restore();
  ctx.fillStyle = `rgba(225,240,250,${0.3 * open})`;
  ctx.fillRect(0, 0, W, H);
  const base = P({ rootY: -3, root: [10, 0, 0], spine: [6, 0, 0], chest: [8, 0, 0], neck: [-4, 0, 0], head: [-2, 0, 0], armR: { flex: 52, abd: 18, elbow: 46 }, armL: { flex: 8, abd: 9, elbow: 22 } });
  // lo sguardo passa da un ripiano all'altro (destra, sinistra, giù) e poi si ferma: non sa scegliere
  const face = track([
    [0, { ...F2.cerca, gaze: [0, 0.2] }],
    [0.35, { ...F2.cerca, gaze: [0.75, -0.25] }, 'io'],
    [0.7, { ...F2.cerca, gaze: [-0.75, -0.2] }, 'io'],
    [1.05, { ...F2.cerca, gaze: [0.1, -0.85] }, 'io'],
    [1.4, { ...FACE.dubbio, gaze: [0.3, 0.1] }, 'io'],
    [d, { ...FACE.dubbio, gaze: [0.25, 0.1] }],
  ]);
  const head = track([[0, [0, 0, 0]], [0.35, [-2, 6, 0], 'io'], [0.7, [-1, -7, 0], 'io'], [1.05, [5, 0, 0], 'io'], [1.4, [-2, -2, 5], 'io'], [d, [-2, -2, 6]]]);
  closeup(R, u, {
    shot: IN, X: 0, yaw: 4,
    cam: (k) => ({ dx: 0, dy: 4, z: lerp(1.12, 1.2, EASE.io(clamp(k / d))) }),
    pose: (k) => breathe(P(base, { head: head(k) }), k), face, blinks: [1.22],
    light: lightFridge,
  });
  R.rimWidth = undefined;
  drawDoorInside(ctx, lerp(W * 0.64, W * 1.3, open));
  ctx.drawImage(L.povFrame, -260, -260);
  glow(ctx, W / 2, 110, 900, 'rgba(235,248,255,0.65)', 0.9);
  grade(ctx, 0.04, 0.36);
  note({ sportello: +open.toFixed(3) });
}

// ─────────────────────────────── 2 · la mano che non sa scegliere ───────────────────────────────

/** Punto di presa della mano (centro della muffola chiusa) in pixel, dato il centro del palmo. */
function gripPoint(x, y, s, rot, mirror = false) {
  const lx = 0 * (mirror ? -1 : 1);
  const ly = -3.4;
  return [x + (lx * Math.cos(rot) - ly * Math.sin(rot)) * s, y + (lx * Math.sin(rot) + ly * Math.cos(rot)) * s];
}

function ripiani(R, u, d) {
  const { ctx } = R;
  const k = EASE.io(clamp(u / d));
  const cam = { x: lerp(-2, 1, k), y: lerp(116, 100, k), S: 19.5 };
  const m = drawInterior(ctx, cam);
  // la mano destra entra, si avvicina agli yogurt, si ferma; va verso il formaggio, esita; torna indietro
  const path = track([
    [0, [10, 52]],
    [0.32, [-15, 131], 'o'],
    [0.5, [-14, 132.5], 'io'],
    [0.62, [-13, 131]],
    [0.82, [19, 103.5], 'io'],
    [0.94, [18, 104.5], 'io'],
    [1.02, [19.5, 103]],
    [d, [26, 58], 'i'],
  ]);
  const [X, Y] = path(u);
  const sz = 19.5 * 1.32;
  const rot = track([[0, -0.15], [0.32, 0.12, 'o'], [0.62, 0.05], [0.82, -0.18, 'io'], [1.02, -0.12], [d, -0.3]])(u);
  const fing = pulse(u, 0.42, 0.5, 0.56, 0.62) + pulse(u, 0.9, 0.95, 1.0, 1.04);
  hand(ctx, m.x(X), m.y(Y), sz, rot + fing * 0.06, 'aperta', { mirror: true });
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  glow(ctx, W / 2, 0, 900, 'rgba(230,245,255,0.5)', 0.5);
  ctx.restore();
  grade(ctx, 0.03, 0.34);
}

// ─────────────────────────────── 3 · indeciso (di lato, l'animazione approvata) ───────────────────────────────

const FR_SHOT = { x0: 24, S0: 6.8, gy: 1640 };
/** Bottiglie e barattoli sulla faccia interna dello sportello aperto (stessa geometria di `drawFridge`). */
function doorFull(ctx, m, aDeg) {
  if (aDeg < 20) return;
  const a = (aDeg * Math.PI) / 180;
  const open = Math.sin(a);
  const edge = FRIDGE.front - FRIDGE.door;
  const x0 = edge - 60 * open;
  ctx.save();
  rr(ctx, m.x(x0), m.y(FRIDGE.top - 2), 60 * open * m.S, (FRIDGE.top - 4) * m.S, 3 * m.S);
  ctx.clip();
  const X = (u) => edge - 60 * open * u;
  const item = (u, Y, w, h, col, cap) => {
    ctx.fillStyle = col;
    rr(ctx, m.x(X(u) - (w * open) / 2), m.y(Y + h), w * open * m.S, h * m.S, 1.6 * m.S * open);
    ctx.fill();
    if (cap) {
      ctx.fillStyle = cap;
      ctx.fillRect(m.x(X(u) - (w * open * 0.5) / 2), m.y(Y + h + 3), w * open * 0.5 * m.S, 3.4 * m.S);
    }
  };
  item(0.12, 150, 7, 21, '#F7F8F6', '#3E7CC0');
  item(0.55, 150, 8, 24, 'rgba(170,215,235,0.9)', '#3F7FB0');
  item(0.82, 150, 7, 19, '#E9A23B', '#F1EFEA');
  item(0.2, 114, 7, 13, '#C43A24', '#C9A23A');
  item(0.44, 114, 6, 10, 'rgba(160,40,50,0.9)', '#D9D2C2');
  item(0.88, 114, 7, 15, '#8BBF6A', '#F1EFEA');
  item(0.16, 78, 9, 8, '#F2D46E');
  item(0.66, 78, 10, 11, '#F7F8F6', '#E98AA6');
  item(0.9, 78, 6, 12, '#E9DCC6', '#7A6A3A');
  ctx.restore();
}

function indeciso(R, u, d) {
  const { ctx } = R;
  // tempo locale del test (S2): guarda in basso, in alto, poi il dubbio (si gratta la testa)
  const tt = 4.8 + 2.32 + u;
  const s = S2.state(tt);
  const cam = { dx: lerp(-1, 1, u / d), z: lerp(1.04, 1.09, EASE.io(u / d)) };
  drawLayer(ctx, L.sera, KIT, { dx: cam.dx + 260, z: cam.z }, 1);
  const m = mapper(FR_SHOT, cam);
  const open = clamp(s.door / 30);
  R.lightDir = mix([-0.45, -0.9], [1, -0.12], open);
  R.rimColor = '#E6F4FF';
  R.rimAlpha = 0.62;
  R.rimWidth = 5.6;
  note({ ...s.dbg, visibile: true });
  drawFridge(ctx, m, s.door, s.shake);
  doorFull(ctx, m, s.door);
  luca(R, m, s.X, s.yaw, { ...s.pose, pack: false }, s.face, { groundShadow: false });
  fridgeLight(ctx, m, s.door);
  R.rimWidth = undefined;
  grade(ctx, 0.18, 0.4);
}

// ─────────────────────────────── 6 · guarda: messa a fuoco dal telefono al frigo pieno ───────────────────────────────

let phoneDraw;
export function setPhone(fn) {
  phoneDraw = fn;
}
function guarda(R, u, d) {
  const { ctx } = R;
  // il telefono (la ricetta con i due ingredienti che mancano) in primo piano; il fuoco passa al frigo pieno dietro
  const f = EASE.io(ramp(u, 0.15, 0.6));
  ctx.save();
  ctx.filter = `blur(${lerp(16, 0.01, f).toFixed(2)}px)`;
  drawInterior(ctx, { x: 4, y: 104, S: 17 });
  ctx.restore();
  ctx.save();
  ctx.filter = `blur(${lerp(0.01, 9, f).toFixed(2)}px)`;
  phoneDraw(ctx, u, d, f);
  ctx.restore();
  grade(ctx, 0.05, 0.4);
}

// ─────────────────────────────── 8 · stanco (stessa soggettiva dell'aggancio, tempo dopo) ───────────────────────────────

function stanco(R, u, d) {
  const { ctx } = R;
  ctx.drawImage(L.seraBlur, -260, -260);
  ctx.fillStyle = 'rgba(225,240,250,0.3)';
  ctx.fillRect(0, 0, W, H);
  // la testa appoggiata di lato, il telefono basso: un respiro lungo (nessuna voce)
  const base = P({ rootY: -4, root: [8, 0, -4], spine: [6, 0, -3], chest: [9, 0, -3], neck: [2, 0, -6], head: [6, 0, -14], armR: { flex: 26, abd: 10, elbow: 96, twist: -14 }, armL: { flex: 4, abd: 9, elbow: 18 }, prop: 'phone' });
  const sigh = P(base, { rootY: -6, chest: [13, 0, -3], head: [10, 0, -16] });
  const pose = track([[0, base], [0.35, P(base, { chest: [5, 0, -3], rootY: -3 }), 'io'], [0.75, sigh, 'io'], [d, sigh]]);
  const face = track([[0, FACE.stanca], [0.4, FACE.sospiro, 'io'], [0.7, { ...FACE.stanca, lid: 0.6, gaze: [0, -0.7] }, 'io'], [d, { ...FACE.stanca, lid: 0.62, gaze: [0, -0.75] }]]);
  closeup(R, u, {
    shot: IN, X: 0, yaw: 4,
    cam: (k) => ({ dx: 0, dy: 4, z: lerp(1.16, 1.2, k / d) }),
    pose: (k) => breathe(pose(k), k, 1.4), face, blinks: [],
    light: lightFridge,
  });
  R.rimWidth = undefined;
  // il bagliore del telefono dal basso sul mento
  glow(ctx, W * 0.5, H * 0.86, 520, 'rgba(170,205,255,0.9)', 0.35);
  ctx.drawImage(L.povFrame, -260, -260);
  glow(ctx, W / 2, 110, 900, 'rgba(235,248,255,0.65)', 0.9);
  grade(ctx, 0.03, 0.42);
}

// ─────────────────────────────── 12 · prende (rima con i ripiani: ora sa cosa prendere) ───────────────────────────────

/** Stato della presa: posizione della mano (cm di scena, scala) e confezione agganciata dopo la presa. */
function grabTrack(u, { t0, tGrab, tOut, from, target, exit, mirror }) {
  const k1 = EASE.io(clamp((u - t0) / (tGrab - t0)));
  const k2 = EASE.i(clamp((u - tGrab) / (tOut - tGrab)));
  const held = u >= tGrab;
  const X = held ? lerp(target[0], exit[0], k2) : lerp(from[0], target[0], k1);
  const Y = held ? lerp(target[1], exit[1], k2) : lerp(from[1], target[1], k1);
  const z = held ? lerp(1, 1.35, k2) : 1;
  return { X, Y, z, held, active: u >= t0 && u <= tOut + 0.05, mirror };
}

function prende(R, u, d) {
  const { ctx } = R;
  const cam = { x: lerp(-3, -2, u / d), y: lerp(104, 101, EASE.io(clamp(u / d))), S: 20.5 };
  const m0 = imap(cam);
  // il punto di presa del palmo (gripPoint, 3,4 unità della mano sopra il polso) cade esattamente sul bordo anteriore
  // della confezione, 1,6 cm sopra la sua base: così nell'istante della presa la confezione non si sposta di un pixel
  const TILT = { salsiccia: 0.1, funghi: -0.08 };
  const reach = (k) => [PICK[k].X - 3.4 * 1.32 * Math.sin(TILT[k]), PICK[k].Y + 0.4 + 1.6 - 3.4 * 1.32 * Math.cos(TILT[k])];
  const RH = { t0: 0.0, tGrab: 0.34, tOut: 0.78, from: [-24, 46], target: reach('salsiccia'), exit: [-30, 36], mirror: true };
  const LH = { t0: 0.26, tGrab: 0.6, tOut: 1.06, from: [20, 44], target: reach('funghi'), exit: [24, 32], mirror: false };
  const sR = grabTrack(u, RH);
  const sL = grabTrack(u, LH);
  drawInterior(ctx, cam, { salsiccia: sR.held, funghi: sL.held });
  const sz = 20.5 * 1.32;
  const drawHand = (st, kind, tilt) => {
    if (!st.active) return;
    const s = sz * st.z;
    const x = m0.x(st.X);
    const y = m0.y(st.Y) + (st.held ? 0 : 0);
    const rot = tilt;
    const g = gripPoint(x, y, s, rot, st.mirror);
    if (st.held) {
      // la confezione resta nel palmo: il bordo anteriore è stretto dalle dita (base 1,6 cm sotto la presa)
      food(ctx, kind, g[0], g[1] + 1.6 * 20.5 * st.z, 20.5 * st.z);
    }
    hand(ctx, x, y, s, rot, st.held ? 'presa' : 'aperta', { mirror: st.mirror });
    return g;
  };
  const gR = drawHand(sR, 'salsiccia', TILT.salsiccia);
  const gL = drawHand(sL, 'funghi', TILT.funghi);
  // misura: nell'istante della presa la mano deve essere sul bordo della confezione (cm di scena)
  const err = (g, k, st) => {
    const tx = m0.x(PICK[k].X);
    const ty = m0.y(PICK[k].Y + 0.4) - 1.6 * 20.5;
    return Math.hypot(g[0] - tx, g[1] - ty) / 20.5;
  };
  if (gR && Math.abs(u - RH.tGrab) < 0.04) note({ mano_prodotto: +err(gR, 'salsiccia').toFixed(3) });
  if (gL && Math.abs(u - LH.tGrab) < 0.04) note({ mano_prodotto: +err(gL, 'funghi').toFixed(3) });
  // lo sportello si chiude (da sinistra, la cerniera): la faccia esterna attraversa l'inquadratura
  const c = Math.pow(ramp(u, 1.12, 1.62), 2.2);
  if (c > 0) {
    const xr = lerp(-80, W + 40, c);
    ctx.fillStyle = 'rgba(20,24,30,0.25)';
    ctx.fillRect(xr, 0, 70, H);
    ctx.fillStyle = hgrad(ctx, xr - W * 1.2, xr, [[0, '#E9EBED'], [0.85, '#F4F5F6'], [1, '#D6DADE']]);
    ctx.fillRect(xr - W * 1.4, 0, W * 1.4, H);
    // maniglia
    rr(ctx, xr - 90, 640, 26, 520, 13);
    ctx.fillStyle = '#7C828A';
    ctx.fill();
    // la stanza riprende la luce calda quando la lampada del frigo si spegne
  }
  if (c < 1) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    glow(ctx, W / 2, 0, 900, 'rgba(230,245,255,0.5)', 0.5 * (1 - c));
    ctx.restore();
  }
  grade(ctx, 0.05, 0.34);
  note({ sportello_chiuso: +c.toFixed(3) });
}

export function build() {
  L.sera = buildKitchenV('sera');
  L.seraBlur = makeLayer((ctx) => {
    ctx.drawImage(L.sera, -260 - L.sera.ox, -260);
    ctx.fillStyle = 'rgba(40,26,20,0.2)';
    ctx.fillRect(-260, -260, W + 520, H + 520);
  }, 28);
  L.tavBlur = makeLayer((ctx) => {
    ctx.drawImage(L.sera, -260 - L.sera.ox + 200, -260);
    ctx.fillStyle = 'rgba(255,190,120,0.12)';
    ctx.fillRect(-260, -260, W + 520, H + 520);
  }, 24);
  const c = document.createElement('canvas');
  c.width = LWcm * LS;
  c.height = LHcm * LS;
  paintInterior(c.getContext('2d'));
  L.interior = c;
  L.povFrame = makeLayer((ctx) => paintPovFrame(ctx), 3.5);
}

export const SHOTS = { apre, ripiani, indeciso, guarda, stanco, prende };
