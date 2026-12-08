/**
 * EP06 — dettagli dall'alto e la cena del lunedì:
 *   vestiti  domenica: sul letto la camicia e i jeans piegati, la mano posa il paio di calzini arrotolato;
 *            lunedì: stessa inquadratura, il letto sfatto, resta un calzino solo: la mano lo prende al volo;
 *   chiavi   lunedì mattina: la porta si chiude, le chiavi restano nella ciotola; la porta si riapre, la mano torna;
 *   padella  lunedì sera, in tuta: tempeh alla piastra e cavolo nero (la cena del piano di Mina).
 * Prese: a coppa sul calzino arrotolato, a pinza sul bordo del calzino (pollice sul polpastrello dell'indice),
 * a pinza sul portachiavi.
 */
import { H, W, clamp, grade, lerp, note, rr, vgrad, rand, makeLayer, glow, DBG } from '../../../episodio-02/src/kit2.js';
import { EASE, ramp, track } from '../../../episodio-02/src/common.js';
import { projector, oggetto, POSE, copia, makeHand, place, setPose, polpastrello, ikDito } from '../../src/mani.js';
import { M4, manoCU } from '../../src/primipiani.js';
import { misure } from '../../ep05/src/ingresso.js';
import { padellaCon } from '../../ep05/src/cena.js';
import { THREE } from '../../../luca-concepts/src/model.js';
import { mixPose } from '../../src/primipiani.js';
import { V, D, PAL, PAL_PIGIAMA, PIANO, piano, ombraPiano, etichetta } from './comune6.js';

const L = {};
const PAL_FELPA = PAL;

export function build() {
  // il letto visto dall'alto: piumone chiaro con le cuciture; la versione sfatta ha pieghe in più
  const letto = (sfatto) => makeLayer((c) => {
    c.fillStyle = vgrad(c, -260, H + 260, [[0, '#D3D8E3'], [1, '#BCC3D2']]);
    c.fillRect(-260, -260, W + 520, H + 520);
    c.strokeStyle = 'rgba(120,130,155,0.22)';
    c.lineWidth = 4;
    for (let y = -200; y < H + 260; y += 210) {
      c.beginPath();
      c.moveTo(-260, y);
      c.lineTo(W + 260, y + 18);
      c.stroke();
    }
    const pieghe = sfatto ? 9 : 3;
    for (let i = 0; i < pieghe; i++) {
      const x = rand(i * 7 + (sfatto ? 3 : 0)) * W;
      const y = rand(i * 11 + 5) * H;
      c.strokeStyle = 'rgba(90,100,130,0.22)';
      c.lineWidth = 22;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x - 220, y + 40);
      c.quadraticCurveTo(x, y - 60 - 60 * rand(i), x + 260, y + 30);
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.35)';
      c.lineWidth = 10;
      c.beginPath();
      c.moveTo(x - 200, y + 20);
      c.quadraticCurveTo(x, y - 80 - 60 * rand(i), x + 240, y + 10);
      c.stroke();
    }
    glow(c, 200, 200, 1200, sfatto ? 'rgba(140,165,230,0.18)' : 'rgba(255,214,160,0.22)', 0.9);
    if (sfatto) {
      c.fillStyle = 'rgba(30,40,80,0.28)';
      c.fillRect(-260, -260, W + 520, H + 520);
    }
  }, 2);
  L.letto = letto(false);
  L.sfatto = letto(true);
}

// ─────────────────────────────── vestiti piegati, calzini ───────────────────────────────

/** Base della mano dall'alto: dita lungo `f` (sul piano), palmo in giù, punte inclinate di `beccheggio` gradi verso il piano, `rollio` attorno alle dita. */
export function baseDallAlto(f, beccheggio, rollio = 0) {
  const F = V(f[0], f[1], 0).normalize();
  const Z = V(0, 0, -1);
  const Y = F.clone().negate();
  const X = Y.clone().cross(Z);
  return new THREE.Matrix4().makeBasis(X, Y, Z).multiply(new THREE.Matrix4().makeRotationY(rollio * D)).multiply(new THREE.Matrix4().makeRotationX(-beccheggio * D));
}

