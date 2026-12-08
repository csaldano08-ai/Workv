/**
 * EP06 — il telefono visto dall'alto, quattro volte:
 *   domenica 21:30  la sveglia puntata alle 06:30 (scrivania, lampada, un libro e la matita);
 *   domenica        il piano della settimana in Mina (schermata vera), lunedì 14 in vista;
 *   lunedì 06:30    stessa inquadratura della domenica, al buio: suona, vibra, la mano cade su «Posticipa» e resta lì;
 *   lunedì 22:40    a tavola, dopo cena: la sveglia di martedì, un'esitazione su 06:30, poi 07:00.
 * La sveglia è un'interfaccia neutra di sistema (non è Mina): Mina compare solo con le sue schermate vere.
 * Il dito è guidato sul punto esatto dell'interfaccia (cinematica inversa); la mano non entra mai nel vetro.
 */
import { H, W, clamp, drawLayer, grade, lerp, note, rr, vgrad, rand, makeLayer, glow } from '../../../episodio-02/src/kit2.js';
import { EASE, ramp, track } from '../../../episodio-02/src/common.js';
import { projector, oggetto, POSE } from '../../src/mani.js';
import { M4, manoCU } from '../../src/primipiani.js';
import { telefono } from '../../src/oggetti3d.js';
import { vieta } from '../../src/base.js';
import { DBG } from '../../../episodio-02/src/kit2.js';
import { PAL_CASA } from '../../ep05/src/cena.js';
import { misure } from '../../ep05/src/ingresso.js';
import { V, D, PAL, PAL_PIGIAMA, etichetta, piano, ombraPiano, PIANO } from './comune6.js';

const L = {};
export const TEL = { forma: 'box', half: [3.6, 7.4, 0.42], round: 0.42 };
/** Punto dello schermo (punti dell'app 390×844) → coordinate locali del telefono (z sopra il vetro). */
export const schermo = (x, y, h = 0.02) => {
  const w = 6.64;
  const hh = w * (844 / 390);
  return V(-w / 2 + (x / 390) * w, hh / 2 - (y / 844) * hh, 0.42 + h);
};

// ─────────────────────────────── piani d'appoggio ───────────────────────────────

export function legno(c, cols, venature = 0.18, larg = 190) {
  c.fillStyle = vgrad(c, -260, H + 260, cols);
  c.fillRect(-260, -260, W + 520, H + 520);
  for (let i = 0; i < 9; i++) {
    const x = -260 + i * larg;
    c.fillStyle = i % 2 ? 'rgba(40,24,14,0.10)' : 'rgba(255,220,180,0.05)';
    c.fillRect(x, -260, larg, H + 520);
    c.fillStyle = 'rgba(30,18,10,0.32)';
    c.fillRect(x + larg - 2, -260, 4, H + 520);
    c.strokeStyle = `rgba(40,24,14,${venature})`;
    c.lineWidth = 3;
    for (let j = 0; j < 6; j++) {
      const xx = x + 20 + rand(i * 17 + j) * (larg - 30);
      c.beginPath();
      c.moveTo(xx, -260);
      c.bezierCurveTo(xx + 30, 500, xx - 30, 1200, xx + 10, H + 260);
      c.stroke();
    }
  }
}

export function build(env) {
  // scrivania della domenica sera: noce chiaro, la lampada da tavolo accesa in alto a sinistra
  L.scrivania = makeLayer((c) => {
    legno(c, [[0, '#9A7152'], [0.5, '#8A6347'], [1, '#76533A']]);
    glow(c, 120, 260, 1300, 'rgba(255,205,140,0.30)', 0.9);
  }, 2);
  // comodino del lunedì all'alba: lo stesso legno al buio, luce fredda dalla finestra
  L.comodino = makeLayer((c) => {
    legno(c, [[0, '#4A3A33'], [0.5, '#3E302A'], [1, '#2F2420']], 0.12);
    c.fillStyle = 'rgba(30,40,80,0.35)';
    c.fillRect(-260, -260, W + 520, H + 520);
    glow(c, W + 80, 200, 1100, 'rgba(120,150,220,0.16)', 0.9);
  }, 2);
  // tavolo della cucina, sera: rovere caldo
  L.tavolo = makeLayer((c) => {
    legno(c, [[0, '#8A6347'], [0.5, '#7D583E'], [1, '#6A4A34']]);
    glow(c, 300, 400, 1100, 'rgba(255,200,140,0.20)', 0.9);
  }, 2);
  // il piano della settimana: le due schermate vere unite in una sola striscia (stessa app, scorrimento di 760 px)
  const a = env.ui.settimana;
  const b = env.ui.settimanaGiu;
  const NAV = 1568;
  const st = document.createElement('canvas');
  st.width = 780;
  st.height = NAV + 760;
  const s = st.getContext('2d');
  s.drawImage(b, 0, 0, 780, NAV, 0, 760, 780, NAV);
  s.drawImage(a, 0, 0, 780, NAV, 0, 0, 780, NAV);
  L.striscia = st;
  L.nav = a;
}

