/**
 * Mani V2 di Luca — scheletro 3D a cinque dita (stesso stile «soft» del rig approvato, stesse tinte della pelle).
 *
 * Unità: centimetri. Sistema della mano = sistema del polso (`wr` del rig): le dita escono verso −y, il palmo guarda
 * +z, il pollice sta dal lato +k·x (k = +1 mano sinistra, −1 destra). La pronazione si applica al polso (ordine YXZ),
 * prima della flessione, come nell'avambraccio vero.
 *
 * Ogni dito ha tre falangi (MCP, PIP, DIP) con flessione e divaricazione; il pollice ha la base a due gradi di
 * libertà più rotazione, poi MCP e IP. Le prese si risolvono «chiudendo fino al contatto» contro la forma esatta
 * dell'oggetto (funzioni distanza): nessun dito entra nell'oggetto e ogni falange che lo tocca lo tocca davvero.
 * `misura()` restituisce penetrazione e contatti per i controlli fotogramma per fotogramma.
 */
import { PAL, THREE, applyPose as _applyPose, buildSkeleton as _buildSkeleton } from '../../luca-concepts/src/model.js';
import { paint } from '../../luca-concepts/src/draw2d.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const D = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

/** Dita: base (MCP) nel sistema della mano per k = +1, raggio alla base, lunghezze delle falangi, apertura naturale. */
export const DITA = [
  { nome: 'indice', base: [2.2, -5.95, 0.15], r: 0.8, L: [2.4, 1.5, 1.25], apre: 6 },
  { nome: 'medio', base: [0.75, -6.15, 0.15], r: 0.83, L: [2.65, 1.7, 1.3], apre: 1 },
  { nome: 'anulare', base: [-0.7, -5.95, 0.15], r: 0.79, L: [2.45, 1.6, 1.25], apre: -3.5 },
  { nome: 'mignolo', base: [-2.05, -5.45, 0.15], r: 0.7, L: [1.95, 1.25, 1.05], apre: -10 },
];
export const POLLICE = { base: [1.55, -1.5, 0.55], r: [1.05, 0.95, 0.88, 0.82], L: [2.5, 2.0, 1.75] };
const RT = 0.88; // rastremazione verso la punta

/** Pose di riferimento (gradi). Dita: [divaricazione, MCP, PIP, DIP]; pollice: [apertura, elevazione, rotazione, MCP, IP]. */
export const POSE = {
  riposo: { f: [[0, 16, 20, 9], [0, 20, 26, 11], [0, 24, 30, 13], [0, 28, 34, 15]], t: [40, 24, -48, 6, 8] },
  pinza: { f: [[0, 38, 52, 22], [0, 52, 70, 34], [0, 64, 82, 44], [0, 72, 88, 48]], t: [22, 58, -82, 14, 8] },
  gancio: { f: [[0, 10, 85, 55], [0, 10, 88, 58], [0, 10, 88, 58], [0, 12, 86, 56]], t: [40, 26, -48, 6, 8] },
  aperta: { f: [[4, 2, 3, 1], [1, 2, 3, 1], [-2, 2, 3, 1], [-5, 3, 4, 2]], t: [52, 18, -40, 2, 4] },
  pugno: { f: [[-3, 82, 98, 62], [-1, 86, 100, 64], [1, 88, 100, 64], [3, 90, 98, 60]], t: [10, 52, -78, 36, 40] },
  indica: { f: [[0, 4, 6, 3], [0, 74, 96, 58], [1, 80, 98, 60], [3, 84, 96, 58]], t: [12, 48, -76, 30, 34] },
  rilassata_giu: { f: [[0, 10, 16, 8], [0, 14, 22, 10], [0, 18, 26, 12], [0, 22, 30, 14]], t: [28, 26, -58, 8, 10] },
};
export const copia = (p) => ({ f: p.f.map((a) => [...a]), t: [...p.t] });
export function mixPose(a, b, w) {
  return { f: a.f.map((x, i) => x.map((v, j) => lerp(v, b.f[i][j], w))), t: a.t.map((v, j) => lerp(v, b.t[j], w)) };
}

// ─────────────────────────────── scheletro ───────────────────────────────

export function makeHand(side = 'L') {
  const k = side === 'L' ? 1 : -1;
  const root = new THREE.Object3D();
  root.matrixAutoUpdate = false;
  const node = (parent, x, y, z, order = 'ZXY') => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    o.rotation.order = order;
    parent.add(o);
    return o;
  };
  const f = DITA.map((d) => {
    const mcp = node(root, k * d.base[0], d.base[1], d.base[2]);
    const pip = node(mcp, 0, -d.L[0], 0);
    const dip = node(pip, 0, -d.L[1], 0);
    const rt = d.r * RT;
    const tip = node(dip, 0, -(d.L[2] - rt), 0);
    return { d, mcp, pip, dip, tip, r: [d.r, d.r * 0.96, d.r * 0.92, rt] };
  });
  const cmc = node(root, k * POLLICE.base[0], POLLICE.base[1], POLLICE.base[2]);
  const tmcp = node(cmc, 0, -POLLICE.L[0], 0);
  const tip_ = node(tmcp, 0, -POLLICE.L[1], 0);
  const ttip = node(tip_, 0, -(POLLICE.L[2] - POLLICE.r[3]), 0);
  const hand = { side, k, root, f, t: { cmc, mcp: tmcp, ip: tip_, tip: ttip, r: POLLICE.r }, pose: copia(POSE.riposo) };
  setPose(hand, hand.pose);
  return hand;
}

