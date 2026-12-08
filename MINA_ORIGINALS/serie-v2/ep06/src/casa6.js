/**
 * EP06 — le coppie speculari con Luca:
 *   porta   domenica 18:40, rientra con energia (spinge la porta con la schiena, sorriso, cenno, riparte);
 *           lunedì 19:52, stessa inquadratura: scivola giù, la testa cade in avanti, alza solo gli occhi;
 *   letto   lunedì 06:30: seduto nel letto, lo sbadiglio (in silenzio: Luca non ha voce);
 *   frigo   domenica: la mano ripone il tempeh sul ripiano; lunedì sera: la stessa mano, più lenta, lo riprende.
 * Stessa casa, stesso Luca, stesso frigo degli episodi approvati (interno dell'EP03).
 */
import { H, W, clamp, drawLayer, grade, lerp, note, rr, vgrad, makeLayer, glow, DBG } from '../../../episodio-02/src/kit2.js';
import { EASE, F2, P, breathe, closeup, lightCasa, ramp, track } from '../../../episodio-02/src/common.js';
import { projector, oggetto, POSE } from '../../src/mani.js';
import { M4, traccia, manoCU, presaLato, SPEC_LATO, mixPose } from '../../src/primipiani.js';
import { box3 } from '../../src/oggetti3d.js';
import { vieta } from '../../src/base.js';
import { L as LI, misure } from '../../ep05/src/ingresso.js';
import { drawInterior, build as buildFrigo } from '../../../episodio-03/src/frigo3.js';
import { V, D, PAL, PAL_PIGIAMA, etichetta } from './comune6.js';

const L = {};

/** Disegna con un'altra tavolozza dei vestiti e poi rimette com'era. */
export function conVestiti(cols, fn) {
  const old = {};
  for (const k in cols) {
    old[k] = PAL[k];
    PAL[k] = cols[k];
  }
  try {
    return fn();
  } finally {
    for (const k in old) PAL[k] = old[k];
  }
}

export function build() {
  buildFrigo();
  // ingresso della domenica: luce accesa, calda (lo stesso ingresso, più chiaro)
  L.portaDom = makeLayer((c) => {
    c.drawImage(LI.porta, -260 - (LI.porta.ox ?? 0), -260);
    c.fillStyle = 'rgba(255,214,160,0.16)';
    c.fillRect(-260, -260, W + 520, H + 520);
    glow(c, 300, 200, 900, 'rgba(255,226,180,0.30)', 0.9);
  });
  // ingresso del lunedì sera: spento, freddo
  L.portaLun = makeLayer((c) => {
    c.drawImage(LI.porta, -260 - (LI.porta.ox ?? 0), -260);
    c.fillStyle = 'rgba(16,20,42,0.22)';
    c.fillRect(-260, -260, W + 520, H + 520);
  });
  // camera da letto all'alba: parete blu scuro, finestra a destra (luce fredda), testiera in legno, cuscino
  L.letto = makeLayer((c) => {
    c.fillStyle = vgrad(c, -260, H + 260, [[0, '#2E3550'], [1, '#232840']]);
    c.fillRect(-260, -260, W + 520, H + 520);
    c.fillStyle = vgrad(c, 0, 900, [[0, '#7F98C8'], [1, '#55689A']]);
    rr(c, 760, 80, 420, 820, 10);
    c.fill();
    c.fillStyle = 'rgba(30,36,60,0.6)';
    c.fillRect(955, 80, 14, 820);
    c.fillRect(760, 470, 420, 14);
    glow(c, 900, 420, 700, 'rgba(150,175,235,0.30)', 0.9);
    // testiera
    c.fillStyle = vgrad(c, 860, 1500, [[0, '#5B4636'], [1, '#463527']]);
    rr(c, -80, 880, W + 160, 700, 30);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.06)';
    rr(c, -40, 905, W + 80, 18, 9);
    c.fill();
    // cuscino dietro le spalle
    c.fillStyle = vgrad(c, 1010, 1330, [[0, '#D9DDE8'], [1, '#AEB5C7']]);
    rr(c, 90, 1010, 900, 330, 120);
    c.fill();
    c.strokeStyle = 'rgba(120,130,160,0.35)';
    c.lineWidth = 8;
    c.beginPath();
    c.moveTo(170, 1060);
    c.quadraticCurveTo(540, 1020, 910, 1065);
    c.stroke();
  }, 6);
}

