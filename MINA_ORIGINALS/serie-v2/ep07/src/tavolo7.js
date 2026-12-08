/**
 * EP07 — il tavolo della saletta visto dall'alto (Luca seduto in basso a destra, l'amico a sinistra).
 *   pranzo      apertura: Luca pizzica la linguetta del coperchio e lo toglie (la pasta appare); l'amico tira la
 *               linguetta della pellicola del tramezzino, tre strattoni, non si apre; la riprende e se lo trascina davanti;
 *   settimana   il telefono di Luca accanto al contenitore: il piano della settimana (schermata vera), il dito scorre
 *               sui giorni e tocca il pranzo di giovedì;
 *   oggi_spesa  tocca «Oggi» (la cena di stasera, con la ricetta), poi «Lista della spesa», poi la fa scorrere;
 *   prende      la mano dell'amico arriva da sinistra, due dita sul vetro e si tira il telefono davanti.
 * Interfaccia: solo schermate vere dell'app (assets/ui/ep07), con la barra di stato sopra (l'isola non copre il logo).
 */
import { H, W, clamp, drawLayer, grade, lerp, note, rr, vgrad, rand, makeLayer, glow, DBG } from '../../../episodio-02/src/kit2.js';
import { EASE, ramp, track } from '../../../episodio-02/src/common.js';
import { projector, oggetto, POSE } from '../../src/mani.js';
import { M4, manoCU, mixPose } from '../../src/primipiani.js';
import { misure } from '../../ep05/src/ingresso.js';
import { V, D, PAL, PIANO, piano, ombraPiano } from '../../ep06/src/comune6.js';
import { scena, schermo, barraStato } from '../../ep06/src/telefoni.js';
import { baseDallAlto, pinza } from '../../ep06/src/cucina6.js';
import { PAL_AMICO } from './amico.js';

const L = {};
const PAL_A = { ...PAL, ...PAL_AMICO };

export function build(env) {
  // piano del tavolo della saletta: laminato chiaro, luce di finestra da sinistra
  L.tavolo = makeLayer((c) => {
    c.fillStyle = vgrad(c, -260, H + 260, [[0, '#EFE6D6'], [0.5, '#E8DDCA'], [1, '#DED1BA']]);
    c.fillRect(-260, -260, W + 520, H + 520);
    c.strokeStyle = 'rgba(150,120,80,0.07)';
    c.lineWidth = 2;
    for (let i = 0; i < 70; i++) {
      const y = -260 + rand(i * 3.1) * (H + 520);
      c.beginPath();
      c.moveTo(-260, y);
      c.bezierCurveTo(300, y + 20 * rand(i), 700, y - 20 * rand(i + 1), W + 260, y + 8);
      c.stroke();
    }
    glow(c, -100, 500, 1300, 'rgba(255,255,240,0.35)', 0.9);
  }, 2);
  // la lista della spesa: le due schermate vere unite in una striscia (scorrimento di 840 px = 420 punti)
  const a = env.ui.spesa;
  const b = env.ui.spesaGiu;
  const NAV = 1568;
  const st = document.createElement('canvas');
  st.width = 780;
  st.height = NAV + 840;
  const s = st.getContext('2d');
  s.drawImage(b, 0, 0, 780, NAV, 0, 840, 780, NAV);
  s.drawImage(a, 0, 0, 780, NAV, 0, 0, 780, NAV);
  L.spesa = st;
  L.env = env;
}

// ─────────────────────────────── interfaccia vera ───────────────────────────────

const BARRA = 47;
/** Schermata vera dell'app sotto la barra di stato; la barra in basso resta ferma. `alto` = canvas/immagine (780 px). */
function uiApp(c, alto, scroll = 0, nav = alto) {
  c.fillStyle = '#FCF8F1';
  c.fillRect(0, 0, 390, 844);
  c.drawImage(alto, 0, scroll * 2, 780, (784 - BARRA) * 2, 0, BARRA, 390, 784 - BARRA);
  c.drawImage(nav, 0, 1568, 780, 120, 0, 784, 390, 60);
  barraStato(c, '13:12', 1, '#1E2A22');
}
/** Tocco: alone chiaro sotto il dito (come nell'app) che svanisce. */
function premuto(c, x, y, w, h, k) {
  if (k <= 0) return;
  c.save();
  c.globalAlpha = 0.16 * k;
  c.fillStyle = '#1F5B3A';
  rr(c, x, y, w, h, 14);
  c.fill();
  c.restore();
}