/** Posiziona la mano: `M` = matrice mondo del polso (o della radice, nei primi piani). */
export function place(hand, M) {
  hand.root.matrix.copy(M);
  hand.root.matrixWorldNeedsUpdate = true;
  hand.root.updateMatrixWorld(true);
}

export function setPose(hand, pose) {
  const k = hand.k;
  hand.pose = pose;
  pose.f.forEach((a, i) => {
    const F = hand.f[i];
    F.mcp.rotation.set(-a[1] * D, 0, k * (F.d.apre + a[0]) * D);
    F.pip.rotation.set(-a[2] * D, 0, 0);
    F.dip.rotation.set(-a[3] * D, 0, 0);
  });
  const t = pose.t;
  hand.t.cmc.rotation.set(-t[1] * D, k * t[2] * D, k * t[0] * D);
  hand.t.mcp.rotation.set(-t[3] * D, 0, 0);
  hand.t.ip.rotation.set(-t[4] * D, 0, 0);
  hand.root.updateMatrixWorld(true);
}

const W = (o, c = [0, 0, 0]) => o.localToWorld(V(c[0], c[1], c[2]));
/** Segmenti (capsule) di un dito o del pollice in coordinate mondo: [a, b, ra, rb]. */
function segs(hand, i) {
  if (i < 4) {
    const F = hand.f[i];
    const p = [W(F.mcp), W(F.pip), W(F.dip), W(F.tip)];
    return [[p[0], p[1], F.r[0], F.r[1]], [p[1], p[2], F.r[1], F.r[2]], [p[2], p[3], F.r[2], F.r[3]]];
  }
  const T = hand.t;
  const p = [W(T.cmc), W(T.mcp), W(T.ip), W(T.tip)];
  return [[p[0], p[1], T.r[0], T.r[1]], [p[1], p[2], T.r[1], T.r[2]], [p[2], p[3], T.r[2], T.r[3]]];
}
/** Polpastrello (punto della superficie palmare della punta) — dove il dito tocca lo schermo. */
export function polpastrello(hand, i) {
  if (i < 4) {
    const F = hand.f[i];
    return W(F.tip, [0, -F.r[3] * 0.55, F.r[3] * 0.8]);
  }
  const T = hand.t;
  return W(T.tip, [0, -T.r[3] * 0.55, T.r[3] * 0.8]);
}
/** Punta vera (estremità della capsula). */
export function punta(hand, i) {
  if (i < 4) return W(hand.f[i].tip, [0, -hand.f[i].r[3], 0]);
  return W(hand.t.tip, [0, -hand.t.r[3], 0]);
}

/** Punti di campionamento del palmo (superficie palmare e bordo), per la penetrazione palmo/oggetto. */
const PALM_SAMPLES = [];
for (const x of [-2.4, -0.8, 0.8, 2.4]) for (const y of [-1.6, -3.4, -5.2]) PALM_SAMPLES.push([x, y, 1.25]);
for (const y of [-1.6, -3.4, -5.2]) PALM_SAMPLES.push([2.9, y, 0.3], [-2.9, y, 0.3]);

// ─────────────────────────────── oggetti (distanze esatte) ───────────────────────────────

/**
 * Oggetto rigido: `M` matrice mondo, `sdf(p)` distanza (cm) in coordinate dell'oggetto. Forme: box arrotondato
 * (`half`, `round`), cilindro lungo y (`r`, `h`), sfera (`r`), capsula lungo y (`r`, `h`).
 */
export function oggetto(def, M) {
  const o = { ...def, M: M.clone(), Mi: M.clone().invert() };
  const s = def.forma;
  if (s === 'box') {
    const [hx, hy, hz] = def.half;
    const rr = def.round ?? 0;
    o.sdf = (p) => {
      const qx = Math.abs(p.x) - (hx - rr);
      const qy = Math.abs(p.y) - (hy - rr);
      const qz = Math.abs(p.z) - (hz - rr);
      const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0));
      return out + Math.min(Math.max(qx, qy, qz), 0) - rr;
    };
  } else if (s === 'cil') {
    o.sdf = (p) => {
      const dx = Math.hypot(p.x, p.z) - def.r;
      const dy = Math.abs(p.y) - def.h;
      return Math.min(Math.max(dx, dy), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
    };
  } else if (s === 'sfera') {
    o.sdf = (p) => p.length() - def.r;
  } else if (s === 'capsula') {
    o.sdf = (p) => Math.hypot(p.x, p.y - clamp(p.y, -def.h, def.h), p.z) - def.r;
  } else if (s === 'unione') {
    const parts = def.parti.map((d) => oggetto(d, M.clone().multiply(d.M ?? new THREE.Matrix4())));
    o.parti = parts;
    o.sdf = (p) => {
      const w = p.clone().applyMatrix4(o.M);
      return Math.min(...parts.map((q) => q.sdf(w.clone().applyMatrix4(q.Mi))));
    };
  }
  o.dist = (w) => o.sdf(w.clone().applyMatrix4(o.Mi));
  return o;
}

