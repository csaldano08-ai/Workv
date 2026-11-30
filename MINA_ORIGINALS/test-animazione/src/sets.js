/**
 * Ambienti e oggetti delle tre inquadrature del test.
 * I fondi sono dipinti una volta (livelli); porta, frigo, divano e zaino si ridisegnano a ogni fotogramma perché si muovono.
 */
import { PAL } from '../../luca-concepts/src/model.js';
import { paint } from '../../luca-concepts/src/draw2d.js';
import { H, MARGIN, W, baseMap, box, glow, hgrad, makeLayer, poly, rr, vgrad } from './stage.js';

export const SHOTS = {
  ingresso: { x0: 250, S0: 3.5, gy: 929, cy: H * 0.66 },
  frigo: { x0: 5, S0: 7, gy: 1416, cy: H * 0.42 },
  divano: { x0: 0, S0: 5.2, gy: 1007, cy: H * 0.45 },
};

export const full = (ctx, fill) => {
  ctx.fillStyle = fill;
  ctx.fillRect(-MARGIN, -MARGIN, W + MARGIN * 2, H + MARGIN * 2);
};
export function floor(ctx, m, Yback, c0, c1, x0) {
  const y = m.y(Yback);
  ctx.fillStyle = vgrad(ctx, y, H + MARGIN, [[0, c0], [1, c1]]);
  ctx.fillRect(-MARGIN, y, W + MARGIN * 2, H + MARGIN - y);
  ctx.strokeStyle = 'rgba(70,45,25,0.22)';
  ctx.lineWidth = 2;
  for (let i = -14; i <= 14; i++) {
    ctx.beginPath();
    ctx.moveTo(m.x(x0 + i * 34), y);
    ctx.lineTo(m.x(x0 + i * 34 * 2.1), H + MARGIN);
    ctx.stroke();
  }
}
export function frame(ctx, m, X, Y, w, h, art) {
  box(ctx, m, X - 3, Y - 3, w + 6, h + 6, 1, '#7A5A40');
  box(ctx, m, X, Y, w, h, 0.5, '#F3EADB');
  art?.(m.x(X), m.y(Y + h), w * m.S, h * m.S);
}
export function plant(ctx, m, X, Y, s = 1, dark = false) {
  ctx.fillStyle = dark ? '#3F6B45' : '#6E9A62';
  for (const [dx, dy, rx, ry, rot] of [
    [0, 30, 9, 26, 0],
    [-12, 24, 8, 22, -0.6],
    [12, 24, 8, 22, 0.6],
    [-6, 36, 7, 20, -0.25],
    [7, 38, 7, 20, 0.3],
  ]) {
    ctx.beginPath();
    ctx.ellipse(m.x(X + dx * s), m.y(Y + dy * s), rx * s * m.S, ry * s * m.S, rot, 0, Math.PI * 2);
    ctx.fill();
  }
  box(ctx, m, X - 10 * s, Y, 20 * s, 16 * s, 3 * s, dark ? '#8A5A42' : '#C9785A');
}

// ─────────────────────────────── 1 · ingresso ───────────────────────────────

/** Parete laterale in obliquo: la profondità q (cm verso la camera, dal muro di fondo) sposta di (−0,6·q, −0,3·q). */
export const WALL_X = 40;
export const BACK_Y = 22;
const obl = (q, h = 0) => [WALL_X - 0.6 * q, BACK_Y - 0.3 * q + h];
export const DOOR = { hinge: 30, width: 80, height: 208, split: WALL_X - 0.6 * 70 };