function camicia(c) {
  c.save();
  c.translate(CAMICIA[0], CAMICIA[1]);
  c.rotate(-4 * D);
  c.fillStyle = '#A9C6E4';
  rr(c, -11, -14, 22, 28, 1.2);
  c.fill();
  c.fillStyle = '#93B2D3';
  c.fillRect(-11, -14, 22, 3);
  // colletto e bottoni
  c.fillStyle = '#C3D8EE';
  c.beginPath();
  c.moveTo(-5, 14);
  c.lineTo(0, 9.5);
  c.lineTo(5, 14);
  c.lineTo(3, 15.5);
  c.lineTo(0, 12.5);
  c.lineTo(-3, 15.5);
  c.closePath();
  c.fill();
  c.fillStyle = '#F4F7FB';
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    c.arc(0, 7 - i * 5, 0.45, 0, Math.PI * 2);
    c.fill();
  }
  c.strokeStyle = 'rgba(60,90,130,0.25)';
  c.lineWidth = 0.3;
  c.beginPath();
  c.moveTo(0, 9.5);
  c.lineTo(0, -14);
  c.stroke();
  c.restore();
}
function jeans(c) {
  c.save();
  c.translate(JEANS[0], JEANS[1]);
  c.rotate(3 * D);
  c.fillStyle = '#3E5A86';
  rr(c, -9, -16, 18, 32, 1.4);
  c.fill();
  c.strokeStyle = '#E0A23B';
  c.lineWidth = 0.25;
  c.setLineDash([0.6, 0.5]);
  rr(c, -8, -15, 16, 30, 1);
  c.stroke();
  c.setLineDash([]);
  c.fillStyle = '#334C74';
  c.fillRect(-9, 12, 18, 4);
  c.restore();
}
/**
 * Un calzino solo come catena di punti sul piano (bordo → tallone → punta): tubo morbido con il bordo a coste e la
 * riga gialla, il tallone più scuro, la punta arrotondata. `z` (per punto) solleva l'ombra.
 */
function calzino(c, P, z) {
  const ombra = P.map((q, i) => [q[0] + 0.5 + z[i] * 0.35, q[1] - 0.7 - z[i] * 0.45]);
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.filter = 'blur(6px)';
  c.strokeStyle = 'rgba(20,24,44,0.28)';
  c.lineWidth = 6.6;
  c.beginPath();
  ombra.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
  c.stroke();
  c.filter = 'none';
  const tubo = (w, col) => {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    P.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
    c.stroke();
  };
  tubo(6.4, '#3F4455');
  tubo(5.6, '#4C5265');
  // tallone e punta: tratti appena più scuri lungo il tubo
  const tratto = (i0, i1, f0, f1) => {
    const at = (i, f) => [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f];
    const a = at(i0, f0);
    const b = at(i1, f1);
    c.strokeStyle = '#434859';
    c.lineWidth = 5.2;
    c.beginPath();
    c.moveTo(a[0], a[1]);
    for (let i = i0 + 1; i <= i1; i++) c.lineTo(P[i][0], P[i][1]);
    c.lineTo(b[0], b[1]);
    c.stroke();
  };
  const n0 = P.length;
  tratto(n0 - 4, n0 - 3, 0.55, 0.45);
  tratto(n0 - 2, n0 - 2, 0.6, 1);
  // bordo: coste e riga gialla, perpendicolari al primo tratto
  const dx = P[1][0] - P[0][0];
  const dy = P[1][1] - P[0][1];
  const l = Math.hypot(dx, dy) || 1;
  const t = [dx / l, dy / l];
  const n = [-t[1], t[0]];
  const riga = (s, w, col) => {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.lineCap = 'butt';
    c.beginPath();
    c.moveTo(P[0][0] + t[0] * s - n[0] * 3.1, P[0][1] + t[1] * s - n[1] * 3.1);
    c.lineTo(P[0][0] + t[0] * s + n[0] * 3.1, P[0][1] + t[1] * s + n[1] * 3.1);
    c.stroke();
  };
  // il bordo resta squadrato: copro la punta tonda del primo tratto con il colore del letto sotto il bordo
  riga(0.9, 1.8, '#454A5C');
  riga(2.6, 0.7, '#E8B04A');
  c.strokeStyle = 'rgba(255,255,255,0.10)';
  c.lineWidth = 0.18;
  for (let k = -2.6; k <= 2.6; k += 0.65) {
    c.beginPath();
    c.moveTo(P[0][0] + n[0] * k, P[0][1] + n[1] * k);
    c.lineTo(P[0][0] + n[0] * k + t[0] * 1.8, P[0][1] + n[1] * k + t[1] * 1.8);
    c.stroke();
  }
  c.restore();
}