// ─────────────────────────────── interfaccia della sveglia (neutra) ───────────────────────────────

const FONT = (w, px) => `${w} ${px}px Nunito, sans-serif`;
const due = (n) => String(n).padStart(2, '0');

export function barraStato(c, ora, a = 1, col = '#FFFFFF') {
  c.save();
  c.globalAlpha = a;
  c.fillStyle = col;
  c.font = FONT(700, 16);
  c.textAlign = 'left';
  c.fillText(ora, 30, 34);
  for (let i = 0; i < 4; i++) {
    rr(c, 300 + i * 6, 30 - 4 - i * 2.4, 4, 4 + i * 2.4, 1);
    c.fill();
  }
  c.strokeStyle = col;
  c.lineWidth = 1.4;
  rr(c, 330, 21, 26, 13, 3.5);
  c.stroke();
  rr(c, 332.5, 23.5, 17, 8, 2);
  c.fill();
  c.restore();
}

/** Ruota dei numeri: valore continuo `v` (passi), `n` valori, `mult` (1 ore, 5 minuti); centro x, y. */
function ruota(c, x, y, v, n, mult) {
  const k0 = Math.floor(v);
  c.save();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (let k = k0 - 3; k <= k0 + 3; k++) {
    const dy = (k - v) * 66;
    const ad = Math.abs(dy);
    if (ad > 190) continue;
    const val = (((k % n) + n) % n) * mult;
    const sc = 1 - 0.38 * Math.min(1, ad / 66);
    c.globalAlpha = Math.max(0, 1 - ad / 190) * (ad < 33 ? 1 : 0.55);
    c.fillStyle = '#FFFFFF';
    c.font = FONT(700, Math.round(78 * sc));
    c.fillText(due(val), x, y + dy * (1 - 0.1 * Math.min(1, ad / 66)));
  }
  c.restore();
}

/**
 * Sveglia da impostare. st = { ora (barra di stato), sotto, ore (continuo), min (continuo, minuti), attiva 0..1,
 *   giorno (0 = lunedì), tra (testo «suona tra…») }.
 */