function sideWall(ctx, m, withHall) {
  const hole = [obl(30), obl(30, 208), obl(110, 208), obl(110)];
  if (withHall) {
    poly(ctx, m, hole);
    ctx.fillStyle = hgrad(ctx, m.x(-30), m.x(26), [[0, '#2E3440'], [1, '#4A4E57']]);
    ctx.fill();
    glow(ctx, m.x(4), m.y(150), 60 * m.S, 'rgba(255,214,150,0.5)', 0.5);
  }
  ctx.beginPath();
  [[WALL_X, BACK_Y], [WALL_X, 420], [-200, 420], [-200, BACK_Y - 120]].forEach(([X, Y], i) => (i ? ctx.lineTo(m.x(X), m.y(Y)) : ctx.moveTo(m.x(X), m.y(Y))));
  ctx.closePath();
  hole.forEach(([X, Y], i) => (i ? ctx.lineTo(m.x(X), m.y(Y)) : ctx.moveTo(m.x(X), m.y(Y))));
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, m.x(-60), m.x(WALL_X), [[0, '#BFA888'], [1, '#D2BE9F']]);
  ctx.fill('evenodd');
  // cornice della porta
  poly(ctx, m, hole);
  ctx.strokeStyle = '#EFE4D2';
  ctx.lineWidth = 2.2 * m.S;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

/** Luce dell'ingresso per ora del giorno: cielo nella finestra, lampada, velatura della stanza. */
const MOODS = {
  mattina: { sky: ['#8FB8E0', '#C6DDF0', '#F4E6C4'], lamp: 0, sun: ['rgba(255,236,200,0.6)', 0.75], tint: 'rgba(196,214,236,0.18)' },
  sera: { sky: ['#6C7FB0', '#E9A27A', '#F6C98A'], lamp: 0.8, sun: ['rgba(255,190,130,0.55)', 0.7], tint: null },
  notte: { sky: ['#1C2340', '#2C3762', '#46507E'], lamp: 1, sun: ['rgba(120,140,220,0.25)', 0.4], tint: 'rgba(52,58,100,0.42)' },
};