/** Inquadratura del letto: stessa camera per domenica e lunedì (coppia speculare). */
const PJ_LETTO = (u, d) => projector(W / 2, 640, lerp(22, 23.2, EASE.io(clamp(u / d))));
const CAMICIA = [-11, 6];
const JEANS = [11, 5];

// il paio della domenica: due calzini sovrapposti, gamba dritta, allineati sotto i jeans
const PAIO = [[7.5, -14], [7.5, -17.6], [7.5, -21.2], [7.5, -24.8], [6.6, -28.1], [3.2, -28.7], [-0.2, -29.1]];
const PERNO = PAIO[PAIO.length - 1];
const SPINGE = { f: [[2, 12, 14, 6], [0, 14, 16, 7], [-1, 16, 18, 8], [-3, 18, 20, 9]], t: [30, 30, -60, 10, 10] };
const ruota = (q, a, dx, dy) => {
  const x = q[0] - PERNO[0];
  const y = q[1] - PERNO[1];
  return [PERNO[0] + x * Math.cos(a) - y * Math.sin(a) + dx, PERNO[1] + x * Math.sin(a) + y * Math.cos(a) + dy];
};

function dom_vestiti(R, u, d) {
  // il paio è appena storto: due dita lo raddrizzano parallelo ai jeans, un colpetto di soddisfazione, via
  const { ctx } = R;
  ctx.drawImage(L.letto, -260, -260);
  const Pj = PJ_LETTO(u, d);
  ombraPiano(ctx, Pj, CAMICIA[0] + 0.4, CAMICIA[1] - 0.5, 22, 28, 1.2, -4 * D, 0.22, 0.5);
  ombraPiano(ctx, Pj, JEANS[0] + 0.4, JEANS[1] - 0.5, 18, 32, 1.2, 3 * D, 0.22, 0.5);
  piano(ctx, Pj, (c) => {
    camicia(c);
    jeans(c);
  });
  const T_TOCCA = 0.42;
  const T_DRITTO = 0.86;
  const spinta = EASE.io(clamp((u - T_TOCCA) / (T_DRITTO - T_TOCCA)));
  const ang = (1 - spinta) * -16 * D;
  const sl = [(1 - spinta) * 1.4, (1 - spinta) * 0.4];
  const sotto = PAIO.map((q) => ruota([q[0] + 0.9, q[1] - 0.7], ang, sl[0], sl[1]));
  const sopra = PAIO.map((q) => ruota(q, ang, sl[0], sl[1]));
  const zero = PAIO.map(() => 0);
  piano(ctx, Pj, (c) => {
    calzino(c, sotto, zero);
    calzino(c, sopra, zero);
  });
  // punto di contatto: il fianco destro della gamba, a metà
  const contatto = ruota([PAIO[1][0] + 3.3, (PAIO[1][1] + PAIO[2][1]) / 2], ang, sl[0], sl[1]);
  const arriva = EASE.o(clamp(u / T_TOCCA));
  const colpo = u > 0.98 && u < 1.16 ? Math.sin(((u - 0.98) / 0.18) * Math.PI) : 0;
  const via = EASE.io(clamp((u - 1.14) / 0.3));
  const tz = 0.75 + (1 - arriva) * 7 + colpo * 1.4 + via * 8;
  const tx = contatto[0] + (1 - arriva) * 14 + via * 16 - (u > 0.9 ? EASE.io(clamp((u - 0.9) / 0.08)) * 3.2 : 0);
  const ty = contatto[1] - (1 - arriva) * 12 - via * 18;
  const r = manoCU(R, Pj, 'R', baseDallAlto([-0.9, 0.45], 16, -6), SPINGE, {
    mira: { dito: 0, target: V(tx, ty, tz) },
    appoggio: [PIANO],
    contro: [PIANO],
    manica: { len: 80, sopra: true },
    pal: PAL_FELPA,
  });
  misure('manoR', r);
  note({ tocca: T_TOCCA, dritto: T_DRITTO, visibile: true });
  DBG.cur.capY = 1420;
  grade(ctx, 0.14, 0.38);
}

