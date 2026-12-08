/**
 * EP05 «Sono solo le 19:42» — l'arrivo a casa: lo zaino che cade, Luca appoggiato alla porta, l'ora sul forno,
 * l'interruttore (la calma che arriva di colpo), la cucina accesa, la felpa lanciata sulla sedia.
 * Stesso Luca, stessa cucina degli episodi approvati (sera).
 */
import { H, W, clamp, drawLayer, grade, lerp, luca, mapper, note, rr, vgrad, rand, makeLayer, glow, makeWalk } from '../../../episodio-02/src/kit2.js';
import { EASE, F2, P, blink, breathe, closeup, lightCasa, ramp, track, constrain } from '../../../episodio-02/src/common.js';
import { KIT, buildKitchenV } from '../../../episodio-02/src/casa.js';
import { projector, oggetto, POSE, aggancio } from '../../src/mani.js';
import { M4, manoCU } from '../../src/primipiani.js';
import { box3 } from '../../src/oggetti3d.js';
import { vieta } from '../../src/base.js';
import { THREE } from '../../../luca-concepts/src/model.js';

export const L = {};
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const D = Math.PI / 180;

/** Registra le misure di una mano in primo piano nelle note del fotogramma. */
export function misure(nome, r) {
  if (!r?.misure) return;
  note({ [nome]: { pen: +r.misure.pen.toFixed(3), contatti: r.misure.contatti, dita: r.misure.dita, palmo: r.misure.palmo }, visibile: true });
}

/** Ingresso visto di fronte (sfondo dei primi piani alla porta): porta a pannelli, cornice, attaccapanni, buio. */
function buildPorta() {
  return makeLayer((c) => {
    c.fillStyle = vgrad(c, -260, H + 260, [[0, '#4B4A55'], [0.6, '#5A5662'], [1, '#3E3B44']]);
    c.fillRect(-260, -260, W + 520, H + 520);
    // porta (larga quanto l'inquadratura): legno verniciato grigio-blu, due pannelli in rilievo
    const x0 = -120;
    const x1 = 860;
    c.fillStyle = vgrad(c, x0, x1, [[0, '#59647A'], [0.5, '#66718A'], [1, '#535D72']]);
    c.fillRect(x0, -260, x1 - x0, H + 520);
    for (const [y0, y1] of [[-200, 700], [780, 1900]]) {
      rr(c, x0 + 90, y0, x1 - x0 - 180, y1 - y0, 10);
      c.strokeStyle = 'rgba(30,34,48,0.35)';
      c.lineWidth = 10;
      c.stroke();
      c.strokeStyle = 'rgba(150,165,195,0.25)';
      c.lineWidth = 4;
      c.save();
      c.translate(4, 4);
      rr(c, x0 + 90, y0, x1 - x0 - 180, y1 - y0, 10);
      c.stroke();
      c.restore();
    }
    // stipite a destra, muro, interruttore dell'ingresso e attaccapanni con una giacca
    c.fillStyle = '#E9E2D4';
    c.fillRect(x1, -260, 46, H + 520);
    c.fillStyle = vgrad(c, x1 + 46, W + 260, [[0, '#8E8778'], [1, '#77705F']]);
    c.fillRect(x1 + 46, -260, W + 260 - x1, H + 520);
    c.fillStyle = '#D9D2C2';
    rr(c, 960, 860, 60, 92, 8);
    c.fill();
    c.fillStyle = '#C4BCAB';
    rr(c, 978, 882, 24, 48, 5);
    c.fill();
    c.fillStyle = '#6B5D4A';
    c.fillRect(940, 250, 160, 14);
    c.fillStyle = '#3F4652';
    c.beginPath();
    c.moveTo(965, 262);
    c.quadraticCurveTo(930, 520, 960, 760);
    c.lineTo(1090, 760);
    c.quadraticCurveTo(1110, 500, 1060, 262);
    c.closePath();
    c.fill();
    // luce calda che arriva di lato dalla cucina (l'ingresso è spento)
    glow(c, -60, 520, 900, 'rgba(255,200,140,0.22)', 0.9);
    c.fillStyle = 'rgba(20,22,40,0.28)';
    c.fillRect(-260, -260, W + 520, H + 520);
  }, 3);
}

