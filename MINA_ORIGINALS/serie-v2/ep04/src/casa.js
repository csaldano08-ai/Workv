/**
 * EP04 — a casa: la spesa messa via sul tavolo (dall'alto, tre tempi con stacchi), la scatola dei biscotti aperta
 * (dettaglio), il morso (mezzo primo piano), il campo largo in silenzio.
 * Mani a cinque dita con prese vere: scatola presa dall'alto (palmo sopra, dita sul bordo lontano, pollice su quello
 * vicino), limone e carciofo presi a coppa, linguetta della scatola sollevata dal polpastrello, biscotto a pinza.
 */
import { DBG, H, W, clamp, drawLayer, grade, lerp, mapper, note, rr, vgrad, rand, makeLayer, glow } from '../../../episodio-02/src/kit2.js';
import { EASE, F2, P, blink, breathe, lightCasa, ramp, track, constrain, fk } from '../../../episodio-02/src/common.js';
import { KIT, buildKitchenV } from '../../../episodio-02/src/casa.js';
import { projector, oggetto, POSE, aggancio, ikBraccio, frameCorpo, misura } from '../../src/mani.js';
import { luca } from '../../../episodio-02/src/kit2.js';
import { M4, traccia, manoCU, presaTrascina, presaSfera, SPEC_SFERA, SPEC_UNCINO, mixPose } from '../../src/primipiani.js';
import { PROD2, pacco3, prodotto } from '../../src/prodotti.js';
import { box3, cyl3 } from '../../src/oggetti3d.js';
import { WRAP } from '../../src/atti.js';
import { THREE } from '../../../luca-concepts/src/model.js';

const L = {};
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const D = Math.PI / 180;

export function build() {
  L.mattina = buildKitchenV('mattina');
  L.mattinaBlur = makeLayer((ctx) => {
    ctx.drawImage(L.mattina, -260 - L.mattina.ox, -260);
    ctx.fillStyle = 'rgba(255,248,236,0.08)';
    ctx.fillRect(-260, -260, W + 520, H + 520);
  }, 26);
  L.legno = makeLayer((ctx) => legno(ctx), 0, 0, 0);
}

function misure(nome, r) {
  if (!r?.misure) return;
  note({ [nome]: { pen: +r.misure.pen.toFixed(3), contatti: r.misure.contatti, dita: r.misure.dita, palmo: r.misure.palmo }, visibile: true });
}

// ─────────────────────────────── piano del tavolo visto dall'alto ───────────────────────────────