// ─────────────────────────────── oggetti sul tavolo (cm, vista dall'alto) ───────────────────────────────

const CONT = { x: 0, y: 6, w: 17, h: 12, rot: -5 * D };
function contenitore(ctx, Pj, { coperchio = null } = {}) {
  ombraPiano(ctx, Pj, CONT.x + 0.5, CONT.y - 0.7, CONT.w + 0.6, CONT.h + 0.6, 1.6, CONT.rot, 0.35, 0.7);
  piano(ctx, Pj, (c) => {
    c.save();
    c.translate(CONT.x, CONT.y);
    c.rotate(CONT.rot);
    // vetro: bordo spesso, fondo
    c.fillStyle = 'rgba(214,232,236,0.95)';
    rr(c, -CONT.w / 2, -CONT.h / 2, CONT.w, CONT.h, 1.6);
    c.fill();
    c.fillStyle = '#EFE3C2';
    rr(c, -CONT.w / 2 + 0.7, -CONT.h / 2 + 0.7, CONT.w - 1.4, CONT.h - 1.4, 1.1);
    c.fill();
    // pasta con carciofi e limone: penne, spicchi di carciofo, scorza
    for (let i = 0; i < 70; i++) {
      const x = (rand(i * 1.7) - 0.5) * (CONT.w - 2.6);
      const y = (rand(i * 2.9 + 1) - 0.5) * (CONT.h - 2.6);
      c.save();
      c.translate(x, y);
      c.rotate(rand(i * 5.3) * Math.PI);
      c.fillStyle = i % 7 === 0 ? '#8DAA62' : '#E7C26E';
      if (i % 7 === 0) {
        c.beginPath();
        c.ellipse(0, 0, 1.1, 0.6, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#B9CC8C';
        c.beginPath();
        c.ellipse(0.2, 0, 0.6, 0.3, 0, 0, Math.PI * 2);
        c.fill();
      } else {
        rr(c, -0.95, -0.32, 1.9, 0.64, 0.25);
        c.fill();
        c.fillStyle = 'rgba(160,110,40,0.35)';
        c.fillRect(-0.95, -0.06, 1.9, 0.12);
      }
      c.restore();
    }
    c.fillStyle = '#F6D84A';
    for (let i = 0; i < 16; i++) c.fillRect((rand(i * 9.1) - 0.5) * (CONT.w - 3), (rand(i * 4.7) - 0.5) * (CONT.h - 3), 0.5, 0.18);
    c.strokeStyle = 'rgba(255,255,255,0.7)';
    c.lineWidth = 0.25;
    rr(c, -CONT.w / 2 + 0.2, -CONT.h / 2 + 0.2, CONT.w - 0.4, CONT.h - 0.4, 1.5);
    c.stroke();
    c.restore();
  });
  if (coperchio) disegnaCoperchio(ctx, Pj, coperchio);
}
/** Il coperchio (azzurro, guarnizione, quattro clip, linguetta a destra): `M` = {x, y, z, rot}. */
function disegnaCoperchio(ctx, Pj, M) {
  ombraPiano(ctx, Pj, M.x + 0.5 + M.z * 0.35, M.y - 0.7 - M.z * 0.45, CONT.w + 0.4, CONT.h + 0.4, 1.6, M.rot, 0.3 * (1 - Math.min(0.6, M.z / 12)), 0.6 + M.z * 0.12);
  piano(ctx, Pj, (c) => {
    c.save();
    c.translate(M.x, M.y);
    c.rotate(M.rot);
    c.fillStyle = '#7FB4CB';
    rr(c, -CONT.w / 2 - 0.2, -CONT.h / 2 - 0.2, CONT.w + 0.4, CONT.h + 0.4, 1.7);
    c.fill();
    c.fillStyle = '#93C3D7';
    rr(c, -CONT.w / 2 + 1.2, -CONT.h / 2 + 1.2, CONT.w - 2.4, CONT.h - 2.4, 1.2);
    c.fill();
    c.fillStyle = '#6AA1B9';
    for (const [x, y, w, h] of [[-4.5, CONT.h / 2 - 0.1, 3, 0.9], [1.5, CONT.h / 2 - 0.1, 3, 0.9], [-4.5, -CONT.h / 2 - 0.8, 3, 0.9], [1.5, -CONT.h / 2 - 0.8, 3, 0.9]]) {
      rr(c, x, y, w, h, 0.3);
      c.fill();
    }
    // linguetta
    rr(c, CONT.w / 2 - 0.2, -1.4, 1.6, 2.8, 0.6);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.25)';
    rr(c, -CONT.w / 2 + 1.6, CONT.h / 2 - 3.2, CONT.w - 3.2, 1.2, 0.6);
    c.fill();
    c.restore();
  });
}
const TRAM = { x: 0, y: -12.5, rot: 22 * D };
/** Il tramezzino nel triangolo di plastica (dall'alto): `tira` = quanto si allunga la linguetta (cm). */
function tramezzino(ctx, Pj, tira = 0) {
  const T = [[-6.5, -5], [7.5, -5], [-6.5, 7.5]];
  // ombra con la stessa forma del triangolo, spostata verso il basso a destra (luce dall'alto a sinistra)
  const o = Pj.p(V(TRAM.x + 0.3, TRAM.y - 0.6, 0));
  ctx.save();
  ctx.filter = `blur(${0.6 * Pj.S}px)`;
  ctx.fillStyle = 'rgba(28,16,8,0.26)';
  ctx.translate(o[0], o[1]);
  ctx.rotate(-TRAM.rot);
  ctx.beginPath();
  T.forEach(([x, y], i) => (i ? ctx.lineTo(x * Pj.S, -y * Pj.S) : ctx.moveTo(x * Pj.S, -y * Pj.S)));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  piano(ctx, Pj, (c) => {
    c.save();
    c.translate(TRAM.x, TRAM.y);
    c.rotate(TRAM.rot);
    const tri = (k) => {
      c.beginPath();
      c.moveTo(T[0][0] * k, T[0][1] * k);
      c.lineTo(T[1][0] * k, T[1][1] * k);
      c.lineTo(T[2][0] * k, T[2][1] * k);
      c.closePath();
    };
    c.fillStyle = '#F0E2C4';
    tri(1);
    c.fill();
    c.fillStyle = '#E9D3A8';
    tri(0.8);
    c.fill();
    c.fillStyle = 'rgba(210,225,235,0.35)';
    tri(1.04);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.85)';
    c.lineWidth = 0.3;
    tri(1.04);
    c.stroke();
    // etichetta
    c.fillStyle = '#FFFFFF';
    rr(c, -5.5, -1.5, 6.5, 3.2, 0.3);
    c.fill();
    c.fillStyle = '#D9443A';
    c.fillRect(-5.5, 1.0, 6.5, 0.7);
    c.fillStyle = 'rgba(60,60,60,0.55)';
    for (let i = 0; i < 3; i++) c.fillRect(-5.0, 0.2 - i * 0.6, 4.5 - i * 1.2, 0.22);
    // linguetta della pellicola sull'angolo in basso a sinistra: si allunga quando la tirano
    c.fillStyle = 'rgba(235,245,252,0.92)';
    c.beginPath();
    c.moveTo(-6.6, -3.2);
    c.lineTo(-6.6 - 1.4 - tira * 0.75, -5.4 - tira * 0.65);
    c.lineTo(-4.6, -5.1);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(160,180,195,0.8)';
    c.lineWidth = 0.12;
    c.stroke();
    c.restore();
  });
}
/** Punto della linguetta del tramezzino in cm sul tavolo. */
function puntaLinguetta(tira) {
  const lx = -6.6 - 1.1 - tira * 0.75;
  const ly = -5.0 - tira * 0.65;
  return [TRAM.x + lx * Math.cos(TRAM.rot) - ly * Math.sin(TRAM.rot), TRAM.y + lx * Math.sin(TRAM.rot) + ly * Math.cos(TRAM.rot)];
}
function forchetta(ctx, Pj, x, y, rot) {
  ombraPiano(ctx, Pj, x + 0.3, y - 0.4, 2.4, 19, 0.6, rot, 0.25, 0.3);
  piano(ctx, Pj, (c) => {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.fillStyle = '#C9CDD3';
    rr(c, -0.55, -9.5, 1.1, 11, 0.5);
    c.fill();
    rr(c, -1.15, 1.2, 2.3, 3, 0.7);
    c.fill();
    for (let i = 0; i < 4; i++) c.fillRect(-1.1 + i * 0.66, 3.8, 0.38, 4.6);
    c.fillStyle = 'rgba(255,255,255,0.5)';
    c.fillRect(-0.15, -9, 0.3, 10);
    c.restore();
  });
}
function tovagliolo(ctx, Pj, x, y, rot) {
  ombraPiano(ctx, Pj, x + 0.3, y - 0.4, 12, 12, 0.3, rot, 0.18, 0.4);
  piano(ctx, Pj, (c) => {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.fillStyle = '#FFFFFF';
    c.fillRect(-6, -6, 12, 12);
    c.strokeStyle = 'rgba(180,170,150,0.5)';
    c.lineWidth = 0.12;
    c.beginPath();
    c.moveTo(-6, -6);
    c.lineTo(6, 6);
    c.stroke();
    c.restore();
  });
}