// ─────────────────────────────── porta: domenica (energia) / lunedì (resa) ───────────────────────────────

const CU = { x0: 0, S0: 13.2, gy: 3020, cy: H * 0.4 };
const BASE = P({ rootY: -1, root: [2, 0, 0], spine: [3, 0, 0], chest: [6, 0, 0], neck: [3, 0, 0], head: [6, 0, 0], armR: { flex: 2, abd: 7, elbow: 10 }, armL: { flex: 2, abd: 7, elbow: 10 } });

/** Domenica: entra all'indietro e chiude la porta con la schiena (colpo), sorriso, cenno deciso, riparte verso destra. */
function recitaDomenica(k) {
  const urto = ramp(k, 0, 0.28);
  const rimbalzo = k > 0.28 ? Math.exp(-(k - 0.28) * 9) * Math.sin((k - 0.28) * 26) : 0;
  const cenno = Math.sin(clamp((k - 0.85) / 0.32) * Math.PI);
  const via = EASE.io(ramp(k, 1.5, 2.0));
  const gira = EASE.io(ramp(k, 1.85, 2.45));
  const pose = breathe(P(BASE, {
    rootY: -1 + 2 * via,
    root: [lerp(9, -3, EASE.o(urto)) + 2.5 * rimbalzo + 12 * via, 0, 0],
    chest: [lerp(4, 8, EASE.o(urto)) - 3 * via, 0, 0],
    neck: [3 - 2 * rimbalzo, 0, 0],
    head: [lerp(8, -4, EASE.o(urto)) + 3 * rimbalzo + 13 * cenno - 4 * via, 8 * ramp(k, 1.2, 1.5) * (1 - gira), 2 * cenno],
    armR: { flex: 4 + 10 * via, abd: 8, elbow: 14 + 20 * via },
    armL: { flex: 4 - 6 * via, abd: 8, elbow: 14 + 16 * via },
  }), k, 0.5);
  const face = {
    ...F2.soddisfatto,
    browL: [lerp(0.8, 2.3, ramp(k, 0.3, 0.55)), lerp(0.6, 1.9, ramp(k, 0.3, 0.55))],
    browR: [lerp(0.8, 2.3, ramp(k, 0.3, 0.55)), lerp(0.6, 1.9, ramp(k, 0.3, 0.55))],
    lid: 0.04,
    gaze: [0.6 * ramp(k, 1.2, 1.45), 0],
    mouth: { curve: lerp(0.5, 0.95, ramp(k, 0.3, 0.6)), open: 0.1 + 0.12 * ramp(k, 0.3, 0.6), w: 1.12, skew: 0.12 },
    blush: 0.3,
  };
  return { pose, face, X: 30 * EASE.i(ramp(k, 1.9, 2.6)), yaw: lerp(6, 64, gira) };
}

function dom_porta(R, u, d) {
  portaDomenica(R, u, d, 0, 1.0, 0);
}
/** Lo stesso Luca della domenica, più stretto (rima con l'apertura): «E il Luca della domenica…». */
function dom_porta2(R, u, d) {
  portaDomenica(R, u, d, 0.1, 1.2, 4);
}
function portaDomenica(R, u, d, k0, z0, dy0) {
  const k = u + k0;
  const r = recitaDomenica(k);
  closeup(R, k, {
    bg: L.portaDom,
    shot: CU,
    X: r.X,
    yaw: r.yaw,
    cam: (kk) => ({ dx: 0, dy: dy0, z: z0 + 0.05 * EASE.io(clamp((kk - k0) / d)) }),
    pose: () => r.pose,
    face: () => r.face,
    blinks: [1.62],
    light: lightCasa,
  });
  vieta([250, 260, 830, 1100], 'volto');
  note({ urto: 0.28 - k0, visibile: true });
  etichetta(R.ctx, 'DOMENICA', '18:40', u, d);
  grade(R.ctx, 0.12, 0.4);
}

