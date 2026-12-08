/**
 * EP05 «Sono solo le 19:42» — la cena: il telefono sul tavolo (Mina: la cena di oggi, poi la ricetta), l'acqua che
 * bolle, il radicchio sul tagliere, la padella, Luca che si siede, mangia, guarda qualcosa al computer.
 * Vestiti di casa (felpa grigio-salvia, pantaloni della tuta): la felpa blu è rimasta sulla sedia.
 * Prese a cinque dita calibrate con le misure di contatto: dito sullo schermo, pizzico di sale, coltello (presa
 * diagonale sul manico), mano ad artiglio sul radicchio, cucchiaio di legno, forchetta (presa a tre dita).
 */
import { H, W, clamp, drawLayer, grade, lerp, luca, mapper, note, rr, vgrad, rand, makeLayer, glow } from '../../../episodio-02/src/kit2.js';
import { EASE, F2, P, blink, breathe, lightCasa, ramp, track, fk } from '../../../episodio-02/src/common.js';
import { KIT } from '../../../episodio-02/src/casa.js';
import { projector, oggetto, POSE, aggancio, copia, makeHand, place, setPose, polpastrello, ikBraccio, ikDito } from '../../src/mani.js';
import { M4, manoCU } from '../../src/primipiani.js';
import { telefono } from '../../src/oggetti3d.js';
import { vieta } from '../../src/base.js';
import { THREE, PAL } from '../../../luca-concepts/src/model.js';
import { L as LI, misure } from './ingresso.js';

const L = {};
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const D = Math.PI / 180;

// ─────────────────────────────── vestiti di casa ───────────────────────────────

const CASA = { hoodie: '#8E9A8B', hoodieShade: '#717C6F', hoodieLight: '#AAB5A6', pants: '#5E626C', pantsShade: '#4A4D56', pantsLight: '#737782' };
export const PAL_CASA = { ...PAL, ...CASA };
/** Disegna con la tavolozza dei vestiti di casa e poi la rimette com'era. */
export function vestitiCasa(fn) {
  const old = {};
  for (const k in CASA) {
    old[k] = PAL[k];
    PAL[k] = CASA[k];
  }
  try {
    return fn();
  } finally {
    Object.assign(PAL, old);
  }
}

// ─────────────────────────────── prese calibrate (sistema della mano destra) ───────────────────────────────

/** Coltello e cucchiaio: manico in diagonale sul palmo (55° dall'asse delle dita), cinque dita a contatto. */
const MANICO = (() => {
  const a = V(-Math.sin(55 * D), -Math.cos(55 * D), 0);
  const c = V(-0.5, -5, 2.5);
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), a);
  return { a, c, e: V(-a.y, a.x, 0).multiplyScalar(-1), M: new THREE.Matrix4().compose(c, q, V(1, 1, 1)), r: 1.0, h: 5 };
})();
const POSA_MANICO = { f: [[3, 26, 31, 62], [0, 55, 64, 45], [-1, 58, 68, 43], [-2, 60, 70, 44]], t: [38, 28, -60, 8, 10] };
/** Forchetta: presa a tre dita (pollice, indice, medio), manico nell'incavo tra pollice e indice. */
const FORK = { M: new THREE.Matrix4().compose(V(-2.015, -5.087, 1.09), new THREE.Quaternion(-0.4985, 0, 0.0747, 0.8636), V(1, 1, 1)), r: 0.38, h: 6 };
const POSA_FORK = { f: [[0, 40, 53, 28], [0, 40, 52, 30], [0, 62, 80, 44], [0, 68, 86, 48]], t: [19, 32, -60, -1, 6] };

// ─────────────────────────────── sfondi ───────────────────────────────

/** Tavolo di legno visto dall'alto, luce calda della cucina di sera. */
function buildTavolo() {
  return makeLayer((c) => {
    c.fillStyle = vgrad(c, -260, H + 260, [[0, '#8A6347'], [0.5, '#7D583E'], [1, '#6A4A34']]);
    c.fillRect(-260, -260, W + 520, H + 520);
    for (let i = 0; i < 9; i++) {
      const x = -260 + i * 200;
      c.fillStyle = i % 2 ? 'rgba(60,36,22,0.10)' : 'rgba(255,220,180,0.05)';
      c.fillRect(x, -260, 200, H + 520);
      c.fillStyle = 'rgba(40,24,14,0.35)';
      c.fillRect(x + 198, -260, 4, H + 520);
      c.strokeStyle = 'rgba(50,30,18,0.18)';
      c.lineWidth = 3;
      for (let j = 0; j < 6; j++) {
        const xx = x + 20 + rand(i * 13 + j) * 160;
        c.beginPath();
        c.moveTo(xx, -260);
        c.bezierCurveTo(xx + 30, 500, xx - 30, 1200, xx + 10, H + 260);
        c.stroke();
      }
    }
    glow(c, 300, 400, 1100, 'rgba(255,200,140,0.20)', 0.9);
  }, 2);
}

