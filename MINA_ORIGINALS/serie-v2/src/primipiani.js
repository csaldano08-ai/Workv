/**
 * Primi piani delle mani (serie V2): mano 3D a cinque dita + manica della felpa di Luca + oggetti tenuti, con
 * movimenti a chiavi (posizione e rotazione interpolate, rotazioni con slerp). Tutte le prese passano da `presa`
 * (chiusura fino al contatto) e ogni fotogramma restituisce le misure (penetrazione, contatti).
 */
import { PAL, THREE } from '../../luca-concepts/src/model.js';
import { POSE, copia, drawHand, ikDito, libera, makeHand, misura, place, presa, setPose, mixPose, mira as miraDito, appoggia } from './mani.js';
import { EASE, clamp } from '../../episodio-02/src/kit2.js';

const D = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Matrice rigida da posizione (cm) e rotazione (gradi, ordine dato). */
export function M4(pos = [0, 0, 0], rot = [0, 0, 0], order = 'XYZ') {
  return new THREE.Matrix4().compose(V(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0] * D, rot[1] * D, rot[2] * D, order)), V(1, 1, 1));
}

/**
 * Traccia di una trasformazione rigida: chiavi [t, pos, rot (gradi), ease?, order?] → (u) → Matrix4.
 * L'easing di una chiave vale per il tratto che arriva a quella chiave.
 */
export function traccia(keys, order = 'XYZ') {
  const K = keys.map(([t, p, r, e]) => ({ t, p: V(...p), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0] * D, r[1] * D, r[2] * D, order)), e: e ?? 'io' }));
  return (u) => {
    let i = 0;
    while (i + 1 < K.length && K[i + 1].t <= u) i++;
    const a = K[i];
    const b = K[Math.min(i + 1, K.length - 1)];
    const k = b === a ? 0 : EASE[b.e](clamp((u - a.t) / (b.t - a.t)));
    const p = a.p.clone().lerp(b.p, k);
    const q = a.q.clone().slerp(b.q, k);
    return new THREE.Matrix4().compose(p, q, V(1, 1, 1));
  };
}
/** Traccia di una posa della mano: chiavi [t, posa] (sfumate). */
export function tracciaPosa(keys) {
  return (u) => {
    let i = 0;
    while (i + 1 < keys.length && keys[i + 1][0] <= u) i++;
    const a = keys[i];
    const b = keys[Math.min(i + 1, keys.length - 1)];
    const k = b === a ? 0 : EASE.io(clamp((u - a[0]) / (b[0] - a[0])));
    return mixPose(a[1], b[1], k);
  };
}

/** Manica della felpa dal polso verso il gomito (asse +y della mano), con il polsino più scuro. */
export function manica(R, P, M, { len = 42, r = 4.4, pal = PAL } = {}) {
  const { ctx } = R;
  const a = P.p(V(0, 0.6, 0).applyMatrix4(M));
  const b = P.p(V(0, len, 0).applyMatrix4(M));
  const c = P.p(V(0, 3.4, 0).applyMatrix4(M));
  ctx.save();
  ctx.lineCap = 'butt';
  ctx.strokeStyle = pal.hoodie;
  ctx.lineWidth = 2 * r * P.S;
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.stroke();
  // luce di taglio sul bordo superiore della manica
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const nx = Math.cos(ang - Math.PI / 2);
  const ny = Math.sin(ang - Math.PI / 2);
  ctx.strokeStyle = 'rgba(160,176,214,0.45)';
  ctx.lineWidth = 0.8 * P.S;
  ctx.beginPath();
  ctx.moveTo(a[0] + nx * (r - 0.6) * P.S, a[1] + ny * (r - 0.6) * P.S);
  ctx.lineTo(b[0] + nx * (r - 0.6) * P.S, b[1] + ny * (r - 0.6) * P.S);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(30,38,70,0.28)';
  ctx.beginPath();
  ctx.moveTo(a[0] - nx * (r - 0.6) * P.S, a[1] - ny * (r - 0.6) * P.S);
  ctx.lineTo(b[0] - nx * (r - 0.6) * P.S, b[1] - ny * (r - 0.6) * P.S);
  ctx.stroke();
  // polsino (bordo arrotondato verso la mano)
  ctx.lineCap = 'round';
  ctx.strokeStyle = pal.hoodieShade;
  ctx.lineWidth = 2 * (r + 0.25) * P.S;
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(c[0], c[1]);
  ctx.stroke();
  ctx.restore();
}