function uiSveglia(c, st) {
  c.fillStyle = vgrad(c, 0, 844, [[0, '#17181E'], [1, '#0C0D11']]);
  c.fillRect(0, 0, 390, 844);
  barraStato(c, st.ora);
  c.fillStyle = '#FFFFFF';
  c.textAlign = 'left';
  c.font = FONT(800, 32);
  c.fillText('Sveglia', 26, 110);
  c.font = FONT(600, 16);
  c.fillStyle = 'rgba(255,255,255,0.55)';
  c.fillText(st.sotto, 26, 138);
  // fascia della selezione e ruote
  c.fillStyle = 'rgba(255,255,255,0.08)';
  rr(c, 36, 330 - 40, 318, 80, 18);
  c.fill();
  ruota(c, 132, 330, st.ore, 24, 1);
  ruota(c, 262, 330, st.min / 5, 12, 5);
  c.fillStyle = '#FFFFFF';
  c.font = FONT(700, 64);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(':', 197, 326);
  // giorni
  const G = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
  c.font = FONT(800, 17);
  G.forEach((g, i) => {
    const x = 50 + i * 48.5;
    if (i === st.giorno) {
      c.fillStyle = '#FF9F43';
      c.beginPath();
      c.arc(x, 500, 19, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#1A1206';
    } else c.fillStyle = 'rgba(255,255,255,0.45)';
    c.fillText(g, x, 501);
  });
  // interruttore «Attiva»
  c.textAlign = 'left';
  c.fillStyle = 'rgba(255,255,255,0.06)';
  rr(c, 24, 548, 342, 64, 16);
  c.fill();
  c.fillStyle = '#FFFFFF';
  c.font = FONT(700, 21);
  c.fillText('Attiva', 44, 581);
  const a = st.attiva;
  const tr = [lerp(0x3A, 0x34, a), lerp(0x3B, 0xC7, a), lerp(0x42, 0x59, a)].map(Math.round);
  c.fillStyle = `rgb(${tr.join(',')})`;
  rr(c, 294, 564, 56, 32, 16);
  c.fill();
  c.fillStyle = '#FFFFFF';
  c.beginPath();
  c.arc(lerp(310, 334, a), 580, 13, 0, Math.PI * 2);
  c.fill();
  if (st.tra && a > 0.5) {
    c.globalAlpha = clamp((a - 0.5) * 2);
    c.fillStyle = 'rgba(255,255,255,0.6)';
    c.font = FONT(600, 17);
    c.fillText(st.tra, 44, 650);
    c.globalAlpha = 1;
  }
}

/** Sveglia che suona. st = { puls (0..1), premuto (0..1), dopo (0..1: «posticipata»), buio (0..1) }. */
function uiSuona(c, st) {
  c.fillStyle = vgrad(c, 0, 844, [[0, '#1B2340'], [1, '#0B0E1A']]);
  c.fillRect(0, 0, 390, 844);
  const p = st.puls * (1 - st.dopo);
  if (p > 0) {
    const g = c.createRadialGradient(195, 300, 20, 195, 300, 260);
    g.addColorStop(0, `rgba(255,159,67,${0.22 * p})`);
    g.addColorStop(1, 'rgba(255,159,67,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 390, 844);
  }
  barraStato(c, '06:30', 0.9);
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.fillStyle = 'rgba(255,255,255,0.72)';
  c.font = FONT(600, 19);
  c.fillText('lunedì 14 dicembre', 195, 205);
  c.fillStyle = '#FFFFFF';
  c.font = FONT(800, 104);
  c.save();
  const sc = 1 + 0.025 * p;
  c.translate(195, 300);
  c.scale(sc, sc);
  c.fillText('06:30', 0, 0);
  c.restore();
  c.font = FONT(700, 21);
  c.fillStyle = 'rgba(255,255,255,0.8)';
  c.fillText(st.dopo > 0.5 ? 'Posticipata · suona alle 06:39' : 'Sveglia', 195, 352);
  // pulsanti
  c.globalAlpha = 1 - st.dopo;
  c.fillStyle = '#FF9F43';
  rr(c, 62, 560, 266, 70, 35);
  c.fill();
  if (st.premuto > 0) {
    c.fillStyle = `rgba(0,0,0,${0.22 * st.premuto})`;
    rr(c, 62, 560, 266, 70, 35);
    c.fill();
  }
  c.fillStyle = '#1A1206';
  c.font = FONT(800, 27);
  c.fillText('Posticipa', 195, 605);
  c.fillStyle = 'rgba(255,255,255,0.7)';
  c.font = FONT(700, 21);
  c.fillText('Interrompi', 195, 700);
  c.globalAlpha = 1;
  if (st.buio > 0) {
    c.fillStyle = `rgba(0,0,0,${0.82 * st.buio})`;
    c.fillRect(0, 0, 390, 844);
  }
}

/**
 * Piano della settimana (schermata vera): `scroll` in punti dell'app; sopra la barra di stato del telefono (così
 * l'isola non copre il logo), la barra in basso resta ferma.
 */
const BARRA = 47;
function uiSettimana(c, scroll) {
  c.fillStyle = '#FCF8F1';
  c.fillRect(0, 0, 390, 844);
  c.drawImage(L.striscia, 0, scroll * 2, 780, (784 - BARRA) * 2, 0, BARRA, 390, 784 - BARRA);
  c.drawImage(L.nav, 0, 1568, 780, 120, 0, 784, 390, 60);
  barraStato(c, '21:34', 1, '#1E2A22');
}

// ─────────────────────────────── oggetti sul piano (vista dall'alto, cm) ───────────────────────────────

function libro(ctx, Pj) {
  ombraPiano(ctx, Pj, -12.5, 9, 15.5, 22.5, 0.6, -8 * D, 0.45);
  piano(ctx, Pj, (c) => {
    c.save();
    c.translate(-12.5, 9);
    c.rotate(-8 * D);
    c.fillStyle = '#E9E1D0';
    rr(c, -7.2, -10.9, 14.6, 21.8, 0.35);
    c.fill();
    c.fillStyle = '#2E4A6B';
    rr(c, -7.5, -11, 14.6, 22, 0.4);
    c.fill();
    c.fillStyle = '#243B57';
    c.fillRect(-7.5, -11, 1.4, 22);
    c.fillStyle = 'rgba(255,214,107,0.8)';
    c.fillRect(-3.5, 4.5, 8, 0.5);
    c.fillRect(-3.5, 3.2, 5.5, 0.35);
    c.restore();
    // matita
    c.save();
    c.translate(-4.2, -4);
    c.rotate(62 * D);
    c.fillStyle = '#F2B33D';
    c.fillRect(-8, -0.36, 14, 0.72);
    c.fillStyle = '#E9CFA6';
    c.beginPath();
    c.moveTo(6, -0.36);
    c.lineTo(8, 0);
    c.lineTo(6, 0.36);
    c.fill();
    c.fillStyle = '#E07A8A';
    c.fillRect(-8.9, -0.36, 0.9, 0.72);
    c.restore();
  });
}

function tazza(ctx, Pj, x, y, s = 1) {
  ombraPiano(ctx, Pj, x + 0.5, y - 0.6, 8.6 * s, 8.6 * s, 4.3 * s, 0, 0.4);
  piano(ctx, Pj, (c) => {
    c.fillStyle = '#ECE7DE';
    c.beginPath();
    c.arc(x, y, 4.2 * s, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#5A3A26';
    c.beginPath();
    c.arc(x, y, 3.4 * s, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ECE7DE';
    rr(c, x + 3.8 * s, y - 1.0 * s, 2.6 * s, 2 * s, 0.9 * s);
    c.fill();
  });
}

/** Piatto finito (tempeh e cavolo nero, ne resta un poco) e forchetta appoggiata sul bordo. */
function piattoFinito(ctx, Pj, x, y) {
  ombraPiano(ctx, Pj, x + 0.6, y - 0.8, 25, 25, 12.5, 0, 0.35, 1.0);
  piano(ctx, Pj, (c) => {
    c.fillStyle = '#F4F1EA';
    c.beginPath();
    c.arc(x, y, 12.5, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.06)';
    c.lineWidth = 0.4;
    c.beginPath();
    c.arc(x, y, 9, 0, Math.PI * 2);
    c.stroke();
    // resti: un pezzetto di tempeh e qualche foglia di cavolo nero
    c.fillStyle = '#B8874E';
    c.save();
    c.translate(x - 2.5, y + 1.5);
    c.rotate(0.4);
    rr(c, -2.4, -1.1, 4.8, 2.2, 0.4);
    c.fill();
    c.fillStyle = 'rgba(90,50,20,0.45)';
    for (let i = 0; i < 4; i++) c.fillRect(-2 + i * 1.2, -0.9, 0.35, 1.8);
    c.restore();
    for (const [dx, dy, a] of [[2.5, -2, 0.3], [3.8, 0.5, -0.6], [1, -3.6, 1.2]]) {
      c.save();
      c.translate(x + dx, y + dy);
      c.rotate(a);
      c.fillStyle = '#2E4A33';
      c.beginPath();
      c.ellipse(0, 0, 2.4, 0.8, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    // forchetta appoggiata
    c.save();
    c.translate(x + 4, y - 4);
    c.rotate(-50 * D);
    c.fillStyle = '#C9CED4';
    rr(c, -0.55, -9, 1.1, 11, 0.5);
    c.fill();
    for (const dx of [-0.5, -0.17, 0.17, 0.5]) c.fillRect(dx - 0.08, 2, 0.16, 3.4);
    c.restore();
  });
}

// ─────────────────────────────── scena del telefono ───────────────────────────────

/**
 * cfg = { fondo, S, cx, cy, Mph, scr(c,w,h), dito: { X, Y, Z } (tracce in punti dell'app e cm), rot, pal, scuro,
 *   oggetti(ctx, Pj), dopo(ctx, Pj) }
 */
export function scena(R, u, d, cfg) {
  const { ctx } = R;
  const k = EASE.io(clamp(u / d));
  drawLayer(ctx, cfg.fondo, { x0: 0, S0: 1, gy: H / 2, cy: H / 2 }, { dx: lerp(0, -20, k), dy: 0, z: lerp(1, 1.04, k) }, 1);
  const S = cfg.S(u);
  const Pj = projector(cfg.cx, cfg.cy, S);
  cfg.oggetti?.(ctx, Pj, u);
  const Mph = cfg.Mph(u);
  const ph = oggetto(TEL, Mph);
  const c0 = Pj.p(V(0.5, -0.6, 0).applyMatrix4(Mph));
  ctx.save();
  ctx.filter = `blur(${0.6 * S}px)`;
  ctx.fillStyle = 'rgba(24,14,8,0.45)';
  ctx.translate(c0[0], c0[1]);
  const ang = Math.atan2(Mph.elements[1], Mph.elements[0]);
  ctx.rotate(-ang);
  rr(ctx, -3.7 * S, -7.5 * S, 7.4 * S, 15 * S, 0.9 * S);
  ctx.fill();
  ctx.restore();
  const drawPh = (P) => telefono(R, P, Mph, (c, w, h) => cfg.scr(c, w, h, u));
  const dx = cfg.dito;
  const sz = dx.Z(u);
  let r = null;
  if (sz < 9) {
    const target = schermo(dx.X(u), dx.Y(u), 0.02 + sz).applyMatrix4(Mph);
    r = manoCU(R, Pj, 'R', cfg.rot(u), cfg.posa ?? POSE.indica, {
      mira: { dito: 0, target },
      appoggio: [ph, PIANO],
      objs: [{ ob: ph, z: 0.1, draw: drawPh }],
      contro: [ph, PIANO],
      manica: { len: 80, pal: cfg.pal },
      pal: cfg.pal,
    });
    misure('manoR', r);
  } else drawPh(Pj);
  cfg.dopo?.(ctx, Pj, u);
  // niente sottotitoli sullo schermo del telefono
  const c = [schermo(0, 0), schermo(390, 844)].map((v) => Pj.p(v.applyMatrix4(Mph)));
  vieta([Math.min(c[0][0], c[1][0]), Math.min(c[0][1], c[1][1]), Math.max(c[0][0], c[1][0]), Math.max(c[0][1], c[1][1])], 'schermo');
  return { Pj, Mph, r };
}

const ROT = (dz = 0) => () => M4([0, 0, 0], [-40, -14, 206 + dz], 'YXZ');

// ─────────────────────────────── domenica 21:30 · la sveglia ───────────────────────────────

const SV = { X: track([[0, 520], [0.32, 140], [0.42, 134], [0.78, 132], [0.92, 200], [1.08, 322], [1.16, 322], [1.3, 330], [1.7, 560]]),
  Y: track([[0, 1150], [0.32, 312], [0.42, 300], [0.78, 386], [0.92, 470], [1.08, 578], [1.16, 580], [1.3, 600], [1.7, 1150]]),
  Z: track([[0, 6], [0.32, 0.8], [0.42, 0], [0.78, 0], [0.9, 1.6], [1.05, 0.6], [1.1, 0], [1.18, 0], [1.34, 2.2], [1.7, 7]]) };
/** Ore: la ruota segue il dito che trascina in giù (07 → 06), poi si assesta. */
const ORE_DOM = (u) => {
  const drag = clamp((SV.Y(u) - 300) / 86);
  return u < 0.42 ? 7 : u < 0.78 ? 7 - drag : 6 + 0.06 * Math.exp(-(u - 0.78) * 14) * Math.cos((u - 0.78) * 30);
};
function dom_sveglia(R, u, d) {
  const attiva = EASE.o(clamp((u - 1.12) / 0.14));
  scena(R, u, d, {
    fondo: L.scrivania,
    S: (k) => lerp(56, 59, EASE.io(clamp(k / d))),
    cx: W / 2 + 70,
    cy: 860,
    Mph: () => M4([0, 0, 0.42], [0, 0, -6]),
    scr: (c) => uiSveglia(c, { ora: '21:30', sotto: 'Domani · lunedì 14', ore: ORE_DOM(u), min: 30, attiva, giorno: 0, tra: 'Suona tra 9 ore' }),
    dito: SV,
    rot: ROT(),
    pal: PAL,
    oggetti: (ctx, Pj) => {
      libro(ctx, Pj);
      tazza(ctx, Pj, 9.5, 12.5);
    },
  });
  note({ tocchi: [0.42, 1.12], visibile: true });
  DBG.cur.capY = 1400;
  etichetta(R.ctx, 'DOMENICA', '21:30', u + 9, d + 9);
  grade(R.ctx, 0.16, 0.4);
}

// ─────────────────────────────── lunedì 06:30 · suona (stessa inquadratura, al buio) ───────────────────────────────

const T_SLAP = 1.36;
const SL = { X: track([[0, 600], [1.0, 600], [1.24, 230], [T_SLAP, 196], [9, 196]]),
  Y: track([[0, 1250], [1.0, 1250], [1.24, 640], [T_SLAP, 598], [9, 600]]),
  Z: track([[0, 12], [1.0, 12], [1.24, 1.4], [T_SLAP, 0], [9, 0]]) };
function lun_sveglia(R, u, d) {
  const suona = u < T_SLAP;
  const premuto = clamp((u - T_SLAP + 0.02) / 0.05) * (1 - clamp((u - T_SLAP - 0.18) / 0.1));
  const dopo = EASE.o(clamp((u - T_SLAP - 0.12) / 0.18));
  const buio = EASE.io(clamp((u - 1.75) / 0.25));
  // vibrazione: il telefono trema sul comodino a impulsi (due ronzii al secondo), si ferma al tocco
  const imp = suona ? (Math.sin(u * Math.PI * 4) > 0 ? 1 : 0) : 0;
  const vib = (k) => (suona ? imp * 0.07 * Math.sin(k * 170) : 0);
  const { Pj, Mph } = scena(R, u, d, {
    fondo: L.comodino,
    S: (k) => lerp(56, 59, EASE.io(clamp(k / d))),
    cx: W / 2 + 70,
    cy: 860,
    Mph: (k) => M4([vib(k), vib(k + 0.013) * 0.6, 0.42], [0, 0, -6 + vib(k + 0.02) * 6]),
    scr: (c) => uiSuona(c, { puls: suona ? 0.5 + 0.5 * Math.sin(u * Math.PI * 4) : 0, premuto, dopo, buio }),
    dito: SL,
    rot: (k) => M4([0, 0, 0], [-22 - 8 * clamp((k - T_SLAP) / 0.3), -10, 214], 'YXZ'),
    pal: PAL_PIGIAMA,
    oggetti: (ctx, Pj2) => {
      tazza(ctx, Pj2, 10, 12.5, 0.9);
    },
  });
  // la luce dello schermo sul comodino (si spegne con lo schermo)
  const cc = Pj.p(V(0, 0, 0).applyMatrix4(Mph));
  glow(R.ctx, cc[0], cc[1], 760, `rgba(140,160,255,${0.16 * (1 - buio)})`, 0.9);
  note({ tocchi: [T_SLAP], visibile: true });
  DBG.cur.capY = 1400;
  etichetta(R.ctx, 'LUNEDÌ', '06:30', u, d, { scuro: true });
  grade(R.ctx, 0.0, 0.55);
}

// ─────────────────────────────── domenica · il piano della settimana in Mina ───────────────────────────────

const PI = { X: track([[0, 560], [0.3, 126], [0.38, 122], [0.95, 118], [1.15, 130], [1.45, 560], [9, 600]]),
  Y: track([[0, 1180], [0.3, 704], [0.38, 700], [0.95, 584], [1.15, 580], [1.45, 1150], [9, 1200]]),
  Z: track([[0, 6], [0.3, 0.6], [0.38, 0], [0.95, 0], [1.08, 1.4], [1.45, 6], [9, 7]]) };
/** Scorrimento: il contenuto segue il dito (116 punti), poi un piccolo assestamento. */
const SCROLL = (u) => {
  const s = clamp((700 - PI.Y(u)) / 116) * 116;
  return u < 0.95 ? s : 116 + 4 * Math.exp(-(u - 0.95) * 10) * Math.sin((u - 0.95) * 20);
};
function dom_piano(R, u, d) {
  scena(R, u, d, {
    fondo: L.scrivania,
    S: (k) => lerp(68, 71, EASE.io(clamp(k / d))),
    cx: W / 2 + 10,
    cy: 800,
    Mph: () => M4([0, 0, 0.42], [0, 0, -4]),
    scr: (c) => uiSettimana(c, SCROLL(u)),
    dito: PI,
    rot: ROT(-6),
    pal: PAL,
  });
  note({ scorre: [0.38, 0.95], visibile: true });
  DBG.cur.capY = 1420;
  grade(R.ctx, 0.12, 0.38);
}

// ─────────────────────────────── lunedì 22:40 · la sveglia di martedì ───────────────────────────────

// il dito arriva su 06 e si ferma (esita), sale di un'ora; poi i minuti: 30 → 00; via
const FI = { X: track([[0, 600], [0.5, 140], [0.62, 134], [1.5, 134], [1.62, 134], [1.95, 132], [2.12, 250], [2.26, 262], [2.62, 264], [2.8, 300], [3.3, 620], [9, 640]]),
  Y: track([[0, 1250], [0.5, 360], [0.62, 352], [0.9, 346], [1.2, 356], [1.5, 350], [1.62, 352], [1.95, 286], [2.12, 300], [2.26, 300], [2.62, 392], [2.8, 400], [3.3, 1200], [9, 1250]]),
  Z: track([[0, 7], [0.5, 1.6], [0.62, 0.9], [0.9, 0.6], [1.2, 0.9], [1.5, 0.5], [1.62, 0], [1.95, 0], [2.06, 1.4], [2.2, 0.4], [2.26, 0], [2.62, 0], [2.78, 1.6], [3.3, 7], [9, 8]]) };
const ORE_FIN = (u) => (u < 1.62 ? 6 : u < 1.95 ? 6 + clamp((352 - FI.Y(u)) / 66) : 7 + 0.05 * Math.exp(-(u - 1.95) * 14) * Math.cos((u - 1.95) * 30));
const MIN_FIN = (u) => (u < 2.26 ? 30 : u < 2.62 ? 30 - 30 * EASE.o(clamp((FI.Y(u) - 300) / 92)) : 0);
function finale(R, u, d) {
  const min = MIN_FIN(u);
  // «Suona tra…» segue l'ora su cui si fermano le rotelle (ore arrotondate; i minuti sono 30 o 00), dalle 22:40
  const resta = Math.round(ORE_FIN(u)) * 60 + (min >= 15 ? 30 : 0) + 24 * 60 - (22 * 60 + 40);
  const tra = `Suona tra ${Math.floor(resta / 60)} ore` + (resta % 60 ? ` e ${resta % 60} minuti` : '');
  scena(R, u, d, {
    fondo: L.tavolo,
    S: (k) => lerp(60, 64, EASE.io(clamp(k / d))),
    cx: W / 2 + 90,
    cy: 860,
    Mph: () => M4([0, 0, 0.42], [0, 0, 5]),
    scr: (c) => uiSveglia(c, { ora: '22:40', sotto: 'Domani · martedì 15', ore: ORE_FIN(u), min, attiva: 1, giorno: 1, tra }),
    dito: FI,
    rot: ROT(4),
    pal: PAL_CASA,
    oggetti: (ctx, Pj) => piattoFinito(ctx, Pj, -12, 13),
  });
  note({ esita: [0.62, 1.62], ore: 1.95, minuti: 2.62, visibile: true });
  DBG.cur.capY = 1430;
  grade(R.ctx, 0.14, 0.42);
}

export const SHOTS = { dom_sveglia, lun_sveglia, dom_piano, finale };
export { L };
