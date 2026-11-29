/**
 * Strumenti di animazione: tutto è funzione del tempo (stesso `t`, stesso fotogramma).
 *  - tracce a chiavi con curve di accelerazione;
 *  - cinematica diretta e inversa sullo scheletro di Luca, per tenere i piedi fermi a terra e le mani sugli oggetti.
 */
import { THREE, applyPose, buildSkeleton } from '../../luca-concepts/src/model.js';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => {
  const x = clamp(k);
  return x * x * (3 - 2 * x);
};
/** 0 prima di `a`, 1 dopo `b`, morbido in mezzo. */
export const ramp = (t, a, b) => smooth((t - a) / (b - a));
/** Impulso morbido: sale tra a e b, resta, scende tra c e d. */
export const pulse = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));

export const EASE = {
  lin: (k) => k,
  io: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  i: (k) => k * k,
  o: (k) => 1 - (1 - k) * (1 - k),
  o3: (k) => 1 - Math.pow(1 - k, 3),
  /** supera di poco il valore e torna: assestamento */
  back: (k) => {
    const c = 1.5;
    return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2);
  },
};

/** Interpola numeri, vettori e oggetti annidati (le chiavi mancanti restano quelle dell'altro valore). */
export function mix(a, b, k) {
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * k;
  if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => mix(v, b[i] ?? v, k));
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const out = {};
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
      out[key] = key in a && key in b ? mix(a[key], b[key], k) : key in a ? a[key] : b[key];
    }
    return out;
  }
  return k < 0.5 ? a : b;
}

/** Traccia a chiavi: [[tempo, valore, curva verso questa chiave], ...]. */
export function track(keys) {
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      if (t <= keys[i][0]) {
        const [t0, v0] = keys[i - 1];
        const [t1, v1, e = 'io'] = keys[i];
        return mix(v0, v1, EASE[e]((t - t0) / (t1 - t0)));
      }
    }
    return keys[keys.length - 1][1];
  };
}

/** Curva di Hermite tra due valori con velocità iniziale e finale (per oggetti lasciati andare). */
export function hermite(t, t0, t1, p0, p1, v0 = 0, v1 = 0) {
  const d = t1 - t0;
  const u = clamp((t - t0) / d);
  const u2 = u * u;
  const u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * v0 * d + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * v1 * d;
}

export const ARM = { flex: 0, abd: 6, elbow: 6, twist: 0, wrist: 0, wristSide: 0 };
export const LEG = { flex: 0, abd: 1.5, knee: 0, ankle: 0, toeOut: 8, twist: 0 };
export const arm = (o = {}) => ({ ...ARM, ...o });
export const leg = (o = {}) => ({ ...LEG, ...o });
/** Posa completa (tutte le chiavi presenti): così le interpolazioni sono sempre definite. */
export const fullPose = (p = {}) => ({
  rootX: 0,
  rootY: 0,
  rootZ: 0,
  root: [0, 0, 0],
  spine: [0, 0, 0],
  chest: [0, 0, 0],
  neck: [0, 0, 0],
  head: [0, 0, 0],
  ...p,
  armL: arm(p.armL),
  armR: arm(p.armR),
  legL: leg(p.legL),
  legR: leg(p.legR),
});

// ─────────────────────────────── cinematica ───────────────────────────────

const Js = buildSkeleton();
const deg = (d) => (d * Math.PI) / 180;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** Posizione (cm, spazio del personaggio: x sinistra di Luca, y alto, z davanti) di un punto di un'articolazione. */
export function fk(pose) {
  applyPose(Js, pose, 0);
  return (joint, local = [0, 0, 0]) => {
    const v = Js[joint].localToWorld(V(local[0], local[1], local[2]));
    return [v.x, v.y, v.z];
  };
}