// ─────────────────────────────── pranzo: il coperchio e la pellicola ───────────────────────────────

const PJ_PRANZO = (u, d) => projector(W / 2 - 50, 860, lerp(25, 26.5, EASE.io(clamp(u / d))));

function pranzo(R, u, d) {
  const { ctx } = R;
  drawLayer(ctx, L.tavolo, { x0: 0, S0: 1, gy: H / 2, cy: H / 2 }, { dx: 0, dy: 0, z: 1 }, 1);
  const Pj = PJ_PRANZO(u, d);
  forchetta(ctx, Pj, 1, 16, 88 * D);
  // ── il coperchio: pizzico sulla linguetta (0,32), su e via in basso a destra, posato di lato (1,45), la mano se ne va
  const T_P = 0.32;
  const T_G = 1.45;
  const alza = EASE.io(clamp((u - T_P - 0.04) / (T_G - T_P - 0.04)));
  const sospeso = Math.sin(alza * Math.PI);
  const cop = { x: CONT.x + 15 * alza, y: CONT.y - 7 * alza, z: 0.6 + 7 * sospeso, rot: CONT.rot + 24 * D * alza };
  contenitore(ctx, Pj, { coperchio: cop });
  const tab = (M) => {
    const lx = CONT.w / 2 + 0.6;
    return [M.x + lx * Math.cos(M.rot), M.y + lx * Math.sin(M.rot)];
  };
  const tc = tab(cop);
  const arrivaL = EASE.o3(clamp(u / T_P));
  const viaL = EASE.io(clamp((u - T_G - 0.12) / 0.5));
  const tgtL = V(tc[0] + (1 - arrivaL) * 10 + viaL * 12, tc[1] - (1 - arrivaL) * 12 - viaL * 18, cop.z + 1.4 + (1 - arrivaL) * 5 + viaL * 6);
  const lasciaL = EASE.io(clamp((u - T_G) / 0.12));
  const poseL = u < T_P - 0.08 ? mixPose(POSE.aperta, POSE.pinza, 0.4) : lasciaL > 0 ? mixPose(pinza(), POSE.riposo, lasciaL) : pinza();
  const rL = manoCU(R, Pj, 'R', baseDallAlto([-0.55, 0.83], 25, -15), poseL, {
    mira: { dito: 0, target: tgtL },
    contro: [PIANO],
    manica: { len: 80, sopra: true },
    pal: PAL,
    id: 'luca',
  });
  misure('manoR', rL);
  // ── la pellicola del tramezzino: tre strattoni, non si apre; poi la mano si arrende e resta sopra
  const strappi = [0.55, 1.15, 1.75];
  let tira = 0;
  for (const s of strappi) tira = Math.max(tira, Math.sin(clamp((u - s) / 0.32) * Math.PI) * 1.3);
  // dopo la resa riprende la linguetta e si trascina davanti il tramezzino chiuso (se lo terrà così)
  const torna = EASE.io(clamp((u - 2.7) / 0.3));
  const trascina = EASE.io(clamp((u - 3.0) / 0.6));
  const T0 = { x: TRAM.x, y: TRAM.y };
  TRAM.x -= 0.45 * 2.5 * trascina;
  TRAM.y -= 0.89 * 2.5 * trascina;
  const resa = EASE.io(clamp((u - 2.25) / 0.35)) * (1 - torna);
  tramezzino(ctx, Pj, tira * (1 - resa));
  const pl = puntaLinguetta(tira * (1 - resa));
  const arrivaA = EASE.o3(clamp(u / 0.42));
  const tgtA = V(pl[0] - (1 - arrivaA) * 14 - resa * 2.5, pl[1] - (1 - arrivaA) * 4 + resa * 5.5, 1.6 + (1 - arrivaA) * 5 + resa * 0.6);
  const poseA = arrivaA < 0.97 ? mixPose(POSE.aperta, POSE.pinza, 0.45) : resa > 0 ? mixPose(pinza(), POSE.riposo, resa) : pinza();
  const rA = manoCU(R, Pj, 'R', baseDallAlto([0.92, 0.38], 25, -15), poseA, {
    mira: { dito: 0, target: tgtA },
    contro: [PIANO],
    manica: { len: 80, sopra: true, pal: PAL_A },
    pal: PAL_A,
    id: 'amico',
  });
  misure('manoA', rA);
  Object.assign(TRAM, T0);
  note({ presaLuca: T_P, posaCoperchio: T_G, strappi, trascina: 3.0, visibile: true });
  DBG.cur.capY = 1420;
  grade(ctx, 0.1, 0.3);
}