/** Distanza con segno (cm) di una capsula dall'oggetto: < 0 = penetra. */
function segDist(obj, a, b, ra, rb, n = 6) {
  let m = 1e9;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = a.clone().lerp(b, t);
    m = Math.min(m, obj.dist(p) - lerp(ra, rb, t));
  }
  return m;
}
function fingerDist(hand, i, objs, from = 0) {
  let m = 1e9;
  const S = segs(hand, i);
  for (let j = from; j < S.length; j++) for (const o of objs) m = Math.min(m, segDist(o, ...S[j]));
  return m;
}

/**
 * Presa «chiudi fino al contatto». `spec.f[i]` = { da, a } (pose di partenza e di arrivo del dito, [div, MCP, PIP,
 * DIP]) oppure { fissa: [...] }; `spec.t` = { da, a } (pollice, 5 valori) oppure { fissa }. Fasi per ogni dito:
 * tutta la catena finché una falange tocca; poi solo PIP+DIP; poi solo DIP. Il margine lascia la pelle a filo.
 */
export function presa(hand, objs, spec, margin = 0.02) {
  objs = Array.isArray(objs) ? objs : [objs];
  const pose = copia(hand.pose);
  const bis = (fn) => {
    // fn(c) applica la posa al parametro c e restituisce la distanza minima
    if (fn(1) >= margin) return 1;
    let lo = 0;
    if (fn(0) < margin) {
      // la posa di partenza tocca già: si apre all'indietro (c < 0) finché è libera
      lo = null;
      for (let c = -0.1; c >= -1.001; c -= 0.1) if (fn(c) >= margin) {
        lo = c;
        break;
      }
      if (lo === null) {
        fn(0);
        return 0;
      }
    }
    let hi = 1;
    for (let it = 0; it < 14; it++) {
      const m = (lo + hi) / 2;
      if (fn(m) >= margin) lo = m;
      else hi = m;
    }
    fn(lo);
    return lo;
  };
  spec.f.forEach((s, i) => {
    if (!s) return;
    if (s.fissa) {
      pose.f[i] = [...s.fissa];
      setPose(hand, pose);
      return;
    }
    const a = s.da;
    const b = s.a;
    const cur = [...a];
    const put = () => {
      pose.f[i] = [...cur];
      setPose(hand, pose);
    };
    // fase 1: tutta la catena
    bis((c) => {
      for (let j = 0; j < 4; j++) cur[j] = lerp(a[j], b[j], c);
      put();
      return fingerDist(hand, i, objs);
    });
    // fase 2: PIP e DIP (la falange prossimale è ferma)
    const p0 = [...cur];
    bis((c) => {
      cur[2] = lerp(p0[2], b[2], c);
      cur[3] = lerp(p0[3], b[3], c);
      put();
      return fingerDist(hand, i, objs, 1);
    });
    const p1 = [...cur];
    bis((c) => {
      cur[3] = lerp(p1[3], b[3], c);
      put();
      return fingerDist(hand, i, objs, 2);
    });
  });
  if (spec.t) {
    if (spec.t.fissa) {
      pose.t = [...spec.t.fissa];
      setPose(hand, pose);
    } else {
      const a = spec.t.da;
      const b = spec.t.a;
      bis((c) => {
        pose.t = a.map((v, j) => lerp(v, b[j], c));
        setPose(hand, pose);
        return fingerDist(hand, 4, objs);
      });
      // poi solo IP (la punta si appoggia)
      const p0 = [...pose.t];
      bis((c) => {
        pose.t[4] = lerp(p0[4], b[4] + 20, c);
        setPose(hand, pose);
        return fingerDist(hand, 4, objs, 2);
      });
    }
  }
  setPose(hand, pose);
  return pose;
}

/**
 * Cinematica inversa di un dito (0–3) o del pollice (4): porta il polpastrello sul punto `target` (mondo).
 * Dita: incognite divaricazione, MCP, PIP (DIP = 0,7·PIP). Restituisce lo scarto residuo in cm.
 */