/** Gauss–Newton smorzato con jacobiano numerico: porta `point()` su `target` muovendo i parametri `p`. */
function solve(p, apply, point, target, iters = 14) {
  const n = p.length;
  const m = target.length;
  const res = () => {
    apply(p);
    const q = point();
    return target.map((v, i) => v - q[i]);
  };
  for (let it = 0; it < iters; it++) {
    const r = res();
    if (Math.hypot(...r) < 0.01) break;
    const Jm = [];
    for (let j = 0; j < n; j++) {
      const old = p[j];
      p[j] = old + 0.4;
      apply(p);
      const q1 = point();
      p[j] = old - 0.4;
      apply(p);
      const q0 = point();
      p[j] = old;
      Jm.push(q1.map((v, i) => (v - q0[i]) / 0.8));
    }
    // (JᵀJ + λI) Δ = Jᵀ r
    const A = [];
    const bv = [];
    for (let a = 0; a < n; a++) {
      A.push([]);
      for (let c = 0; c < n; c++) {
        let s = 0;
        for (let i = 0; i < m; i++) s += Jm[a][i] * Jm[c][i];
        A[a].push(s + (a === c ? 0.02 : 0));
      }
      let s = 0;
      for (let i = 0; i < m; i++) s += Jm[a][i] * r[i];
      bv.push(s);
    }
    const d = gauss(A, bv);
    for (let j = 0; j < n; j++) p[j] += clamp(d[j], -25, 25);
  }
  const r = res();
  return Math.hypot(...r);
}

function gauss(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let piv = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[piv][i])) piv = r;
    [M[i], M[piv]] = [M[piv], M[i]];
    const d = M[i][i] || 1e-9;
    for (let c = i; c <= n; c++) M[i][c] /= d;
    for (let r = 0; r < n; r++) {
      if (r === i) continue;
      const f = M[r][i];
      for (let c = i; c <= n; c++) M[r][c] -= f * M[i][c];
    }
  }
  return M.map((row) => row[n]);
}

/**
 * Applica i vincoli a una posa:
 *  - `feet.L / feet.R`: { ankle: [x, y, z], pitch } → caviglia nel punto dato, piede inclinato di `pitch` gradi
 *    (positivo = punta in giù);
 *  - `hands.L / hands.R`: { pos: [x, y, z], w } → palmo nel punto dato, con peso `w` (0 = posa a chiavi, 1 = vincolo).
 * Restituisce la posa corretta e gli scarti residui in centimetri.
 */
export function constrain(pose, { feet = {}, hands = {} } = {}) {
  const out = { ...pose };
  const err = {};
  applyPose(Js, pose, 0);
  for (const s of ['L', 'R']) {
    const k = s === 'L' ? 1 : -1;
    const f = feet[s];
    if (f) {
      const l = { ...pose['leg' + s] };
      const hip = Js['hip' + s];
      const kn = Js['kn' + s];
      const an = Js['an' + s];
      const p = [Math.max(l.flex, 12), l.abd, Math.max(l.knee, 24)];
      const apply = (q) => {
        hip.rotation.set(deg(-q[0]), deg(k * (l.twist ?? 0)), deg(k * q[1]));
        kn.rotation.set(deg(Math.max(0, q[2])), 0, 0);
        hip.updateMatrixWorld(true);
      };
      const point = () => {
        const v = an.getWorldPosition(V());
        return [v.x, v.y, v.z];
      };
      err['foot' + s] = solve(p, apply, point, f.ankle);
      l.flex = p[0];
      l.abd = p[1];
      l.knee = Math.max(0, p[2]);
      // piede: inclinazione voluta rispetto al pavimento
      const toe = Js['toe' + s];
      const heel = Js['heel' + s];
      const want = -23.5 * Math.sin(deg(f.pitch ?? 0));
      const a = [l.ankle ?? 0];
      solve(
        a,
        (q) => {
          an.rotation.set(deg(-q[0]), deg(k * (l.toeOut ?? 8)), 0);
          an.updateMatrixWorld(true);
        },
        () => [toe.getWorldPosition(V()).y - heel.getWorldPosition(V()).y],
        [want],
        10,
      );
      l.ankle = a[0];
      out['leg' + s] = l;
    }
    const h = hands[s];
    if (h && h.w > 0.001) {
      const a = { ...pose['arm' + s] };
      const sh = Js['sh' + s];
      const el = Js['el' + s];
      const wr = Js['wr' + s];
      // quattro parametri per tre vincoli: la soluzione resta vicina alla posa a chiavi (minimi quadrati smorzati)
      const p = [a.flex, a.abd, Math.max(a.elbow, 8), a.twist ?? 0];
      const apply = (q) => {
        sh.rotation.set(deg(-q[0]), deg(k * q[3]), deg(k * q[1]));
        el.rotation.set(deg(-Math.max(0, q[2])), 0, 0);
        sh.updateMatrixWorld(true);
      };
      const local = h.local ?? [0, -4.6, 1.5];
      const point = () => {
        const v = wr.localToWorld(V(local[0], local[1], local[2]));
        return [v.x, v.y, v.z];
      };
      const e = solve(p, apply, point, h.pos);
      if (h.w > 0.999) err['hand' + s] = e;
      a.flex = lerp(a.flex, p[0], h.w);
      a.abd = lerp(a.abd, p[1], h.w);
      a.elbow = lerp(a.elbow, Math.max(0, p[2]), h.w);
      a.twist = lerp(a.twist ?? 0, p[3], h.w);
      out['arm' + s] = a;
    }
  }
  return { pose: out, err };
}