const CACHE = {};
/**
 * Mano in primo piano. `objs` = [{ ob (forma per i contatti), z?, draw (P) }]: disegnati tra le dita nell'ordine di
 * profondità. `presa` = spec per `presa`; `ik` = { dito, target (Vector3) }; `contro` = forme solo da misurare.
 * Restituisce { hand, misure }.
 */
export function manoCU(R, P, side, M, pose, { objs = [], presa: spec, ik, contro = [], pal, manica: man = {}, id = '', mira, appoggio } = {}) {
  const key = side + id;
  const hand = CACHE[key] ?? (CACHE[key] = makeHand(side));
  place(hand, M);
  setPose(hand, copia(pose ?? POSE.riposo));
  // `mira` = { dito, target }: la radice si sposta (stessa rotazione di M) finché il polpastrello cade sul bersaglio
  if (mira) {
    const Mr = M.clone();
    Mr.setPosition(0, 0, 0);
    miraDito(hand, mira.dito, pose, Mr, mira.target);
    if (appoggio) appoggia(hand, appoggio);
    M = hand.root.matrix.clone();
  }
  const solidi = objs.map((o) => o.ob).filter(Boolean);
  if (spec && solidi.length) {
    presa(hand, solidi, spec);
    // nessun dito dentro l'oggetto: chi penetra si solleva fino a stare a filo
    for (let i = 0; i < 5; i++) libera(hand, i, solidi);
  }
  let ikErr = null;
  if (ik) ikErr = ikDito(hand, ik.dito, ik.target);
  const tutti = [...solidi, ...contro];
  if (ik && tutti.length) for (let i = 0; i < 5; i++) if (i !== ik.dito) libera(hand, i, tutti);
  // mano libera che passa vicino agli oggetti (avvicinamento): nessun dito dentro
  if (!spec && !ik && tutti.length) for (let i = 0; i < 5; i++) if (!mira || i !== mira.dito) libera(hand, i, tutti);
  const misure = tutti.length ? misura(hand, tutti) : null;
  if (man !== false) manica(R, P, M, man);
  drawHand(R, P, hand, { objs: objs.map((o) => ({ z: o.z ?? o.ob?.M.elements[14] ?? 0, ob: o.ob, draw: () => o.draw(P) })), pal });
  return { hand, misure, ikErr };
}

/**
 * Presa laterale di una scatola (sistema della scatola, semiassi `half`): palmo sul fianco esterno, dita che girano
 * dietro, pollice sul davanti. `alto` = quota del centro del palmo sul fianco, `dietro` = quanto il palmo sta verso il
 * retro, `incl` = inclinazione delle dita (gradi; 0 = dritte verso il retro, 90 = verso l'alto).
 */
export function presaLato(side, half, { alto = 0, dietro = 0.6, incl = 30 } = {}) {
  const s = side === 'R' ? 1 : -1; // destra di Luca → fianco +x della scatola (in soggettiva)
  const a = incl * D;
  const Z = V(-s, 0, 0);
  const Y = V(0, -Math.sin(a), Math.cos(a));
  const X = Y.clone().cross(Z);
  const M = new THREE.Matrix4().makeBasis(X, Y, Z);
  const palmo = V(0, -3.55, 1.47).applyMatrix4(M);
  M.setPosition(s * (half[0] + 0.04) - palmo.x, alto - palmo.y, -dietro - palmo.z);
  return M;
}
export const SPEC_LATO = (chiusa = [0, 82, 92, 55]) => ({
  f: [0, 1, 2, 3].map((i) => ({ da: POSE.aperta.f[i], a: chiusa })),
  t: { da: [56, 14, -36, 0, 0], a: [18, 52, -74, 24, 24] },
});

export { POSE, copia, mixPose };