/** Piano cottura e cucina fuori fuoco (dietro alla pentola e alla padella). */
function buildFornelli() {
  return makeLayer((c) => {
    c.fillStyle = vgrad(c, -260, H + 260, [[0, '#E8D9C0'], [0.45, '#D6C2A2'], [0.55, '#3A3C42'], [1, '#2A2B30']]);
    c.fillRect(-260, -260, W + 520, H + 520);
    // piastrelle e pensili fuori fuoco
    c.fillStyle = 'rgba(255,255,255,0.18)';
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) {
      rr(c, -240 + i * 180, 120 + j * 150, 170, 140, 8);
      c.fill();
    }
    c.fillStyle = '#9C7A58';
    c.fillRect(-260, -260, W + 520, 300);
    glow(c, 540, 200, 700, 'rgba(255,210,150,0.35)', 0.8);
  }, 30);
}

export function build() {
  L.tavolo = buildTavolo();
  L.fornelli = buildFornelli();
}

/** Vapore: volute morbide che salgono (t in secondi). */
function vapore(ctx, x, y, s, t, n = 4, a = 0.3, alto = 300) {
  ctx.save();
  ctx.filter = `blur(${7 * s}px)`;
  ctx.strokeStyle = `rgba(255,255,255,${a})`;
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const ph = (t * 0.7 + i / n) % 1;
    ctx.lineWidth = (30 - 14 * ph) * s;
    ctx.globalAlpha = Math.sin(Math.PI * ph);
    const x0 = x + (i - (n - 1) / 2) * 70 * s;
    const yy = y - ph * alto * s;
    ctx.beginPath();
    ctx.moveTo(x0, yy);
    ctx.bezierCurveTo(x0 + 34 * s, yy - 60 * s, x0 - 34 * s, yy - 110 * s, x0 + 14 * Math.sin(t * 2.6 + i) * s, yy - 170 * s);
    ctx.stroke();
  }
  ctx.restore();
}

// ─────────────────────────────── 10 · telefono (sul tavolo: la cena di oggi, «Cucina ora») ───────────────────────────────

const TEL = { forma: 'box', half: [3.6, 7.4, 0.42], round: 0.42 };
/** Punto dello schermo (px dell'app 390×844) → coordinate locali del telefono (z sopra il vetro). */
const schermo = (x, y, h = 0.02) => {
  const w = 6.64;
  const hh = w * (844 / 390);
  return V(-w / 2 + (x / 390) * w, hh / 2 - (y / 844) * hh, 0.42 + h);
};
const T_SVEGLIA = 0.55;
const T_CUCINA = 2.05;
const DITO_X = track([[0, 560], [0.42, 238], [0.55, 232], [0.8, 262], [1.15, 338], [1.72, 340], [1.98, 289], [2.05, 286], [2.2, 292], [2.95, 560], [9, 600]]);
const DITO_Y = track([[0, 1180], [0.42, 735], [0.55, 724], [0.8, 752], [1.15, 800], [1.72, 796], [1.98, 584], [2.05, 579], [2.2, 590], [2.95, 1120], [9, 1200]]);
const DITO_Z = track([[0, 5], [0.42, 0.7], [0.55, 0.0], [0.63, 0.0], [0.85, 2.0], [1.72, 2.3], [1.97, 0.5], [2.05, 0.0], [2.15, 0.0], [2.45, 2.4], [2.95, 5], [9, 5]]);
function telefonoShot(R, u, d, env) {
  const { ctx } = R;
  const k = EASE.io(clamp(u / d));
  drawLayer(ctx, L.tavolo, { x0: 0, S0: 1, gy: H / 2, cy: H / 2 }, { dx: lerp(0, -30, k), dy: 0, z: lerp(1, 1.05, k) }, 1);
  const S = lerp(86, 92, k);
  const Pj = projector(W / 2 - 10, 900, S);
  const Mph = M4([0, 0, 0.42], [0, 0, -4]);
  const ph = oggetto(TEL, Mph);
  // ombra morbida sotto al telefono
  const c0 = Pj.p(V(0.5, -0.6, 0));
  ctx.save();
  ctx.filter = `blur(${0.6 * S}px)`;
  ctx.fillStyle = 'rgba(30,16,8,0.45)';
  ctx.translate(c0[0], c0[1]);
  ctx.rotate(4 * D);
  rr(ctx, -3.7 * S, -7.5 * S, 7.4 * S, 15 * S, 0.9 * S);
  ctx.fill();
  ctx.restore();
  const accesa = EASE.o(clamp((u - T_SVEGLIA - 0.02) / 0.12));
  const passa = EASE.io(clamp((u - T_CUCINA - 0.1) / 0.32));
  const premi = clamp((u - T_CUCINA + 0.04) / 0.04) * (1 - clamp((u - T_CUCINA - 0.14) / 0.06));
  const scr = (c, w, h) => {
    c.fillStyle = '#060608';
    c.fillRect(0, 0, w, h);
    if (accesa <= 0) return;
    c.save();
    c.globalAlpha = accesa;
    c.save();
    c.translate(-passa * w * 0.3, 0);
    c.drawImage(env.ui.oggi, 0, 0, w, h);
    if (premi > 0) {
      c.fillStyle = `rgba(0,0,0,${0.2 * premi})`;
      c.beginPath();
      c.roundRect(214, 558, 146, 42, 21);
      c.fill();
    }
    if (passa > 0) {
      c.fillStyle = `rgba(0,0,0,${0.25 * passa})`;
      c.fillRect(0, 0, w, h);
    }
    c.restore();
    if (passa > 0) {
      c.save();
      c.translate((1 - passa) * w, 0);
      c.shadowColor = 'rgba(0,0,0,0.25)';
      c.shadowBlur = 12;
      c.drawImage(env.ui.ricetta, 0, 0, w, h);
      c.restore();
    }
    c.restore();
  };
  const drawPh = (P) => telefono(R, P, Mph, scr);
  // il dito: arriva dal basso a destra, tocca lo schermo (si accende), resta sospeso mentre legge, tocca «Cucina ora»
  const sx = DITO_X(u);
  const sy = DITO_Y(u);
  const sz = DITO_Z(u);
  const target = schermo(sx, sy, 0.02 + sz).applyMatrix4(Mph);
  const rot = M4([0, 0, 0], [-40, -14, 206], 'YXZ');
  const r = manoCU(R, Pj, 'R', rot, POSE.indica, {
    mira: { dito: 0, target },
    // sempre: nessuna falange entra nel vetro mentre il dito scende (la mano si ferma a filo)
    appoggio: [ph],
    objs: [{ ob: ph, z: 0.1, draw: drawPh }],
    contro: [ph],
    manica: { len: 80, pal: PAL_CASA },
    pal: PAL_CASA,
  });
  misure('manoR', r);
  note({ tocchi: [T_SVEGLIA, T_CUCINA] });
  // niente sottotitoli sullo schermo (qui il narratore tace)
  const c = [schermo(0, 0), schermo(390, 844)].map((v) => Pj.p(v.applyMatrix4(Mph)));
  vieta([Math.min(c[0][0], c[1][0]), Math.min(c[0][1], c[1][1]), Math.max(c[0][0], c[1][0]), Math.max(c[0][1], c[1][1])], 'schermo');
  grade(ctx, 0.1, 0.38);
}