// ─────────────────────────────── settimana · oggi · spesa (telefono di Luca) ───────────────────────────────

const ROT_L = () => M4([0, 0, 0], [-40, -14, 206], 'YXZ');
const oggettiTel = (ctx, Pj) => {
  // il contenitore aperto e la forchetta di Luca entrano dal bordo in alto a sinistra
  ctx.save();
  piano(ctx, Pj, () => {});
  ctx.restore();
  const save = { ...CONT };
  Object.assign(CONT, { x: -11, y: 12.5, rot: -5 * D });
  contenitore(ctx, Pj);
  Object.assign(CONT, save);
  forchetta(ctx, Pj, 7.5, 11, 74 * D);
};

const SET = {
  X: track([[0, 560], [0.45, 352], [0.62, 350], [1.4, 348], [1.9, 346], [2.35, 344], [2.6, 344], [2.75, 344], [3.2, 380], [4.2, 470], [5, 520]]),
  Y: track([[0, 1180], [0.45, 270], [0.62, 262], [1.4, 300], [1.9, 380], [2.35, 410], [2.6, 412], [2.75, 412], [3.2, 470], [4.2, 900], [5, 1100]]),
  Z: track([[0, 7], [0.45, 1.0], [0.62, 0.8], [1.4, 0.8], [1.9, 0.7], [2.35, 0.6], [2.48, 0], [2.62, 0], [2.85, 1.4], [3.4, 3], [4.2, 7], [5, 8]]),
};
function settimana(R, u, d) {
  const env = L.env;
  const press = clamp((u - 2.46) / 0.06) * (1 - clamp((u - 2.75) / 0.25));
  scena(R, u, d, {
    fondo: L.tavolo,
    S: (k) => lerp(58, 63, EASE.io(clamp(k / d))),
    cx: W / 2 - 10,
    cy: 840,
    oggetti: oggettiTel,
    Mph: () => M4([0, 0, 0.42], [0, 0, -5]),
    scr: (c) => {
      uiApp(c, env.ui.settimana);
      premuto(c, 46, 370, 330, 80, press);
    },
    dito: SET,
    rot: ROT_L,
    pal: PAL,
  });
  note({ tocca: 2.48, visibile: true });
  DBG.cur.capY = 1420;
  grade(R.ctx, 0.1, 0.3);
}