// la pinza (pollice sul polpastrello dell'indice), calcolata una volta
let PINZA = null;
export function pinza() {
  if (PINZA) return PINZA;
  const h = makeHand('R');
  place(h, new THREE.Matrix4());
  setPose(h, copia(POSE.pinza));
  ikDito(h, 4, polpastrello(h, 0));
  return (PINZA = copia(h.pose));
}

// il calzino rimasto: a «L» dove la domenica c'era il paio (bordo in alto a destra, punta in basso a sinistra)
const CALZINO0 = [[6, -13], [4.2, -16.4], [2.4, -19.8], [0.6, -23.2], [-1.2, -26.6], [-4.6, -27.6], [-8, -28.2]];
const LUN_PRESA = 0.36;
let PARAM_PINZA = { f: [-0.55, 0.83], b: 25, r: -15 };
const ROT_PINZA = () => baseDallAlto(PARAM_PINZA.f, PARAM_PINZA.b, PARAM_PINZA.r);
if (typeof window !== 'undefined') window.__pinza = (o) => (PARAM_PINZA = { ...PARAM_PINZA, ...o });
/** Catena del calzino al tempo u: il bordo segue le dita dopo la presa, il resto lo insegue (Verlet, vincoli di lunghezza). */
function catenaCalzino(u, presa) {
  const P = CALZINO0.map((q) => [...q]);
  const Q = CALZINO0.map((q) => [...q]);
  const lens = P.slice(1).map((q, i) => Math.hypot(q[0] - P[i][0], q[1] - P[i][1]));
  const dt = 1 / 120;
  for (let t = LUN_PRESA; t < u; t += dt) {
    const g = presa(t + dt);
    for (let i = 1; i < P.length; i++) {
      const vx = (P[i][0] - Q[i][0]) * 0.9;
      const vy = (P[i][1] - Q[i][1]) * 0.9;
      Q[i] = [...P[i]];
      P[i] = [P[i][0] + vx, P[i][1] + vy];
    }
    Q[0] = [...P[0]];
    P[0] = [g.x, g.y];
    for (let it = 0; it < 6; it++)
      for (let i = 1; i < P.length; i++) {
        const dx = P[i][0] - P[i - 1][0];
        const dy = P[i][1] - P[i - 1][1];
        const l = Math.hypot(dx, dy) || 1;
        const k = (l - lens[i - 1]) / l;
        P[i] = [P[i][0] - dx * k, P[i][1] - dy * k];
      }
  }
  return P;
}

