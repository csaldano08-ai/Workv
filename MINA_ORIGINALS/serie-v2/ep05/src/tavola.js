/**
 * EP05 — a tavola: Luca si lascia cadere sulla sedia, apre il portatile (la luce dello schermo gli arriva in faccia),
 * mangia la pasta guardando qualcosa, si appoggia allo schienale. Nessuna festa: la cucina calda, il silenzio.
 * Forchetta in presa a tre dita; il braccio porta la forchetta dal piatto alla bocca con posizione E orientamento
 * (cinematica inversa del braccio), la sinistra si appoggia sul tavolo (cinematica inversa del dito medio).
 */
import { DBG, H, W, clamp, drawLayer, grade, lerp, luca, mapper, note, rr, vgrad, glow } from '../../../episodio-02/src/kit2.js';
import { EASE, F2, P, blink, breathe, lightCasa, ramp, fk, mix } from '../../../episodio-02/src/common.js';
import { KIT } from '../../../episodio-02/src/casa.js';
import { oggetto, POSE, aggancio, ikBraccio, copia, polpastrello } from '../../src/mani.js';
import { M4 } from '../../src/primipiani.js';
import { THREE } from '../../../luca-concepts/src/model.js';
import { L as LI } from './ingresso.js';
import { PAL_CASA, vestitiCasa, FORK, POSA_FORK, vapore } from './cena.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const D = Math.PI / 180;
const YAW = 12;
const TAVOLO_Y = 77;

const SEDUTO = P({ rootY: -40, root: [2, 0, 0], spine: [4, 0, 0], chest: [6, 0, 0], neck: [6, 0, 0], head: [10, 0, 0], armR: { flex: 40, abd: 10, elbow: 90, twist: -10 }, armL: { flex: 40, abd: 12, elbow: 80 } });
const BOCCONE = P(SEDUTO, { spine: [6, 0, 0], chest: [9, 0, 0], neck: [7, 0, 0], head: [14, 0, 0] });
const INDIETRO = P(SEDUTO, { root: [-4, 0, 0], spine: [0, 0, 0], chest: [2, 0, 0], neck: [4, 0, 0], head: [2, 6, 2] });

// ─────────────────────────────── forchetta: bersagli del braccio (calcolati una volta) ───────────────────────────────

const mixPosa = (a, b, w) => ({ f: a.f.map((r, i) => r.map((v, j) => lerp(v, b.f[i][j], w))), t: a.t.map((v, j) => lerp(v, b.t[j], w)) });
const FORK_TIP = V(0, -11.5, 0);
/** Mano appoggiata sul tavolo: dita quasi distese, pollice di lato. */
const PIATTA = { f: [[2, 10, 12, 5], [0, 10, 12, 5], [-2, 12, 14, 6], [-4, 14, 16, 7]], t: [46, 12, -34, 4, 4] };
function sistemaForchetta() {
  const tipH = FORK_TIP.clone().applyMatrix4(FORK.M);
  const n = V(0, 1, 0).transformDirection(FORK.M);
  const aH = n.clone().negate();
  const bH = V(0, 0, 1);
  bH.sub(aH.clone().multiplyScalar(bH.dot(aH))).normalize();
  const Bh = new THREE.Matrix4().makeBasis(aH, bH, aH.clone().cross(bH));
  return (tipW, d, zApprox) => {
    const a = V(...d).normalize();
    const b = V(...zApprox);
    b.sub(a.clone().multiplyScalar(b.dot(a))).normalize();
    const Bw = new THREE.Matrix4().makeBasis(a, b, a.clone().cross(b));
    const R = Bw.multiply(Bh.clone().transpose());
    const off = tipH.clone().applyMatrix4(R);
    R.setPosition(tipW[0] - off.x, tipW[1] - off.y, tipW[2] - off.z);
    return R;
  };
}
// orientamenti trovati con la ricerca sulla cinematica inversa (errore 0,005 cm / 0,09°)
const DIR_BOCCA = [[0.5, 0.2, -0.85], [-0.758, -0.375, -0.534]];
const DIR_PIATTO = [[0.25, -0.65, 0.7], [-0.565, -0.695, -0.444]];
let BRACCIO = null;
/**
 * Il braccio ha un grado di libertà in più del polso (il gomito ruota attorno alla linea spalla–polso): tra le
 * soluzioni esatte (≤ 0,05 cm, ≤ 1°) da semi diversi tiene quella con il gomito più basso e più vicino al fianco,
 * come si sta a tavola (niente gomito «ad ala»).
 */