export function buildIngresso(mood = 'sera') {
  const L = MOODS[mood];
  const shot = SHOTS.ingresso;
  const m = baseMap(shot);
  const bg = makeLayer((ctx) => {
    full(ctx, '#E6D5BB');
    ctx.fillStyle = vgrad(ctx, m.y(300), m.y(BACK_Y), [[0, '#EBDDC6'], [1, '#DDC9AB']]);
    ctx.fillRect(-MARGIN, -MARGIN, W + MARGIN * 2, m.y(BACK_Y) + MARGIN);
    floor(ctx, m, BACK_Y, '#B58A62', '#94694A', 250);
    box(ctx, m, WALL_X, BACK_Y, 700, 7, 0, '#F2E8D8');
    // tappeto
    ctx.fillStyle = '#B9664C';
    ctx.beginPath();
    ctx.ellipse(m.x(285), m.y(2), 150 * m.S, 15 * m.S, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#E3B58F';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(m.x(285), m.y(2), 132 * m.S, 11.5 * m.S, 0, 0, Math.PI * 2);
    ctx.stroke();
    // finestra con la luce della sera
    const wx = 428;
    box(ctx, m, wx - 5, 88, 130, 134, 2, '#F4EBDC');
    ctx.fillStyle = vgrad(ctx, m.y(217), m.y(93), [[0, L.sky[0]], [0.55, L.sky[1]], [1, L.sky[2]]]);
    ctx.fillRect(m.x(wx), m.y(217), 120 * m.S, 124 * m.S);
    box(ctx, m, wx + 57, 93, 5, 124, 0, '#F4EBDC');
    box(ctx, m, wx, 150, 120, 4, 0, '#F4EBDC');
    ctx.fillStyle = 'rgba(214,170,140,0.9)';
    poly(ctx, m, [[wx + 96, 226], [wx + 140, 226], [wx + 140, 60], [wx + 112, 60], [wx + 104, 150]], 'rgba(206,160,128,0.92)');
    // attaccapanni
    box(ctx, m, 128, 176, 70, 4, 2, '#8A6748');
    for (const hx of [138, 162, 186]) box(ctx, m, hx, 170, 3, 8, 1, '#6E4F38');
    poly(ctx, m, [[131, 174], [147, 174], [152, 98], [128, 98]], '#C99A45');
    poly(ctx, m, [[157, 174], [168, 174], [170, 120], [156, 120]], '#8C6A8E');
    // consolle con lampada
    box(ctx, m, 296, 76, 100, 5, 1.5, '#8A6244');
    box(ctx, m, 300, BACK_Y, 4, 54, 1, '#7A5539');
    box(ctx, m, 388, BACK_Y, 4, 54, 1, '#7A5539');
    box(ctx, m, 300, 52, 92, 24, 1, '#A47552');
    box(ctx, m, 374, 81, 5, 22, 1, '#6B5848');
    poly(ctx, m, [[362, 103], [391, 103], [385, 127], [368, 127]], '#FBE3B4');
    ctx.fillStyle = '#D9C9B0';
    ctx.beginPath();
    ctx.ellipse(m.x(322), m.y(84), 11 * m.S, 4 * m.S, 0, 0, Math.PI * 2);
    ctx.fill();
    frame(ctx, m, 300, 140, 46, 56, (x, y, w, h) => {
      ctx.fillStyle = '#DDA06A';
      ctx.beginPath();
      ctx.arc(x + w * 0.5, y + h * 0.45, w * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7E98A8';
      ctx.fillRect(x, y + h * 0.62, w, h * 0.38);
    });
    if (L.tint) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = L.tint;
      ctx.fillRect(-MARGIN, -MARGIN, W + MARGIN * 2, H + MARGIN * 2);
      ctx.restore();
    }
    if (L.lamp) glow(ctx, m.x(376), m.y(116), 170 * m.S, 'rgba(255,214,150,0.75)', 0.8 * L.lamp);
    glow(ctx, m.x(488), m.y(150), 230 * m.S, L.sun[0], L.sun[1]);
    sideWall(ctx, m, true);
    if (L.tint) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = L.tint;
      ctx.beginPath();
      [[WALL_X, BACK_Y], [WALL_X, 420], [-200, 420], [-200, BACK_Y - 120]].forEach(([X, Y], i) => (i ? ctx.lineTo(m.x(X), m.y(Y)) : ctx.moveTo(m.x(X), m.y(Y))));
      ctx.fill();
      ctx.restore();
    }
  }, 2.2);
  /** La parte di parete più vicina di Luca: lo copre finché è ancora fuori, lasciandolo vedere solo dal vano. */
  const near = makeLayer((ctx) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-MARGIN, -MARGIN, m.x(DOOR.split) + MARGIN, H + MARGIN * 2);
    ctx.clip();
    sideWall(ctx, m, false);
    if (L.tint) {
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = L.tint;
      ctx.fillRect(-MARGIN, -MARGIN, m.x(DOOR.split) + MARGIN, H + MARGIN * 2);
    }
    ctx.restore();
  }, 1.2);
  const fg = makeLayer((ctx) => {
    plant(ctx, m, 500, -52, 2.6, true);
  }, 11);
  return { shot, bg, near, fg };
}