export function ikDito(hand, i, target, iters = 24) {
  const pose = copia(hand.pose);
  const get = () => (i < 4 ? [pose.f[i][0], pose.f[i][1], pose.f[i][2]] : [pose.t[0], pose.t[1], pose.t[3]]);
  const set = (q) => {
    if (i < 4) pose.f[i] = [clamp(q[0], -15, 15), clamp(q[1], -15, 92), clamp(q[2], 0, 105), clamp(q[2], 0, 105) * 0.7];
    else pose.t = [clamp(q[0], 0, 70), clamp(q[1], 0, 75), pose.t[2], clamp(q[2], -10, 60), pose.t[4]];
    setPose(hand, pose);
  };
  const tip = () => polpastrello(hand, i);
  let q = get();
  let e = 0;
  for (let it = 0; it < iters; it++) {
    set(q);
    const p = tip();
    const r = [target.x - p.x, target.y - p.y, target.z - p.z];
    e = Math.hypot(...r);
    if (e < 0.01) break;
    const J = [];
    for (let j = 0; j < 3; j++) {
      const q2 = [...q];
      q2[j] += 0.5;
      set(q2);
      const p2 = tip();
      J.push([(p2.x - p.x) / 0.5, (p2.y - p.y) / 0.5, (p2.z - p.z) / 0.5]);
    }
    // passo smorzato: dq = Jᵀ (J Jᵀ + λ²I)⁻¹ r
    const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) A[a][b] = J.reduce((s, c) => s + c[a] * c[b], 0) + (a === b ? 1e-4 : 0);
    const inv = inv3(A);
    const y = [0, 1, 2].map((a) => inv[a][0] * r[0] + inv[a][1] * r[1] + inv[a][2] * r[2]);
    q = q.map((v, j) => v + clamp(J[j][0] * y[0] + J[j][1] * y[1] + J[j][2] * y[2], -15, 15));
  }
  set(q);
  const p = tip();
  return Math.hypot(target.x - p.x, target.y - p.y, target.z - p.z);
}
function inv3(m) {
  const [a, b, c] = m[0];
  const [d, e, f] = m[1];
  const [g, h, i] = m[2];
  const A = e * i - f * h;
  const B = -(d * i - f * g);
  const C = d * h - e * g;
  const det = a * A + b * B + c * C || 1e-9;
  return [
    [A / det, -(b * i - c * h) / det, (b * f - c * e) / det],
    [B / det, (a * i - c * g) / det, -(a * f - c * d) / det],
    [C / det, -(a * h - b * g) / det, (a * e - b * d) / det],
  ];
}

/**
 * Posiziona la radice della mano (orientamento `Mrot`, solo rotazione) in modo che il polpastrello del dito `i` nella
 * posa `pose` cada su `target`; poi rifinisce con la cinematica inversa del dito. Restituisce lo scarto finale.
 */
export function mira(hand, i, pose, Mrot, target) {
  place(hand, Mrot);
  setPose(hand, copia(pose));
  const p = polpastrello(hand, i);
  const M = Mrot.clone();
  M.elements[12] += target.x - p.x;
  M.elements[13] += target.y - p.y;
  M.elements[14] += target.z - p.z;
  place(hand, M);
  setPose(hand, copia(pose));
  return ikDito(hand, i, target);
}

/**
 * Il pollice (o un dito) non deve entrare negli oggetti: se penetra, si solleva (elevazione / meno flessione) fino a
 * stare a filo. Restituisce la distanza finale (≥ 0 se libero).
 */
export function libera(hand, i, objs, margin = 0.02) {
  objs = Array.isArray(objs) ? objs : [objs];
  const pose = copia(hand.pose);
  let d = fingerDist(hand, i, objs);
  for (let it = 0; it < 40 && d < margin; it++) {
    if (i === 4) {
      pose.t[1] = Math.min(90, pose.t[1] + 1.5);
      pose.t[3] = Math.max(-10, pose.t[3] - 0.8);
    } else {
      pose.f[i][1] = Math.max(-20, pose.f[i][1] - 1.5);
      pose.f[i][2] = Math.max(0, pose.f[i][2] - 1);
    }
    setPose(hand, pose);
    d = fingerDist(hand, i, objs);
  }
  return d;
}

/**
 * Primi piani: se una falange entra nell'oggetto, sposta tutta la mano lungo la normale della superficie (gradiente
 * della distanza) quanto basta per stare a filo. Restituisce lo spostamento applicato (cm).
 */
export function appoggia(hand, objs, margin = 0.0) {
  objs = Array.isArray(objs) ? objs : [objs];
  let tot = 0;
  for (let it = 0; it < 8; it++) {
    let worst = null;
    for (let i = 0; i < 5; i++) for (const sg of segs(hand, i)) for (let j = 0; j <= 6; j++) {
      const p = sg[0].clone().lerp(sg[1], j / 6);
      const r = lerp(sg[2], sg[3], j / 6);
      for (const o of objs) {
        const d = o.dist(p) - r;
        if (d < margin && (!worst || d < worst.d)) worst = { d, p, o };
      }
    }
    if (!worst) break;
    const e = 0.01;
    const g = V(
      worst.o.dist(worst.p.clone().add(V(e, 0, 0))) - worst.o.dist(worst.p.clone().add(V(-e, 0, 0))),
      worst.o.dist(worst.p.clone().add(V(0, e, 0))) - worst.o.dist(worst.p.clone().add(V(0, -e, 0))),
      worst.o.dist(worst.p.clone().add(V(0, 0, e))) - worst.o.dist(worst.p.clone().add(V(0, 0, -e))),
    ).normalize();
    const sh = margin - worst.d + 0.002;
    const M = hand.root.matrix.clone();
    M.elements[12] += g.x * sh;
    M.elements[13] += g.y * sh;
    M.elements[14] += g.z * sh;
    const pose = hand.pose;
    place(hand, M);
    setPose(hand, pose);
    tot += sh;
  }
  return tot;
}