function ikNaturale(pose, side, target) {
  const k = side === 'L' ? 1 : -1;
  let best = null;
  for (const abd of [0, 12, 24]) for (const twist of [-45, -15, 15, 45]) for (const flex of [20, 45]) {
    const seed = { ...pose, ['arm' + side]: { ...(pose['arm' + side] ?? {}), flex, abd, twist, elbow: 95, wrist: 0, wristSide: 0 }, ['pron' + side]: k * -70 };
    const r = ikBraccio(seed, side, target, { iters: 90 });
    if (r.err.pos > 0.05 || r.err.ang > 1) continue;
    const f = fk({ ...pose, ['arm' + side]: r.arm });
    const el = f('el' + side);
    const sh = f('sh' + side);
    // l'avambraccio (raggio ~3,5 cm) non attraversa il piano: dove passa oltre il bordo (z > 15) sta sopra
    const wr = f('wr' + side);
    let sotto = 0;
    for (let i = 0; i <= 10; i++) {
      const z = lerp(el[2], wr[2], i / 10);
      const y = lerp(el[1], wr[1], i / 10);
      if (z > 15) sotto = Math.max(sotto, TAVOLO_Y + 3.5 - y);
    }
    const costo = el[1] + 0.8 * Math.max(0, k * (el[0] - sh[0])) + 100 * Math.max(0, sotto);
    if (!best || costo < best.costo) best = { ...r, costo: +costo.toFixed(1), sotto: +sotto.toFixed(2), gomito: el.map((v) => +v.toFixed(1)) };
  }
  return best ?? ikBraccio(pose, side, target);
}
function bracci() {
  if (BRACCIO) return BRACCIO;
  const tgt = sistemaForchetta();
  const f = fk(BOCCONE);
  const m = f('head', [0, 4.6, 16]);
  const bocca = ikNaturale(BOCCONE, 'R', tgt([m[0] - 0.5, m[1] - 0.5, m[2] + 1.5], ...DIR_BOCCA));
  const piatto = ikNaturale(SEDUTO, 'R', tgt([-4, 79.5, 40], ...DIR_PIATTO));
  const sopra = ikNaturale(SEDUTO, 'R', tgt([-3, 84, 39], ...DIR_PIATTO));
  // la sinistra: palmo in giù sul tavolo, dita in avanti
  const fing = V(-0.25, -0.15, 1).normalize();
  const Y = fing.clone().negate();
  const Z = V(0, -1, 0);
  Z.sub(Y.clone().multiplyScalar(Z.dot(Y))).normalize();
  const Rl = new THREE.Matrix4().makeBasis(Y.clone().cross(Z), Y, Z);
  const pc = V(0, -3.55, 1.47).applyMatrix4(Rl);
  Rl.setPosition(19 - pc.x, TAVOLO_Y + 1.75 - pc.y, 34 - pc.z);
  const sinistra = ikBraccio(SEDUTO, 'L', Rl);
  const RlS = Rl.clone();
  RlS.elements[13] += 3;
  const sinS = ikBraccio(SEDUTO, 'L', RlS);
  const RlB = Rl.clone();
  RlB.elements[13] += 1.2;
  const sinB = ikBraccio(BOCCONE, 'L', RlB);
  // la destra arriva lungo l'asse della forchetta (da sopra il manico) e scivola giù fino alla presa
  const dp = V(...DIR_PIATTO[0]).normalize();
  const imbocca = ikNaturale(SEDUTO, 'R', tgt([-4 - 5 * dp.x, 79.5 - 5 * dp.y, 40 - 5 * dp.z], ...DIR_PIATTO));
  // passaggio alto: la mano arriva da sopra il bordo del tavolo (mai da sotto il piano), poi scende sull'asse
  const alto = ikNaturale(SEDUTO, 'R', tgt([-4 - 5 * dp.x, 79.5 - 5 * dp.y + 5, 40 - 5 * dp.z - 3], ...DIR_PIATTO));
  const sinI = ikBraccio(INDIETRO, 'L', Rl);
  // tasto del portatile (dietro al coperchio): palmo in giù sopra la tastiera, dita in avanti
  const Rk = new THREE.Matrix4().makeBasis(Y.clone().cross(Z), Y, Z);
  const pk = V(0, -3.55, 1.47).applyMatrix4(Rk);
  Rk.setPosition(25 - pk.x, TAVOLO_Y + 1.4 + 3.2 - pk.y, 28 - pk.z);
  const tasto = ikBraccio(SEDUTO, 'L', Rk);
  const Ru = Rk.clone();
  Ru.setPosition(Rk.elements[12] - 5, Rk.elements[13] + 6, Rk.elements[14] - 16);
  const su = ikBraccio(SEDUTO, 'L', Ru);
  BRACCIO = { Rl, alto, bocca, piatto, sopra, sinistra, sinB, sinI, tasto, imbocca, sinS, su, Mfork: tgt([-4, 79.5, 40], ...DIR_PIATTO).multiply(FORK.M) };
  note({ ikForchetta: [bocca.err, piatto.err, sopra.err, sinistra.err, sinB.err, sinI.err, tasto.err], gomitoR: [bocca, piatto, sopra, imbocca].map((b) => ({ costo: b.costo, sotto: b.sotto, gomito: b.gomito, arm: b.arm, pron: +b.pron.toFixed(1) })) });
  return BRACCIO;
}
/** Braccio sinistro appoggiato al tavolo, con gli stessi pesi del corpo (resta sul piano quando Luca si sporge). */
function braccioSinistro(sale, rilassa) {
  const B = bracci();
  const a = mix(B.sinistra.arm, B.sinB.arm, sale);
  const p = lerp(B.sinistra.pron, B.sinB.pron, sale);
  const w = rilassa * (1 - sale);
  return { arm: mix(a, B.sinI.arm, w), pron: lerp(p, B.sinI.pron, w) };
}
/**
 * Braccio sinistro fermo sul tavolo: cinematica inversa a ogni fotogramma sul punto d'appoggio (il polso non scivola
 * quando il busto si sporge o si appoggia indietro); seme = interpolazione delle soluzioni precalcolate.
 */