/** Punto dello spazio del personaggio → scena (X orizzontale, Y altezza, q profondità verso la camera). */
export function toStage(p, originX, yaw) {
  const c = Math.cos(deg(yaw));
  const s = Math.sin(deg(yaw));
  return [originX + p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
}
/** Punto della scena → spazio del personaggio. */
export function toChar(P, originX, yaw) {
  const c = Math.cos(deg(yaw));
  const s = Math.sin(deg(yaw));
  const dx = P[0] - originX;
  return [dx * c - P[2] * s, P[1], dx * s + P[2] * c];
}

/** Espressioni: valori completi, per poterle sfumare una nell'altra. */
export const FACE = {
  neutra: { browL: [0, 0], browR: [0, 0], lid: 0.08, gaze: [0, 0], mouth: { curve: 0.3, open: 0, w: 1, skew: 0 }, bags: 0, blush: 0, head: [0, 0, 0] },
  stanca: { browL: [1.1, -0.9], browR: [1.1, -0.9], lid: 0.5, gaze: [0, -0.4], mouth: { curve: -0.25, open: 0, w: 0.8, skew: 0 }, bags: 1, blush: 0, head: [0, 0, 0] },
  sospiro: { browL: [1.4, -1.1], browR: [1.4, -1.1], lid: 0.78, gaze: [0, -0.6], mouth: { curve: -0.2, open: 0.42, w: 0.6, skew: 0 }, bags: 1, blush: 0, head: [0, 0, 0] },
  cerca: { browL: [1.6, 1.2], browR: [1.6, 1.2], lid: 0.1, gaze: [0, 0], mouth: { curve: -0.1, open: 0, w: 0.75, skew: 0 }, bags: 1, blush: 0, head: [0, 0, 0] },
  dubbio: { browL: [2.5, 1.8], browR: [-1.4, 0.3], lid: 0.16, gaze: [0, 0.3], mouth: { curve: -0.45, open: 0, w: 0.7, skew: 0.7 }, bags: 1, blush: 0, head: [0, 0, 0] },
  rinuncia: { browL: [1.2, -0.6], browR: [1.2, -0.6], lid: 0.42, gaze: [0, -0.3], mouth: { curve: -0.5, open: 0, w: 0.85, skew: 0.2 }, bags: 1, blush: 0, head: [0, 0, 0] },
  interesse: { browL: [1.5, 1.3], browR: [1.5, 1.3], lid: 0.2, gaze: [0, -0.7], mouth: { curve: 0.25, open: 0, w: 0.9, skew: 0 }, bags: 0.6, blush: 0, head: [0, 0, 0] },
};
/** Battito di ciglia: palpebra chiusa attorno agli istanti dati (durata circa 0,2 s). */
export function blink(face, t, times) {
  let k = 0;
  for (const b of times) k = Math.max(k, pulse(t, b - 0.07, b, b + 0.03, b + 0.13));
  return k > 0 ? { ...face, lid: lerp(face.lid, 1.12, k) } : face;
}