// ─────────────────────────────── 11 · acqua (bolle, un pizzico di sale) ───────────────────────────────

/** Pizzico: il polpastrello del pollice sull'indice (cinematica inversa del pollice), calcolato una volta. */
let POSA_PIZZICO = null;
function pizzico() {
  if (POSA_PIZZICO) return POSA_PIZZICO;
  const h = makeHand('R');
  place(h, new THREE.Matrix4());
  setPose(h, copia(POSE.pinza));
  ikDito(h, 4, polpastrello(h, 0));
  return (POSA_PIZZICO = copia(h.pose));
}
const POT = { cx: 540, cy: 1010, rx: 380, ry: 150, h: 250 };
function acqua(R, u, d) {
  const { ctx } = R;
  const k = EASE.io(clamp(u / d));
  drawLayer(ctx, L.fornelli, { x0: 0, S0: 1, gy: H / 2, cy: H / 2 }, { dx: 0, dy: lerp(0, 20, k), z: lerp(1.0, 1.04, k) }, 1);
  const { cx, cy, rx, ry, h } = POT;
  // fiamma blu sotto (si vede ai bordi), corpo della pentola d'acciaio, bordo, acqua
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const fx = cx + Math.cos(a) * rx * 0.86;
    const fy = cy + h + Math.sin(a) * ry * 0.75;
    if (Math.sin(a) < -0.1) continue;
    const fl = 26 + 8 * Math.sin(u * 30 + i * 2.1);
    ctx.fillStyle = 'rgba(90,140,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(fx, fy - fl * 0.4, 9, fl * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  glow(ctx, cx, cy + h + 30, 420, 'rgba(80,130,255,0.18)', 0.8);
  ctx.fillStyle = vgrad(ctx, cx - rx, cx + rx, [[0, '#7D8590'], [0.25, '#D7DCE2'], [0.45, '#A9B0B9'], [0.7, '#C9CED5'], [1, '#6E7680']]);
  ctx.beginPath();
  ctx.moveTo(cx - rx, cy);
  ctx.lineTo(cx - rx, cy + h);
  ctx.ellipse(cx, cy + h, rx, ry, 0, Math.PI, 0, true);
  ctx.lineTo(cx + rx, cy);
  ctx.closePath();
  ctx.fill();
  // manici
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#2E3036';
    rr(ctx, cx + s * (rx + 10) - (s > 0 ? 0 : 110), cy + 40, 110, 34, 16);
    ctx.fill();
  }
  ctx.fillStyle = '#E8ECF0';
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = vgrad(ctx, cy - ry, cy + ry, [[0, '#56636E'], [1, '#7C8B96']]);
  ctx.beginPath();
  ctx.ellipse(cx, cy + 6, rx - 16, ry - 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // bolle: sempre di più (il bollore che arriva); i granelli di sale le fanno frizzare
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy + 6, rx - 18, ry - 12, 0, 0, Math.PI * 2);
  ctx.clip();
  const n = Math.round(lerp(18, 70, EASE.i(clamp(u / d))));
  for (let i = 0; i < n; i++) {
    const per = 0.35 + rand(i * 3.1) * 0.4;
    const ph = ((u + rand(i * 7.7) * per) % per) / per;
    const ax = cx + (rand(i * 1.3) - 0.5) * 2 * (rx - 40);
    const ay = cy + 6 + (rand(i * 2.9) - 0.5) * 2 * (ry - 24) * Math.sqrt(1 - Math.pow((ax - cx) / rx, 2));
    const r0 = (4 + rand(i) * 10) * Math.sin(Math.PI * ph);
    ctx.strokeStyle = `rgba(235,245,250,${0.55 * Math.sin(Math.PI * ph)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(ax, ay, r0 * 1.6, r0 * 0.7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  // la mano: arriva sopra la pentola, il pollice strofina sull'indice e il sale cade
  const Pj = projector(0, 0, 30);
  const T_SALE = 0.75;
  const arriva = EASE.o3(clamp((u - 0.1) / 0.55));
  const via = EASE.io(clamp((u - 1.55) / 0.5));
  const tip = V(21 + 14 * (1 - arriva) + 13 * via, -23 + 10 * (1 - arriva) + 11 * via, 30);
  const rot = M4([0, 0, 0], [24, -62, 18], 'YXZ');
  const strof = u > T_SALE && u < 1.45 ? Math.sin((u - T_SALE) * 26) : 0;
  const pose = copia(pizzico());
  pose.t[1] += 4 * strof;
  pose.t[3] += 6 * strof;
  const hand0 = makeHand('R');
  place(hand0, rot);
  setPose(hand0, pose);
  const pad = polpastrello(hand0, 0);
  const Mr = rot.clone();
  Mr.setPosition(tip.clone().sub(pad));
  const r = manoCU(R, Pj, 'R', Mr, pose, { manica: { len: 60, pal: PAL_CASA }, pal: PAL_CASA, id: 'sale' });
  const pt = polpastrello(r.hand, 4);
  const pi = polpastrello(r.hand, 0);
  const cT = r.hand.t.tip.getWorldPosition(V(0, 0, 0));
  const cI = r.hand.f[0].tip.getWorldPosition(V(0, 0, 0));
  note({ pizzico: +(cT.distanceTo(cI) - r.hand.t.r[3] - r.hand.f[0].r[3]).toFixed(3) });
  // granelli: partono dal pizzico, cadono con la gravità, entrano nell'acqua (piccolo cerchio)
  const p0 = Pj.p(pi.clone().add(pt).multiplyScalar(0.5));
  for (let i = 0; i < 26; i++) {
    const t0 = T_SALE + (i / 26) * 0.65;
    const dt = u - t0;
    if (dt < 0) continue;
    const gx = p0[0] + (rand(i * 5.3) - 0.5) * 24 + dt * (rand(i) - 0.5) * 40;
    const gy = p0[1] + 900 * dt * dt + 60 * dt;
    const yAcqua = cy + (rand(i * 2.2) - 0.5) * 60;
    if (gy < yAcqua) {
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.fillRect(gx - 3, gy - 3, 6, 6);
    } else {
      const tt = (gy - yAcqua) / 600;
      if (tt < 0.25) {
        ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - tt / 0.25)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(gx, yAcqua, 6 + 60 * tt, 3 + 24 * tt, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  vapore(ctx, cx, cy - 20, 1.4, u + 3, 5, 0.26, 380);
  note({ sale: T_SALE });
  grade(ctx, 0.14, 0.4);
}

// ─────────────────────────────── 12 · tagliere (radicchio a striscioline) ───────────────────────────────

/** Vista: piano del tavolo (x destra, y lontano, z su) guardato dall'alto a 55°. */
const VISTA = new THREE.Matrix4().makeRotationX(-35 * D);
const tv = (x, y, z) => V(x, y, z).applyMatrix4(VISTA);
/** Matrice della mano destra (tavolo) per un coltello che punta `dir`, filo in giù, `rollio` gradi. */
function manoColtello(pos, dir, giu = 8) {
  const k = V(...dir).normalize();
  k.z = -Math.tan(giu * D);
  k.normalize();
  const dn = V(0, 0, -1);
  dn.sub(k.clone().multiplyScalar(dn.dot(k))).normalize();
  const n = k.clone().cross(dn);
  const W2 = new THREE.Matrix4().makeBasis(k, dn, n);
  const Hm = new THREE.Matrix4().makeBasis(MANICO.a, MANICO.e, V(0, 0, 1));
  const Rm = W2.multiply(Hm.transpose());
  // `pos` = centro del manico nel tavolo
  const off = MANICO.c.clone().applyMatrix4(Rm);
  Rm.setPosition(pos[0] - off.x, pos[1] - off.y, pos[2] - off.z);
  return Rm;
}
function lama(R, P, Mh, { lungo = 17, alto = 3.6 } = {}) {
  const { ctx } = R;
  const a = MANICO.a;
  const e = MANICO.e;
  const c = MANICO.c;
  const fine = c.clone().add(a.clone().multiplyScalar(MANICO.h + 0.4));
  const pt = (s, t) => P.p(fine.clone().add(a.clone().multiplyScalar(s)).add(e.clone().multiplyScalar(t)).applyMatrix4(Mh));
  const poly = [pt(0, -0.7), pt(lungo * 0.8, -0.7), pt(lungo, -0.3), pt(lungo * 0.85, alto * 0.75), pt(0.6, alto), pt(0, alto * 0.7)];
  ctx.fillStyle = '#C9D0D6';
  ctx.beginPath();
  poly.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 0.18 * P.S;
  ctx.beginPath();
  ctx.moveTo(...pt(0.6, alto).slice(0, 2));
  ctx.lineTo(...pt(lungo * 0.85, alto * 0.75).slice(0, 2));
  ctx.stroke();
  ctx.fillStyle = 'rgba(80,90,100,0.35)';
  ctx.beginPath();
  [pt(0, -0.7), pt(lungo * 0.8, -0.7), pt(lungo * 0.8, 0.2), pt(0, 0.2)].forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
  ctx.closePath();
  ctx.fill();
}
function manicoNero(R, P, Mh, colore = '#22232A') {
  const { ctx } = R;
  const a = MANICO.a;
  const c = MANICO.c;
  const p0 = P.p(c.clone().add(a.clone().multiplyScalar(-MANICO.h)).applyMatrix4(Mh));
  const p1 = P.p(c.clone().add(a.clone().multiplyScalar(MANICO.h + 0.4)).applyMatrix4(Mh));
  ctx.strokeStyle = colore;
  ctx.lineCap = 'round';
  ctx.lineWidth = 2 * MANICO.r * P.S;
  ctx.beginPath();
  ctx.moveTo(p0[0], p0[1]);
  ctx.lineTo(p1[0], p1[1]);
  ctx.stroke();
  ctx.fillStyle = '#B7BEC6';
  for (const s of [-2.5, 0.5, 3.5]) {
    const q = P.p(c.clone().add(a.clone().multiplyScalar(s)).add(V(0, 0, MANICO.r * 0.9)).applyMatrix4(Mh));
    ctx.beginPath();
    ctx.arc(q[0], q[1], 0.22 * P.S, 0, Math.PI * 2);
    ctx.fill();
  }
}
/** Rotazione di una mano: `y` verso il polso, `z` (approssimato) normale del palmo; x = y × z. */
function baseMano(y, z) {
  const Y = V(...y).normalize();
  const Z = V(...z);
  Z.sub(Y.clone().multiplyScalar(Z.dot(Y))).normalize();
  const X = Y.clone().cross(Z);
  return new THREE.Matrix4().makeBasis(X, Y, Z);
}
/** Mezza testa di radicchio a palla, appoggiata sul taglio; `xTaglio` = fino a dove è già stata tagliata (cm). */
const RADICCHIO = { c: [-2, 4, 0], r: 6.2 };
function radicchio(ctx, P, xTaglio) {
  const [x0, y0] = RADICCHIO.c;
  const r = RADICCHIO.r;
  const cen = P.p(tv(x0, y0, 0));
  const top = P.p(tv(x0, y0, r));
  const rx = r * P.S;
  const ry = (cen[1] - top[1]) / 2 + 0.55 * r * P.S;
  const cy = (cen[1] + top[1]) / 2 + 0.1 * r * P.S;
  ctx.save();
  const cut = P.p(tv(xTaglio, y0, 0));
  ctx.beginPath();
  ctx.rect(0, 0, cut[0], H);
  ctx.clip();
  ctx.fillStyle = '#6A1631';
  ctx.beginPath();
  ctx.ellipse(cen[0], cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  // foglie: lembi ondulati sovrapposti, ognuno con la costa bianca che nasce dal torsolo
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * 0.95 + (i / 6) * Math.PI * 0.9;
    const lx = cen[0] + Math.cos(a) * rx * 0.62;
    const ly = cy + Math.sin(a) * ry * 0.62;
    ctx.fillStyle = i % 2 ? '#7E1F3D' : '#8C2747';
    ctx.beginPath();
    for (let j = 0; j <= 16; j++) {
      const b = (j / 16) * Math.PI * 2;
      const w = 1 + 0.08 * Math.sin(b * 7 + i);
      const px = lx + Math.cos(b) * rx * 0.52 * w;
      const py = ly + Math.sin(b) * ry * 0.5 * w;
      j ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(248,236,240,0.9)';
    ctx.lineWidth = 0.3 * P.S;
    ctx.beginPath();
    ctx.moveTo(cen[0], cy + ry * 0.7);
    ctx.quadraticCurveTo((cen[0] + lx) / 2 + 0.6 * P.S, (cy + ry * 0.7 + ly) / 2, lx + Math.cos(a) * rx * 0.3, ly + Math.sin(a) * ry * 0.3);
    ctx.stroke();
    ctx.lineWidth = 0.12 * P.S;
    for (const s2 of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + Math.cos(a + s2 * 0.9) * rx * 0.3, ly + Math.sin(a + s2 * 0.9) * ry * 0.3);
      ctx.stroke();
    }
  }
  ctx.restore();
  // faccia del taglio: sezione marmorizzata (strati bianchi e viola ondulati)
  if (xTaglio < x0 + r) {
    const dx = xTaglio - x0;
    const rr2 = Math.sqrt(Math.max(0, r * r - dx * dx));
    const b = P.p(tv(xTaglio, y0, 0));
    const ex = 0.35 * rr2 * P.S;
    const ey = 0.62 * rr2 * P.S;
    const by = b[1] - 0.45 * rr2 * P.S;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(b[0], by, ex, ey, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#F3E9EC';
    ctx.fillRect(b[0] - ex, by - ey, 2 * ex, 2 * ey);
    ctx.strokeStyle = '#7E1F3D';
    for (let j = 0; j < 9; j++) {
      ctx.lineWidth = (0.18 + 0.12 * rand(j)) * P.S;
      const yy = by - ey + ((j + 0.5) / 9) * 2 * ey;
      ctx.beginPath();
      for (let q = 0; q <= 10; q++) {
        const xx = b[0] - ex + (q / 10) * 2 * ex;
        const w = Math.sin(q * 1.3 + j * 2.1) * 0.25 * P.S;
        q ? ctx.lineTo(xx, yy + w) : ctx.moveTo(xx, yy + w);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
}
const COLPI = [0.2, 0.52, 0.84, 1.16, 1.48, 1.8, 2.12];
function tagliere(R, u, d) {
  const { ctx } = R;
  const k = EASE.io(clamp(u / d));
  drawLayer(ctx, L.tavolo, { x0: 0, S0: 1, gy: H / 2, cy: H / 2 }, { dx: 40, dy: lerp(0, -20, k), z: 1.2 }, 1);
  const S = lerp(30, 32, k);
  const Pj = projector(W / 2 + 40, 1000, S);
  // tagliere
  const cs = [tv(-17, -8, 0), tv(17, -8, 0), tv(17, 15, 0), tv(-17, 15, 0)].map((v) => Pj.p(v));
  const cs2 = [tv(-17, -8, -1.6), tv(17, -8, -1.6)].map((v) => Pj.p(v));
  ctx.fillStyle = '#B98A5A';
  ctx.beginPath();
  [cs[0], cs[1], cs2[1], cs2[0]].forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#D8AE7C';
  ctx.beginPath();
  cs.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
  ctx.closePath();
  ctx.fill();
  // colpi di coltello: ognuno stacca una striscia; il taglio avanza verso sinistra
  let n = 0;
  for (const t of COLPI) if (u > t + 0.12) n++;
  const xTaglio = RADICCHIO.c[0] + RADICCHIO.r - 0.9 - n * 0.75;
  // striscioline già tagliate (a destra, cadute sul fianco)
  for (let i = 0; i < n + 3; i++) {
    const xs = RADICCHIO.c[0] + RADICCHIO.r + 0.6 + i * 0.5 + rand(i) * 0.4;
    const ys = RADICCHIO.c[1] - 4 + rand(i * 3) * 8;
    const q = Pj.p(tv(xs, ys, 0.4));
    ctx.strokeStyle = i % 2 ? '#7B1E3A' : '#E9DCE0';
    ctx.lineWidth = 0.5 * S;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(q[0] - 0.4 * S, q[1] - 2.2 * S);
    ctx.quadraticCurveTo(q[0] + 0.6 * S, q[1], q[0] - 0.2 * S, q[1] + 2.2 * S);
    ctx.stroke();
  }
  radicchio(ctx, Pj, xTaglio);
  const dome = oggetto({ forma: 'sfera', r: RADICCHIO.r }, VISTA.clone().multiply(M4(RADICCHIO.c)));
  // coltello: su e giù sul filo del taglio, la punta resta più bassa (piccolo dondolio)
  let alza = 0;
  for (const t of COLPI) alza = Math.max(alza, Math.sin(clamp((u - t) / 0.3) * Math.PI));
  const xLama = xTaglio + 0.1;
  const Mt = manoColtello([xLama + 9.5, RADICCHIO.c[1] - 12, 4.6 + 3.2 * alza], [-0.42, 1, 0], 6 + 6 * alza);
  const Mv = VISTA.clone().multiply(Mt);
  const bladeOb = oggetto({ forma: 'box', half: [8.5, 1.9, 0.12] }, Mv.clone().multiply(new THREE.Matrix4().compose(
    MANICO.c.clone().add(MANICO.a.clone().multiplyScalar(MANICO.h + 0.4 + 8.5)).add(MANICO.e.clone().multiplyScalar(1.5)),
    new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), MANICO.a), V(1, 1, 1))));
  const handleOb = oggetto({ forma: 'capsula', r: MANICO.r, h: MANICO.h }, Mv.clone().multiply(MANICO.M));
  // mano sinistra ad artiglio sul radicchio: polpastrelli sulla cupola, nocche verso la lama; indietreggia a ogni colpo
  const artiglio = { f: [[0, 40, 72, 40], [0, 42, 74, 42], [0, 46, 74, 40], [0, 50, 70, 38]], t: [34, 32, -58, 10, 12] };
  const xm = xTaglio - 3.2;
  const tgt = tv(xm, RADICCHIO.c[1] + 0.5, Math.sqrt(Math.max(0, RADICCHIO.r ** 2 - (xm - RADICCHIO.c[0]) ** 2 - 0.25)) + 0.02);
  const rotL = VISTA.clone().multiply(baseMano([-0.8, -0.45, 0.4], [0.35, 0, -1]));
  const rL = manoCU(R, Pj, 'L', rotL, artiglio, { mira: { dito: 1, target: tgt }, appoggio: [dome], contro: [dome, bladeOb], manica: { len: 70, pal: PAL_CASA }, pal: PAL_CASA, id: 'artiglio' });
  misure('manoL', rL);
  // coltello e mano destra (la lama si disegna con il manico, prima della mano)
  const rR = manoCU(R, Pj, 'R', Mv, POSA_MANICO, {
    objs: [{ ob: handleOb, z: -5, draw: (P) => { lama(R, P, Mv); manicoNero(R, P, Mv); } }],
    contro: [bladeOb, dome],
    manica: { len: 70, pal: PAL_CASA },
    pal: PAL_CASA,
    id: 'coltello',
  });
  misure('manoR', rR);
  note({ colpi: COLPI, filo: +(4.6 + 3.2 * alza - 3.6).toFixed(2) });
  grade(ctx, 0.14, 0.4);
}

// ─────────────────────────────── 13 · padella (radicchio, gorgonzola, la pasta che arriva) ───────────────────────────────

/** La padella (vista dall'alto, inclinata) con il cucchiaio di legno che gira; `contenuto` = { fondo, disegna }. */
export function padellaCon(contenuto) {
  return function padella(R, u, d) {
    const { ctx } = R;
    const k = EASE.io(clamp(u / d));
    drawLayer(ctx, L.fornelli, { x0: 0, S0: 1, gy: H / 2, cy: H / 2 }, { dx: -40, dy: 60, z: 1.1 }, 1);
    const S = 24;
    const Pj = projector(W / 2 - 130, 1010, S);
    const C = [0, 6, 0];
    const RP = 14;
    // padella: bordo, fondo, manico verso destra-basso
    const ring = (r, z) => {
      const pts = [];
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        pts.push(Pj.p(tv(C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r, z)));
      }
      return pts;
    };
    const poly = (pts, fill) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
      ctx.closePath();
      ctx.fill();
    };
    const hm0 = Pj.p(tv(C[0] + RP * 0.95, C[1] - RP * 0.35, 3.5));
    const hm1 = Pj.p(tv(C[0] + RP + 18, C[1] - RP - 6, 5));
    ctx.strokeStyle = '#1E1F24';
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.6 * S;
    ctx.beginPath();
    ctx.moveTo(hm0[0], hm0[1]);
    ctx.lineTo(hm1[0], hm1[1]);
    ctx.stroke();
    poly(ring(RP, 4.5), '#2B2C31');
    poly(ring(RP - 0.6, 4.2), '#3A3B41');
    poly(ring(RP - 1.6, 0.6), '#202126');
    // contenuto: penne, radicchio, gorgonzola che si scioglie (crema), mescolati in cerchio dal cucchiaio
    const giro = u * 2.2;
    ctx.save();
    const clipPts = ring(RP - 1.7, 0.8);
    ctx.beginPath();
    clipPts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
    ctx.closePath();
    ctx.clip();
    poly(ring(RP - 1.7, 0.8), contenuto.fondo);
    contenuto.disegna(ctx, Pj, C, RP, S, u, d, giro);
    ctx.restore();
    // cucchiaio di legno in mano: la conca gira nella padella, il manico esce verso la mano
    const ang = -giro * 1.6;
    const conca = [C[0] + Math.cos(ang) * 6.5, C[1] + Math.sin(ang) * 4.5, 1.6];
    const dir = [conca[0] - (C[0] + 16), conca[1] - (C[1] - 12), 0];
    const lungo = 18;
    const dl = Math.hypot(dir[0], dir[1]);
    const kx = dir[0] / dl;
    const ky = dir[1] / dl;
    const pos = [conca[0] - kx * lungo, conca[1] - ky * lungo, 11];
    const Mt = manoColtello(pos, [kx, ky, 0], Math.atan2(pos[2] - conca[2], lungo) / D);
    const Mv = VISTA.clone().multiply(Mt);
    const handleOb = oggetto({ forma: 'capsula', r: MANICO.r, h: MANICO.h }, Mv.clone().multiply(MANICO.M));
    const disegnaCucchiaio = (P) => {
      const a = MANICO.a;
      const c = MANICO.c;
      const p0 = P.p(c.clone().add(a.clone().multiplyScalar(-MANICO.h)).applyMatrix4(Mv));
      const p1 = P.p(c.clone().add(a.clone().multiplyScalar(lungo - 2)).applyMatrix4(Mv));
      ctx.strokeStyle = '#B98A52';
      ctx.lineCap = 'round';
      ctx.lineWidth = 1.7 * P.S;
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.lineTo(p1[0], p1[1]);
      ctx.stroke();
      const pc = P.p(c.clone().add(a.clone().multiplyScalar(lungo + 0.8)).applyMatrix4(Mv));
      ctx.fillStyle = '#A57844';
      ctx.beginPath();
      ctx.ellipse(pc[0], pc[1], 2.6 * P.S, 1.7 * P.S, Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), 0, Math.PI * 2);
      ctx.fill();
    };
    const r = manoCU(R, Pj, 'R', Mv, POSA_MANICO, {
      objs: [{ ob: handleOb, z: -5, draw: disegnaCucchiaio }],
      manica: { len: 70, pal: PAL_CASA },
      pal: PAL_CASA,
      id: 'cucchiaio',
    });
    misure('manoR', r);
    const pc = Pj.p(tv(C[0], C[1], 4));
    vapore(ctx, pc[0], pc[1] - 40, 1.3, u + 1.2, 5, 0.3, 420);
    glow(ctx, pc[0], pc[1], 600, 'rgba(255,190,120,0.12)', 0.7);
    grade(ctx, 0.16, 0.4);
  };
}
/** Penne, radicchio e gorgonzola che si scioglie, mescolati in cerchio (EP05). */
const PENNE = {
  fondo: '#E7D9B8',
  disegna(ctx, Pj, C, RP, S, u, d, giro) {
    const crema = clamp(u / d);
    for (let i = 0; i < 70; i++) {
      const rr0 = Math.sqrt(rand(i * 1.7)) * (RP - 2.6);
      const a0 = rand(i * 3.3) * Math.PI * 2 + giro * (0.25 + 0.75 * (1 - rr0 / RP)) * 0.6;
      const q = Pj.p(tv(C[0] + Math.cos(a0) * rr0, C[1] + Math.sin(a0) * rr0, 1.2 + rand(i) * 0.8));
      const kind = i % 5;
      ctx.save();
      ctx.translate(q[0], q[1]);
      ctx.rotate(rand(i * 9.1) * Math.PI + a0 * 0.3);
      if (kind < 3) {
        ctx.fillStyle = '#E6C27A';
        rr(ctx, -1.7 * S, -0.45 * S, 3.4 * S, 0.9 * S, 0.3 * S);
        ctx.fill();
        ctx.strokeStyle = 'rgba(160,110,40,0.45)';
        ctx.lineWidth = 0.08 * S;
        for (let j = -1; j <= 1; j++) {
          ctx.beginPath();
          ctx.moveTo(-1.5 * S, j * 0.25 * S);
          ctx.lineTo(1.5 * S, j * 0.25 * S);
          ctx.stroke();
        }
      } else if (kind === 3) {
        ctx.strokeStyle = '#7B1E3A';
        ctx.lineWidth = 0.45 * S;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-1.4 * S, 0);
        ctx.quadraticCurveTo(0, -0.8 * S, 1.4 * S, 0);
        ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(246,240,222,${1 - 0.6 * crema})`;
        rr(ctx, -0.7 * S, -0.55 * S, (1.4 + crema) * S, (1.1 + 0.6 * crema) * S, 0.4 * S);
        ctx.fill();
      }
      ctx.restore();
    }
  },
};
const padella = padellaCon(PENNE);

export const SHOTS = { telefono: telefonoShot, acqua, tagliere, padella };
export { L, POSA_FORK, FORK, vapore };