/** Anta della porta d'ingresso: cardine sul lato lontano, si apre verso la stanza. `a` in gradi (0 chiusa). */
export function drawDoor(ctx, m, a) {
  const r = (a * Math.PI) / 180;
  const hinge = obl(DOOR.hinge);
  const free = [WALL_X + DOOR.width * Math.sin(r) - 0.6 * (DOOR.hinge + DOOR.width * Math.cos(r)), BACK_Y - 0.3 * (DOOR.hinge + DOOR.width * Math.cos(r))];
  const hgt = DOOR.height - 1.5;
  const q = [hinge, [hinge[0], hinge[1] + hgt], [free[0], free[1] + hgt], free];
  poly(ctx, m, q);
  const lit = 0.5 + 0.5 * Math.sin(r);
  const c = (v) => Math.round(v * (0.78 + 0.22 * lit));
  ctx.fillStyle = `rgb(${c(236)},${c(226)},${c(208)})`;
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,96,70,0.5)';
  ctx.lineWidth = 0.7 * m.S;
  ctx.stroke();
  // specchiature e maniglia
  const at = (u, v) => [hinge[0] + (free[0] - hinge[0]) * u, hinge[1] + (free[1] - hinge[1]) * u + hgt * v];
  for (const [v0, v1] of [[0.08, 0.44], [0.52, 0.92]]) {
    poly(ctx, m, [at(0.14, v0), at(0.14, v1), at(0.86, v1), at(0.86, v0)]);
    ctx.strokeStyle = 'rgba(150,126,98,0.45)';
    ctx.lineWidth = 0.9 * m.S;
    ctx.stroke();
  }
  const h0 = at(0.9, 0.49);
  const h1 = at(0.8, 0.49);
  ctx.strokeStyle = '#8B8478';
  ctx.lineWidth = 2 * m.S;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(m.x(h0[0]), m.y(h0[1]));
  ctx.lineTo(m.x(h1[0]), m.y(h1[1]));
  ctx.stroke();
  return { freeDepth: DOOR.hinge + DOOR.width * Math.cos(r) };
}

/** Zaino come oggetto di scena (in mano, a terra). Centro in pixel, angolo in radianti. */
export function packShapes(x, y, S, rot = 0, wHalf = 10, squash = 1) {
  const h = 37 * squash;
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const at = (dx, dy) => [x + (dx * c - dy * s) * S, y + (dx * s + dy * c) * S];
  const top = at(0, -h / 2 - 2.2);
  const pk = at(wHalf * 0.55, 5);
  return {
    body: [{ t: 'rr', x, y, w: wHalf * 2 * S, h: h * S, r: 6.5 * S, rot }, { t: 'ell', x: top[0], y: top[1], rx: 4.6 * S, ry: 2.8 * S, rot }],
    pocket: [{ t: 'rr', x: pk[0], y: pk[1], w: wHalf * 0.7 * S, h: 15 * squash * S, r: 3 * S, rot }],
    handle: top,
  };
}
export function drawPack(R, x, y, S, rot, wHalf, squash) {
  const sh = packShapes(x, y, S, rot, wHalf, squash);
  paint(R, sh.body, PAL.pack, { lightColor: PAL.packLight });
  paint(R, sh.pocket, PAL.packLight, { shadeScale: 0.5, contact: false });
}

// ─────────────────────────────── 2 · cucina e frigo ───────────────────────────────

export const FRIDGE = { front: 60, depth: 60, door: 6, top: 186 };