/** Rovere chiaro: assi lungo y, venature morbide, luce dalla finestra in alto a sinistra. */
function legno(ctx) {
  ctx.fillStyle = '#B98D62';
  ctx.fillRect(0, 0, W, H);
  const assi = 6;
  const w = W / assi;
  for (let i = 0; i < assi; i++) {
    const t = rand(i * 7 + 1);
    ctx.fillStyle = `rgba(${t < 0.5 ? '120,80,45' : '235,200,150'},${0.06 + 0.08 * rand(i * 3 + 2)})`;
    ctx.fillRect(i * w, 0, w, H);
    ctx.strokeStyle = 'rgba(90,60,35,0.16)';
    ctx.lineWidth = 2;
    for (let k = 0; k < 9; k++) {
      const x0 = i * w + 10 + rand(i * 31 + k) * (w - 20);
      ctx.beginPath();
      ctx.moveTo(x0, -20);
      for (let y = 0; y <= H + 40; y += 80) ctx.lineTo(x0 + Math.sin(y / 260 + k + i) * 7 * rand(k + i * 5), y);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(70,45,25,0.35)';
    ctx.fillRect(i * w - 1.5, 0, 3, H);
  }
  glow(ctx, 160, 260, 900, 'rgba(255,250,235,0.35)', 1);
  const g = ctx.createRadialGradient(W / 2, H * 0.45, 300, W / 2, H * 0.5, 1250);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(50,30,15,0.32)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

/** Ombra morbida sul tavolo di un oggetto alto `z` cm (la luce viene dall'alto a sinistra). */
function ombra(ctx, x, y, rx, ry, rot, z, S, a = 0.24) {
  ctx.save();
  ctx.filter = `blur(${(4 + z * 1.6).toFixed(1)}px)`;
  ctx.fillStyle = `rgba(40,25,12,${(a * (1 - Math.min(0.6, z / 40))).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(x + (2 + z * 0.55) * S, y + (2 + z * 0.55) * S, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
/** Ombra del braccio (manica e mano) sul tavolo: banda sfocata dal polso verso il bordo del fotogramma. */
function ombraBraccio(ctx, Pj, M, z) {
  const a = Pj.p(V(0, -5, 0).applyMatrix4(M));
  const b = Pj.p(V(0, 60, 0).applyMatrix4(M));
  const o = (2 + z * 0.55) * Pj.S;
  ctx.save();
  ctx.filter = `blur(${(8 + z * 1.2).toFixed(1)}px)`;
  ctx.strokeStyle = 'rgba(40,25,12,0.2)';
  ctx.lineCap = 'round';
  ctx.lineWidth = 9 * Pj.S;
  ctx.beginPath();
  ctx.moveTo(a[0] + o, a[1] + o);
  ctx.lineTo(b[0] + o, b[1] + o);
  ctx.stroke();
  ctx.restore();
}

/** Il tavolo come solido (per le misure: nessun dito sotto il piano). */
const PIANO = oggetto({ forma: 'box', half: [200, 200, 5] }, M4([0, 0, -5]));

// la disposizione sul tavolo (cm dal centro dell'inquadratura, y in alto): la spesa appena tirata fuori dalle borse
const TAVOLA = [
  { kind: 'spinaci', x: -20, y: 40, rot: 14 },
  { kind: 'cavolo', x: 19, y: 37, rot: 24 },
  { kind: 'peperoncino', x: 1, y: 44, rot: -40 },
  { kind: 'carciofo', x: -5, y: 27, rot: 10, id: 'carciofo' },
  { kind: 'carciofo', x: 8, y: 25, rot: -20 },
  { kind: 'limone', x: 22, y: 10, rot: 0, id: 'limone' },
  { kind: 'limone', x: 25, y: 19, rot: 40, id: 'limone2' },
  { kind: 'pasta', x: -18, y: 11, rot: 90, id: 'pasta' },
  { kind: 'cioccolato', x: -21, y: -9, rot: -8 },
  { kind: 'patatine', x: 19, y: -11, rot: -14 },
  { kind: 'biscotti', x: -1, y: 2, rot: 3, id: 'biscotti' },
];
const PASTA = [6, 10, 2.5];
const BISCOTTI = [11, 7.5, 3];
/** Cosa resta sul tavolo in ogni tempo (gli altri sono già stati messi via fuori campo, tra uno stacco e l'altro). */
const RESTA = [
  null,
  ['limone2', 'carciofo', 'cioccolato', 'patatine', 'biscotti', 'peperoncino'],
  ['biscotti'],
];

/** Disegna un prodotto sdraiato sul tavolo (sprite visto dall'alto) con la sua ombra. */
function sdraiato(ctx, Pj, it) {
  const p = PROD2[it.kind];
  const c = Pj.p(V(it.x, it.y, 0));
  const S = Pj.S;
  const h = it.kind === 'pasta' ? 5 : it.kind === 'biscotti' ? 6 : it.kind === 'limone' ? 7.5 : it.kind === 'carciofo' ? 9 : 3;
  ombra(ctx, c[0], c[1], p.w * 0.5 * S, p.h * 0.46 * S, -it.rot * D, h * 0.4, S);
  prodotto(ctx, it.kind, c[0], c[1] + (p.h * S) / 2, S, -it.rot * D);
}

/**
 * Una presa dall'alto con uscita dal basso: la mano arriva aperta (fuori dall'oggetto), si chiude, poi oggetto e
 * mano escono insieme verso il bordo. `cfg` = { t0, tA, tL, d, verso [dx,dy], alza }.
 */
function uscita(u, cfg) {
  const a = EASE.o3(clamp((u - cfg.t0) / cfg.tA));
  const k = EASE.i(clamp((u - cfg.t0 - cfg.tA - cfg.tL) / cfg.tOut));
  const lift = EASE.o(clamp((u - cfg.t0 - cfg.tA - cfg.tL) / 0.25)) * (cfg.alza ?? 4);
  return { a, k, lift, chiusa: a > 0.97, dentro: u >= cfg.t0 };
}

function casa(R, u, d) {
  const { ctx } = R;
  // tre tempi separati da stacchi (la stessa inquadratura, il tempo passa): 0 → T1 → T2 → fine
  const T1 = 1.3;
  const T2 = 2.3;
  const fase = u < T1 ? 0 : u < T2 ? 1 : 2;
  const v = fase === 0 ? u : fase === 1 ? u - T1 : u - T2;
  const S = lerp(16.4, 15.6, EASE.io(clamp(u / d)));
  const Pj = projector(W / 2, 880 + 9 * S, S);
  ctx.drawImage(L.legno, -260 - L.legno.ox, -260);
  const resta = RESTA[fase];
  const presi = new Set(fase === 0 ? ['pasta', 'limone'] : fase === 1 ? ['carciofo', 'limone2'] : ['biscotti']);
  for (const it of TAVOLA) {
    if (resta && !resta.includes(it.id ?? it.kind)) continue;
    if (presi.has(it.id)) continue;
    sdraiato(ctx, Pj, it);
  }
  const mani = [];
  if (fase === 0) {
    // la sinistra prende la pasta (dita sul bordo lontano, pollice su quello vicino) e la porta via in basso a sinistra
    mani.push(scatolaVia(R, Pj, v, 'L', TAVOLA.find((i) => i.id === 'pasta'), PASTA, 'pasta', { lato: '#2A5390', sopra: '#3A66A8' }, { t0: 0.05, tA: 0.42, tL: 0.1, tOut: 0.6, verso: [-14, -75], alza: 0 }));
    // la destra prende un limone a coppa, poco dopo
    mani.push(sferaVia(R, Pj, v, 'R', TAVOLA.find((i) => i.id === 'limone'), 3.75, { t0: 0.28, tA: 0.38, tL: 0.1, tOut: 0.5, verso: [20, -75], dir: [-0.55, 1] }));
  } else if (fase === 1) {
    mani.push(sferaVia(R, Pj, v, 'L', TAVOLA.find((i) => i.id === 'carciofo'), 4.7, { t0: 0.0, tA: 0.4, tL: 0.1, tOut: 0.45, verso: [-35, -75], dir: [0.5, 1] }));
    mani.push(sferaVia(R, Pj, v, 'R', TAVOLA.find((i) => i.id === 'limone2'), 3.75, { t0: 0.18, tA: 0.38, tL: 0.1, tOut: 0.45, verso: [25, -75], dir: [-0.6, 1] }));
  } else {
    // restano i biscotti: la destra li tira verso di sé (al centro, più vicini) e li lascia lì
    mani.push(scatolaTira(R, Pj, v, d - T2));
  }
  void mani;
  grade(ctx, 0.12, 0.36);
}

/** Scatola sdraiata presa dall'alto e portata fuori campo. */
function scatolaVia(R, Pj, u, side, it, half, kind, colori, cfg) {
  const { ctx } = R;
  const s = uscita(u, cfg);
  const z0 = half[2];
  const Mb = M4([it.x + cfg.verso[0] * s.k, it.y + cfg.verso[1] * s.k, z0 + s.lift], [0, 0, it.rot - 8 * s.k * (side === 'L' ? -1 : 1)]);
  // le dita agganciano il bordo lontano (in alto nel fotogramma), il pollice resta sopra: la scatola scivola verso Luca
  const lontano = V(0, 1, 0).transformDirection(Mb.clone().invert());
  const grip = presaTrascina(half, [lontano.x, lontano.y], { gira: side === 'L' ? -25 : 25, dentro: 3.2, lat: side === 'L' ? -3 : 3 });
  const off = M4([(side === 'L' ? -1 : 1) * (1 - s.a) * 8, -(1 - s.a) * 12, (1 - s.a) * 16]);
  const Mroot = off.clone().multiply(Mb).multiply(grip);
  const ob = oggetto({ forma: 'box', half, round: 0.3 }, Mb);
  const p = Pj.p(V(0, 0, 0).applyMatrix4(Mb));
  ombra(ctx, p[0], p[1], half[0] * Pj.S, half[1] * Pj.S, -it.rot * D, z0 + s.lift, Pj.S);
  ombraBraccio(ctx, Pj, Mroot, z0 + 6 + s.lift);
  const c = ramp(s.a, 0.45, 1);
  const r = manoCU(R, Pj, side, Mroot, POSE.aperta, {
    objs: [{ ob, draw: (P) => pacco3(R, P, Mb, kind, half, colori) }, ...(c > 0 ? [{ ob: PIANO, z: -99, draw: () => {} }] : [])],
    presa: c > 0 ? uncino(c) : undefined,
    contro: c > 0 ? [PIANO] : [ob, PIANO],
    manica: { len: 110, sopra: true },
    id: 'tav' + side,
  });
  misure('mano' + side, r);
  return r;
}
/** Presa a uncino chiusa solo in parte (`c` da 0 a 1): le dita si chiudono mentre la mano scende. */
const uncino = (c) => ({
  f: SPEC_UNCINO.f.map((x) => ({ da: x.da, a: x.da.map((v, j) => lerp(v, x.a[j], c)) })),
  t: { da: SPEC_UNCINO.t.da, a: SPEC_UNCINO.t.da.map((v, j) => lerp(v, SPEC_UNCINO.t.a[j], c)) },
});
const sopraSpec = () => ({
  f: [0, 1, 2, 3].map((i) => ({ da: POSE.aperta.f[i], a: [0, 78, 90, 55] })),
  t: { da: [56, 14, -36, 0, 0], a: [18, 52, -74, 24, 24] },
});

const sfera = (c) => ({
  f: SPEC_SFERA.f.map((x) => ({ da: x.da, a: x.da.map((v, j) => lerp(v, x.a[j], c)) })),
  t: { da: SPEC_SFERA.t.da, a: SPEC_SFERA.t.da.map((v, j) => lerp(v, SPEC_SFERA.t.a[j], c)) },
});
/** Sfera (limone, carciofo) presa a coppa dall'alto e portata fuori campo. */
function sferaVia(R, Pj, u, side, it, r, cfg) {
  const { ctx } = R;
  const s = uscita(u, cfg);
  const c = [it.x + cfg.verso[0] * s.k, it.y + cfg.verso[1] * s.k, r + s.lift];
  const Ms = M4(c, [0, 0, it.rot]);
  const ob = oggetto({ forma: 'sfera', r }, Ms);
  const base = presaSfera(c, r, cfg.dir);
  const away = V(-cfg.dir[0], -cfg.dir[1], 0).normalize().multiplyScalar((1 - s.a) * 16);
  const Mroot = M4([away.x, away.y, (1 - s.a) * 6]).multiply(base);
  const p = Pj.p(V(...c));
  ombra(ctx, p[0], p[1], r * Pj.S, r * Pj.S, 0, s.lift + r, Pj.S);
  ombraBraccio(ctx, Pj, Mroot, r * 2 + 4 + s.lift);
  const kind = it.kind;
  const cs = ramp(s.a, 0.45, 1);
  const res = manoCU(R, Pj, side, Mroot, POSE.aperta, {
    objs: [{ ob, z: c[2], draw: (P) => {
      const q = P.p(V(...c));
      const k = PROD2[kind];
      prodotto(R.ctx, kind, q[0], q[1] + (k.h * P.S) / 2, P.S, -it.rot * D);
    } }, ...(cs > 0 ? [{ ob: PIANO, z: -99, draw: () => {} }] : [])],
    presa: cs > 0 ? sfera(cs) : undefined,
    contro: cs > 0 ? [PIANO] : [ob, PIANO],
    manica: { len: 110, sopra: true },
    id: 'sf' + side,
  });
  misure('mano' + side, res);
  return res;
}

/** I biscotti: la destra arriva, li prende dall'alto e li tira verso di sé (più vicini, al centro), poi li lascia. */
function scatolaTira(R, Pj, u, d) {
  const { ctx } = R;
  const it = TAVOLA.find((i) => i.id === 'biscotti');
  const half = BISCOTTI;
  const tA = 0.38;
  const tPull = [0.42, 0.78];
  const a = EASE.o3(clamp(u / tA));
  const k = EASE.io(clamp((u - tPull[0]) / (tPull[1] - tPull[0])));
  const rel = EASE.io(clamp((u - 0.86) / 0.22));
  const Mb = M4([it.x + 2 * k, it.y - 14 * k, half[2]], [0, 0, it.rot - 3 * k]);
  const lontano = V(0, 1, 0).transformDirection(Mb.clone().invert());
  const grip = presaTrascina(half, [lontano.x, lontano.y], { gira: 25, dentro: 3.2, lat: 3 });
  const off = M4([(1 - a) * 8 + rel * 6, -(1 - a) * 12 - rel * 4, (1 - a) * 16 + rel * 6]);
  const Mroot = off.clone().multiply(Mb).multiply(grip);
  const ob = oggetto({ forma: 'box', half, round: 0.3 }, Mb);
  const p = Pj.p(V(0, 0, 0).applyMatrix4(Mb));
  ombra(ctx, p[0], p[1], half[0] * Pj.S, half[1] * Pj.S, -it.rot * D, half[2], Pj.S);
  if (u > 0) ombraBraccio(ctx, Pj, Mroot, half[2] * 2 + 6);
  const tiene = a > 0.45 && rel < 0.6;
  const c = ramp(a, 0.45, 1) * (1 - ramp(rel, 0, 0.6));
  const draw = (P) => pacco3(R, P, Mb, 'biscotti', half, { lato: '#D08A2C', sopra: '#E9A23B' });
  if (u <= 0) {
    draw(Pj);
    return null;
  }
  const r = manoCU(R, Pj, 'R', Mroot, POSE.aperta, {
    objs: [{ ob, draw }, ...(tiene ? [{ ob: PIANO, z: -99, draw: () => {} }] : [])],
    presa: tiene ? uncino(c) : undefined,
    contro: tiene ? [PIANO] : [ob, PIANO],
    manica: { len: 110, sopra: true },
    id: 'tavR',
  });
  misure('manoR', r);
  return r;
}


// ─────────────────────────────── 15 · biscotto (dettaglio dall'alto: la finestrella si apre) ───────────────────────────────

/** Finestrella perforata sul coperchio (sistema della scatola, cm): la stessa della grafica stampata. */
const FIN = { x: 9.24, y0: -4.2, y1: 1.8 };
const LF = (FIN.y1 - FIN.y0) / 2;
/** Biscotto vero (visto dall'alto): frollino dorato con bordo più scuro e granella di zucchero. */
function biscottoTop(ctx, x, y, r, seed = 0) {
  ctx.save();
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, '#E9B866');
  g.addColorStop(0.75, '#D49A47');
  g.addColorStop(1, '#B9772F');
  ctx.fillStyle = g;
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const rr2 = r * (1 + 0.03 * Math.sin(a * 5 + seed));
    ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2);
  }
  ctx.fill();
  ctx.fillStyle = 'rgba(255,245,225,0.85)';
  for (let k = 0; k < 7; k++) {
    const a = rand(seed * 13 + k) * Math.PI * 2;
    const d = rand(seed * 7 + k * 3) * r * 0.65;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
/** Coperchio della finestrella: sopra la grafica stampata, sotto il cartoncino grezzo. */
function finestrella(ctx, w, h) {
  ctx.fillStyle = '#F7E3B8';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 3; i++) {
    const cx = w / 2 + (-0.24 + i * 0.24) * 22;
    ctx.fillStyle = '#B9762E';
    ctx.beginPath();
    ctx.arc(cx, h / 2, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7A4A22';
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.arc(cx + (k - 1) * 0.9, h / 2 + ((k % 2) - 0.4) * 0.9, 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // linea tratteggiata della perforazione
  ctx.strokeStyle = 'rgba(150,110,60,0.6)';
  ctx.lineWidth = 0.12;
  ctx.setLineDash([0.4, 0.3]);
  ctx.strokeRect(0.15, 0.15, w - 0.3, h - 0.3);
  ctx.setLineDash([]);
}
function biscotto(R, u, d) {
  const { ctx } = R;
  const S = lerp(37, 40, EASE.io(clamp(u / d)));
  const Pj = projector(W / 2 + 30, 820, S);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(2.4, 2.4);
  ctx.filter = 'blur(1.2px)';
  ctx.drawImage(L.legno, -W / 2 - 260 - L.legno.ox, -H / 2 - 260);
  ctx.restore();
  const half = BISCOTTI;
  const Mb = M4([0, 0, half[2]], [0, 0, 0]);
  const pb = Pj.p(V(0, 0, 0));
  ombra(ctx, pb[0], pb[1], half[0] * S, half[1] * S, 0, half[2], S, 0.3);
  pacco3(R, Pj, Mb, 'biscotti', half, { lato: '#D08A2C', sopra: '#E9A23B' });
  // tempi: la mano arriva (0–tA), l'unghia dell'indice alza il bordo (tA–tB), la finestrella resta su, la mano va via
  const tA = 0.5;
  const tB = 1.15;
  const lift = EASE.io(clamp((u - tA) / (tB - tA)));
  const th = lift * 104 + 6 * EASE.o(clamp((u - tB) / 0.25)) * (1 - EASE.io(clamp((u - tB - 0.25) / 0.3))) * 0;
  const top = half[2] * 2;
  // l'apertura (dentro: vassoio e biscotti veri) compare appena il bordo si stacca
  if (th > 0.5) {
    const c = [[-FIN.x, FIN.y0], [FIN.x, FIN.y0], [FIN.x, FIN.y1], [-FIN.x, FIN.y1]].map(([x, y]) => Pj.p(V(x, y, top)));
    ctx.save();
    ctx.beginPath();
    c.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = '#6B4524';
    ctx.fillRect(0, 0, W, H);
    // vassoio di plastica chiara e una fila di frollini (si vedono anche quelli sotto il bordo)
    const yc = (FIN.y0 + FIN.y1) / 2;
    const tr = Pj.p(V(-FIN.x + 0.6, FIN.y1 - 0.4, top - 2));
    ctx.fillStyle = 'rgba(245,240,230,0.85)';
    rr(ctx, tr[0], tr[1], (2 * FIN.x - 1.2) * S, (FIN.y1 - FIN.y0 - 0.6) * S, 0.8 * S);
    ctx.fill();
    for (let i = -2; i <= 2; i++) {
      const q = Pj.p(V(i * 5.3, yc, top - 1));
      biscottoTop(ctx, q[0], q[1], 2.6 * S, i + 3);
    }
    // ombra del bordo della finestrella sull'interno
    const g = ctx.createLinearGradient(0, c[2][1], 0, c[0][1]);
    g.addColorStop(0, 'rgba(40,20,5,0.55)');
    g.addColorStop(0.35, 'rgba(40,20,5,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  // la finestrella: cerniera sul lato lontano, si alza verso la camera e oltre la verticale
  const Mf = Mb.clone().multiply(M4([0, FIN.y1, half[2] + 0.06], [-th, 0, 0])).multiply(M4([0, -LF, 0]));
  const flap = oggetto({ forma: 'box', half: [FIN.x, LF, 0.06] }, Mf);
  // la scatola come solido vero: cornice attorno alla finestrella + fondo all'altezza dei biscotti (il buco è aperto)
  const [hx, hy, hz] = half;
  const pezzo = (x0, x1, y0, y1, z0, z1) => oggetto({ forma: 'box', half: [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2] },
    Mb.clone().multiply(M4([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2])));
  const box = th > 0.5
    ? [pezzo(-hx, hx, -hy, FIN.y0, -hz, hz), pezzo(-hx, hx, FIN.y1, hy, -hz, hz), pezzo(-hx, -FIN.x, FIN.y0, FIN.y1, -hz, hz),
      pezzo(FIN.x, hx, FIN.y0, FIN.y1, -hz, hz), pezzo(-FIN.x, FIN.x, FIN.y0, FIN.y1, -hz, hz - 1.2)]
    : [oggetto({ forma: 'box', half, round: 0.3 }, Mb)];
  const drawFlap = (P) => box3(R, P, Mf, [FIN.x, LF, 0.06], { pz: finestrella, nz: '#E6D3AE', px: '#D9C29A', nx: '#D9C29A', py: '#D9C29A', ny: '#D9C29A' });
  // mano destra: palmo in giù, indice appena piegato; l'unghia va sotto il bordo vicino e lo accompagna in alto
  const a = EASE.o3(clamp(u / tA));
  // oltre la verticale la finestrella ricade da sola sulla cerniera: il dito la lascia lì e la mano se ne va subito
  const out = EASE.io(clamp((u - 1.0) / 0.55));
  const pitch = lerp(-18, 28, lift) + out * 10;
  const fh = V(-0.32, 0.95, 0).normalize();
  const f = fh.clone().multiplyScalar(Math.cos(pitch * D)).add(V(0, 0, Math.sin(pitch * D)));
  const Z = V(0, 0, -1).multiplyScalar(Math.cos(pitch * D)).add(fh.clone().multiplyScalar(Math.sin(pitch * D)));
  const Y = f.clone().negate();
  const X = Y.clone().cross(Z);
  const Mrot0 = new THREE.Matrix4().makeBasis(X, Y, Z);
  // mano ruotata sul lato dell'indice: l'indice è il dito più basso, medio/anulare/mignolo piegati restano sopra e
  // fuori dalla finestrella che sale (altrimenti la finestrella, alzandosi, entrerebbe nelle altre dita)
  const ROLL = 30 * D;
  const rollA = new THREE.Matrix4().makeRotationAxis(f, ROLL).multiply(Mrot0);
  const rollB = new THREE.Matrix4().makeRotationAxis(f, -ROLL).multiply(Mrot0);
  const xz = (M) => new THREE.Vector3().setFromMatrixColumn(M, 0).z;
  const Mrot = xz(rollA) > xz(rollB) ? rollA : rollB; // destra: indice sul lato −x della mano → +x sale
  // il polpastrello gira attorno al bordo man mano che il bordo si alza: prima preme sopra (la perforazione cede), poi
  // davanti, poi sotto, e infine entra di mezzo centimetro sotto la finestrella. L'angolo dipende da quanto spazio c'è
  // tra bordo e scatola (alzata del bordo = 2·LF·sin θ), così il dito non entra mai nel cartone
  const RT = 0.86;
  const alzata = 2 * LF * Math.sin(th * D);
  const psi = Math.PI - Math.asin(clamp((RT - alzata) / RT, -1, 1));
  const dentro = 0.5 * EASE.io(clamp((th - 16) / 10));
  // sopra il bordo appoggia il polpastrello (più vicino al punto mirato), sotto appoggia l'unghia (più lontano)
  const sz = Math.sin(psi) > 0 ? 0.44 : RT;
  const edge = V(2.2, -LF + RT * Math.cos(psi) + dentro, sz * Math.sin(psi)).applyMatrix4(Mf);
  const target = edge.clone().add(V((1 - a) * 7 + out * 6, -(1 - a) * 12 - out * 10, (1 - a) * 9 + out * 8));
  // mentre si allontana la mano si rilassa: le dita piegate si riaprono in una curva naturale (niente «pistola»)
  const PUNTA = { f: [[0, 22, 30, 16], [0, 58, 76, 40], [0, 66, 84, 46], [0, 72, 88, 48]], t: [30, 44, -66, 14, 10] };
  const RIPOSO = { f: [[0, 20, 28, 16], [0, 28, 36, 20], [0, 34, 42, 24], [0, 40, 48, 28]], t: [26, 30, -50, 10, 8] };
  const rl = EASE.io(clamp((u - 1.0) / 0.45));
  const pose = { f: PUNTA.f.map((r, i) => r.map((v, j) => lerp(v, RIPOSO.f[i][j], rl))), t: PUNTA.t.map((v, j) => lerp(v, RIPOSO.t[j], rl)) };
  ombraBraccio(ctx, Pj, Mrot.clone().setPosition(target), top + 5);
  const r = manoCU(R, Pj, 'R', Mrot, pose, {
    mira: { dito: 0, target },
    appoggio: out < 0.05 ? [flap, ...box] : undefined,
    // il dito sotto la finestrella (prima della verticale) resta coperto da lei; sopra il bordo o oltre la verticale no
    objs: [{ ob: flap, z: Math.sin(psi) < 0 && th < 90 ? V(0, -LF, 0).applyMatrix4(Mf).z + 3 : V(0, 0, 0).applyMatrix4(Mf).z + 0.5, draw: drawFlap }],
    contro: [flap, ...box],
    manica: { len: 80, sopra: true },
    id: 'fin',
  });
  misure('manoR', r);
  if (DBG.cur) DBG.cur.diag = { flap: misura(r.hand, flap), box: misura(r.hand, box), th: +th.toFixed(1) };
  grade(ctx, 0.1, 0.34);
}

// ─────────────────────────────── 16 · morso (mezzo primo piano, seduto al tavolo) ───────────────────────────────

/** Biscotto nella pinza (sistema della mano destra): centro, asse (quaternione), verso del bordo libero. */
const PINZA_R = {
  c: V(-2.031, -6.022, 6.173),
  q: new THREE.Quaternion(0.2659, 0, -0.2117, 0.9405),
  fuori: V(-0.333, -0.387, 0.86),
  r: 3.4,
  h: 0.6,
};
const POSA_PINZA = { f: [[0, 24, 34, 14], POSE.pinza.f[1], POSE.pinza.f[2], POSE.pinza.f[3]], t: [30, 44, -70, 8, 6] };
const SPEC_PINZA = {
  f: [{ da: [0, 24, 34, 14], a: [0, 70, 90, 50] }, { fissa: POSE.pinza.f[1] }, { fissa: POSE.pinza.f[2] }, { fissa: POSE.pinza.f[3] }],
  t: { da: [30, 44, -70, 8, 6], a: [16, 66, -88, 20, 12] },
};
const ML_PINZA = new THREE.Matrix4().compose(PINZA_R.c, PINZA_R.q, V(1, 1, 1));
/** Il biscotto in mano: cilindro dorato; `morso` > 0 toglie una mezzaluna dal bordo libero (verso la bocca). */
function biscottoInMano(R, P, M, morso) {
  const { ctx } = R;
  ctx.save();
  if (morso > 0) {
    // la mezzaluna del morso: due cerchi sul bordo libero (sistema della mano → schermo)
    ctx.beginPath();
    ctx.rect(-W, -H, 3 * W, 3 * H);
    const Mh = M.clone().multiply(ML_PINZA.clone().invert());
    for (const [dx, rr2] of [[-0.9, 1.5], [0.9, 1.4]]) {
      const side = V(0, 1, 0).applyQuaternion(PINZA_R.q).cross(PINZA_R.fuori).normalize();
      const c = PINZA_R.c.clone().add(PINZA_R.fuori.clone().multiplyScalar(PINZA_R.r + 0.5 - 0.6 * morso)).add(side.multiplyScalar(dx)).applyMatrix4(Mh);
      const q = P.p(c);
      ctx.moveTo(q[0] + rr2 * P.S, q[1]);
      ctx.arc(q[0], q[1], rr2 * P.S, 0, Math.PI * 2, true);
    }
    ctx.clip('evenodd');
  }
  cyl3(R, P, M, { r: PINZA_R.r, h: PINZA_R.h, side: '#B9772F', cap: '#DDA552', n: 32 });
  ctx.restore();
}

const TAV = { x0: 0, S0: 20, gy: 3330, cy: H * 0.42 };
const SEDUTO = P({ rootY: -40, root: [2, 0, 0], spine: [4, 0, 0], chest: [5, 0, 0], neck: [5, 0, 0], head: [8, 0, 0], armR: { flex: 40, abd: 12, elbow: 90, twist: -10 }, armL: { flex: 34, abd: 12, elbow: 78 } });
/** Piano del tavolo davanti (bordo a 77 cm) con la tovaglia di lino che scende. */
function tavoloDavanti(ctx, m, conTovaglia = true) {
  ctx.fillStyle = vgrad(ctx, m.y(77), m.y(73), [[0, '#9A7350'], [1, '#7E5B3E']]);
  ctx.fillRect(0, m.y(77) - 4, W, (4 + 4 * m.S));
  if (conTovaglia) {
    ctx.fillStyle = vgrad(ctx, m.y(75), H, [[0, '#EFE8DA'], [1, '#DCD2BF']]);
    ctx.fillRect(0, m.y(75), W, H);
    ctx.strokeStyle = 'rgba(150,120,90,0.18)';
    ctx.lineWidth = 0.4 * m.S;
    for (let x = -W; x < 2 * W; x += 9 * m.S) {
      ctx.beginPath();
      ctx.moveTo(x, m.y(75));
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(0, m.y(75), W, 1.2 * m.S);
  }
}
/** Bersaglio del polso (spazio del personaggio) per avere il bordo libero del biscotto in `E` e la faccia verso `n`. */
function polsoPer(E, n, verso) {
  const nH = V(0, 1, 0).applyQuaternion(PINZA_R.q);
  const oH = PINZA_R.fuori.clone();
  const Fh = new THREE.Matrix4().makeBasis(oH, nH, oH.clone().cross(nH));
  const oW = V(...verso).normalize();
  const nW = V(...n);
  nW.sub(oW.clone().multiplyScalar(nW.dot(oW))).normalize();
  const Fw = new THREE.Matrix4().makeBasis(oW, nW, oW.clone().cross(nW));
  const Rw = Fw.multiply(Fh.transpose());
  const c = V(...E).sub(oW.clone().multiplyScalar(PINZA_R.r));
  const root = c.sub(PINZA_R.c.clone().applyMatrix4(Rw));
  return Rw.setPosition(root);
}
// soluzioni di partenza cercate una volta (errore ≤ 0,014 cm e 0°): biscotto in piano con il bordo verso la bocca;
// in basso, davanti al petto, bordo morsicato verso l'alto
const SEME = { R: { flex: 56, abd: -9, elbow: 103, twist: -30, wrist: 18, wristSide: 35 }, pron: 55 };
const SEME_GIU = { R: { flex: 36, abd: -1, elbow: 47, twist: -40, wrist: 49, wristSide: 27 }, pron: 23 };
const V_BOCCA = [0.05, 0.25, -1];
const V_GIU = [0, 1, -0.2];
/** Asse del biscotto: perpendicolare a `verso`, ruotato di `b` gradi attorno a `verso` (90 = biscotto in piano). */
function asse(verso, b) {
  const o = V(...verso).normalize();
  const x = V(1, 0, 0);
  x.sub(o.clone().multiplyScalar(x.dot(o))).normalize();
  return x.applyAxisAngle(o, b * D);
}
/** Braccio destro con il biscotto: `k` = 0 in basso davanti al petto, 1 alla bocca (bersaglio interpolato). */
function braccioBiscotto(pose, bocca, giu, k) {
  const T0 = polsoPer(giu, asse(V_GIU, 90).toArray(), V_GIU);
  const T1 = polsoPer(bocca, asse(V_BOCCA, 60).toArray(), V_BOCCA);
  const p0 = V().setFromMatrixPosition(T0);
  const p1 = V().setFromMatrixPosition(T1);
  const q = new THREE.Quaternion().setFromRotationMatrix(T0).slerp(new THREE.Quaternion().setFromRotationMatrix(T1), k);
  const T = new THREE.Matrix4().compose(p0.lerp(p1, k), q, V(1, 1, 1));
  const seed = {};
  for (const j of Object.keys(SEME.R)) seed[j] = lerp(SEME_GIU.R[j], SEME.R[j], k);
  return ikBraccio({ ...pose, armR: seed, pronR: lerp(SEME_GIU.pron, SEME.pron, k) }, 'R', T, { iters: 90 });
}
/** Mano destra con il biscotto (aggancio al rig). */
function maniBiscotto(ik, morso, out) {
  return {
    R: aggancio('R', (c) => ({
      pron: ik.pron,
      pose: POSA_PINZA,
      id: 'pinza',
      presa: SPEC_PINZA,
      // il biscotto segue il polso DOPO la pronazione (la radice della mano)
      oggetti: (x) => {
        const Mo = x.wr.matrixWorld.clone().multiply(ML_PINZA);
        const ob = oggetto({ forma: 'cil', r: PINZA_R.r, h: PINZA_R.h }, Mo);
        return [{ ob, draw: (P) => biscottoInMano(c.R, P, Mo, morso) }];
      },
    }), out),
    L: aggancio('L', { pron: -70, pose: POSE.riposo, id: 'libL' }, out),
  };
}

function morso(R, u, d) {
  const { ctx } = R;
  drawLayer(ctx, L.mattinaBlur, TAV, { dx: 0, z: 1 }, 0.4);
  const k = EASE.io(clamp(u / d));
  const cam = { dx: 0, dy: 0, z: lerp(1.0, 1.06, k) };
  const m = mapper(TAV, cam);
  lightCasa(R);
  const X = -4;
  const YAW = 34;
  // il biscotto sale alla bocca (0–0.55), morso a 0.78, poi giù e mastica soddisfatto
  const up = EASE.io(clamp(u / 0.55)) * (1 - EASE.io(clamp((u - 0.95) / 0.5)) * 0.85);
  const bite = clamp((u - 0.74) / 0.08);
  const lean = 1 - EASE.io(clamp((u - 0.95) / 0.6));
  const relax = ramp(u, 1.1, 1.7);
  const pose0 = breathe(P(SEDUTO, { head: [8 + 4 * lean * (1 - relax) - 6 * relax, 0, 2 * relax], chest: [5 + 3 * lean, 0, 0], neck: [5, 0, 0] }), u, 1.3);
  const f0 = fk(pose0);
  const bocca = f0('head', [0, 5.6, 16.6]);
  const basso = [bocca[0] - 2, bocca[1] - 30, bocca[2] + 12];
  const ik = braccioBiscotto(pose0, bocca, basso, up);
  const pose = { ...pose0, armR: ik.arm };
  const { pose: poseL } = constrain(pose, { hands: { L: { pos: [16, 79, 26], w: 1 } } });
  const chew = bite >= 1 ? Math.max(0, Math.sin((u - 0.82) * 15)) * (1 - ramp(u, 1.9, 2.3)) : 0;
  const open = clamp((u - 0.5) / 0.22) * (1 - bite);
  const face =
    u < 0.82
      ? { ...F2.interesse, gaze: [0, -0.35], mouth: { curve: 0.3, open: 0.15 + 0.55 * open, w: 0.85, skew: 0 }, bags: 0 }
      : { ...F2.soddisfatto, gaze: [0.2, 0.05], lid: 0.2 + 0.35 * relax, mouth: { curve: 0.55 + 0.3 * relax, open: 0.08 + 0.22 * chew, w: 0.95, skew: 0.12 }, blush: 0.3 };
  const out = {};
  luca(R, m, X, YAW, { ...poseL, armR: ik.arm, pack: false }, blink(face, u, [1.45]), { groundShadow: false, hands: maniBiscotto(ik, bite, out) });
  tavoloDavanti(ctx, m);
  note({ ikPolso: ik.err.pos, ikAng: ik.err.ang, penMano: out.R?.pen, contatti: out.R?.contatti, visibile: true });
  grade(ctx, 0.2, 0.4);
}


// ─────────────────────────────── 17 · largo (la cucina, in silenzio) ───────────────────────────────

/** Tavolo della cucina visto di fronte: piano, fascia sotto il piano e le due gambe davanti. */
function tavoloLargo(ctx, m, X0, X1) {
  const x0 = m.x(X0);
  const x1 = m.x(X1);
  ctx.save();
  ctx.fillStyle = 'rgba(60,40,25,0.16)';
  ctx.filter = 'blur(10px)';
  ctx.fillRect(x0 - 10, m.y(1.5), x1 - x0 + 20, 5 * m.S);
  ctx.restore();
  for (const X of [X0 + 3, X1 - 8]) {
    ctx.fillStyle = vgrad(ctx, m.x(X), m.x(X + 5), [[0, '#6E4E36'], [1, '#5B3F2C']]);
    ctx.fillRect(m.x(X), m.y(72), 5 * m.S, m.y(0) - m.y(72));
  }
  ctx.fillStyle = '#7A5A40';
  ctx.fillRect(x0 + 2 * m.S, m.y(74), x1 - x0 - 4 * m.S, 6 * m.S);
  ctx.fillStyle = vgrad(ctx, m.y(78), m.y(74), [[0, '#9C7552'], [1, '#86613F']]);
  rr(ctx, x0, m.y(78), x1 - x0, 4 * m.S, 0.8 * m.S);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,240,215,0.35)';
  ctx.fillRect(x0, m.y(78), x1 - x0, 0.7 * m.S);
}
/** Sedia di legno: schienale dietro Luca (prima del personaggio), seduta a 46 cm. */
function sedia(ctx, m, X, parte) {
  ctx.fillStyle = '#7B5838';
  if (parte === 'dietro') {
    for (const dx of [-19, 16]) ctx.fillRect(m.x(X + dx), m.y(98), 3 * m.S, m.y(0) - m.y(98));
    rr(ctx, m.x(X - 20), m.y(98), 39 * m.S, 7 * m.S, 1.5 * m.S);
    ctx.fill();
    ctx.fillStyle = '#6A4A2F';
    ctx.fillRect(m.x(X - 19), m.y(48), 38 * m.S, 3 * m.S);
  }
}
/** La scatola dei biscotti aperta sul tavolo (vista di fronte): finestrella alzata dietro, frollini che si vedono. */
function scatolaAperta(ctx, m, X) {
  ctx.fillStyle = '#D08A2C';
  rr(ctx, m.x(X - 11), m.y(84), 22 * m.S, 6 * m.S, 0.5 * m.S);
  ctx.fill();
  ctx.fillStyle = '#E9A23B';
  ctx.fillRect(m.x(X - 11), m.y(84), 22 * m.S, 1.2 * m.S);
  ctx.save();
  ctx.translate(m.x(X), m.y(84));
  ctx.rotate(-0.08);
  ctx.fillStyle = '#E6D3AE';
  ctx.fillRect(-9.25 * m.S, -6.2 * m.S, 18.5 * m.S, 6 * m.S);
  ctx.restore();
  for (let i = -1; i <= 1; i++) {
    ctx.fillStyle = '#D49A47';
    ctx.beginPath();
    ctx.ellipse(m.x(X + i * 5.3), m.y(84.6), 2.5 * m.S, 0.9 * m.S, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

const GAMBE = { legL: { flex: 86, knee: 84, abd: 6 }, legR: { flex: 86, knee: 86, abd: 4 } };
const SEDUTO_L = P({ rootY: -44, root: [-4, 0, 0], spine: [2, 0, 0], chest: [2, 0, 0], neck: [4, 0, 0], head: [2, 0, 0], armR: { flex: 40, abd: 12, elbow: 90, twist: -10 }, armL: { flex: 34, abd: 12, elbow: 78 }, ...GAMBE });
function largo(R, u, d) {
  const { ctx } = R;
  const k = EASE.io(clamp(u / (d - 0.2)));
  const X = -52;
  const YAW = 8;
  const cam = { dx: X + 4 + lerp(0, 8, k), dy: lerp(-10, 0, k), z: lerp(1.42, 1.0, k) };
  drawLayer(ctx, L.mattina, KIT, cam);
  const m = mapper(KIT, cam);
  lightCasa(R);
  // si appoggia allo schienale, mastica piano, guarda fuori dalla finestra; il biscotto morsicato resta in mano
  const relax = EASE.io(ramp(u, 0.2, 1.4));
  const pose0 = breathe(P(SEDUTO_L, { root: [-4 - 3 * relax, 0, 0], head: [2 - 4 * relax, -8 * relax, 2 * relax], neck: [4, -6 * relax, 0] }), u, 1.2);
  const f0 = fk(pose0);
  const bocca = f0('head', [0, 5.6, 16.6]);
  const basso = [bocca[0] - 2, bocca[1] - 30, bocca[2] + 12];
  const ik = braccioBiscotto(pose0, bocca, basso, 0.04 * Math.sin(u * 1.3));
  const { pose: poseL } = constrain({ ...pose0, armR: ik.arm }, { hands: { L: { pos: [17, 80, 24], w: 1 } } });
  const chew = Math.max(0, Math.sin(u * 13)) * (1 - ramp(u, 1.6, 2.2));
  const face = { ...F2.soddisfatto, gaze: [0.55 * relax, 0.15], lid: 0.25 + 0.2 * relax, mouth: { curve: 0.7, open: 0.06 + 0.18 * chew, w: 0.95, skew: 0.1 }, blush: 0.25 };
  const out = {};
  sedia(ctx, m, X, 'dietro');
  luca(R, m, X, YAW, { ...poseL, armR: ik.arm, pack: false }, blink(face, u, [1.9, 3.6]), { groundShadow: true, shadowRx: 26, hands: maniBiscotto(ik, 1, out) });
  tavoloLargo(ctx, m, X - 50, X + 50);
  scatolaAperta(ctx, m, X + 28);
  note({ ikPolso: ik.err.pos, ikAng: ik.err.ang, penMano: out.R?.pen, contatti: out.R?.contatti, visibile: true });
  grade(ctx, 0.16, 0.38);
}

export const SHOTS = { casa, biscotto, morso, largo };