function lun_calzino(R, u, d) {
  const { ctx } = R;
  ctx.drawImage(L.sfatto, -260, -260);
  const Pj = PJ_LETTO(u, d);
  // la mano arriva veloce dal basso a destra, pizzica il bordo, strappa via verso il basso a destra
  const bordo = CALZINO0[0];
  const dita = (t) => {
    const arriva = EASE.o3(clamp(t / LUN_PRESA));
    const strappo = EASE.i(clamp((t - LUN_PRESA - 0.05) / 0.45));
    return V(bordo[0] + (1 - arriva) * 16 + strappo * 26, bordo[1] - (1 - arriva) * 18 - strappo * 30, 1.7 + (1 - arriva) * 8 + strappo * 7);
  };
  const target = dita(u);
  const preso = u >= LUN_PRESA - 0.02;
  const P = preso ? catenaCalzino(u, dita) : CALZINO0;
  const zg = preso ? target.z - 1.7 : 0;
  const z = P.map((_, i) => Math.max(0, zg - i * 2.2));
  piano(ctx, Pj, (c) => calzino(c, P, z));
  const rot = ROT_PINZA(u);
  const chiude = EASE.io(clamp((u - LUN_PRESA + 0.1) / 0.1));
  const pose = chiude > 0.99 ? pinza() : mixPose(mixPose(POSE.aperta, POSE.pinza, 0.4), pinza(), chiude);
  const r = manoCU(R, Pj, 'R', rot, pose, {
    mira: { dito: 0, target: V(target.x - 0.6, target.y + 0.6, target.z) },
    contro: [PIANO],
    manica: { len: 80, sopra: true },
    pal: PAL_PIGIAMA,
  });
  misure('manoR', r);
  note({ presa: LUN_PRESA, visibile: true });
  DBG.cur.capY = 1420;
  etichetta(ctx, 'LUNEDÌ', '07:12', u + 9, d + 9, { scuro: true });
  grade(ctx, 0.0, 0.46);
}

// ─────────────────────────────── chiavi: dimenticate e riprese ───────────────────────────────