/** Lunedì sera: già contro la porta; scivola giù, la testa cade in avanti, lungo respiro; alza solo gli occhi. */
function lun_porta(R, u, d) {
  const recita = (k) => {
    const giu = EASE.io(ramp(k, 0.1, 1.3));
    const fiato = Math.sin(clamp((k - 0.5) / 1.5) * Math.PI);
    const occhi = EASE.io(ramp(k, 1.9, 2.35));
    const pose = breathe(P(BASE, {
      rootY: -1 - 9 * giu,
      root: [-3 - 3 * giu, 0, 0],
      chest: [6 + 7 * giu - 3 * fiato, 0, 0],
      neck: [3 + 10 * giu, 0, 0],
      head: [6 + 16 * giu - 4 * occhi, -3 * giu, -7 * giu],
      armR: { flex: 1, abd: 6 - 2 * giu, elbow: 8 },
      armL: { flex: 1, abd: 6 - 2 * giu, elbow: 8 },
    }), k, 0.45);
    const face = {
      ...F2.sconsolato,
      browL: [1.2, -0.8],
      browR: [1.2, -0.8],
      lid: lerp(0.45, 0.78, giu) - 0.12 * occhi,
      gaze: [0.05, lerp(-0.4, 0.55, occhi)],
      mouth: { curve: -0.3, open: 0.04 + 0.3 * fiato, w: lerp(0.8, 0.62, fiato), skew: 0.1 },
      bags: 0.85,
    };
    return { pose, face };
  };
  const r = recita(u);
  closeup(R, u, {
    bg: L.portaLun,
    shot: CU,
    X: 0,
    yaw: 4,
    cam: (k) => ({ dx: 0, dy: lerp(0, 4, EASE.io(clamp(k / d))), z: lerp(1.0, 1.1, EASE.io(clamp(k / d))) }),
    pose: () => r.pose,
    face: () => r.face,
    blinks: [2.55],
    light: lightCasa,
  });
  vieta([250, 300, 830, 1160], 'volto');
  R.ctx.fillStyle = 'rgba(18,20,38,0.14)';
  R.ctx.fillRect(0, 0, W, H);
  etichetta(R.ctx, 'LUNEDÌ', '19:52', u, d, { scuro: true });
  grade(R.ctx, 0.06, 0.5);
}

// ─────────────────────────────── letto: lunedì 06:31, lo sbadiglio ───────────────────────────────

const CU_LETTO = { x0: 0, S0: 12.4, gy: 2860, cy: H * 0.42 };
function lun_letto(R, u, d) {
  const apre = EASE.io(ramp(u, 0.08, 0.42)) * (1 - EASE.io(ramp(u, 0.86, 1.12)));
  const stira = Math.sin(clamp((u - 0.1) / 0.9) * Math.PI);
  const crolla = EASE.io(ramp(u, 1.0, 1.4));
  const pose = breathe(P(BASE, {
    rootY: -2,
    root: [-2 + 4 * crolla, 0, 0],
    chest: [4 - 7 * stira + 6 * crolla, 0, 0],
    neck: [2 - 6 * stira + 4 * crolla, 0, 0],
    head: [4 - 20 * stira + 12 * crolla, 3 * crolla, 4 * stira - 8 * crolla],
    armR: { flex: 2, abd: 10 + 8 * stira, elbow: 12 },
    armL: { flex: 2, abd: 10 + 8 * stira, elbow: 12 },
  }), u, 0.5);
  const face = {
    ...F2.neutra,
    browL: [lerp(0.6, 2.2, apre), lerp(-0.6, 1.6, apre)],
    browR: [lerp(0.6, 2.2, apre), lerp(-0.6, 1.6, apre)],
    lid: lerp(0.62, 1.0, apre) - 0.04 * crolla,
    gaze: [0, -0.3],
    mouth: { curve: lerp(-0.2, -0.45, apre), open: 1.0 * apre, w: lerp(0.8, 0.5, apre), skew: 0.05 },
    bags: 0.9,
  };
  conVestiti(PAL_PIGIAMA, () => closeup(R, u, {
    bg: L.letto,
    shot: CU_LETTO,
    X: 0,
    yaw: -8,
    cam: (k) => ({ dx: 0, dy: 0, z: lerp(1.02, 1.08, EASE.io(clamp(k / d))) }),
    pose: () => pose,
    face: () => face,
    blinks: [],
    light: (r) => {
      r.lightDir = [0.7, -0.6];
      r.rimColor = '#9FB6F0';
      r.rimAlpha = 0.55;
      r.rimWidth = undefined;
    },
    after: (m) => piumone(R.ctx, m),
  }));
  vieta([250, 330, 830, 1150], 'volto');
  R.ctx.fillStyle = 'rgba(20,26,60,0.18)';
  R.ctx.fillRect(0, 0, W, H);
  DBG.cur.capY = 1420;
  grade(R.ctx, -0.04, 0.5);
}
/** Il piumone tirato fino al petto, davanti a Luca (pieghe morbide). */
function piumone(ctx, m) {
  const y0 = m.y(112);
  ctx.save();
  ctx.fillStyle = vgrad(ctx, y0 - 40, H, [[0, '#C9CEDC'], [1, '#9AA2B8']]);
  ctx.beginPath();
  ctx.moveTo(-40, y0 + 60);
  ctx.bezierCurveTo(200, y0 - 30, 420, y0 + 40, 600, y0 - 10);
  ctx.bezierCurveTo(780, y0 - 50, 960, y0 + 30, W + 40, y0 - 10);
  ctx.lineTo(W + 40, H + 40);
  ctx.lineTo(-40, H + 40);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(80,90,120,0.25)';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  for (const [x0, x1, yy] of [[120, 420, 140], [520, 900, 210], [260, 640, 330]]) {
    ctx.beginPath();
    ctx.moveTo(x0, y0 + yy);
    ctx.quadraticCurveTo((x0 + x1) / 2, y0 + yy - 40, x1, y0 + yy + 10);
    ctx.stroke();
  }
  ctx.restore();
}