// tocca «Oggi» (0,3), poi la scorciatoia «Lista della spesa» (1,42), poi scorre la lista (2,2 → 3,1)
const OS = {
  X: track([[0, 300], [0.22, 60], [0.3, 40], [0.4, 40], [0.6, 120], [1.3, 280], [1.42, 288], [1.52, 288], [1.75, 300], [2.15, 230], [2.25, 228], [3.05, 226], [3.25, 260], [4, 420]]),
  Y: track([[0, 900], [0.22, 820], [0.3, 816], [0.4, 816], [0.6, 760], [1.3, 742], [1.42, 740], [1.52, 740], [1.75, 700], [2.15, 640], [2.25, 640], [3.05, 300], [3.25, 280], [4, 900]]),
  Z: track([[0, 4], [0.22, 0.8], [0.3, 0], [0.4, 0], [0.55, 1.4], [1.3, 0.9], [1.42, 0], [1.52, 0], [1.7, 1.4], [2.1, 0.6], [2.25, 0], [3.05, 0], [3.25, 1.5], [4, 7]]),
};
function oggi_spesa(R, u, d) {
  const env = L.env;
  const scroll = u < 2.25 ? 0 : 420 * EASE.io(clamp((u - 2.25) / 0.8));
  scena(R, u, d, {
    fondo: L.tavolo,
    S: (k) => lerp(70, 74, EASE.io(clamp(k / d))),
    cx: W / 2 + 40,
    cy: 795,
    oggetti: oggettiTel,
    Mph: () => M4([0, 0, 0.42], [0, 0, -5]),
    scr: (c) => {
      if (u < 0.33) {
        uiApp(c, env.ui.settimana);
        premuto(c, 8, 790, 62, 50, clamp((u - 0.28) / 0.05));
      } else if (u < 1.45) {
        uiApp(c, env.ui.oggi);
        premuto(c, 200, 700, 180, 80, clamp((u - 1.4) / 0.05));
      } else uiApp(c, L.spesa, scroll, env.ui.spesa);
    },
    dito: OS,
    rot: ROT_L,
    pal: PAL,
  });
  note({ tocchi: [0.3, 1.42], scorre: [2.25, 3.05], visibile: true });
  DBG.cur.capY = 1420;
  grade(R.ctx, 0.1, 0.3);
}

