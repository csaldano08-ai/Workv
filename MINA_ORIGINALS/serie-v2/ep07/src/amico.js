/**
 * EP07 — l'amico (personaggio secondario, muto come Luca) e i primi piani della pausa pranzo.
 * Stesso corpo e stesso sistema di disegno di Luca, ma si riconosce subito: capelli neri ricci e più alti, occhiali
 * tondi, carnagione più scura, felpa senape. Luca resta identico (stessa tavolozza, stessi capelli).
 *   amico   il tramezzino ancora chiuso davanti (bocca ferma: non è riuscito ad aprirlo), gli occhi scivolano sul
 *           contenitore di Luca: un sopracciglio su, poi stringe gli occhi;
 *   luca    mastica tranquillo, si accorge dello sguardo, sopracciglia su, alza le spalle, sorride, guarda il telefono;
 *   amico2  guarda il suo tramezzino, sospira; poi il telefono di Luca: sopracciglia su, mezzo sorriso.
 */
import { H, W, clamp, grade, lerp, rr, vgrad, rand, makeLayer, glow, DBG } from '../../../episodio-02/src/kit2.js';
import { EASE, F2, P, breathe, closeup, ramp } from '../../../episodio-02/src/common.js';
import { PAL } from '../../../luca-concepts/src/model.js';
import { VARIANTE } from '../../../luca-concepts/src/draw2d.js';
import { THREE } from '../../../luca-concepts/src/model.js';
import { vieta } from '../../src/base.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const L = {};

export const PAL_AMICO = {
  skin: '#B97A55',
  skinShade: '#9A5F3E',
  skinLight: '#D29770',
  skinCrease: '#8E5538',
  blush: '#C46F5A',
  hair: '#221916',
  hairDark: '#120C0A',
  hairLight: '#3C2D26',
  hoodie: '#D49A35',
  hoodieShade: '#AF7A22',
  hoodieLight: '#E8BA63',
  tee: '#DCE6EE',
  teeShade: '#BFCCD8',
};

/** Capelli ricci: volume di base più alto, riccioli sull'attaccatura e in cima (mai sotto la fronte). */
const CAPELLI_AMICO = [
  { c: [0, 21.4, -1.2], r: [14.6, 10.8, 15.4] },
  { c: [0, 14.8, -8], r: [13.8, 11.8, 9.6] },
  { c: [12.2, 19.6, -2.6], r: [3.6, 8.6, 11.2] },
  { c: [-12.2, 19.6, -2.6], r: [3.6, 8.6, 11.2] },
  ...[-9, -4.5, 0, 4.5, 9].map((x) => ({ c: [x, 27.2 - Math.abs(x) * 0.25, 7.6 - Math.abs(x) * 0.2], r: [4.0, 3.8, 4.0] })),
  ...[-7, -2.4, 2.4, 7].map((x) => ({ c: [x, 24.4 - Math.abs(x) * 0.12, 10.4 + (Math.abs(x) < 3 ? 0.6 : 0)], r: [3.5, 3.2, 3.4] })),
  ...[[-5, 30.6, 1], [0, 31.6, -1], [5, 30.6, 1], [-7, 28.6, -6.5], [7, 28.6, -6.5], [0, 29.6, -8]].map((c) => ({ c, r: [4.4, 3.8, 4.8] })),
];