const S_CH = 36;
function lun_chiavi(R, u, d) {
  const { ctx } = R;
  // mobile dell'ingresso visto di fronte, appena dall'alto: ciotola di ceramica con le chiavi; dietro, la porta
  const apre = EASE.o(clamp((u - 0.95) / 0.22)) * (1 - EASE.io(clamp((u - 1.85) / 0.3)));
  const chiude0 = 1 - EASE.io(clamp(u / 0.25));
  const luce = Math.max(apre, chiude0 * 0.8);
  ctx.fillStyle = vgrad(ctx, 0, H, [[0, '#4F4A56'], [1, '#3C3842']]);
  ctx.fillRect(0, 0, W, H);
  // la porta (a sinistra) e la fessura di luce del pianerottolo quando si apre
  ctx.fillStyle = vgrad(ctx, 0, 700, [[0, '#55607A'], [1, '#4B5570']]);
  ctx.fillRect(0, 0, 700, H);
  if (luce > 0.02) {
    const g = 260 * luce;
    ctx.fillStyle = vgrad(ctx, 0, H, [[0, '#F4D9A8'], [1, '#E2BC84']]);
    ctx.fillRect(700 - g, 0, g, H);
    glow(ctx, 700, 700, 700 * luce, `rgba(255,214,150,${0.35 * luce})`, 0.9);
  }
  ctx.fillStyle = '#E9E2D4';
  ctx.fillRect(700, 0, 30, H);
  // mobile
  const Pj = projector(W / 2 + 90, 1060, S_CH);
  const top = Pj.p(V(0, 0, 0));
  ctx.fillStyle = '#7A5A40';
  ctx.fillRect(top[0] - 30 * S_CH, top[1], 60 * S_CH, 3 * S_CH);
  ctx.fillStyle = '#5E4430';
  ctx.fillRect(top[0] - 30 * S_CH, top[1] + 3 * S_CH, 60 * S_CH, H);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(top[0] - 30 * S_CH, top[1], 60 * S_CH, 0.4 * S_CH);
  // ciotola (vista di fronte, appena dall'alto): bocca ellittica, poi il corpo davanti
  const bocca = (c) => {
    c.fillStyle = '#C9D7D2';
    c.beginPath();
    c.ellipse(0, 6, 9, 1.8, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#8FA59D';
    c.beginPath();
    c.ellipse(0, 6.15, 8.2, 1.35, 0, 0, Math.PI * 2);
    c.fill();
  };
  const corpo = (c) => {
    c.fillStyle = '#9DB3AB';
    c.beginPath();
    c.moveTo(-9, 6);
    c.quadraticCurveTo(-8, 0, 0, 0);
    c.quadraticCurveTo(8, 0, 9, 6);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.16)';
    c.beginPath();
    c.moveTo(-7.6, 5.4);
    c.quadraticCurveTo(-6.6, 1.8, -3.2, 1.0);
    c.quadraticCurveTo(-6.0, 2.6, -6.4, 5.4);
    c.closePath();
    c.fill();
  };
  // le chiavi: targhetta di cuoio, anello, due chiavi (ottone e acciaio) che pendono sotto l'anello
  const T_PRESA = 1.42;
  const tira = EASE.io(clamp((u - T_PRESA - 0.03) / 0.4));
  const arriva = EASE.o3(clamp((u - 1.05) / (T_PRESA - 1.05)));
  const tag = [2 - 30 * tira, 8.2 + 2 * Math.sin(tira * Math.PI) * 4 + 6 * tira, 0];
  const dondola = Math.sin(u * 14) * 0.35 * tira;
  const chiave = (c, col, ombra, l) => {
    c.fillStyle = col;
    c.beginPath();
    c.arc(0, -1.15, 1.15, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = ombra;
    c.beginPath();
    c.arc(0, -0.75, 0.36, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = col;
    rr(c, -0.42, -2.1, 0.84, -(l - 1), 0.2);
    c.fill();
    c.fillStyle = ombra;
    for (let k = 0; k < 3; k++) c.fillRect(0.42, -2.9 - k * 0.95, 0.3, 0.5);
  };
  const chiavi = (c) => {
    c.save();
    c.translate(tag[0], tag[1]);
    c.scale(1.35, 1.35);
    c.save();
    c.rotate(-0.15);
    c.fillStyle = '#8A4F2A';
    rr(c, -1.1, -0.1, 2.2, 3.4, 0.6);
    c.fill();
    c.strokeStyle = 'rgba(255,220,180,0.35)';
    c.lineWidth = 0.12;
    c.setLineDash([0.3, 0.25]);
    rr(c, -0.8, 0.2, 1.6, 2.8, 0.45);
    c.stroke();
    c.setLineDash([]);
    c.restore();
    c.strokeStyle = '#B9BEC6';
    c.lineWidth = 0.3;
    c.beginPath();
    c.arc(0, -0.9, 0.85, 0, Math.PI * 2);
    c.stroke();
    for (const [a, l, col, om] of [[-0.3 + dondola, 5.0, '#D6B866', '#A88B3E'], [0.28 + dondola * 1.3, 4.3, '#CDD2D9', '#99A0AA']]) {
      c.save();
      c.translate(0, -1.6);
      c.rotate(a);
      chiave(c, col, om, l);
      c.restore();
    }
    c.restore();
  };
  if (tira < 0.05) {
    // dimenticate nella ciotola: spunta solo la targhetta, il resto è dentro
    piano(ctx, Pj, bocca);
    piano(ctx, Pj, (c) => {
      c.save();
      c.beginPath();
      c.rect(-8, 1.5, 16, 20);
      c.clip();
      chiavi(c);
      c.restore();
    });
    piano(ctx, Pj, corpo);
  } else {
    piano(ctx, Pj, bocca);
    piano(ctx, Pj, corpo);
  }
  // la mano: entra dalla porta (sinistra), pizzica la targhetta, la tira via verso la porta
  const target = V(tag[0] - (1 - arriva) * 34, tag[1] + 1.8 + (1 - arriva) * 10, 0.3 + (1 - arriva) * 4);
  const rot = M4([0, 0, 0], [70, 10, 80], 'YXZ');
  if (u > 1.02 && u < 1.95) {
    const pose = arriva > 0.98 ? pinza() : mixPose(mixPose(POSE.aperta, POSE.pinza, 0.5), pinza(), EASE.io(clamp((arriva - 0.7) / 0.28)));
    const r = manoCU(R, Pj, 'R', rot, pose, {
      mira: { dito: 0, target },
      manica: { len: 80 },
      pal: PAL_FELPA,
    });
    if (tira >= 0.05) piano(ctx, Pj, chiavi);
    misure('manoR', r);
  }
  note({ presa: T_PRESA, visibile: true });
  DBG.cur.capY = 1450;
  grade(ctx, 0.05, 0.5);
}

// ─────────────────────────────── padella: tempeh alla piastra e cavolo nero ───────────────────────────────

const TEMPEH_CAVOLO = {
  fondo: '#2C2622',
  disegna(ctx, Pj, C, RP, S, u, d, giro) {
    const tv = (x, y, z) => Pj.p(V(x, y, z).applyMatrix4(VISTA_P));
    // cavolo nero: nastri verde scuro che girano con il cucchiaio
    for (let i = 0; i < 46; i++) {
      const r0 = Math.sqrt(rand(i * 2.3)) * (RP - 2.8);
      const a0 = rand(i * 5.1) * Math.PI * 2 + giro * (0.3 + 0.7 * (1 - r0 / RP)) * 0.6;
      const q = tv(C[0] + Math.cos(a0) * r0, C[1] + Math.sin(a0) * r0, 1.1 + rand(i) * 0.7);
      ctx.save();
      ctx.translate(q[0], q[1]);
      ctx.rotate(rand(i * 7.7) * Math.PI + a0 * 0.4);
      ctx.fillStyle = i % 3 ? '#2F4A34' : '#3D5E40';
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.1 * S, 0.62 * S, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(160,190,150,0.35)';
      ctx.lineWidth = 0.08 * S;
      ctx.beginPath();
      ctx.moveTo(-1.8 * S, 0);
      ctx.lineTo(1.8 * S, 0);
      ctx.stroke();
      ctx.restore();
    }
    // tempeh: fette dorate sul bordo della padella (si girano solo un poco)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4 + giro * 0.05;
      const q = tv(C[0] + Math.cos(a) * (RP - 5.2), C[1] + Math.sin(a) * (RP - 5.2), 1.8);
      ctx.save();
      ctx.translate(q[0], q[1]);
      ctx.rotate(a + 0.3);
      ctx.fillStyle = '#B8823F';
      rr(ctx, -2.4 * S, -1.3 * S, 4.8 * S, 2.6 * S, 0.35 * S);
      ctx.fill();
      ctx.fillStyle = 'rgba(120,70,25,0.55)';
      for (let j = 0; j < 4; j++) ctx.fillRect((-1.9 + j * 1.15) * S, -1.0 * S, 0.32 * S, 2.0 * S);
      ctx.fillStyle = 'rgba(255,220,160,0.25)';
      rr(ctx, -2.2 * S, -1.2 * S, 4.4 * S, 0.6 * S, 0.3 * S);
      ctx.fill();
      ctx.restore();
    }
  },
};
const VISTA_P = new THREE.Matrix4().makeRotationX(-35 * D);
const padella = padellaCon(TEMPEH_CAVOLO);

export const SHOTS = { dom_vestiti, lun_calzino, lun_chiavi, padella };
export { L };
