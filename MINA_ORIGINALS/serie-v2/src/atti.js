/**
 * Azioni riutilizzabili della serie V2 con le mani a cinque dita: mani a riposo, spinta del carrello (presa vera
 * attorno alla barra), oggetti tenuti in mano. Il corpo resta quello approvato (camminata con passi veri, vincoli dei
 * piedi); cambia il braccio, risolto con posizione E orientamento del polso (`ikBraccio`), e la mano (`aggancio`).
 */
import { THREE } from '../../luca-concepts/src/model.js';
import { POSE, aggancio, ikBraccio, oggetto } from './mani.js';
import { cyl3, mat } from './oggetti3d.js';
import { breathe, constrain, makeWalk, toChar, note, feetDbg, luca } from '../../episodio-02/src/kit2.js';
import { CART, SUP, drawCart } from '../../episodio-02/src/super.js';
import { prodotto } from './prodotti.js';

const D = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

export const WRAP = (to) => [0, 1, 2, 3].map((i) => ({ da: POSE.aperta.f[i], a: to }));

// ─────────────────────────────── mani a riposo ───────────────────────────────

/** Mani rilassate (braccia lungo i fianchi o in movimento libero): cinque dita, pollice morbido. */
export function maniLibere(out = {}, { L = {}, R = {} } = {}) {
  const cfg = (o, d) => ({ pron: o.pron ?? d, pose: o.pose ?? POSE.rilassata_giu, id: o.id ?? 'libera' });
  // palmo verso la coscia: pronazione di circa 95° (negativa a sinistra)
  return { L: aggancio('L', cfg(L, -95), out), R: aggancio('R', cfg(R, 95), out) };
}

// ─────────────────────────────── barra (manico del carrello) ───────────────────────────────

/** Barra davanti alle falangi prossimali (sistema della mano): la stessa della tavola delle prese. */
export const BARRA_LOC = [0, -7.7, 2.25];
export const R_BARRA = 1.6;
export const SPEC_BARRA = { f: WRAP([0, 90, 110, 80]), t: { da: [50, 20, -40, 0, 0], a: [6, 60, -80, 40, 40] } };

/**
 * Radice della mano (spazio del personaggio) per una presa dall'alto su una barra: palmo sopra la barra, dita in
 * avanti che girano attorno. `p` punto della barra, `along` asse, `fwd` verso cui puntano le dita, `pitch` gradi.
 */
export function radiceBarra(p, along, fwd, pitch = 20) {
  const A = V(...along).normalize();
  const F = V(...fwd);
  F.sub(A.clone().multiplyScalar(F.dot(A))).normalize();
  const Dn = V(0, -1, 0);
  Dn.sub(A.clone().multiplyScalar(Dn.dot(A))).sub(F.clone().multiplyScalar(Dn.dot(F))).normalize();
  const a = pitch * D;
  const fingers = F.clone().multiplyScalar(Math.cos(a)).add(Dn.clone().multiplyScalar(Math.sin(a)));
  const palmN = Dn.clone().multiplyScalar(Math.cos(a)).sub(F.clone().multiplyScalar(Math.sin(a)));
  const Y = fingers.clone().negate();
  const Z = palmN;
  const X = Y.clone().cross(Z);
  const M = new THREE.Matrix4().makeBasis(X, Y, Z);
  const off = V(...BARRA_LOC).applyMatrix4(M);
  M.setPosition(p[0] - off.x, p[1] - off.y, p[2] - off.z);
  return M;
}

/** Matrice di un cilindro (asse y locale) tra due punti. */
function cilTra(a, b) {
  const A = V(...a);
  const B = V(...b);
  const c = A.clone().add(B).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize());
  return { M: new THREE.Matrix4().compose(c, q, V(1, 1, 1)), h: A.distanceTo(B) / 2 };
}

/**
 * Luca che spinge il carrello: come `cartPush` dell'EP02 (stessa camminata e stessi piedi), ma le braccia arrivano
 * alla barra con posizione e orientamento e le mani la stringono a cinque dita. Restituisce lo stato al tempo locale.
 */
