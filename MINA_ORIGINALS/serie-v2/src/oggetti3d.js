/**
 * Oggetti di scena 3D (serie V2): telefono, scatole, buste, barattoli, posate… Ogni oggetto ha la stessa forma per
 * il disegno e per i contatti (mani.js → `oggetto`), così una presa che «tocca» nel calcolo tocca anche a schermo.
 * Proiezione ortografica del rig: una faccia piana diventa una trasformazione affine esatta (etichette e schermate
 * vere si disegnano sulla faccia senza deformazioni).
 */
import { THREE } from '../../luca-concepts/src/model.js';
import { oggetto } from './mani.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const LUCE = V(-0.45, 0.62, 0.64).normalize();

export function mat(pos = [0, 0, 0], rot = [0, 0, 0], order = 'XYZ') {
  const m = new THREE.Matrix4();
  m.compose(V(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2], order)), V(1, 1, 1));
  return m;
}
export const mul = (...ms) => ms.reduce((a, b) => a.clone().multiply(b));
/** Matrice da assi: `y` e `z` (approssimato) → base ortonormale destra; `pos` facoltativa. */
export function basis(y, z, pos = [0, 0, 0]) {
  const Y = V(...y).normalize();
  const Z0 = V(...z);
  const Z = Z0.sub(Y.clone().multiplyScalar(Z0.dot(Y))).normalize();
  const X = Y.clone().cross(Z);
  const m = new THREE.Matrix4().makeBasis(X, Y, Z);
  m.setPosition(...pos);
  return m;
}

/** Trasformazione affine del contesto: (u, v) in cm sulla faccia → schermo. ex, ey = assi della faccia (locali). */
export function faceTransform(ctx, P, M, origin, ex, ey, dpr = 1) {
  const o = P.p(V(...origin).applyMatrix4(M));
  const a = V(...ex).transformDirection(M).multiplyScalar(Math.hypot(...ex));
  const b = V(...ey).transformDirection(M).multiplyScalar(Math.hypot(...ey));
  ctx.setTransform(dpr * a.x * P.S, -dpr * a.y * P.S, dpr * b.x * P.S, -dpr * b.y * P.S, dpr * o[0], dpr * o[1]);
}
const shadeOf = (n) => 0.72 + 0.28 * Math.max(0, n.dot(LUCE));