// ─────────────────────────────── prende: l'amico si tira il telefono davanti ───────────────────────────────

const T_TOCCA = 0.55;
const T_TIRA = 1.45;
function prende(R, u, d) {
  const env = L.env;
  const tira = EASE.io(clamp((u - T_TOCCA - 0.08) / (T_TIRA - T_TOCCA)));
  const Mph = (k) => {
    const t = EASE.io(clamp((k - T_TOCCA - 0.08) / (T_TIRA - T_TOCCA)));
    return M4([5 - 9 * t, 1 - 4 * t, 0.42], [0, 0, -5 + 38 * t]);
  };
  scena(R, u, d, {
    fondo: L.tavolo,
    S: (k) => lerp(46, 49, EASE.io(clamp(k / d))),
    cx: W / 2 + 10,
    cy: 860,
    oggetti: (ctx, Pj) => {
      const save = { ...TRAM };
      Object.assign(TRAM, { x: -17, y: 12, rot: 70 * D });
      tramezzino(ctx, Pj, 0);
      Object.assign(TRAM, save);
      oggettiTel(ctx, Pj);
    },
    Mph,
    scr: (c) => uiApp(c, L.spesa, 420, env.ui.spesa),
    dito: {
      X: track([[0, -60], [T_TOCCA, 200], [9, 200]]),
      Y: track([[0, 520], [T_TOCCA, 560], [9, 560]]),
      Z: track([[0, 6], [T_TOCCA - 0.1, 0.8], [T_TOCCA, 0], [T_TIRA + 0.5, 0], [T_TIRA + 0.85, 1.4], [d, 1.6]]),
    },
    rot: (k) => {
      const t = EASE.io(clamp((k - T_TOCCA - 0.08) / (T_TIRA - T_TOCCA)));
      const a = (18 + 38 * t) * D;
      return baseDallAlto([Math.cos(a), Math.sin(a)], 18, 25);
    },
    posa: { f: [[2, 12, 14, 6], [0, 14, 16, 7], [-1, 20, 24, 10], [-3, 24, 28, 12]], t: [30, 30, -60, 10, 10] },
    pal: PAL_A,
  });
  note({ tocca: T_TOCCA, tira: [T_TOCCA + 0.08, T_TIRA], visibile: true });
  DBG.cur.capY = 1430;
  grade(R.ctx, 0.1, 0.3);
}

export const SHOTS = { pranzo, settimana, oggi_spesa, prende };