/** Controllo: penetrazione minima (cm, < 0 = dentro) e falangi a contatto (≤ 0,15 cm) di dita, pollice e palmo. */
export function misura(hand, objs) {
  objs = Array.isArray(objs) ? objs : [objs];
  let pen = 1e9;
  let contatti = 0;
  const per = [];
  for (let i = 0; i < 5; i++) {
    let m = 1e9;
    for (const s of segs(hand, i)) {
      const d = Math.min(...objs.map((o) => segDist(o, ...s)));
      m = Math.min(m, d);
      if (d <= 0.15) contatti++;
    }
    per.push(+m.toFixed(3));
    pen = Math.min(pen, m);
  }
  let palmo = 1e9;
  for (const c of PALM_SAMPLES) {
    const w = W(hand.root, [hand.k * c[0], c[1], c[2]]);
    palmo = Math.min(palmo, ...objs.map((o) => o.dist(w)));
  }
  return { pen: +pen.toFixed(3), contatti, dita: per, palmo: +palmo.toFixed(3) };
}

// ─────────────────────────────── disegno ───────────────────────────────

/** Proiettore ortografico compatibile con il rig (x a destra, y in alto, z verso la camera). */
export function projector(cx, cy, S) {
  const p = (v) => [cx + v.x * S, cy - v.y * S, v.z];
  const ell = (obj, c, r, rotZ = 0) => {
    const m = obj.matrixWorld;
    const e = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)].map((a) => {
      if (rotZ) a.applyAxisAngle(V(0, 0, 1), rotZ);
      return a.transformDirection(m);
    });
    // transformDirection normalizza: le scale non servono (le matrici sono rigide)
    let qxx = 0;
    let qxy = 0;
    let qyy = 0;
    for (let i = 0; i < 3; i++) {
      const rr = r[i] * r[i];
      qxx += rr * e[i].x * e[i].x;
      qxy += rr * e[i].x * e[i].y;
      qyy += rr * e[i].y * e[i].y;
    }
    const tr = qxx + qyy;
    const det = qxx * qyy - qxy * qxy;
    const d = Math.sqrt(Math.max(0, (tr * tr) / 4 - det));
    const l1 = tr / 2 + d;
    const l2 = tr / 2 - d;
    const ang = Math.abs(qxy) < 1e-9 ? (qxx >= qyy ? 0 : Math.PI / 2) : Math.atan2(l1 - qxx, qxy);
    const w = obj.localToWorld(V(c[0], c[1], c[2]));
    const s = p(w);
    return { t: 'ell', x: s[0], y: s[1], rx: Math.sqrt(l1) * S, ry: Math.sqrt(Math.max(l2, 0.0001)) * S, rot: -ang, z: w.z };
  };
  const pt = (obj, c) => p(obj.localToWorld(V(c[0], c[1], c[2])));
  const inv = (x, y, z) => V((x - cx) / S, (cy - y) / S, z);
  return { p, ell, pt, S, inv };
}
/** Aggiunge l'inversa a un proiettore del rig (draw2d) ricavandola da due punti. */
export function withInv(P) {
  if (P.inv) return P;
  const o = P.p(V(0, 0, 0));
  return { ...P, inv: (x, y, z) => V((x - o[0]) / P.S, (o[1] - y) / P.S, z) };
}

function traceShape(c, s) {
  c.beginPath();
  if (s.t === 'ell') c.ellipse(s.x, s.y, Math.max(0.1, s.rx), Math.max(0.1, s.ry), s.rot || 0, 0, Math.PI * 2);
  else if (s.t === 'cap') {
    const a = Math.atan2(s.y2 - s.y1, s.x2 - s.x1);
    const px = Math.cos(a + Math.PI / 2);
    const py = Math.sin(a + Math.PI / 2);
    c.moveTo(s.x1 + px * s.r1, s.y1 + py * s.r1);
    c.lineTo(s.x2 + px * s.r2, s.y2 + py * s.r2);
    c.arc(s.x2, s.y2, s.r2, a + Math.PI / 2, a - Math.PI / 2, true);
    c.lineTo(s.x1 - px * s.r1, s.y1 - py * s.r1);
    c.arc(s.x1, s.y1, s.r1, a - Math.PI / 2, a + Math.PI / 2, true);
    c.closePath();
  }
}
const dilate = (s, d) => (s.t === 'ell' ? { ...s, rx: s.rx + d, ry: s.ry + d } : { ...s, r1: s.r1 + d, r2: s.r2 + d });
const capOf = (P, a, b, ra, rb) => {
  const A = P.p(a);
  const B = P.p(b);
  return { t: 'cap', x1: A[0], y1: A[1], r1: ra * P.S, x2: B[0], y2: B[1], r2: rb * P.S, z1: A[2], z2: B[2] };
};