export function buildCucina() {
  const shot = SHOTS.frigo;
  const m = baseMap(shot);
  const bg = makeLayer((ctx) => {
    full(ctx, '#DCCDB4');
    ctx.fillStyle = vgrad(ctx, m.y(230), m.y(40), [[0, '#D9C8AC'], [1, '#CDBA9C']]);
    ctx.fillRect(-MARGIN, -MARGIN, W + MARGIN * 2, H + MARGIN * 2);
    // piastrelle
    box(ctx, m, -260, 92, 330, 60, 0, '#EDE5D6');
    ctx.strokeStyle = 'rgba(160,140,112,0.35)';
    ctx.lineWidth = 2;
    for (let X = -260; X <= 70; X += 15) {
      ctx.beginPath();
      ctx.moveTo(m.x(X), m.y(152));
      ctx.lineTo(m.x(X), m.y(92));
      ctx.stroke();
    }
    for (const Y of [107, 122, 137]) {
      ctx.beginPath();
      ctx.moveTo(m.x(-260), m.y(Y));
      ctx.lineTo(m.x(70), m.y(Y));
      ctx.stroke();
    }
    // pensili
    box(ctx, m, -260, 152, 316, 90, 0, '#C9A97E');
    for (let X = -260; X < 50; X += 62) {
      box(ctx, m, X + 3, 156, 56, 84, 1.5, '#D8BB91');
      box(ctx, m, X + 50, 162, 2.4, 12, 1, '#8A6C4A');
    }
    ctx.fillStyle = vgrad(ctx, m.y(152), m.y(118), [[0, 'rgba(255,222,160,0.55)'], [1, 'rgba(255,222,160,0)']]);
    ctx.fillRect(m.x(-260), m.y(152), 316 * m.S, 34 * m.S);
    // piano e basi
    box(ctx, m, -260, 0, 316, 88, 0, '#B7AF96');
    for (let X = -260; X < 50; X += 62) {
      box(ctx, m, X + 3, 4, 56, 80, 1.5, '#C5BDA4');
      box(ctx, m, X + 24, 74, 14, 2.4, 1, '#8D866F');
    }
    box(ctx, m, -264, 87, 322, 6, 1, '#7A5A40');
    // oggetti sul piano
    box(ctx, m, -128, 93, 20, 22, 6, '#D9D4CC');
    box(ctx, m, -122, 115, 8, 4, 2, '#8D8A84');
    poly(ctx, m, [[-108, 108], [-100, 111], [-100, 104]], '#D9D4CC');
    poly(ctx, m, [[-84, 93], [-52, 93], [-56, 132], [-88, 132]], '#C9925E');
    box(ctx, m, -34, 93, 16, 18, 2, '#E7DFD0');
    for (const [dx, hh, col] of [[-30, 38, '#8A6244'], [-26, 44, '#B7B2A8'], [-22, 40, '#8A6244']]) box(ctx, m, dx, 108, 2, hh - 15, 1, col);
    plant(ctx, m, -168, 93, 0.9);
    ctx.fillStyle = '#D9A441';
    ctx.beginPath();
    ctx.arc(m.x(8), m.y(99), 6 * m.S, 0, Math.PI * 2);
    ctx.arc(m.x(18), m.y(98), 5.4 * m.S, 0, Math.PI * 2);
    ctx.fill();
    box(ctx, m, -2, 93, 30, 5, 2, '#E7DFD0');
    // colonna dispensa a destra del frigo
    box(ctx, m, 126, 0, 200, 250, 0, '#C9A97E');
    box(ctx, m, 134, 4, 80, 236, 1.5, '#D8BB91');
    glow(ctx, m.x(-150), m.y(205), 240 * m.S, 'rgba(255,205,140,0.55)', 0.8);
  }, 4);
  const fg = makeLayer((ctx) => {
    // spigolo del tavolo con una ciotola, fuori fuoco
    box(ctx, m, -190, 38, 110, 16, 4, '#6B4A34');
    ctx.fillStyle = '#E4DCCB';
    ctx.beginPath();
    ctx.ellipse(m.x(-138), m.y(60), 26 * m.S, 9 * m.S, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C9483C';
    ctx.beginPath();
    ctx.arc(m.x(-146), m.y(70), 9 * m.S, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E2B45C';
    ctx.beginPath();
    ctx.arc(m.x(-128), m.y(69), 8 * m.S, 0, Math.PI * 2);
    ctx.fill();
  }, 16);
  return { shot, bg, fg };
}

/** Punti dello sportello (scena): maniglia sul lato vicino, punto di spinta sulla faccia interna. */
export function fridgePoints(aDeg) {
  const a = (aDeg * Math.PI) / 180;
  const edge = FRIDGE.front - FRIDGE.door;
  return {
    handle: [edge - 60 * Math.sin(a) - 4 * Math.cos(a) + 1.5, 114, 30 - 60 * (1 - Math.cos(a))],
    push: [edge - 24 * Math.sin(a) - 1.5, 126, -30 + 24 * Math.cos(a) + 3],
    jamb: [FRIDGE.front - 3, 128, 24],
  };
}

/** Frigo di lato: fianco, sportello che si apre verso il fondo (si vede la faccia interna), luce interna. */
export function drawFridge(ctx, m, aDeg, shake = 0) {
  const a = (aDeg * Math.PI) / 180;
  const sx = shake;
  const f = FRIDGE.front + sx;
  const open = Math.sin(a);
  const edge = f - FRIDGE.door;
  // sportello aperto: faccia interna con i ripiani
  if (aDeg > 0.6) {
    const x0 = edge - 60 * open;
    ctx.save();
    rr(ctx, m.x(x0), m.y(FRIDGE.top - 2), 60 * open * m.S, (FRIDGE.top - 4) * m.S, Math.min(3, 30 * open) * m.S);
    ctx.fillStyle = hgrad(ctx, m.x(x0), m.x(edge), [[0, '#E3E8EA'], [1, '#FBFDFD']]);
    ctx.fill();
    ctx.clip();
    const X = (u) => edge - 60 * open * u;
    for (const Y of [148, 112, 76]) {
      ctx.fillStyle = 'rgba(190,205,214,0.9)';
      ctx.fillRect(m.x(X(0.94)), m.y(Y + 9), 60 * open * 0.88 * m.S, 9 * m.S);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(m.x(X(0.94)), m.y(Y + 9), 60 * open * 0.88 * m.S, 1.4 * m.S);
    }
    const item = (u, Y, w, h, col, capCol) => {
      ctx.fillStyle = col;
      rr(ctx, m.x(X(u) - (w * open) / 2), m.y(Y + h), w * open * m.S, h * m.S, 1.6 * m.S * open);
      ctx.fill();
      if (capCol) {
        ctx.fillStyle = capCol;
        ctx.fillRect(m.x(X(u) - (w * open * 0.5) / 2), m.y(Y + h + 3), w * open * 0.5 * m.S, 3.4 * m.S);
      }
    };
    item(0.3, 150, 9, 26, 'rgba(160,205,225,0.9)', '#3F7FB0');
    item(0.68, 114, 8, 17, '#C9483C', '#F1EFEA');
    item(0.4, 78, 12, 9, '#E9DFC8');
    ctx.restore();
    // spessore dello sportello sul bordo libero
    const t = FRIDGE.door * Math.cos(a);
    rr(ctx, m.x(x0 - t), m.y(FRIDGE.top - 2), (t + 1) * m.S, (FRIDGE.top - 4) * m.S, 1.2 * m.S);
    ctx.fillStyle = '#E9EBED';
    ctx.fill();
  }
  // fianco
  rr(ctx, m.x(f), m.y(FRIDGE.top), 72 * m.S, (FRIDGE.top + 4) * m.S, 3 * m.S);
  ctx.fillStyle = hgrad(ctx, m.x(f), m.x(f + 72), [[0, '#EEF0F1'], [0.5, '#E2E5E8'], [1, '#CDD2D7']]);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillRect(m.x(f + 1.2), m.y(FRIDGE.top - 4), 1.8 * m.S, (FRIDGE.top - 4) * m.S);
  // apertura illuminata
  if (aDeg > 0.6) {
    const k = Math.min(1, aDeg / 22);
    ctx.fillStyle = `rgba(232,246,255,${0.95 * k})`;
    ctx.fillRect(m.x(f - 2.2), m.y(FRIDGE.top - 5), 3 * m.S, (FRIDGE.top - 5) * m.S);
  }
  // sportello chiuso o quasi: lo si vede di taglio, con la maniglia
  if (aDeg <= 0.6 || Math.cos(a) > 0.82) {
    const x0 = edge - 60 * open;
    const t = FRIDGE.door * Math.cos(a);
    if (aDeg <= 0.6) {
      rr(ctx, m.x(edge), m.y(FRIDGE.top - 2), FRIDGE.door * m.S, (FRIDGE.top - 4) * m.S, 1.6 * m.S);
      ctx.fillStyle = '#F3F4F5';
      ctx.fill();
    }
    ctx.globalAlpha = Math.min(1, (Math.cos(a) - 0.82) / 0.1);
    rr(ctx, m.x(x0 - t - 3.4), m.y(134), 3.6 * m.S, 40 * m.S, 1.6 * m.S);
    ctx.fillStyle = '#7C828A';
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

/** Luce fredda che esce dal frigo aperto: va disegnata sopra Luca. */
export function fridgeLight(ctx, m, aDeg) {
  const k = Math.min(1, Math.max(0, (aDeg - 2) / 30));
  if (k <= 0) return;
  const f = FRIDGE.front;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = 0.24 * k;
  const g = hgrad(ctx, m.x(f - 150), m.x(f), [[0, 'rgba(190,225,255,0)'], [0.6, 'rgba(200,230,255,0.45)'], [1, 'rgba(226,244,255,1)']]);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(m.x(f), m.y(FRIDGE.top - 6));
  ctx.lineTo(m.x(f - 160), m.y(FRIDGE.top + 40));
  ctx.lineTo(m.x(f - 160), m.y(-20));
  ctx.lineTo(m.x(f), m.y(6));
  ctx.closePath();
  ctx.filter = 'blur(14px)';
  ctx.fill();
  ctx.restore();
}

// ─────────────────────────────── 3 · soggiorno e divano ───────────────────────────────

export const SOFA = { cx: 6, hw: 74, seat: 42 };

export function buildSoggiorno() {
  const shot = SHOTS.divano;
  const m = baseMap(shot);
  const bg = makeLayer((ctx) => {
    full(ctx, '#DFCFB6');
    ctx.fillStyle = vgrad(ctx, m.y(230), m.y(24), [[0, '#E4D4BB'], [1, '#D3BFA0']]);
    ctx.fillRect(-MARGIN, -MARGIN, W + MARGIN * 2, m.y(24) + MARGIN);
    floor(ctx, m, 24, '#AE8460', '#8E6447', 0);
    box(ctx, m, -400, 24, 800, 6, 0, '#F0E6D5');
    ctx.fillStyle = '#A85E48';
    ctx.beginPath();
    ctx.ellipse(m.x(6), m.y(-2), 170 * m.S, 17 * m.S, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#D9A988';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(m.x(6), m.y(-2), 152 * m.S, 13 * m.S, 0, 0, Math.PI * 2);
    ctx.stroke();
    // finestra: sera
    const wx = -196;
    box(ctx, m, wx - 5, 64, 108, 134, 2, '#F2E8D8');
    ctx.fillStyle = vgrad(ctx, m.y(193), m.y(69), [[0, '#3F4E7A'], [0.6, '#8C7AA0'], [1, '#E8A47C']]);
    ctx.fillRect(m.x(wx), m.y(193), 98 * m.S, 124 * m.S);
    ctx.fillStyle = '#2E3550';
    ctx.fillRect(m.x(wx), m.y(104), 98 * m.S, 35 * m.S);
    ctx.fillRect(m.x(wx + 14), m.y(126), 22 * m.S, 24 * m.S);
    ctx.fillRect(m.x(wx + 58), m.y(118), 26 * m.S, 16 * m.S);
    ctx.fillStyle = '#FFD99A';
    for (const [dx, dy] of [[18, 118], [28, 110], [62, 108], [74, 100], [44, 92], [8, 88], [86, 90]]) ctx.fillRect(m.x(wx + dx), m.y(dy), 3 * m.S, 3.4 * m.S);
    box(ctx, m, wx + 46, 69, 5, 124, 0, '#F2E8D8');
    poly(ctx, m, [[wx + 78, 202], [wx + 116, 202], [wx + 116, 34], [wx + 92, 34], [wx + 86, 130]], 'rgba(196,150,124,0.95)');
    // quadri sopra il divano
    frame(ctx, m, -34, 122, 40, 50, (x, y, w, h) => {
      ctx.fillStyle = '#7FA3A0';
      ctx.fillRect(x, y + h * 0.5, w, h * 0.5);
      ctx.fillStyle = '#E2B45C';
      ctx.beginPath();
      ctx.arc(x + w * 0.66, y + h * 0.36, w * 0.16, 0, Math.PI * 2);
      ctx.fill();
    });
    frame(ctx, m, 22, 132, 30, 30, (x, y, w, h) => {
      ctx.fillStyle = '#C9785A';
      ctx.fillRect(x + w * 0.2, y + h * 0.2, w * 0.6, h * 0.6);
    });
    // lampada da terra
    box(ctx, m, 148, 24, 3, 130, 1, '#5E5148');
    box(ctx, m, 138, 24, 23, 3, 1, '#5E5148');
    poly(ctx, m, [[132, 150], [167, 150], [160, 182], [139, 182]], '#FBE2B0');
    glow(ctx, m.x(150), m.y(160), 250 * m.S, 'rgba(255,208,140,0.8)', 0.85);
    // tavolino con pianta
    box(ctx, m, -92, 24, 3, 40, 1, '#7A5539');
    box(ctx, m, -108, 62, 36, 4, 1.5, '#8A6244');
    plant(ctx, m, -90, 66, 0.8);
  }, 3);
  const fg = makeLayer((ctx) => {
    box(ctx, m, -230, -40, 190, 30, 5, '#5F4332');
    box(ctx, m, -178, -10, 24, 20, 4, '#E9E1D2');
    box(ctx, m, -128, -10, 46, 6, 2, '#3B3E47');
  }, 13);
  return { shot, bg, fg };
}

/** Divano di fronte. `dip`: quanto affonda la seduta (cm) sotto il punto `dipX`. */
export function drawSofa(ctx, m, dip = 0, dipX = 0) {
  const { cx, hw, seat } = SOFA;
  const col = '#C7A186';
  const dark = '#AE866B';
  const light = '#DCBBA1';
  const part = (X, Y, w, h, r, fill) => {
    rr(ctx, m.x(cx + X), m.y(Y + h), w * m.S, h * m.S, r * m.S);
    ctx.fillStyle = vgrad(ctx, m.y(Y + h), m.y(Y), [[0, light], [0.3, fill], [1, dark]]);
    ctx.fill();
  };
  ctx.save();
  ctx.fillStyle = 'rgba(30,24,30,0.26)';
  ctx.filter = 'blur(10px)';
  ctx.beginPath();
  ctx.ellipse(m.x(cx), m.y(1), (hw + 24) * m.S, 7 * m.S, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  part(-hw - 4, 30, hw * 2 + 8, 64, 10, col);
  // cuscini dello schienale
  part(-hw + 2, 40, hw - 3, 46, 9, '#CFAB90');
  part(1, 40, hw - 3, 46, 9, '#CFAB90');
  part(-hw - 18, 6, 21, 60, 9, dark);
  part(hw - 3, 6, 21, 60, 9, dark);
  part(-hw, 6, hw * 2, 32, 6, col);
  // piano della seduta, con l'affossamento sotto chi si siede
  const topAt = (X) => seat - dip * Math.exp(-Math.pow((X - dipX) / 24, 2));
  ctx.beginPath();
  ctx.moveTo(m.x(cx - hw), m.y(32));
  for (let X = cx - hw; X <= cx + hw; X += 2) ctx.lineTo(m.x(X), m.y(topAt(X)));
  ctx.lineTo(m.x(cx + hw), m.y(32));
  ctx.closePath();
  ctx.fillStyle = vgrad(ctx, m.y(seat), m.y(32), [[0, light], [1, col]]);
  ctx.fill();
  // cuscino
  part(hw - 40, 42, 30, 28, 6, '#E6D6B4');
  part(-hw + 8, 42, 28, 26, 6, '#8FA6B8');
}