/** Occhiali tondi: due lenti davanti agli occhi, ponte, aste verso le orecchie (solo dal lato che guarda la camera). */
function occhiali({ ctx, P: Pj, H: Hd, S }) {
  const m = Hd.matrixWorld;
  ctx.save();
  ctx.strokeStyle = '#2A201C';
  ctx.lineWidth = 0.5 * S;
  ctx.lineCap = 'round';
  const lenti = [];
  for (const k of [1, -1]) {
    const n = V(k * 0.3, 0, 1).normalize().transformDirection(m);
    if (n.z < 0.12) continue;
    const e = Pj.ell(Hd, [k * 5.1, 11.9, 13.5], [3.2, 2.85, 0.25], 0);
    lenti.push(e);
    ctx.fillStyle = 'rgba(235,245,255,0.16)';
    ctx.beginPath();
    ctx.ellipse(e.x, e.y, e.rx, e.ry, e.rot ?? 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // riflesso
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 0.32 * S;
    ctx.beginPath();
    ctx.ellipse(e.x, e.y, e.rx * 0.62, e.ry * 0.62, e.rot ?? 0, Math.PI * 1.1, Math.PI * 1.45);
    ctx.stroke();
    ctx.restore();
    // asta verso l'orecchio
    const n2 = V(k, 0, 0).transformDirection(m);
    if (Math.abs(n2.z) < 0.85) {
      const a = Pj.pt(Hd, [k * 8.2, 12.2, 13.0]);
      const b = Pj.pt(Hd, [k * 12.0, 12.6, 3.5]);
      if (n2.z * k < 0.3) {
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
    }
  }
  if (lenti.length === 2) {
    const a = Pj.pt(Hd, [1.95, 12.5, 14.4]);
    const b = Pj.pt(Hd, [-1.95, 12.5, 14.4]);
    const c = Pj.pt(Hd, [0, 13.0, 15.0]);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.quadraticCurveTo(c[0], c[1], b[0], b[1]);
    ctx.stroke();
  }
  ctx.restore();
}

/** Disegna con l'aspetto dell'amico e poi rimette tutto com'era (Luca invariato). */
export function conAmico(fn) {
  const old = {};
  for (const k in PAL_AMICO) {
    old[k] = PAL[k];
    PAL[k] = PAL_AMICO[k];
  }
  VARIANTE.capelli = CAPELLI_AMICO;
  VARIANTE.viso = occhiali;
  try {
    return fn();
  } finally {
    for (const k in old) PAL[k] = old[k];
    VARIANTE.capelli = null;
    VARIANTE.viso = null;
  }
}

// ─────────────────────────────── la saletta dell'ufficio (sfondo fuori fuoco) ───────────────────────────────

export function build() {
  const sala = (specchio) =>
    makeLayer((c) => {
      c.save();
      if (specchio) {
        c.translate(W, 0);
        c.scale(-1, 1);
      }
      c.fillStyle = vgrad(c, -260, H + 260, [[0, '#E9E4D8'], [0.6, '#DED6C6'], [1, '#CFC5B2']]);
      c.fillRect(-260, -260, W + 520, H + 520);
      // finestra grande a destra: luce del giorno
      c.fillStyle = vgrad(c, 0, 1300, [[0, '#F7FBFF'], [1, '#DCE9F2']]);
      c.fillRect(640, -120, 760, 1320);
      c.fillStyle = 'rgba(160,175,185,0.55)';
      for (const x of [640, 900, 1160]) c.fillRect(x - 14, -120, 28, 1320);
      c.fillRect(640, 560, 760, 22);
      glow(c, 980, 400, 900, 'rgba(255,255,245,0.55)', 0.9);
      // mensola con tazze e una pianta a sinistra
      c.fillStyle = '#B79A78';
      c.fillRect(-120, 560, 600, 26);
      const tazze = ['#E38B5B', '#5E86B8', '#F2C14E', '#7FB08A'];
      for (let i = 0; i < 4; i++) {
        c.fillStyle = tazze[i];
        rr(c, -60 + i * 120, 470, 80, 90, 14);
        c.fill();
      }
      c.fillStyle = '#C97B4E';
      rr(c, 380, 430, 90, 130, 16);
      c.fill();
      c.fillStyle = '#4F8A5B';
      for (let i = 0; i < 9; i++) {
        c.beginPath();
        c.ellipse(425 + Math.cos(i) * 70 * rand(i), 360 - 60 * rand(i + 3), 46, 92, (i - 4) * 0.3, 0, Math.PI * 2);
        c.fill();
      }
      // bacheca con fogli colorati
      c.fillStyle = '#C9B38F';
      c.fillRect(-140, 820, 520, 380);
      const fogli = ['#FFF2B3', '#CFE6F7', '#F7D3D9', '#FFFFFF', '#D7EFD0'];
      for (let i = 0; i < 7; i++) {
        c.fillStyle = fogli[i % 5];
        c.save();
        c.translate(-90 + (i % 4) * 120, 880 + Math.floor(i / 4) * 160);
        c.rotate((rand(i * 3) - 0.5) * 0.2);
        c.fillRect(0, 0, 100, 120);
        c.restore();
      }
      c.restore();
    }, 26);
  L.sala = sala(false);
  L.salaInv = sala(true);
}

/** Il bordo del tavolo in primo piano: piano chiaro che copre il busto (sono seduti). `oggetti(ctx)` sopra. */
function tavolo(ctx, oggetti) {
  const y0 = 1500;
  ctx.fillStyle = vgrad(ctx, y0, H, [[0, '#E9DCC5'], [1, '#D8C8AC']]);
  ctx.fillRect(0, y0, W, H - y0);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(0, y0, W, 6);
  ctx.fillStyle = 'rgba(90,60,30,0.10)';
  ctx.fillRect(0, y0 + 6, W, 26);
  oggetti?.(ctx, y0);
}

/** Il tramezzino nel triangolo di plastica, visto dal davanti sul tavolo (ancora chiuso). */
export function tramezzinoFronte(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(60,40,20,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 190, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F3E6C8';
  ctx.beginPath();
  ctx.moveTo(-180, 0);
  ctx.lineTo(150, 0);
  ctx.lineTo(-120, -150);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#E9A9A0';
  ctx.fillRect(-170, -26, 280, 12);
  ctx.fillStyle = '#9CC27A';
  ctx.fillRect(-170, -40, 250, 10);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-180, 0);
  ctx.lineTo(150, 0);
  ctx.lineTo(-120, -150);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = 'rgba(220,235,245,0.22)';
  ctx.fill();
  ctx.fillStyle = '#F2F2F2';
  rr(ctx, -150, -95, 120, 44, 8);
  ctx.fill();
  ctx.fillStyle = '#D9443A';
  ctx.fillRect(-150, -95, 120, 12);
  ctx.restore();
}
/** Il contenitore di vetro aperto con la pasta, visto dal davanti sul tavolo. */
export function contenitoreFronte(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(60,40,20,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 200, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(225,238,240,0.55)';
  rr(ctx, -180, -110, 360, 110, 18);
  ctx.fill();
  // pasta che sporge dal bordo
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = i % 5 === 0 ? '#7FA35E' : '#E9C677';
    ctx.beginPath();
    ctx.ellipse(-160 + (i / 25) * 320, -100 - 18 * rand(i * 3), 18, 10, rand(i) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 6;
  rr(ctx, -180, -110, 360, 110, 18);
  ctx.stroke();
  ctx.restore();
}

// ─────────────────────────────── primi piani ───────────────────────────────

const CU = { x0: 0, S0: 13.2, gy: 3060, cy: H * 0.4 };
const BASE = P({ rootY: -1, root: [2, 0, 0], spine: [3, 0, 0], chest: [6, 0, 0], neck: [3, 0, 0], head: [6, 0, 0], armR: { flex: 6, abd: 7, elbow: 30 }, armL: { flex: 6, abd: 7, elbow: 30 } });
const luce = (r) => {
  r.lightDir = [0.6, -0.8];
  r.rimColor = '#FFF7E6';
  r.rimAlpha = 0.6;
  r.rimWidth = undefined;
};
const luceInv = (r) => {
  r.lightDir = [-0.6, -0.8];
  r.rimColor = '#FFF7E6';
  r.rimAlpha = 0.6;
  r.rimWidth = undefined;
};
const mastica = (u, t1) => (u < t1 ? 0.08 + 0.1 * Math.max(0, Math.sin(u * 15)) : 0);

function amico(R, u, d) {
  const gira = EASE.io(ramp(u, 0.45, 0.8));
  const dubbio = EASE.io(ramp(u, 0.95, 1.25));
  const stringe = EASE.io(ramp(u, 1.95, 2.35));
  const pose = breathe(P(BASE, {
    chest: [6 + 4 * stringe, 0, 0],
    neck: [3 + 2 * stringe, 0, 0],
    head: [4 + 3 * stringe, 10 * gira, 5 * stringe],
  }), u, 0.5);
  const face = {
    ...F2.neutra,
    browL: [lerp(0.5, 2.7, dubbio), lerp(0.4, 2.3, dubbio)],
    browR: [lerp(0.5, -0.1, dubbio) - 0.5 * stringe, lerp(0.4, -0.5, dubbio) - 0.4 * stringe],
    lid: lerp(0.08, 0.4, stringe),
    gaze: [lerp(-0.35, 0.8, gira), lerp(-0.55, -0.12, gira)],
    mouth: { curve: lerp(0.05, -0.12, dubbio), open: 0.03, w: 0.85, skew: 0.45 * dubbio },
    bags: 0,
  };
  conAmico(() => closeup(R, u, {
    bg: L.sala,
    shot: CU,
    X: -3,
    yaw: -16,
    cam: (k) => ({ dx: 0, dy: 0, z: lerp(1.15, 1.21, EASE.io(clamp(k / d))) }),
    pose: () => pose,
    face: () => face,
    blinks: [0.3],
    light: luce,
    after: () => tavolo(R.ctx, (ctx, y0) => tramezzinoFronte(ctx, 300, y0 + 210, 1.0)),
  }));
  vieta([200, 200, 880, 1180], 'volto');
  grade(R.ctx, 0.12, 0.34);
  DBG.cur.capY = 1420;
}

function luca(R, u, d) {
  const nota = EASE.io(ramp(u, 0.45, 0.7));
  const su = EASE.io(ramp(u, 0.75, 1.05));
  const spalle = Math.sin(clamp((u - 1.25) / 0.7) * Math.PI);
  const sorride = EASE.io(ramp(u, 1.5, 1.9));
  const giu = EASE.io(ramp(u, 2.45, 2.85));
  const pose = breathe(P(BASE, {
    chest: [6 - 3 * spalle + 4 * giu, 0, 3 * spalle],
    neck: [3 + 3 * giu, 0, 0],
    head: [6 - 4 * spalle + 10 * giu, -12 * nota * (1 - giu) + 6 * giu, -6 * spalle],
    armR: { flex: 6 + 18 * spalle + 22 * giu, abd: 7 + 14 * spalle, elbow: 30 + 30 * giu },
    armL: { flex: 6 + 18 * spalle, abd: 7 + 14 * spalle, elbow: 30 },
  }), u, 0.5);
  const face = {
    ...F2.neutra,
    browL: [lerp(0.6, 2.4, su) - 1.0 * giu, lerp(0.5, 2.0, su) - 0.9 * giu],
    browR: [lerp(0.6, 2.4, su) - 1.0 * giu, lerp(0.5, 2.0, su) - 0.9 * giu],
    lid: 0.06 + 0.12 * sorride,
    gaze: [lerp(0.1, -0.75, nota) * (1 - giu) + 0.3 * giu, lerp(-0.4, 0, nota) * (1 - giu) - 0.75 * giu],
    mouth: { curve: lerp(0.2, 0.8, sorride), open: mastica(u, 0.6) + 0.06 * sorride, w: lerp(0.9, 1.08, sorride), skew: 0.18 },
    bags: 0,
    blush: 0.25 * sorride,
  };
  closeup(R, u, {
    bg: L.salaInv,
    shot: CU,
    X: 3,
    yaw: 16,
    cam: (k) => ({ dx: 0, dy: 0, z: lerp(1.15, 1.21, EASE.io(clamp(k / d))) }),
    pose: () => pose,
    face: () => face,
    blinks: [0.2, 2.2],
    light: luceInv,
    after: () => tavolo(R.ctx, (ctx, y0) => contenitoreFronte(ctx, 720, y0 + 190, 1.0)),
  });
  vieta([200, 200, 880, 1180], 'volto');
  grade(R.ctx, 0.12, 0.34);
  DBG.cur.capY = 1420;
}

function amico2(R, u, d) {
  const sospira = Math.sin(clamp((u - 0.15) / 0.55) * Math.PI);
  const guarda = EASE.io(ramp(u, 0.62, 0.92));
  const idea = EASE.io(ramp(u, 0.95, 1.35));
  const pose = breathe(P(BASE, {
    chest: [8 + 3 * sospira - 3 * idea, 0, 0],
    neck: [6 - 3 * guarda, 0, 0],
    head: [12 - 10 * guarda, 12 * guarda, -3 * idea],
  }), u, 0.5);
  const face = {
    ...F2.neutra,
    browL: [lerp(1.4, 2.6, idea), lerp(-0.6, 2.2, idea)],
    browR: [lerp(1.4, 2.6, idea), lerp(-0.6, 2.2, idea)],
    lid: lerp(0.38, 0.0, guarda),
    gaze: [lerp(0.05, 0.8, guarda), lerp(-0.85, -0.25, guarda)],
    mouth: { curve: lerp(-0.35, 0.55, idea), open: 0.04 + 0.1 * sospira, w: lerp(0.8, 1.0, idea), skew: 0.3 },
    bags: 0,
  };
  conAmico(() => closeup(R, u, {
    bg: L.sala,
    shot: CU,
    X: -3,
    yaw: -16,
    cam: (k) => ({ dx: 0, dy: 0, z: lerp(1.24, 1.3, EASE.io(clamp(k / d))) }),
    pose: () => pose,
    face: () => face,
    blinks: [],
    light: luce,
    after: () => tavolo(R.ctx, (ctx, y0) => tramezzinoFronte(ctx, 300, y0 + 210, 1.0)),
  }));
  vieta([200, 200, 880, 1180], 'volto');
  grade(R.ctx, 0.12, 0.34);
  DBG.cur.capY = 1420;
}

export const SHOTS = { amico, luca, amico2 };