/** Gruppi disegnabili della mano (palmo, pollice, quattro dita) con la profondità per l'ordinamento. */
export function gruppi(hand, P, pal = PAL) {
  const k = hand.k;
  const R = hand.root;
  const palm = [
    P.ell(R, [0, -0.9, 0], [2.6, 1.6, 1.5]),
    P.ell(R, [k * 0.15, -3.55, 0], [3.25, 3.0, 1.45]),
    P.ell(R, [k * 0.1, -5.35, 0.05], [3.15, 1.15, 1.15]),
    P.ell(R, [k * -1.9, -3.0, 0.4], [1.3, 2.4, 1.1]),
  ];
  const out = [{ nome: 'palmo', shapes: palm, z: W(R, [0, -3.5, 0]).z, r: 3.2 }];
  const T = hand.t;
  const ts = segs(hand, 4).map(([a, b, ra, rb]) => capOf(P, a, b, ra, rb));
  const thenar = P.ell(T.cmc, [0, -1.15, 0.1], [1.45, 1.9, 1.15]);
  out.push({ nome: 'pollice', shapes: [thenar, ...ts], z: (W(T.mcp).z + W(T.ip).z) / 2 + 0.4, r: 0.95, unghia: T });
  hand.f.forEach((F, i) => {
    const sh = segs(hand, i).map(([a, b, ra, rb]) => capOf(P, a, b, ra, rb));
    out.push({ nome: F.d.nome, shapes: sh, z: (W(F.pip).z + W(F.dip).z) / 2 + 0.4, r: F.d.r, unghia: F });
  });
  return out;
}

function layerFor(R, key) {
  if (!R[key]) {
    const c = document.createElement('canvas');
    c.width = R.w;
    c.height = R.h;
    R[key] = c;
  }
  return R[key];
}

/**
 * Disegna la mano (e gli oggetti che le stanno davanti o dietro) nell'ordine di profondità. `objs` = [{ z, draw }].
 * Le pieghe tra le dita: un alone scuro sottile disegnato solo sopra le parti della mano già dipinte.
 */