function sinistraFerma(pose, sale, rilassa) {
  const s = braccioSinistro(sale, rilassa);
  const r = ikBraccio({ ...pose, armL: s.arm, pronL: s.pron }, 'L', bracci().Rl);
  return { arm: r.arm, pron: r.pron, err: r.err };
}
/** Posa del braccio destro: 0 = forchetta nel piatto, 1 = alla bocca; `s` = sollevata sopra il piatto. */
function braccioDestro(k, s = 0) {
  const B = bracci();
  const base = s > 0 ? { arm: mix(B.piatto.arm, B.sopra.arm, s), pron: lerp(B.piatto.pron, B.sopra.pron, s) } : B.piatto;
  return { arm: mix(base.arm, B.bocca.arm, k), pron: lerp(base.pron, B.bocca.pron, k) };
}

/** Disegno della forchetta (acciaio): manico piatto, collo, quattro rebbi; `boccone` = penne infilzate. */
function disegnaForchetta(R, Pp, M, boccone = 0) {
  const { ctx } = R;
  const pt = (x, y) => Pp.p(V(x, y, 0).applyMatrix4(M));
  const prof = [[6, 0.55], [2, 0.5], [-3, 0.4], [-5.5, 0.2], [-7, 0.55], [-9, 0.65]];
  const left = prof.map(([y, w]) => pt(-w, y));
  const right = prof.map(([y, w]) => pt(w, y)).reverse();
  ctx.fillStyle = '#C9CED4';
  ctx.beginPath();
  [...left, ...right].forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#C9CED4';
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1, 0.16 * Pp.S);
  for (const x of [-0.5, -0.17, 0.17, 0.5]) {
    const a = pt(x, -8.8);
    const b = pt(x * 1.05, -11.5);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = Math.max(1, 0.1 * Pp.S);
  const h0 = pt(-0.2, 5.5);
  const h1 = pt(-0.15, -3);
  ctx.beginPath();
  ctx.moveTo(h0[0], h0[1]);
  ctx.lineTo(h1[0], h1[1]);
  ctx.stroke();
  if (boccone > 0) {
    ctx.globalAlpha = boccone;
    for (const [x, y, a] of [[-0.2, -10.2, 0.4], [0.35, -10.9, -0.3]]) {
      const q = pt(x, y);
      ctx.save();
      ctx.translate(q[0], q[1]);
      ctx.rotate(a);
      ctx.fillStyle = '#E6C27A';
      rr(ctx, -1.6 * Pp.S, -0.45 * Pp.S, 3.2 * Pp.S, 0.9 * Pp.S, 0.3 * Pp.S);
      ctx.fill();
      ctx.restore();
    }
    const q = pt(0, -9.6);
    ctx.strokeStyle = '#7B1E3A';
    ctx.lineWidth = 0.35 * Pp.S;
    ctx.beginPath();
    ctx.moveTo(q[0] - 1.2 * Pp.S, q[1]);
    ctx.quadraticCurveTo(q[0], q[1] - 0.8 * Pp.S, q[0] + 1.2 * Pp.S, q[1]);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

/** Mani a tavola: destra con la forchetta (posa del braccio da `braccioDestro`), sinistra sul tavolo o sul coperchio. */
/** Punto del mondo portato sul piano del tavolo (stessa x, z del personaggio). */
function sulPiano(ctx, p) {
  const q = p.clone().applyMatrix4(ctx.view.clone().invert());
  q.y = TAVOLO_Y + 0.05;
  return q.applyMatrix4(ctx.view);
}
function maniTavola(dx, sx, out, { boccone = 0, X = 0 } = {}) {
  const R_ = aggancio('R', (c) => ({
    pron: dx.pron,
    id: 'fork',
    pal: PAL_CASA,
    pose: dx.posa ?? POSA_FORK,
    presa: dx.chiudi !== undefined ? { f: [0, 1, 2, 3].map((i) => ({ da: POSE.aperta.f[i], a: mixPosa(POSE.aperta, POSA_FORK, dx.chiudi).f[i] })), t: { da: POSE.aperta.t, a: mixPosa(POSE.aperta, POSA_FORK, dx.chiudi).t } } : undefined,
    oggetti: (ctx) => {
      const M = dx.ferma ? ctx.view.clone().multiply(bracci().Mfork) : ctx.hand.root.matrix.clone().multiply(FORK.M);
      const ob = oggetto({ forma: 'cil', r: FORK.r, h: FORK.h }, M);
      return [{ ob, draw: (Pp) => disegnaForchetta(c.R, Pp, M, boccone) }];
    },
    contro: (ctx) => [oggetto({ forma: 'box', half: [70, 0.6, 35] }, ctx.view.clone().multiply(M4([0, TAVOLO_Y - 0.6, 50])))],
  }), out);
  const L_ = aggancio('L', (c) => ({
    pron: sx.pron,
    pose: sx.posa ?? PIATTA,
    id: 'tav',
    pal: PAL_CASA,
    // mano adagiata: ogni polpastrello (dita e pollice) scende o sale fino al piano del tavolo, sotto di sé
    ik: sx.ik ? [0, 1, 2, 3, 4].map((dito) => ({ dito, target: (ctx) => sulPiano(ctx, polpastrello(ctx.hand, dito)) })) : undefined,
    contro: (ctx) => [oggetto({ forma: 'box', half: [70, 0.6, 35] }, ctx.view.clone().multiply(M4([0, TAVOLO_Y - 0.6, 50]))), ...(sx.contro ? sx.contro(ctx) : [])],
  }), out);
  void X;
  return { R: R_, L: L_ };
}

// ─────────────────────────────── oggetti sul tavolo (vista frontale, camera all'altezza del piano) ───────────────────────────────

/** Coordinate del personaggio → scena (X, Y in cm) con l'imbardata di Luca. */
const scena = (X, p) => [X + p[0] * Math.cos(YAW * D) + p[2] * Math.sin(YAW * D), p[1]];
function sedia(ctx, m, X) {
  ctx.fillStyle = '#6E4E33';
  for (const dx of [-20, 18]) {
    rr(ctx, m.x(X + dx), m.y(104), 3.4 * m.S, 60 * m.S, 1.4 * m.S);
    ctx.fill();
  }
  ctx.fillStyle = vgrad(ctx, m.y(104), m.y(96), [[0, '#8A6646'], [1, '#6E4E33']]);
  rr(ctx, m.x(X - 22), m.y(104), 46 * m.S, 8 * m.S, 2 * m.S);
  ctx.fill();
}
function tavolo(ctx, m, X) {
  // piano visto quasi di taglio, poi la tovaglia che scende fino a terra (nasconde le gambe)
  ctx.fillStyle = vgrad(ctx, m.y(TAVOLO_Y), m.y(TAVOLO_Y - 5), [[0, '#E9DCC6'], [1, '#DCCBB0']]);
  ctx.fillRect(0, m.y(TAVOLO_Y), W, 5 * m.S);
  const y0 = m.y(TAVOLO_Y - 5);
  ctx.fillStyle = vgrad(ctx, y0, H, [[0, '#C9583F'], [1, '#A6432F']]);
  ctx.fillRect(0, y0, W, H - y0);
  ctx.strokeStyle = 'rgba(255,240,225,0.35)';
  ctx.lineWidth = 1.3 * m.S;
  for (let x = m.x(X - 200); x < W + 40; x += 9 * m.S) {
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = y0 + 4.5 * m.S; y < H; y += 9 * m.S) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(60,20,10,0.18)';
  ctx.fillRect(0, y0, W, 2 * m.S);
}
/** Piatto fondo di lato con la pasta (radicchio, gorgonzola); `mangiato` 0..1 abbassa il mucchio. */
function piatto(ctx, m, X, mangiato = 0, t = 0) {
  const [px, py] = scena(X, [-4, TAVOLO_Y, 40]);
  const x = m.x(px);
  const y = m.y(py);
  const S = m.S;
  ctx.fillStyle = 'rgba(80,40,20,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y + 0.6 * S, 14 * S, 1.6 * S, 0, 0, Math.PI * 2);
  ctx.fill();
  const alto = (4.2 - 1.6 * mangiato) * S;
  ctx.fillStyle = '#E8D7B4';
  ctx.beginPath();
  ctx.ellipse(x, y - 2.6 * S, 10 * S, alto, 0, Math.PI, 0);
  ctx.fill();
  for (let i = 0; i < 16; i++) {
    const a = Math.PI + (i / 15) * Math.PI;
    const r = 0.75 + 0.2 * Math.sin(i * 2.3);
    const qx = x + Math.cos(a) * 8.5 * S * r;
    const qy = y - 2.6 * S + Math.sin(a) * alto * r;
    ctx.save();
    ctx.translate(qx, qy);
    ctx.rotate(i * 1.1);
    if (i % 4 === 3) {
      ctx.strokeStyle = '#7B1E3A';
      ctx.lineWidth = 0.4 * S;
      ctx.beginPath();
      ctx.moveTo(-1.2 * S, 0);
      ctx.quadraticCurveTo(0, -0.7 * S, 1.2 * S, 0);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#E6C27A';
      rr(ctx, -1.5 * S, -0.42 * S, 3 * S, 0.84 * S, 0.3 * S);
      ctx.fill();
    }
    ctx.restore();
  }
  // il piatto (bordo e fianco)
  ctx.fillStyle = vgrad(ctx, y - 3 * S, y, [[0, '#FFFFFF'], [1, '#D9DDE2']]);
  ctx.beginPath();
  ctx.moveTo(x - 14 * S, y - 3 * S);
  ctx.quadraticCurveTo(x, y - 1.6 * S, x + 14 * S, y - 3 * S);
  ctx.lineTo(x + 7 * S, y);
  ctx.lineTo(x - 7 * S, y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(31,107,74,0.6)';
  ctx.lineWidth = 0.35 * S;
  ctx.beginPath();
  ctx.moveTo(x - 13.4 * S, y - 2.8 * S);
  ctx.quadraticCurveTo(x, y - 1.4 * S, x + 13.4 * S, y - 2.8 * S);
  ctx.stroke();
  vapore(ctx, x, y - 6 * S, S / 14, t + 0.4, 3, 0.2 * (1 - 0.5 * mangiato), 22 * S);
}
/** Portatile di lato (lo schermo guarda Luca): `apre` 0..1 coperchio, `acceso` luce dello schermo. */
const LAP = { x0: 13, x1: 43, zH: 43, prof: 21 };
function portatile(ctx, m, X, apre, acceso, t) {
  const ang = lerp(0, 106, apre) * D;
  const yH = TAVOLO_Y + 1.2;
  const [a0] = scena(X, [LAP.x0, yH, LAP.zH]);
  const [a1] = scena(X, [LAP.x1, yH, LAP.zH]);
  // base (di taglio)
  ctx.fillStyle = '#8F959E';
  rr(ctx, m.x(a0 - 0.5), m.y(yH), (a1 - a0 + 1) * m.S, 1.4 * m.S, 0.5 * m.S);
  ctx.fill();
  const hy = LAP.prof * Math.sin(ang);
  const hz = -LAP.prof * Math.cos(ang);
  const [b0] = scena(X, [LAP.x0, yH + hy, LAP.zH + hz]);
  const [b1] = scena(X, [LAP.x1, yH + hy, LAP.zH + hz]);
  const top = m.y(yH + hy + 0.6);
  ctx.fillStyle = vgrad(ctx, top, m.y(yH), [[0, '#C9CED6'], [1, '#A7ADB6']]);
  ctx.beginPath();
  ctx.moveTo(m.x(a0), m.y(yH));
  ctx.lineTo(m.x(b0), top);
  ctx.lineTo(m.x(b1), top);
  ctx.lineTo(m.x(a1), m.y(yH));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 0.4 * m.S;
  ctx.beginPath();
  ctx.moveTo(m.x(b0) + 0.6 * m.S, top + 0.4 * m.S);
  ctx.lineTo(m.x(b1) - 0.6 * m.S, top + 0.4 * m.S);
  ctx.stroke();
  // luce che esce dai lati verso Luca
  if (acceso > 0) {
    const fl = 0.85 + 0.15 * Math.sin(t * 5.3) * Math.sin(t * 2.1);
    glow(ctx, m.x((a0 + a1) / 2 - 6), m.y(yH + hy * 0.5), 34 * m.S, `rgba(190,215,255,${0.16 * acceso * fl})`, 0.9);
  }
}
/** Luce dello schermo sul viso (blu fredda, sfarfallio di un video), sopra a Luca. */
function luceSchermo(ctx, m, X, acceso, t) {
  if (acceso <= 0) return;
  const fl = 0.8 + 0.2 * Math.sin(t * 4.1) * Math.sin(t * 1.7 + 1);
  const [hx] = scena(X, [6, 0, 14]);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  glow(ctx, m.x(hx + 8), m.y(128), 34 * m.S, `rgba(150,185,255,${0.22 * acceso * fl})`, 0.9);
  ctx.restore();
}

// ─────────────────────────────── 14 · siede (si lascia cadere, apre il portatile) ───────────────────────────────

const TAV_M = { x0: 0, S0: 10.2, gy: 2140, cy: H * 0.42 };
const BRACCIO_GIU = { flex: 2, abd: 8, elbow: 12, twist: 0, wrist: 0, wristSide: 0 };
function siede(R, u, d) {
  const { ctx } = R;
  const k = EASE.io(clamp(u / d));
  const cam = { dx: 0, dy: 0, z: lerp(1.0, 1.04, k) };
  drawLayer(ctx, LI.seraBlur, TAV_M, { dx: -6, dy: -4, z: cam.z }, 0.4);
  const m = mapper(TAV_M, cam);
  lightCasa(R);
  const X = -6;
  DBG.cur.capY = 1420;
  // arriva in piedi al tavolo, si lascia cadere sulla sedia (piccolo rimbalzo), lungo respiro;
  // la sinistra preme un tasto del portatile (dietro al coperchio: parte il video), la destra va alla forchetta
  const giu = EASE.io(ramp(u, 0.12, 0.8));
  const molla = Math.sin(clamp((u - 0.8) / 0.3) * Math.PI);
  const espira = Math.sin(clamp((u - 0.85) / 0.9) * Math.PI);
  const alza = EASE.io(ramp(u, 1.0, 1.25));
  const tasto = EASE.io(ramp(u, 1.22, 1.48));
  const preme = ramp(u, 1.45, 1.52) * (1 - ramp(u, 1.55, 1.62));
  const acceso = ramp(u, 1.55, 1.75);
  const prende = EASE.io(ramp(u, 1.4, 2.02));
  const corpo = P(SEDUTO, {
    rootY: lerp(-4, -40, giu) + 1.6 * molla,
    root: [lerp(12, 2, giu), 0, 0],
    chest: [lerp(9, 6, giu) - 4 * espira, 0, 0],
    head: [lerp(12, 10, giu) + 3 * espira - 3 * tasto, 10 * tasto * (1 - prende), 0],
  });
  const pose = breathe(corpo, u, 0.7);
  const B = bracci();
  const verso = EASE.io(ramp(u, 2.05, 2.35));
  const appoggio = EASE.io(ramp(u, 2.35, 2.6));
  const sxBase = verso > 0 ? { arm: mix(B.tasto.arm, B.sinS.arm, verso), pron: lerp(B.tasto.pron, B.sinS.pron, verso) } : { arm: mix(mix(BRACCIO_GIU, B.su.arm, alza), B.tasto.arm, tasto), pron: lerp(lerp(10, B.su.pron, alza), B.tasto.pron, tasto) };
  const sxT = { arm: mix(sxBase.arm, B.sinistra.arm, appoggio), pron: lerp(sxBase.pron, B.sinistra.pron, appoggio) };
  pose.armL = { ...sxT.arm, wrist: (sxT.arm.wrist ?? 0) + 6 * preme };
  const scende = EASE.io(ramp(u, 2.02, 2.3));
  // giù lungo il fianco → sopra il bordo del tavolo → sull'asse della forchetta
  const p1 = clamp(prende / 0.6);
  const p2 = EASE.o(clamp((prende - 0.6) / 0.4));
  const dxH = { arm: mix(BRACCIO_GIU, B.alto.arm, p1), pron: lerp(-10, B.alto.pron, p1) };
  const dxI = { arm: mix(dxH.arm, B.imbocca.arm, p2), pron: lerp(dxH.pron, B.imbocca.pron, p2) };
  const dxA = { arm: mix(dxI.arm, B.piatto.arm, scende), pron: lerp(dxI.pron, B.piatto.pron, scende) };
  pose.armR = dxA.arm;
  const out = {};
  const dx = { pron: dxA.pron, ferma: true, posa: POSE.aperta, chiudi: ramp(u, 2.25, 2.45) };
  const sx = { pron: sxT.pron, ik: appoggio > 0.98 ? [17, TAVOLO_Y + 0.05, 37] : undefined, posa: verso > 0.5 ? PIATTA : tasto > 0.5 ? POSE.indica : POSE.rilassata_giu };
  sedia(ctx, m, X);
  const face = { ...F2.sconsolato, lid: lerp(0.4, 0.62, espira) - 0.2 * acceso, gaze: [0.5 * Math.max(tasto, acceso * (1 - prende)), -0.3], mouth: { curve: -0.2 + 0.3 * acceso, open: 0.05 + 0.2 * espira, w: 0.8, skew: 0.1 }, bags: 0.6 * (1 - 0.5 * acceso), browL: [1.2, -0.6], browR: [1.2, -0.6] };
  vestitiCasa(() => luca(R, m, X, YAW, { ...pose, pack: false }, blink(face, u, [0.5, 2.4]), { groundShadow: false, hands: maniTavola(dx, sx, out) }));
  luceSchermo(ctx, m, X, 0.35 + 0.65 * acceso, u);
  tavolo(ctx, m, X);
  piatto(ctx, m, X, 0, u);
  portatile(ctx, m, X, 1, 0.35 + 0.65 * acceso, u);
  note({ manoR: out.R, manoL: out.L, L_ik: out.L_ik, tasto: 1.5, presa: 2.3, visibile: true });
  grade(ctx, 0.16, 0.42);
}

// ─────────────────────────────── 15 · mangia (il boccone, guarda lo schermo) ───────────────────────────────

const TAV_C = { x0: 0, S0: 13.5, gy: 2440, cy: H * 0.42 };
function mangia(R, u, d) {
  const { ctx } = R;
  const k = EASE.io(clamp(u / d));
  const cam = { dx: 0, dy: 0, z: lerp(1.0, 1.05, k) };
  drawLayer(ctx, LI.seraBlur, TAV_C, { dx: -8, dy: -6, z: cam.z }, 0.4);
  const m = mapper(TAV_C, cam);
  lightCasa(R);
  const X = -6;
  DBG.cur.capY = 1420;
  // infilza (0–0,45), porta alla bocca (0,45–0,95), boccone, giù (1,1–1,6); mastica; si appoggia indietro (1,5–2,2)
  const pick = Math.sin(clamp(u / 0.4) * Math.PI) * 0.25;
  const sale = EASE.io(ramp(u, 0.45, 0.95)) * (1 - EASE.io(ramp(u, 1.12, 1.65)));
  const sopra = clamp(pick + EASE.io(ramp(u, 1.12, 1.65)));
  const morde = ramp(u, 0.88, 1.0) * (1 - ramp(u, 1.02, 1.12));
  const mastica = u > 1.05 && u < 2.6 ? Math.max(0, Math.sin((u - 1.05) * 13)) * (1 - ramp(u, 2.3, 2.6)) : 0;
  const rilassa = EASE.io(ramp(u, 1.5, 2.25));
  const corpo = mix(mix(SEDUTO, BOCCONE, sale), INDIETRO, rilassa * (1 - sale));
  const pose = breathe(corpo, u, 0.8);
  const dx = braccioDestro(sale, sopra);
  pose.armR = dx.arm;
  const sxA = sinistraFerma(pose, sale, rilassa);
  pose.armL = sxA.arm;
  const out = {};
  const sx = { pron: sxA.pron, ik: [17, TAVOLO_Y + 0.05, 37] };
  note({ ikSinistra: sxA.err });
  const acceso = 1;
  const face = {
    ...F2.neutra,
    browL: [0.6, 0.4],
    browR: [0.6, 0.4],
    lid: lerp(0.22, 0.32, rilassa),
    gaze: sale > 0.3 ? [0.1, -0.2] : [0.55, -0.15],
    mouth: { curve: lerp(0.2, 0.75, rilassa), open: 0.45 * morde + 0.14 * mastica, w: lerp(0.8, 1.0, rilassa), skew: 0.12 },
    bags: 0.3 * (1 - rilassa),
    blush: 0.2 * rilassa,
  };
  sedia(ctx, m, X);
  vestitiCasa(() => luca(R, m, X, YAW, { ...pose, pack: false }, blink(face, u, [0.3, 1.9]), { groundShadow: false, hands: maniTavola(dx, sx, out, { boccone: u < 1.02 ? clamp((u - 0.38) / 0.06) : 0 }) }));
  luceSchermo(ctx, m, X, acceso, u + 3);
  tavolo(ctx, m, X);
  piatto(ctx, m, X, 0.15, u + 3);
  portatile(ctx, m, X, 1, acceso, u + 3);
  note({ pen: Math.min(out.R?.pen ?? 0, out.L?.pen ?? 0), manoR: out.R, manoL: out.L, L_ik: out.L_ik, boccone: 0.95, visibile: true });
  grade(ctx, 0.16, 0.42);
}

// ─────────────────────────────── 16 · finale (la cucina: lui, il piatto, lo schermo) ───────────────────────────────

function finale(R, u, d) {
  const { ctx } = R;
  const k = EASE.io(clamp(u / d));
  const cam = { dx: 6, dy: 4, z: lerp(1.02, 0.9, k) };
  drawLayer(ctx, LI.sera, KIT, cam);
  const m = mapper(KIT, cam);
  lightCasa(R);
  // luci basse: è sera, la cucina è calda; resta solo il portatile che illumina un po' di più
  ctx.fillStyle = 'rgba(30,18,10,0.18)';
  ctx.fillRect(0, 0, W, H);
  const X = 10;
  const sale = EASE.io(ramp(u, 0.9, 1.4)) * (1 - EASE.io(ramp(u, 1.6, 2.2)));
  const morde = ramp(u, 1.32, 1.42) * (1 - ramp(u, 1.45, 1.55));
  const mastica = u > 1.5 && u < 3.4 ? Math.max(0, Math.sin((u - 1.5) * 12)) * (1 - ramp(u, 3.0, 3.4)) : 0;
  const rilassa = EASE.io(ramp(u, 2.3, 3.2));
  const corpo = mix(mix(SEDUTO, BOCCONE, sale), INDIETRO, rilassa * (1 - sale));
  const pose = breathe(corpo, u, 0.8);
  const dx = braccioDestro(sale, clamp(EASE.io(ramp(u, 0.3, 0.9)) + EASE.io(ramp(u, 1.6, 2.2))) * (1 - 0) * 1);
  pose.armR = dx.arm;
  const sxA = sinistraFerma(pose, sale, rilassa);
  pose.armL = sxA.arm;
  const out = {};
  const sx = { pron: sxA.pron, ik: [17, TAVOLO_Y + 0.05, 37] };
  note({ ikSinistra: sxA.err });
  const face = {
    ...F2.neutra,
    lid: lerp(0.24, 0.34, rilassa),
    gaze: sale > 0.3 ? [0.1, -0.2] : [0.55, -0.15],
    mouth: { curve: lerp(0.3, 0.6, rilassa), open: 0.4 * morde + 0.12 * mastica, w: 0.95, skew: 0.12 },
    bags: 0.2,
  };
  sedia(ctx, m, X);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, m.y(TAVOLO_Y - 8));
  ctx.clip();
  vestitiCasa(() => luca(R, m, X, YAW, { ...pose, pack: false }, blink(face, u, [0.6, 2.7]), { groundShadow: false, hands: maniTavola(dx, sx, out, { boccone: u > 0.95 && u < 1.42 ? 1 : 0 }) }));
  ctx.restore();
  luceSchermo(ctx, m, X, 1, u + 6);
  // tavolino: tovaglia fino a terra (con il piede del tavolo che non si vede)
  const y0 = m.y(TAVOLO_Y);
  const xa = m.x(X - 55);
  const xb = m.x(X + 62);
  ctx.fillStyle = '#E9DCC6';
  ctx.fillRect(xa, y0, xb - xa, 4 * m.S);
  ctx.fillStyle = vgrad(ctx, y0, m.y(0), [[0, '#C9583F'], [1, '#A6432F']]);
  ctx.beginPath();
  ctx.moveTo(xa, y0 + 4 * m.S);
  ctx.lineTo(xb, y0 + 4 * m.S);
  ctx.lineTo(xb + 3 * m.S, m.y(0));
  ctx.lineTo(xa - 3 * m.S, m.y(0));
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,240,225,0.3)';
  ctx.lineWidth = 1.2 * m.S;
  for (let x = xa; x < xb + 10; x += 8 * m.S) {
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x, m.y(0));
    ctx.stroke();
  }
  for (let y = y0 + 4 * m.S; y < m.y(0); y += 8 * m.S) {
    ctx.beginPath();
    ctx.moveTo(xa - 10, y);
    ctx.lineTo(xb + 10, y);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(40,20,10,0.3)';
  ctx.beginPath();
  ctx.ellipse((xa + xb) / 2, m.y(0), (xb - xa) / 2 + 20, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  piatto(ctx, m, X, 0.4, u + 6);
  portatile(ctx, m, X, 1, 1, u + 6);
  note({ pen: Math.min(out.R?.pen ?? 0, out.L?.pen ?? 0), manoR: out.R, manoL: out.L, L_ik: out.L_ik, visibile: true });
  grade(ctx, 0.2, 0.46);
}

export const SHOTS = { siede, mangia, finale };
export { copia };