function hull(pts) {
  pts = pts.map((p) => [p[0], p[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [];
  for (const q of pts) {
    while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
    lo.push(q);
  }
  const up = [];
  for (const q of pts.reverse()) {
    while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop();
    up.push(q);
  }
  return [...lo.slice(0, -1), ...up.slice(0, -1)];
}
function poly(ctx, pts) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
}
/** Contorno di un rettangolo arrotondato (centro 0, semiassi hx, hy, raggio r) a quota z, in coordinate locali. */
function rrPts(hx, hy, r, z, n = 6) {
  const out = [];
  const c = [[hx - r, hy - r, 0], [-hx + r, hy - r, 90], [-hx + r, -hy + r, 180], [hx - r, -hy + r, 270]];
  for (const [cx, cy, a0] of c) for (let i = 0; i <= n; i++) {
    const a = ((a0 + (90 * i) / n) * Math.PI) / 180;
    out.push([cx + r * Math.cos(a), cy + r * Math.sin(a), z]);
  }
  return out;
}
const proj = (P, M, pts) => pts.map((p) => P.p(V(...p).applyMatrix4(M)));

/**
 * Lastra arrotondata (telefono, tagliere, vassoio): rettangolo hx × hy con angoli r, spessore 2·hz lungo z locale.
 * `front(ctx)` disegna la faccia +z in coordinate (u, v) cm con origine nell'angolo in alto a sinistra.
 */
export function slab(R, P, M, { hx, hy, hz, r = 0.6, side = '#23252B', face = '#2E3038', back = '#2A2C33', front, rearPaint }) {
  const ctx = R.ctx;
  const top = proj(P, M, rrPts(hx, hy, r, hz));
  const bot = proj(P, M, rrPts(hx, hy, r, -hz));
  ctx.save();
  ctx.fillStyle = side;
  poly(ctx, hull([...top, ...bot]));
  ctx.fill();
  const n = V(0, 0, 1).transformDirection(M);
  const facing = n.z >= 0;
  const pts = facing ? top : bot;
  poly(ctx, pts);
  ctx.fillStyle = facing ? face : back;
  ctx.fill();
  const k = shadeOf(facing ? n : n.clone().negate());
  ctx.fillStyle = `rgba(20,16,30,${((1 - k) * 0.9).toFixed(3)})`;
  ctx.fill();
  ctx.restore();
  if (facing && front) {
    ctx.save();
    faceTransform(ctx, P, M, [-hx, hy, hz], [1, 0, 0], [0, -1, 0], R.dpr);
    front(ctx, n.z);
    ctx.restore();
  }
  if (!facing && rearPaint) {
    ctx.save();
    faceTransform(ctx, P, M, [hx, hy, -hz], [-1, 0, 0], [0, -1, 0], R.dpr);
    rearPaint(ctx, -n.z);
    ctx.restore();
  }
  return { z: V(0, 0, 0).applyMatrix4(M).z };
}

/** Scatola: facce visibili ombreggiate; `faces` = { px, nx, py, ny, pz, nz } colori o funzioni (ctx, w, h). */
export function box3(R, P, M, half, faces, base = '#ddd') {
  const ctx = R.ctx;
  const [hx, hy, hz] = half;
  const F = [
    ['pz', [0, 0, 1], [-hx, hy, hz], [1, 0, 0], [0, -1, 0], 2 * hx, 2 * hy],
    ['nz', [0, 0, -1], [hx, hy, -hz], [-1, 0, 0], [0, -1, 0], 2 * hx, 2 * hy],
    ['px', [1, 0, 0], [hx, hy, hz], [0, 0, -1], [0, -1, 0], 2 * hz, 2 * hy],
    ['nx', [-1, 0, 0], [-hx, hy, -hz], [0, 0, 1], [0, -1, 0], 2 * hz, 2 * hy],
    ['py', [0, 1, 0], [-hx, hy, -hz], [1, 0, 0], [0, 0, 1], 2 * hx, 2 * hz],
    ['ny', [0, -1, 0], [-hx, -hy, hz], [1, 0, 0], [0, 0, -1], 2 * hx, 2 * hz],
  ];
  for (const [key, nl, o, ex, ey, w, h] of F) {
    const n = V(...nl).transformDirection(M);
    if (n.z <= 0.001) continue;
    ctx.save();
    faceTransform(ctx, P, M, o, ex, ey, R.dpr);
    const f = faces[key] ?? base;
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    if (typeof f === 'function') f(ctx, w, h);
    else {
      ctx.fillStyle = f;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.fillStyle = `rgba(20,16,30,${((1 - shadeOf(n)) * 0.95).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
    // spigolo chiaro sottile (bordo della faccia)
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 0.08;
    ctx.strokeRect(0, 0, w, h);
    ctx.restore();
  }
}

/** Cilindro lungo y (barattolo, bicchiere, manico): fianco come involucro, tappo visibile come ellisse proiettata. */
export function cyl3(R, P, M, { r, h, side = '#ccc', cap = '#eee', capBottom, n = 28, alpha = 1, label, tappi = true }) {
  const ctx = R.ctx;
  const ring = (y) => {
    const o = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      o.push([r * Math.cos(a), y, r * Math.sin(a)]);
    }
    return o;
  };
  const top = proj(P, M, ring(h));
  const bot = proj(P, M, ring(-h));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = side;
  poly(ctx, hull([...top, ...bot]));
  ctx.fill();
  // sfumatura laterale: il lato lontano dalla luce più scuro
  const ax = V(0, 1, 0).transformDirection(M);
  const c0 = P.p(V(0, 0, 0).applyMatrix4(M));
  const perp = [-(-ax.y), -ax.x];
  const pl = Math.hypot(...perp) || 1;
  const g = ctx.createLinearGradient(c0[0] - (perp[0] / pl) * r * P.S, c0[1] - (perp[1] / pl) * r * P.S, c0[0] + (perp[0] / pl) * r * P.S, c0[1] + (perp[1] / pl) * r * P.S);
  g.addColorStop(0, 'rgba(255,255,255,0.16)');
  g.addColorStop(0.45, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(20,16,30,0.24)');
  ctx.fillStyle = g;
  ctx.fill();
  if (label) label(ctx);
  const up = ax.y * 1 + 0; // il tappo superiore si vede se l'asse punta verso la camera o in alto
  const nTop = V(0, 1, 0).transformDirection(M);
  const capPts = nTop.z >= 0 ? top : bot;
  // `tappi`: false = nessun tappo, 'su' / 'giu' = solo quello in cima o in fondo all'asse (pezzi di un tubo continuo)
  const ok = tappi === true || (tappi === 'su' && nTop.z >= 0) || (tappi === 'giu' && nTop.z < 0);
  if (ok && Math.abs(nTop.z) > 0.02) {
    poly(ctx, capPts);
    ctx.fillStyle = nTop.z >= 0 ? cap : capBottom ?? cap;
    ctx.fill();
  }
  ctx.restore();
  void up;
}

// ─────────────────────────────── definizioni (forma per i contatti + disegno) ───────────────────────────────

/** Telefono: 7,2 × 14,8 × 0,85 cm, schermo con le proporzioni dell'app (390×844). */
export const TELEFONO = { forma: 'box', half: [3.6, 7.4, 0.42], round: 0.42 };
export function telefono(R, P, M, screen) {
  const S = TELEFONO.half;
  return slab(R, P, M, {
    hx: S[0], hy: S[1], hz: S[2], r: 1.0, side: '#1F2127', face: '#15161B', back: '#2B2E36',
    front: (ctx, nz) => {
      // vetro nero, schermo 6,64 × 14,36 (390:844), isola in alto
      const w = 6.64;
      const h = w * (844 / 390);
      const x = (2 * S[0] - w) / 2;
      const y = (2 * S[1] - h) / 2;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 0.75);
      ctx.clip();
      if (screen) {
        ctx.translate(x, y);
        ctx.scale(w / 390, h / 844);
        screen(ctx, 390, 844);
      } else {
        ctx.fillStyle = '#BFE3C8';
        ctx.fillRect(x, y, w, h);
      }
      ctx.restore();
      ctx.fillStyle = '#0B0B0E';
      ctx.beginPath();
      ctx.roundRect(S[0] - 1.05, y + 0.28, 2.1, 0.6, 0.3);
      ctx.fill();
      // riflesso del vetro
      ctx.fillStyle = `rgba(255,255,255,${0.05 + 0.05 * nz})`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w * 0.55, y);
      ctx.lineTo(x, y + h * 0.42);
      ctx.closePath();
      ctx.fill();
    },
    rearPaint: (ctx) => {
      ctx.fillStyle = '#3A3E48';
      ctx.beginPath();
      ctx.roundRect(0.6, 0.6, 2.6, 2.6, 0.8);
      ctx.fill();
      ctx.fillStyle = '#0D0E12';
      for (const [x, y] of [[1.35, 1.35], [2.45, 1.35], [1.35, 2.45]]) {
        ctx.beginPath();
        ctx.arc(x, y, 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  });
}
export const objTelefono = (M) => oggetto(TELEFONO, M);