// ─────────────────────────────── frigo: domenica ripone, lunedì riprende ───────────────────────────────

const CAM_FRIGO = { x: -8, y: 100, S: 25 };
const TEMPEH = [6, 1.3, 4];
const POSTO = [-12, 94 + 0.4 + TEMPEH[1], -TEMPEH[2] - 1.6];
const STORTO = 18;
/** Faccia davanti della confezione di tempeh (nessun marchio): pellicola sottovuoto, fascia di carta con la scritta. */
function facciaTempeh(c, w, h) {
  c.fillStyle = '#D9BF8C';
  c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(150,110,60,0.5)';
  for (let i = 0; i < 26; i++) {
    c.beginPath();
    c.ellipse(((i * 37) % 120) / 10, ((i * 13) % 26) / 10, 0.28, 0.2, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = '#F3ECDD';
  c.fillRect(w * 0.2, 0, w * 0.6, h);
  c.fillStyle = '#3B5E3A';
  c.font = '800 1.25px Nunito, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('TEMPEH', w / 2, h * 0.5);
  c.fillStyle = 'rgba(255,255,255,0.3)';
  c.fillRect(0, 0, w, h * 0.18);
}
const disegnaTempeh = (R, P, M) => box3(R, P, M, TEMPEH, { pz: facciaTempeh, nz: '#CDB27E', px: '#CDB27E', nx: '#CDB27E', py: '#E2CA98', ny: '#B89C68' });

/** Bordo del ripiano davanti alla confezione (la confezione è dentro, dietro al vetro): solo sulla sua larghezza. */
function bordoSopra(ctx, m, x0, x1) {
  const Y = 94;
  ctx.save();
  ctx.beginPath();
  ctx.rect(m.x(x0), 0, (x1 - x0) * m.S, H);
  ctx.clip();
  ctx.fillStyle = 'rgba(190,212,224,0.85)';
  ctx.fillRect(m.x(x0), m.y(Y + 0.6), (x1 - x0) * m.S, 1.2 * m.S);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(m.x(x0), m.y(Y + 0.6), (x1 - x0) * m.S, 0.25 * m.S);
  ctx.restore();
}

/**
 * La mano e la confezione. `Mbox(u)` = dove sta la confezione; `presa(u)` = 0 aperta / 1 chiusa sul fianco;
 * `via(u)` = 0..1 la mano aperta si allontana (sistema della confezione: verso destra, in basso, verso la camera).
 */
function frigo(R, u, d, { Mbox, chiusa, arriva, via, lenta = false }) {
  const { ctx } = R;
  const k = EASE.io(clamp(u / d));
  const cam = { ...CAM_FRIGO, x: CAM_FRIGO.x + lerp(0, 1, k), y: CAM_FRIGO.y - lerp(0, 2, k) };
  const m = drawInterior(ctx, cam, { salsiccia: true, funghi: true });
  const Pj = projector(W / 2 - cam.x * cam.S, H / 2 + cam.y * cam.S, cam.S);
  const Mb = Mbox(u);
  const ob = oggetto({ forma: 'box', half: TEMPEH, round: 0.25 }, Mb);
  // parametri cercati con le misure (pollice a 0,14 cm dalla faccia davanti, quattro dita a contatto dietro)
  const grip = presaLato('R', TEMPEH, { alto: -1, dietro: -1.5, incl: 60 });
  // il pollice sulla faccia davanti, vicino all'estremità destra (le dita girano dietro la confezione)
  const pollice = V(TEMPEH[0] - 2.0, 0.1, TEMPEH[2] + 0.02).applyMatrix4(Mbox(u));
  const a = arriva(u);
  const w = via(u);
  const off = M4([(1 - a) * 9 + w * 9, -(1 - a) * 16 - w * 14, (1 - a) * 8 + w * 8], [0, 0, 0]);
  const Mroot = Mb.clone().multiply(off).multiply(grip);
  const ch = chiusa(u);
  // in arrivo (lunedì) la mano è già a «C», pronta a prendere; libera e rilassata (dita appena piegate) quando lascia
  const chE = ch > 0 ? ch : lenta ? 0.62 : 0;
  const r = manoCU(R, Pj, 'R', Mroot, chE > 0 ? POSE.aperta : mixPose(POSE.aperta, POSE.riposo, 0.6), {
    objs: [{ ob, draw: (P) => disegnaTempeh(R, P, Mb) }],
    presa: chE > 0 ? { f: SPEC_LATO().f.map((s) => ({ da: s.da, a: s.da.map((v, j) => lerp(v, s.a[j], chE)) })), t: SPEC_LATO().t } : undefined,
    ik: ch > 0.5 ? { dito: 4, target: pollice } : undefined,
    contro: ch > 0.5 ? [] : [ob],
    manica: { len: 80 },
  });
  misure('manoR', r);
  // la confezione appoggiata sta dietro al bordo del ripiano
  const z = Mb.elements[14];
  if (z < 0) bordoSopra(ctx, m, Mb.elements[12] - TEMPEH[0] - 0.2, Mb.elements[12] + TEMPEH[0] + 0.2);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  glow(ctx, W / 2, 0, 900, 'rgba(230,245,255,0.4)', 0.5);
  ctx.restore();
  DBG.cur.capY = 1450;
  grade(ctx, 0.03, 0.34);
}

function dom_frigo(R, u, d) {
  // la mano arriva con la confezione già in mano, la posa nel posto libero, si apre e se ne va
  const T_POSA = 0.95;
  const Mbox = traccia([
    [0, [POSTO[0] + 15, POSTO[1] - 24, 9], [-14, -16, 10]],
    [0.7, [POSTO[0] + 1, POSTO[1] + 1.6, 3], [-8, -6, 2], 'o'],
    [T_POSA, POSTO, [0, STORTO, 0], 'io'],
    [9, POSTO, [0, STORTO, 0]],
  ]);
  frigo(R, u, d, {
    Mbox,
    chiusa: (k) => 1 - EASE.io(clamp((k - T_POSA - 0.02) / 0.16)) * 0.999,
    arriva: () => 1,
    via: (k) => EASE.io(clamp((k - T_POSA - 0.16) / 0.55)),
  });
  note({ posa: T_POSA, visibile: true });
}

function lun_frigo(R, u, d) {
  // più lento: la mano arriva aperta, si chiude sul fianco, la confezione esce verso la camera e scende
  const tA = 0.8;
  const tL = 1.0;
  const Mbox = traccia([
    [0, POSTO, [0, STORTO, 0]],
    [tL, POSTO, [0, STORTO, 0]],
    [tL + 0.42, [POSTO[0] + 1, POSTO[1] + 1.6, 3], [-8, -6, 2], 'io'],
    [d, [POSTO[0] + 13, POSTO[1] - 22, 8], [-14, -16, 10], 'i'],
  ]);
  frigo(R, u, d, {
    Mbox,
    chiusa: (k) => (k < tA - 0.03 ? 0 : EASE.io(clamp((k - tA + 0.03) / 0.15)) * 0.999 + 0.001),
    arriva: (k) => EASE.o3(clamp(k / tA)),
    via: () => 0,
    lenta: true,
  });
  note({ prende: tA, visibile: true });
}

export const SHOTS = { dom_porta, dom_porta2, lun_porta, lun_letto, dom_frigo, lun_frigo };
export { L };