export function spinta({ V: vel = 105, tStop = 40, dStop, t0 = 0, X0 = 0, yaw = 80, handle = 44, larg = 15, pitch = 30, tilt = 28 }) {
  // la barra non è vista esattamente di punta: ruotata di `tilt` gradi mostra la sua lunghezza e tutte e due le prese
  const st = Math.sin(tilt * D);
  const ct = Math.cos(tilt * D);
  const walk = makeWalk({ V: vel, tStop, dStop: dStop ?? vel * tStop, t0 });
  const dir = Math.sign(Math.sin(yaw * D));
  let prev = null;
  return (u, extra = {}) => {
    const w = walk.state(u);
    const X = X0 + Math.sin(yaw * D) * w.d;
    const hx = X + dir * handle;
    const base = walk.body(u, {
      chest: [9, 0, 0],
      spine: [5, 0, 0],
      neck: [0, 0, 0],
      head: extra.head ?? [2, 0, 0],
      armR: { flex: 40, abd: 10, elbow: 40, twist: -10 },
      armL: { flex: 40, abd: 10, elbow: 40, twist: -10 },
    });
    const { pose: p1, err } = constrain(breathe(base, u), { feet: w.feet });
    const pose = { ...p1 };
    const ik = {};
    const pron = {};
    const along = sub(toChar([hx + st * dir, 0, ct], X, yaw), toChar([hx, 0, 0], X, yaw));
    const fwd = sub(toChar([hx + dir, 0, 0], X, yaw), toChar([hx, 0, 0], X, yaw));
    for (const s of ['L', 'R']) {
      // stessa convenzione dell'EP02: la sinistra a −larg·dir sul piano della scena
      const zz = (s === 'L' ? -1 : 1) * larg * dir;
      const pc = toChar([hx + st * zz * dir, CART.handleY, ct * zz], X, yaw);
      const Mr = radiceBarra(pc, along, fwd, pitch);
      // si riparte dalla soluzione del fotogramma prima (continuità), se c'è
      // (al primo fotogramma: palmo già girato in giù, così la soluzione parte dal lato giusto)
      const seed0 = { ...pose, ['pron' + s]: s === 'L' ? -140 : 140 };
      const seed = prev?.[s] ? { ...pose, ['arm' + s]: prev[s].arm, ['pron' + s]: prev[s].pron } : seed0;
      let r = ikBraccio(seed, s, Mr);
      // se la soluzione del fotogramma prima porta fuori strada (stacco, salto di tempo), si riparte da capo
      if (seed !== seed0 && (r.err.pos > 0.15 || r.err.ang > 2)) {
        const r2 = ikBraccio(seed0, s, Mr);
        if (r2.err.pos + r2.err.ang * 0.1 < r.err.pos + r.err.ang * 0.1) r = r2;
      }
      pose['arm' + s] = r.arm;
      pron[s] = r.pron;
      ik[s] = r.err;
    }
    prev = { L: { arm: pose.armL, pron: pron.L }, R: { arm: pose.armR, pron: pron.R } };
    const bar = [-23, 23].map((z) => toChar([hx + st * z * dir, CART.handleY, ct * z], X, yaw));
    return { X, yaw, pose, err, ik, pron, w, cartX: hx, dist: w.d, dir, bar };
  };
}

/** Disegno della barra rossa (cilindro) tra due punti del sistema della scena di disegno. */
function barra(R, P, M, h) {
  // l'asse va dall'estremità verso il centro: si vede solo il tappo dell'estremità (niente giunzione a metà)
  cyl3(R, P, M, { r: R_BARRA, h, side: '#D4483B', cap: '#E2685C', tappi: 'giu' });
}

/**
 * Mani di chi spinge: ognuna stringe la propria metà della barra (la metà vicina copre quella lontana).
 * `s` = stato di `spinta`. Misure di contatto in `out`.
 */
export function maniCarrello(s, out = {}) {
  const mk = (side) =>
    aggancio(side, (c) => {
      const view = c.J.view.matrixWorld;
      const a = V(...s.bar[0]).applyMatrix4(view);
      const b = V(...s.bar[1]).applyMatrix4(view);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      // metà della barra dalla parte di questa mano
      const wr = V().setFromMatrixPosition(c.wr.matrixWorld);
      const near = wr.distanceTo(a) < wr.distanceTo(b) ? a : b;
      const { M, h } = cilTra([near.x, near.y, near.z], [mid.x, mid.y, mid.z]);
      const ob = oggetto({ forma: 'cil', r: R_BARRA, h }, M);
      return {
        pron: s.pron[side],
        pose: POSE.aperta,
        id: 'barra',
        presa: SPEC_BARRA,
        oggetti: () => [{ ob, draw: (P) => barra(c.R, P, M, h) }],
      };
    }, out);
  return { L: mk('L'), R: mk('R') };
}

/** Luca che spinge: carrello dietro, montante del manico, Luca con le mani sulla barra, rete davanti. */
export function disegnaSpinta(R, m, s, face, contents = [], opts = {}) {
  const { ctx } = R;
  const out = {};
  drawCart(ctx, m, s.cartX, s.dir, s.dist, contents, 'back');
  // prodotti V2 nel cestello: { kind, dx (cm dal manico), y (cm sul fondo), rot }
  for (const it of opts.contenuto ?? []) prodotto(ctx, it.kind, m.x(s.cartX + s.dir * it.dx), m.y(CART.basketBot + 2 + (it.y ?? 0)), m.S, (it.rot ?? 0) * s.dir, { dim: 0.04 });
  const { contenuto, ...lopts } = opts;
  void contenuto;
  // montante del manico (dal centro della barra al cestello)
  ctx.save();
  ctx.strokeStyle = SUP.metalDark;
  ctx.lineCap = 'round';
  ctx.lineWidth = 2.2 * m.S;
  ctx.beginPath();
  ctx.moveTo(m.x(s.cartX), m.y(CART.handleY));
  ctx.lineTo(m.x(s.cartX + s.dir * 6), m.y(CART.basketTop));
  ctx.stroke();
  ctx.restore();
  luca(R, m, s.X, s.yaw, { ...s.pose, pack: false }, face, { shadowRx: 22, hands: maniCarrello(s, out), ...lopts });
  drawCart(ctx, m, s.cartX, s.dir, s.dist, contents, 'front', { manico: false });
  note({
    ikFoot: Math.max(s.err.footL ?? 0, s.err.footR ?? 0),
    ikBraccio: Math.max(s.ik.L.pos, s.ik.R.pos),
    ikAng: Math.max(s.ik.L.ang, s.ik.R.ang),
    penMano: Math.min(out.L?.pen ?? 0, out.R?.pen ?? 0),
    contatti: [out.L?.contatti ?? 0, out.R?.contatti ?? 0],
    ...feetDbg(s.pose, s.X, s.yaw, s.w),
    visibile: true,
  });
  return out;
}

export { mat };