export function build() {
  L.porta = buildPorta();
  L.sera = buildKitchenV('sera');
  L.seraBlur = makeLayer((ctx) => {
    ctx.drawImage(L.sera, -260 - L.sera.ox, -260);
    ctx.fillStyle = 'rgba(40,26,20,0.12)';
    ctx.fillRect(-260, -260, W + 520, H + 520);
  }, 26);
}

/** Mani a cinque dita appese lungo i fianchi (posa di riposo), per le inquadrature larghe. */
export function maniGiu(out = {}, pron = 10, pal) {
  return {
    R: aggancio('R', { pron, pose: POSE.riposo, id: 'giuR', pal }, out),
    L: aggancio('L', { pron, pose: POSE.riposo, id: 'giuL', pal }, out),
  };
}

// ─────────────────────────────── 01 · zaino (a terra, vicino alla porta) ───────────────────────────────

const ENT = { x0: 0, S0: 16, gy: 1520 };
const CAMMINA_IN = makeWalk({ V: 80, tStop: 0.75, dStop: 52, t0: -0.55 });
/** Zaino visto di lato, appoggiato a terra: `sq` schiacciamento, `tip` rotazione (rad). */
function zainoATerra(ctx, m, X, Y, sq, tip) {
  const S = m.S;
  ctx.save();
  ctx.translate(m.x(X), m.y(Y));
  ctx.rotate(tip);
  ctx.scale(1 + sq * 0.12, 1 - sq * 0.16);
  ctx.fillStyle = '#34343A';
  rr(ctx, -14 * S, -40 * S, 28 * S, 40 * S, 7 * S);
  ctx.fill();
  ctx.fillStyle = '#4C4C55';
  rr(ctx, -12 * S, -17 * S, 24 * S, 15 * S, 4 * S);
  ctx.fill();
  ctx.strokeStyle = '#232327';
  ctx.lineWidth = 1.2 * S;
  ctx.beginPath();
  ctx.moveTo(-10 * S, -9.5 * S);
  ctx.lineTo(10 * S, -9.5 * S);
  ctx.stroke();
  // spallacci che ricadono sul pavimento
  ctx.strokeStyle = '#2B2B30';
  ctx.lineWidth = 3.4 * S;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(10 * S, -34 * S);
  ctx.quadraticCurveTo((20 + 4 * sq) * S, -18 * S, (17 + 6 * sq) * S, -1.5 * S);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  rr(ctx, -12 * S, -38 * S, 8 * S, 30 * S, 4 * S);
  ctx.fill();
  ctx.restore();
}
function zaino(R, u, d) {
  const { ctx } = R;
  const cam = { dx: lerp(10, 14, u / d), z: 1.0 };
  const m = mapper(ENT, cam);
  // muro, battiscopa, pavimento in legno; in fondo la porta che si richiude (striscia di luce del pianerottolo)
  ctx.fillStyle = vgrad(ctx, 0, m.y(0), [[0, '#5D5966'], [1, '#4E4A56']]);
  ctx.fillRect(0, 0, W, m.y(0));
  const chiude = EASE.io(clamp((u + 0.2) / 0.75));
  const gap = (1 - chiude) * 38;
  ctx.fillStyle = '#5E6880';
  ctx.fillRect(m.x(-40), 0, 90 * m.S, m.y(1));
  if (gap > 0.5) {
    ctx.fillStyle = vgrad(ctx, 0, m.y(0), [[0, '#F4D9A8'], [1, '#E7C38B']]);
    ctx.fillRect(m.x(50 - gap), 0, gap * m.S, m.y(1));
    glow(ctx, m.x(50 - gap / 2), m.y(40), 120 * m.S * (gap / 38), 'rgba(255,215,150,0.35)', 0.9);
  }
  ctx.fillStyle = '#C9C0AE';
  ctx.fillRect(0, m.y(8), W, 8 * m.S);
  ctx.fillStyle = vgrad(ctx, m.y(0), H, [[0, '#6E5442'], [1, '#56402F']]);
  ctx.fillRect(0, m.y(0), W, H - m.y(0));
  ctx.strokeStyle = 'rgba(30,20,12,0.25)';
  ctx.lineWidth = 3;
  for (let i = 1; i < 7; i++) {
    const y = m.y(0) + Math.pow(i / 7, 1.6) * (H - m.y(0));
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  lightCasa(R);
  R.rimColor = '#FFD9A8';
  // Luca entra (di profilo verso destra), due passi e si ferma; lo zaino gli scivola dalla spalla e cade
  const w = CAMMINA_IN.state(u);
  const X = -42 + w.d;
  const pose0 = CAMMINA_IN.body(u, { head: [8, 0, 0], armR: { flex: 6, abd: 8, elbow: 20 }, armL: { flex: -4, abd: 8, elbow: 14 } });
  const { pose } = constrain(pose0, { feet: w.feet });
  luca(R, m, X, 80, { ...pose, pack: false }, F2.sconsolato, { groundShadow: true, shadowRx: 22, hands: maniGiu() });
  // caduta: dalla spalla (130 cm) a terra in 0,42 s (gravità), poi schiacciamento e lieve ribaltamento
  const tDrop = 0.2;
  const tHit = tDrop + 0.42;
  const fall = clamp((u - tDrop) / (tHit - tDrop));
  const Yp = u < tHit ? 130 - 130 * fall * fall : 0;
  const after = Math.max(0, u - tHit);
  const sq = u < tHit ? 0 : Math.exp(-after * 9) * Math.cos(after * 26) * 0.9;
  const tip = u < tHit ? -0.08 : -0.08 - 0.22 * EASE.o(clamp(after / 0.35));
  zainoATerra(ctx, m, X + 22, Yp, Math.max(0, sq), tip);
  note({ impattoZaino: +tHit.toFixed(2) });
  ctx.fillStyle = 'rgba(16,18,34,0.18)';
  ctx.fillRect(0, 0, W, H);
  grade(ctx, 0.06, 0.48);
}

// ─────────────────────────────── 02 · porta (mezzo primo piano: appoggiato alla porta) ───────────────────────────────

const CU_SHOT = { x0: 0, S0: 13.2, gy: 3020, cy: H * 0.4 };
const CU_BASE = P({ rootY: -1, root: [2, 0, 0], spine: [3, 0, 0], chest: [6, 0, 0], neck: [3, 0, 0], head: [6, 0, 0], armR: { flex: 2, abd: 7, elbow: 10 }, armL: { flex: 2, abd: 7, elbow: 10 } });
function porta(R, u, d) {
  // si lascia andare contro la porta: scivola giù di qualche centimetro, testa indietro, occhi chiusi, lungo respiro;
  // sulla domanda riapre gli occhi a metà, sguardo nel vuoto
  const giu = EASE.io(ramp(u, 0.25, 1.2));
  const su = EASE.io(ramp(u, 3.05, 3.7));
  const espira = Math.sin(clamp((u - 0.9) / 1.6) * Math.PI);
  const pose = (k) => {
    const g = EASE.io(ramp(k, 0.25, 1.2));
    const s2 = EASE.io(ramp(k, 3.05, 3.7));
    const e = Math.sin(clamp((k - 0.9) / 1.6) * Math.PI);
    return breathe(P(CU_BASE, {
      rootY: -1 - 7 * g,
      root: [2 - 6 * g, 0, 0],
      chest: [6 - 4 * g - 3 * e, 0, 0],
      neck: [3 - 6 * g + 3 * s2, 0, 0],
      head: [6 - 18 * g + 10 * s2, 4 * s2, -3 * g + 2 * s2],
      armR: { flex: 2, abd: 7 - 3 * e, elbow: 10 },
      armL: { flex: 2, abd: 7 - 3 * e, elbow: 10 },
    }), k, 0.6);
  };
  const face = (k) => {
    const chiusi = ramp(k, 0.75, 1.0) * (1 - ramp(k, 3.2, 3.45));
    const e = Math.sin(clamp((k - 0.9) / 1.6) * Math.PI);
    return {
      ...F2.sconsolato,
      browL: [1.0, -0.6],
      browR: [1.0, -0.6],
      lid: lerp(0.4, 1, chiusi) + 0.12 * ramp(k, 3.45, 3.8),
      gaze: [0.15, 0.35 * ramp(k, 3.3, 3.6)],
      mouth: { curve: -0.35, open: 0.05 + 0.22 * e, w: 0.75, skew: 0.1 },
      bags: 0.7,
    };
  };
  closeup(R, u, {
    bg: L.porta,
    shot: CU_SHOT,
    X: 0,
    yaw: 6,
    cam: (k) => ({ dx: 0, dy: lerp(0, 3, EASE.io(clamp(k / d))), z: lerp(1.04, 1.12, EASE.io(clamp(k / d))) }),
    pose,
    face,
    blinks: [],
    light: lightCasa,
  });
  void giu;
  void su;
  void espira;
  vieta([270, 300, 810, 1120], 'volto');
  R.ctx.fillStyle = 'rgba(18,20,38,0.14)';
  R.ctx.fillRect(0, 0, W, H);
  grade(R.ctx, 0.08, 0.46);
}

// ─────────────────────────────── 03 · ora (dettaglio: l'orologio del forno) ───────────────────────────────

const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
/** Cifra a sette segmenti (x, y = angolo in alto a sinistra; w, h; spessore t). */
function cifra(ctx, n, x, y, w, h, t) {
  const on = SEG[n];
  const hs = h / 2;
  const s = {
    a: [x + t * 0.6, y, w - t * 1.2, t],
    d: [x + t * 0.6, y + h - t, w - t * 1.2, t],
    g: [x + t * 0.6, y + hs - t / 2, w - t * 1.2, t],
    f: [x, y + t * 0.6, t, hs - t * 0.9],
    b: [x + w - t, y + t * 0.6, t, hs - t * 0.9],
    e: [x, y + hs + t * 0.3, t, hs - t * 0.9],
    c: [x + w - t, y + hs + t * 0.3, t, hs - t * 0.9],
  };
  for (const k of 'abcdefg') {
    const [sx, sy, sw, sh] = s[k];
    ctx.globalAlpha = on.includes(k) ? 1 : 0.07;
    rr(ctx, sx, sy, sw, sh, Math.min(sw, sh) / 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function ora(R, u, d) {
  const { ctx } = R;
  const z = lerp(1.0, 1.07, EASE.io(clamp(u / d)));
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(z, z);
  ctx.translate(-W / 2, -H / 2);
  // anta del forno (vetro scuro) sotto, pannello comandi con il display; cucina al buio
  ctx.fillStyle = '#1D1B20';
  ctx.fillRect(-100, -100, W + 200, H + 200);
  ctx.fillStyle = vgrad(ctx, 560, 820, [[0, '#3A3631'], [1, '#2C2925']]);
  ctx.fillRect(-100, 560, W + 200, 260);
  ctx.fillStyle = vgrad(ctx, 840, H, [[0, '#121114'], [1, '#0B0A0D']]);
  rr(ctx, 40, 860, W - 80, 1200, 18);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.beginPath();
  ctx.moveTo(40, 860);
  ctx.lineTo(420, 860);
  ctx.lineTo(120, 1800);
  ctx.lineTo(40, 1800);
  ctx.fill();
  // manopole
  for (const x of [150, 930]) {
    ctx.fillStyle = '#4A4540';
    ctx.beginPath();
    ctx.arc(x, 690, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5C5650';
    ctx.beginPath();
    ctx.arc(x - 6, 684, 40, 0, Math.PI * 2);
    ctx.fill();
  }
  // display: 19:42, verde, il «:» lampeggia
  rr(ctx, 290, 620, 500, 150, 16);
  ctx.fillStyle = '#060807';
  ctx.fill();
  ctx.fillStyle = '#6CF0A0';
  ctx.shadowColor = 'rgba(80,255,150,0.75)';
  ctx.shadowBlur = 22;
  const dw = 78;
  const dh = 112;
  const t = 15;
  const y = 640;
  [[1, 330], [9, 430], [4, 590], [2, 690]].forEach(([n, x]) => cifra(ctx, n, x, y, dw, dh, t));
  if (u % 1 < 0.6) {
    rr(ctx, 532, y + 26, 16, 16, 8);
    ctx.fill();
    rr(ctx, 532, y + 70, 16, 16, 8);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  glow(ctx, 540, 700, 420, 'rgba(90,255,160,0.10)', 0.9);
  // riflesso verde sul vetro del forno
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = '#6CF0A0';
  ctx.filter = 'blur(18px)';
  rr(ctx, 330, 900, 420, 40, 20);
  ctx.fill();
  ctx.filter = 'none';
  ctx.globalAlpha = 1;
  ctx.restore();
  grade(ctx, 0.02, 0.5);
}

// ─────────────────────────────── 07 · interruttore (la calma, di colpo) ───────────────────────────────

function interruttore(R, u, d) {
  const { ctx } = R;
  const S = 24;
  const Pj = projector(W / 2 - 40, 840, S);
  const tPress = 1.02;
  const luce = EASE.o(clamp((u - tPress - 0.04) / 0.18));
  // muro (buio blu → caldo quando la luce si accende), cornice della porta della cucina a sinistra
  ctx.fillStyle = vgrad(ctx, 0, H, [[0, '#2F2E3A'], [1, '#24232D']]);
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = luce;
  ctx.fillStyle = vgrad(ctx, 0, H, [[0, '#EBDCC2'], [1, '#D8C6A8']]);
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1;
  ctx.fillStyle = luce > 0.5 ? '#F3ECDF' : '#3A3946';
  ctx.fillRect(0, 0, 120, H);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(120, 0, 18, H);
  // placca e tasto (il tasto basculante si abbassa in alto quando il dito preme)
  const press = EASE.io(clamp((u - tPress + 0.12) / 0.12)) * (1 - EASE.io(clamp((u - tPress - 0.2) / 0.3))) ;
  const scatto = u > tPress ? 1 : 0;
  const ang = lerp(7, -7, scatto) - 1.5 * press;
  const Mp = M4([0, 0, 0.45]);
  const Mt = M4([0, 0, 1.0], [ang, 0, 0]);
  const placca = oggetto({ forma: 'box', half: [4.2, 4.2, 0.45], round: 0.4 }, Mp);
  const tasto = oggetto({ forma: 'box', half: [2.4, 3.2, 0.45], round: 0.35 }, Mt);
  const lum = lerp(0.42, 1, luce);
  const col = (r, g, b) => `rgb(${Math.round(r * lum)},${Math.round(g * lum)},${Math.round(b * lum)})`;
  const sh = Pj.p(V(0.5, -0.8, 0));
  ctx.save();
  ctx.fillStyle = `rgba(0,0,0,${0.25 * lum})`;
  ctx.filter = 'blur(10px)';
  rr(ctx, sh[0] - 4.6 * S, sh[1] - 4.6 * S, 9.2 * S, 9.2 * S, 0.8 * S);
  ctx.fill();
  ctx.restore();
  const disegnaPlacca = (P) => {
    box3(R, P, Mp, [4.2, 4.2, 0.45], { pz: col(244, 240, 232), nz: col(200, 196, 188), px: col(214, 210, 200), nx: col(214, 210, 200), py: col(226, 222, 214), ny: col(196, 192, 184) });
    box3(R, P, Mt, [2.4, 3.2, 0.45], { pz: col(250, 248, 242), nz: col(210, 206, 198), px: col(222, 218, 210), nx: col(222, 218, 210), py: col(236, 232, 224), ny: col(206, 202, 194) });
  };
  // il dito: arriva dal basso a destra, preme la metà alta del tasto, resta un attimo, va via
  const a = EASE.o3(clamp((u - 0.25) / 0.6));
  const out = EASE.io(clamp((u - tPress - 0.3) / 0.45));
  const target = V(0, 1.6, 0).applyMatrix4(Mt);
  target.z += 0.46 + (1 - a) * 3 + out * 3;
  target.x += (1 - a) * 8 + out * 9;
  target.y += -(1 - a) * 14 - out * 14;
  const rot = M4([0, 0, 0], [-30, 16, 160], 'YXZ');
  const r = manoCU(R, Pj, 'R', rot, POSE.indica, {
    mira: { dito: 0, target },
    appoggio: [tasto, placca],
    objs: [{ ob: placca, z: 0.2, draw: disegnaPlacca }],
    contro: [tasto, placca],
    manica: { len: 70 },
  });
  misure('manoR', r);
  note({ scatto: tPress });
  ctx.fillStyle = `rgba(14,16,34,${0.4 * (1 - luce)})`;
  ctx.fillRect(0, 0, W, H);
  grade(ctx, 0.05 + 0.12 * luce, 0.42);
}

// ─────────────────────────────── 08 · cucina (accesa: e adesso la cena) ───────────────────────────────

const ENTRA = makeWalk({ V: 85, tStop: 1.35, dStop: 92, t0: -0.1 });
function cucina(R, u, d) {
  const { ctx } = R;
  const k = EASE.io(clamp(u / d));
  const cam = { dx: lerp(20, 40, k), dy: -18, z: lerp(1.36, 1.46, k) };
  drawLayer(ctx, L.sera, KIT, cam);
  const m = mapper(KIT, cam);
  lightCasa(R);
  // entra da sinistra (felpa, senza zaino), si ferma, guarda il piano della cucina; su «alla cena» le spalle cadono
  const w = ENTRA.state(u);
  const X = -40 + w.d;
  const gira = EASE.io(ramp(u, 1.05, 1.6));
  const cade = EASE.io(ramp(u, 2.0, 2.45));
  const yaw = lerp(80, 30, gira);
  const base = ENTRA.body(u, {
    head: [4 + 10 * cade, -26 * gira * (1 - 0.3 * cade), 0],
    neck: [3 + 4 * cade, -8 * gira, 0],
    chest: [5 + 5 * cade, -6 * gira, 0],
    armR: u > 1.0 ? { flex: 2, abd: 6 - 3 * cade, elbow: 12 } : undefined,
    armL: u > 1.0 ? { flex: 2, abd: 6 - 3 * cade, elbow: 12 } : undefined,
  });
  const { pose } = constrain(breathe(base, u, 0.8), { feet: w.feet });
  const face = { ...F2.sconsolato, browL: [1.4, -0.8], browR: [1.4, -0.8], lid: 0.42 + 0.12 * cade, gaze: [-0.4 * gira, -0.1 - 0.2 * cade], mouth: { curve: -0.4, open: 0.06 + 0.18 * Math.sin(clamp((u - 2.0) / 0.7) * Math.PI), w: 0.8, skew: 0.15 }, bags: 0.7 };
  luca(R, m, X, yaw, { ...pose, pack: false }, blink(face, u, [0.6, 2.7]), { groundShadow: true, shadowRx: 24, hands: maniGiu() });
  grade(ctx, 0.16, 0.4);
}

// ─────────────────────────────── 09 · felpa (sulla sedia) ───────────────────────────────

const PAL_FELPA = { hoodie: '#5B6E9C', shade: '#44547D', light: '#7E90BC' };
/** Felpa: in volo un fagotto che gira; all'arrivo si apre a cavallo dello schienale con le maniche che pendono. */
function felpaVolo(ctx, x, y, s, rot, k, ondeggia) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = PAL_FELPA.hoodie;
  // k = 0 fagotto, 1 appesa: corpo che pende davanti (h1) e dietro (h2), maniche
  const h1 = lerp(16, 44, k) + ondeggia * 2.5;
  const h2 = lerp(14, 34, k);
  const wdt = lerp(30, 42, k);
  ctx.beginPath();
  ctx.moveTo(-wdt / 2 * s, 0);
  ctx.quadraticCurveTo(0, -lerp(10, 4, k) * s, wdt / 2 * s, 0);
  ctx.lineTo((wdt / 2 + 2 * k) * s, h1 * s);
  ctx.quadraticCurveTo(0, (h1 + 3) * s, (-wdt / 2 - 2 * k) * s, h1 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PAL_FELPA.shade;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.moveTo(-wdt / 2 * s, 0);
  ctx.lineTo(-wdt / 2 * s + 6 * k * s, -h2 * 0.18 * s);
  ctx.lineTo(wdt / 2 * s - 6 * k * s, -h2 * 0.18 * s);
  ctx.lineTo(wdt / 2 * s, 0);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  // tasca a marsupio e coulisse
  ctx.fillStyle = PAL_FELPA.shade;
  rr(ctx, -12 * s, (h1 - 17) * s, 24 * s, 10 * s, 3 * s);
  ctx.globalAlpha = k;
  ctx.fill();
  ctx.globalAlpha = 1;
  // maniche: pendono dai lati, ondeggiano un poco
  ctx.strokeStyle = PAL_FELPA.hoodie;
  ctx.lineCap = 'round';
  ctx.lineWidth = 9 * s;
  for (const sg of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sg * (wdt / 2 - 3) * s, 6 * s);
    ctx.quadraticCurveTo(sg * (wdt / 2 + 4 + 4 * (1 - k)) * s, lerp(10, 26, k) * s, sg * (wdt / 2 + lerp(6, 1, k) + ondeggia * sg) * s, lerp(14, 52, k) * s);
    ctx.stroke();
  }
  // polsini più scuri in fondo alle maniche
  ctx.fillStyle = PAL_FELPA.shade;
  for (const sg of [-1, 1]) {
    const ex = sg * (wdt / 2 + lerp(6, 1, k) + ondeggia * sg) * s;
    const ey = lerp(14, 52, k) * s;
    ctx.beginPath();
    ctx.ellipse(ex, ey, 4.8 * s, 3.2 * s, 0, 0, Math.PI * 2);
    ctx.globalAlpha = k;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // coulisse bianche che pendono dal collo
  ctx.strokeStyle = '#F3EBDD';
  ctx.lineWidth = 1.1 * s;
  ctx.globalAlpha = k;
  for (const dx of [-3.2, 3.2]) {
    ctx.beginPath();
    ctx.moveTo(dx * s, 1 * s);
    ctx.quadraticCurveTo((dx + ondeggia * 0.6) * s, 8 * s, (dx * 1.2 + ondeggia) * s, 14 * s);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = PAL_FELPA.light;
  ctx.globalAlpha = 0.25;
  rr(ctx, -wdt / 2 * s + 3 * s, 2 * s, 8 * s, (h1 - 6) * s, 4 * s);
  ctx.fill();
  ctx.restore();
}
/** Cappuccio della felpa che ricade dietro lo schienale (si disegna prima dello schienale). */
function cappuccio(ctx, x, y, s, k) {
  if (k <= 0) return;
  ctx.save();
  ctx.globalAlpha = k;
  ctx.fillStyle = PAL_FELPA.shade;
  ctx.beginPath();
  ctx.ellipse(x + 2 * s, y - (2 + 7 * k) * s, 12 * s, (6 + 5 * k) * s, 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#34405F';
  ctx.beginPath();
  ctx.ellipse(x + 2 * s, y - (3 + 6 * k) * s, 7.5 * s, (3 + 3 * k) * s, 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
function felpa(R, u, d) {
  const { ctx } = R;
  drawLayer(ctx, L.seraBlur, KIT, { dx: -120, dy: -30, z: 1.6 }, 0.6);
  const s = 14;
  const cx = W / 2 - 60;
  const yTop = 900;
  // sedia: schienale a pioli, visto di tre quarti
  ctx.fillStyle = '#7B5838';
  for (const dx of [-26, 24]) {
    rr(ctx, cx + dx * s, yTop - 2 * s, 4 * s, H, 1.2 * s);
    ctx.fill();
  }
  ctx.fillStyle = vgrad(ctx, yTop - 4 * s, yTop + 5 * s, [[0, '#93704C'], [1, '#6E4E33']]);
  rr(ctx, cx - 30 * s, yTop - 4 * s, 62 * s, 8 * s, 2 * s);
  ctx.fill();
  for (const y of [22, 40]) {
    ctx.fillStyle = '#6A4A2F';
    rr(ctx, cx - 24 * s, yTop + y * s, 50 * s, 3 * s, 1 * s);
    ctx.fill();
  }
  // volo: parabola da fuori campo in alto a destra, atterra a 0,42 s
  const tLand = 0.42;
  const f = clamp(u / tLand);
  const x0 = W + 200;
  const y0 = 260;
  const x = lerp(x0, cx, f);
  const y = lerp(y0, yTop - 4 * s, f) - 420 * f * (1 - f);
  const after = Math.max(0, u - tLand);
  const apri = u < tLand ? 0 : EASE.o(clamp(after / 0.22));
  const ond = u < tLand ? 0 : Math.exp(-after * 5) * Math.sin(after * 16);
  const rot = u < tLand ? lerp(-2.2, 0, f) : 0.03 * ond;
  cappuccio(ctx, cx, yTop - 4 * s, s, apri);
  felpaVolo(ctx, x, y, s, rot, apri, ond);
  note({ atterraFelpa: tLand });
  grade(ctx, 0.18, 0.4);
}

export const SHOTS = { zaino, porta, ora, interruttore, cucina, felpa };