export function drawHand(R, P, hand, { objs = [], pal = PAL, pieghe = true, unghie = true, alpha = 1 } = {}) {
  const S = P.S;
  const G = gruppi(hand, P, pal);
  let items;
  const solidi = objs.filter((o) => o.ob);
  if (solidi.length) {
    // dita che avvolgono: ogni falange sta davanti o dietro all'oggetto secondo l'occlusione vera (raggio verso la camera)
    const dietro = (sh) => {
      const c = sh.t === 'ell' ? [sh.x, sh.y] : [(sh.x1 + sh.x2) / 2, (sh.y1 + sh.y2) / 2];
      const z = sh.t === 'ell' ? sh.z : (sh.z1 + sh.z2) / 2;
      const w = P.inv(c[0], c[1], z);
      for (let t = 0.3; t < 14; t += 0.35) {
        w.z = z + t;
        if (solidi.some((o) => o.ob.dist(w) < -0.05)) return true;
      }
      return false;
    };
    const back = [];
    const front = [];
    for (const g of G) {
      const b = g.shapes.filter((sh) => dietro(sh));
      const f = g.shapes.filter((sh) => !b.includes(sh));
      if (b.length) back.push({ ...g, shapes: b, mano: true, unghia: f.length ? null : g.unghia });
      if (f.length) front.push({ ...g, shapes: f, mano: true });
    }
    back.sort((a, b) => a.z - b.z);
    front.sort((a, b) => a.z - b.z);
    items = [...back, ...solidi.sort((a, b) => a.z - b.z), ...front];
  } else {
    items = [...G.map((g) => ({ ...g, mano: true })), ...objs];
    items.sort((a, b) => a.z - b.z);
  }
  const shade = pal.skinShade;
  const crease = pal.skinCrease ?? '#C9805F';
  const d = clamp(S * 0.07, 0.5, 2.6);
  let layer = null;
  let lc = null;
  let R2 = null;
  let bb = null;
  let first = true;
  const open = () => {
    layer = layerFor(R, '_manoLayer');
    lc = layer.getContext('2d');
    lc.setTransform(1, 0, 0, 1, 0, 0);
    lc.clearRect(0, 0, layer.width, layer.height);
    lc.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
    R2 = { ...R, ctx: lc };
    bb = [1e9, 1e9, -1e9, -1e9];
    first = true;
  };
  const grow = (shapes) => {
    for (const s of shapes) {
      const pts = s.t === 'ell' ? [[s.x, s.y, Math.max(s.rx, s.ry)]] : [[s.x1, s.y1, s.r1], [s.x2, s.y2, s.r2]];
      for (const [x, y, r] of pts) {
        bb[0] = Math.min(bb[0], x - r - 40);
        bb[1] = Math.min(bb[1], y - r - 40);
        bb[2] = Math.max(bb[2], x + r + 40);
        bb[3] = Math.max(bb[3], y + r + 40);
      }
    }
  };
  const flush = () => {
    if (!layer) return;
    const dpr = R.dpr;
    const x0 = clamp(Math.floor(bb[0] * dpr), 0, R.w);
    const y0 = clamp(Math.floor(bb[1] * dpr), 0, R.h);
    const x1 = clamp(Math.ceil(bb[2] * dpr), 0, R.w);
    const y1 = clamp(Math.ceil(bb[3] * dpr), 0, R.h);
    if (x1 > x0 && y1 > y0) {
      R.ctx.save();
      R.ctx.setTransform(1, 0, 0, 1, 0, 0);
      R.ctx.globalAlpha = alpha;
      R.ctx.drawImage(layer, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
      R.ctx.restore();
    }
    layer = null;
  };
  for (const it of items) {
    if (!it.mano) {
      flush();
      it.draw();
      continue;
    }
    if (!layer) open();
    grow(it.shapes);
    if (pieghe && !first && S >= 4) {
      lc.save();
      lc.globalCompositeOperation = 'source-atop';
      lc.fillStyle = crease;
      lc.globalAlpha = S >= 10 ? 0.75 : 0.5;
      for (const s of it.shapes) {
        traceShape(lc, dilate(s, d));
        lc.fill();
      }
      lc.restore();
    }
    const kk = clamp((0.3 * it.r * S) / 12, 0.08, 0.9);
    paint(R2, it.shapes, pal.skin, { shadeColor: shade, lightColor: pal.skinLight, shadeScale: kk });
    first = false;
    if (unghie && it.unghia && S >= 12) nail(lc, P, it.unghia, pal, it.nome === 'pollice' ? POLLICE.L[2] : it.unghia.d.L[2]);
  }
  flush();
  return G;
}

/** Unghia sul dorso della falange distale, visibile solo se il dorso guarda la camera. */
function nail(c, P, F, pal, len) {
  const dip = F.dip ?? F.ip;
  const r = (F.r[3] ?? F.r[2]) * 1.0;
  const n = V(0, 0, -1).transformDirection(dip.matrixWorld);
  if (n.z < 0.12) return;
  const e = P.ell(dip, [0, -len * 0.64, -r * 0.72], [r * 0.62, len * 0.3, 0.1]);
  c.save();
  c.globalAlpha = clamp((n.z - 0.12) * 3, 0, 1);
  c.fillStyle = pal.nail ?? '#F9D7C2';
  c.strokeStyle = pal.skinShade;
  c.lineWidth = Math.max(0.6, P.S * 0.025);
  traceShape(c, e);
  c.fill();
  c.globalAlpha *= 0.55;
  c.stroke();
  c.restore();
}

// ─────────────────────────────── aggancio al rig di Luca ───────────────────────────────

/**
 * Aggancio `opts.hands[s]` per drawLuca. `cfg(c)` (o oggetto) → {
 *   pron (gradi), pose (posa della mano), oggetti(ctx) → [{ ob (forma per i contatti), z?, draw(P) }],
 *   presa (spec di `presa`), ik: { dito, target(ctx) → Vector3 mondo }, contro(ctx) → [forme solo da misurare],
 *   z(ctx) → profondità dell'intero braccio (facoltativa), pal }.
 * Nel contesto: hand, P (con inversa), view (matrice del personaggio → mondo della scena), J.
 * Le misure (penetrazione, contatti, scarto IK) finiscono in `out`.
 */
const HANDS = {};
export function aggancio(side, cfg, out = {}) {
  return (c) => {
    const { wr, R, S, J } = c;
    const P = withInv(c.P);
    const conf = typeof cfg === 'function' ? cfg(c) : cfg;
    wr.rotation.order = 'YXZ';
    wr.rotation.y = (conf.pron ?? 0) * D;
    wr.updateMatrixWorld(true);
    const key = side + (conf.id ?? '');
    const hand = HANDS[key] ?? (HANDS[key] = makeHand(side));
    place(hand, wr.matrixWorld);
    setPose(hand, copia(conf.pose ?? POSE.riposo));
    const ctx = { ...c, P, hand, view: J.view.matrixWorld };
    const objs = conf.oggetti ? conf.oggetti(ctx) : [];
    const solidi = objs.map((o) => o.ob).filter(Boolean);
    if (conf.presa && solidi.length) {
      presa(hand, solidi, conf.presa);
      // come nei primi piani: un dito che resta dentro l'oggetto (dita fisse della presa) si solleva a filo
      for (let i = 0; i < 5; i++) libera(hand, i, solidi);
    }
    // una o più dita guidate (es. medio sul punto d'appoggio, poi pollice adagiato): in ordine, lo scarto peggiore
    const iks = conf.ik ? [].concat(conf.ik) : [];
    if (iks.length) out[side + '_ik'] = Math.max(...iks.map((k) => +ikDito(hand, k.dito, k.target(ctx)).toFixed(3)));
    const contro = [...solidi, ...(conf.contro ? conf.contro(ctx) : [])];
    if (contro.length) {
      if (iks.length) for (let i = 0; i < 5; i++) if (!iks.some((k) => k.dito === i)) libera(hand, i, contro);
      out[side] = misura(hand, contro);
    }
    out[side + '_hand'] = hand;
    return {
      hand,
      z: conf.z?.(ctx),
      draw: () => {
        if (S < 2.2) return; // troppo piccola: resta la manica
        drawHand(R, P, hand, { objs: objs.filter((o) => !o.sopraManica).map((o) => ({ z: o.z ?? o.ob?.M.elements[14] ?? 0, ob: o.ob, draw: () => o.draw(P) })), pal: conf.pal });
      },
      after: () => {
        for (const o of objs.filter((o) => o.sopraManica)) o.draw(P);
      },
    };
  };
}

// ─────────────────────────────── braccio: posizione E orientamento della mano ───────────────────────────────

let _Js = null;
function solve6(A, b) {
  const n = b.length;
  const M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    const d = M[c][c] || 1e-12;
    for (let r = 0; r < n; r++) if (r !== c) {
      const f = M[r][c] / d;
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((r, i) => r[n] / (r[i] || 1e-12));
}
const LIM = [[-40, 175], [-15, 160], [-85, 85], [0, 150], [-80, 80], [-35, 35], [-110, 110]];
/**
 * Pronazione: a 0 il palmo guarda avanti con il braccio lungo il fianco (supinazione completa). La pronazione vera
 * gira il palmo verso il corpo e poi indietro: per la sinistra è negativa, per la destra positiva (fino a ~180°).
 */
const LIM_PRON = { L: [-185, 25], R: [-25, 185] };
/**
 * Cinematica inversa del braccio con orientamento: porta il sistema del polso (radice della mano, pronazione compresa)
 * sulla matrice `target` (spazio del personaggio, yaw 0). Incognite: spalla (flex, abd, twist), gomito, polso
 * (flessione, deviazione) e pronazione. Restituisce { arm, pron, err: { pos (cm), ang (gradi) } }.
 */
export function ikBraccio(pose, side, target, { iters = 60, wAng = 9 } = {}) {
  _Js = _Js ?? _buildSkeleton();
  const J = _Js;
  const k = side === 'L' ? 1 : -1;
  _applyPose(J, { ...pose }, 0);
  const sh = J['sh' + side];
  const el = J['el' + side];
  const wr = J['wr' + side];
  wr.rotation.order = 'YXZ';
  const a0 = pose['arm' + side] ?? {};
  let q = [a0.flex ?? 0, a0.abd ?? 6, a0.twist ?? 0, a0.elbow ?? 6, a0.wrist ?? 0, a0.wristSide ?? 0, pose['pron' + side] ?? 0];
  const set = (v) => {
    sh.rotation.set(-v[0] * D, k * v[2] * D, k * v[1] * D);
    el.rotation.set(-v[3] * D, 0, 0);
    wr.rotation.set(-v[4] * D, v[6] * D, k * v[5] * D);
    sh.updateMatrixWorld(true);
  };
  const tp = new THREE.Vector3().setFromMatrixPosition(target);
  const tq = new THREE.Quaternion().setFromRotationMatrix(target);
  const err = () => {
    const p = new THREE.Vector3().setFromMatrixPosition(wr.matrixWorld);
    const cq = new THREE.Quaternion().setFromRotationMatrix(wr.matrixWorld);
    const dq = tq.clone().multiply(cq.clone().invert());
    if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w);
    const ang = 2 * Math.acos(clamp(dq.w, -1, 1));
    const s = Math.sqrt(1 - dq.w * dq.w) || 1;
    const rv = [(dq.x / s) * ang, (dq.y / s) * ang, (dq.z / s) * ang];
    return [tp.x - p.x, tp.y - p.y, tp.z - p.z, rv[0] * wAng, rv[1] * wAng, rv[2] * wAng];
  };
  let e = null;
  for (let it = 0; it < iters; it++) {
    set(q);
    e = err();
    if (Math.hypot(...e) < 0.02) break;
    const Jc = [];
    for (let j = 0; j < 7; j++) {
      const q2 = [...q];
      q2[j] += 0.4;
      set(q2);
      const e2 = err();
      Jc.push(e2.map((v, i) => -(v - e[i]) / 0.4));
    }
    const A = [];
    for (let a = 0; a < 6; a++) {
      A.push([]);
      for (let b = 0; b < 6; b++) A[a].push(Jc.reduce((s, c) => s + c[a] * c[b], 0) + (a === b ? 0.05 : 0));
    }
    const y = solve6(A, e);
    q = q.map((v, j) => { const L = j === 6 ? LIM_PRON[side] : LIM[j]; return clamp(v + clamp(Jc[j].reduce((s, c, i) => s + c * y[i], 0), -12, 12), L[0], L[1]); });
  }
  set(q);
  e = err();
  const arm = { ...a0, flex: q[0], abd: q[1], twist: q[2], elbow: q[3], wrist: q[4], wristSide: q[5] };
  return { arm, pron: q[6], err: { pos: +Math.hypot(e[0], e[1], e[2]).toFixed(3), ang: +((Math.hypot(e[3], e[4], e[5]) / wAng) / D).toFixed(2) } };
}

/** Matrice mondo (spazio del personaggio) di un punto del corpo, per costruire i bersagli: es. davanti al petto. */
export function frameCorpo(pose, joint, pos = [0, 0, 0], rot = [0, 0, 0], order = 'XYZ') {
  _Js = _Js ?? _buildSkeleton();
  _applyPose(_Js, { ...pose }, 0);
  const m = new THREE.Matrix4().compose(V(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0] * D, rot[1] * D, rot[2] * D, order)), V(1, 1, 1));
  return _Js[joint].matrixWorld.clone().multiply(m);
}
