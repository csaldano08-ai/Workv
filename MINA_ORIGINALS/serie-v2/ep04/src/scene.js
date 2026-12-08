/**
 * EP04 «La spesa da adulto responsabile» — scene. Stesso supermercato e stessa cucina degli episodi approvati;
 * mani a cinque dita in tutte le prese (manico, confezioni, telefono, biscotto).
 * Continuità (registro in docs/EP04.md): il carrello finale = pasta, cavolo nero, spinaci, peperoncino, 2 limoni,
 * 2 carciofi + biscotti, patatine, cioccolato. Gli spinaci e il peperoncino entrano fuori campo (la lista vera li
 * segna già presi); i limoni, i carciofi, le patatine e il cioccolato entrano nel montaggio «completa».
 */
import { DBG, H, W, clamp, drawLayer, grade, lerp, luca, mapper, note, rr, vgrad, rand, makeLayer, glow } from '../../../episodio-02/src/kit2.js';
import { EASE, F2, P, blink, breathe, buildBokehSuper, closeup, lightSuper, lightCasa, mix, ramp, track } from '../../../episodio-02/src/common.js';
import { SUP, buildAisle, drawPromo, priceTag, floorTiles } from '../../../episodio-02/src/super.js';
import { projector, oggetto, POSE, copia } from '../../src/mani.js';
import { M4, traccia, tracciaPosa, manoCU, manica, presaLato, SPEC_LATO, mixPose } from '../../src/primipiani.js';
import { PROD2, cestello, pacco3, prodotto } from '../../src/prodotti.js';
import { WRAP, spinta, disegnaSpinta, maniLibere } from '../../src/atti.js';
import { telefono } from '../../src/oggetti3d.js';
import { vieta } from '../../src/base.js';
import { THREE } from '../../../luca-concepts/src/model.js';

const L = {};
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const SHOT_AISLE = { x0: 0, S0: 5.4, gy: 1470 };
export function build() {
  L.bokeh = buildBokehSuper(3);
  L.bokeh2 = buildBokehSuper(7, 'rgba(255,240,220,0.22)');
  L.corsia = buildAisle(SHOT_AISLE, -400, 700, { sign: 'Pasta e riso', signX: 60, seed: 9 });
  L.dolci = buildAisle(SHOT_AISLE, -500, 600, { sign: 'Dolci e snack', signX: -120, seed: 5 });
}

/** Registra le misure di una mano in primo piano nelle note del fotogramma. */
function misure(nome, r) {
  if (!r?.misure) return;
  note({ [nome]: { pen: +r.misure.pen.toFixed(3), contatti: r.misure.contatti, dita: r.misure.dita, palmo: r.misure.palmo }, visibile: true });
}
const sfondo = (ctx, layer, dx = 0, dy = 0, z = 1.1) => {
  ctx.save();
  ctx.translate(W / 2 + dx, H / 2 + dy);
  ctx.scale(z, z);
  ctx.drawImage(layer, -layer.width / 2, -layer.height / 2);
  ctx.restore();
};

// ─────────────────────────────── 01 · confronto (primo piano, soggettiva) ───────────────────────────────

/** Pasta di semola, 500 g: 12 × 20 × 5 cm. Due confezioni quasi uguali. */
const PASTA = [6, 10, 2.5];
function confronto(R, u, d) {
  const { ctx } = R;
  sfondo(ctx, L.bokeh, -20 * u, 0, 1.15);
  ctx.fillStyle = 'rgba(255,244,226,0.12)';
  ctx.fillRect(0, 0, W, H);
  const S = 21 * lerp(1, 1.05, EASE.io(clamp(u / d)));
  const Pj = projector(W / 2, 820, S);
  // le due confezioni si alternano: la sinistra si inclina verso la luce, poi la destra; nessuna vince
  const boxL = traccia([
    [0, [-11, -1, 0], [-6, -14, 4]],
    [0.45, [-10.8, 0.2, 1], [-12, -2, 2]],
    [0.95, [-11, -0.8, 0], [-6, -14, 4]],
    [d, [-11.1, -1, 0], [-6, -12, 4]],
  ]);
  const boxR = traccia([
    [0, [11, -1, 0], [-6, 14, -4]],
    [0.55, [11, -1, 0], [-6, 14, -4]],
    [1.0, [10.8, 0.2, 1], [-12, 2, -2]],
    [d, [10.9, -0.6, 0.4], [-8, 8, -3]],
  ]);
  for (const [side, tr] of [['L', boxL], ['R', boxR]]) {
    const Mb = tr(u);
    const Mroot = Mb.clone().multiply(presaLato(side, PASTA, { alto: -3, dietro: -0.6, incl: 58 }));
    const ob = oggetto({ forma: 'box', half: PASTA, round: 0.3 }, Mb);
    const r = manoCU(R, Pj, side, Mroot, POSE.aperta, {
      objs: [{ ob, draw: (P) => pacco3(R, P, Mb, 'pasta', PASTA, { lato: '#2A5390', sopra: '#3A66A8' }) }],
      presa: SPEC_LATO(),
      manica: { len: 110 },
    });
    misure('mano' + side, r);
  }
  grade(ctx, 0.14, 0.34);
}

// ─────────────────────────────── 02 · serio (mezzo primo piano) ───────────────────────────────

const CU_SHOT = { x0: 0, S0: 13.2, gy: 3020, cy: H * 0.4 };
const CU_BASE = P({ rootY: -1, root: [2, 0, 0], spine: [3, 0, 0], chest: [6, 0, 0], neck: [3, 0, 0], head: [6, 0, 0], armR: { flex: 6, abd: 9, elbow: 18 }, armL: { flex: 6, abd: 9, elbow: 18 } });
const SERIO = { ...F2.concentrato, browL: [-0.6, -1.4], browR: [-0.6, -1.4], lid: 0.3, mouth: { curve: -0.05, open: 0, w: 0.78, skew: 0.1 } };

function serio(R, u, d) {
  const { ctx } = R;
  // gli occhi vanno da una confezione all'altra (sguardo in basso a sinistra, poi a destra, poi ancora a sinistra)
  const gx = track([[0, -0.7], [0.32, -0.7], [0.44, 0.7, 'o'], [0.86, 0.7], [0.98, -0.6, 'o'], [d, -0.6]])(u);
  const face = (k) => ({ ...SERIO, gaze: [gx, -0.55] });
  const pose = track([
    [0, P(CU_BASE, { head: [8, 6, 0] })],
    [0.44, P(CU_BASE, { head: [9, -5, -2] }), 'o'],
    [0.98, P(CU_BASE, { head: [10, 4, 2] }), 'o'],
    [d, P(CU_BASE, { head: [11, 3, 2] })],
  ]);
  const { m, out } = closeup(R, u, {
    bg: L.bokeh2, shot: CU_SHOT, X: 0, yaw: 8,
    cam: (k) => ({ dx: 0, dy: lerp(0, -1.5, k / d), z: lerp(1.06, 1.12, EASE.io(clamp(k / d))) }),
    pose: (k) => breathe(pose(k), k), face, blinks: [1.3],
  });
  // in basso, fuori fuoco, le due confezioni che sta confrontando
  ctx.save();
  ctx.filter = 'blur(14px)';
  for (const [x, r] of [[250, 0.12], [830, -0.12]]) {
    ctx.save();
    ctx.translate(x, 1990);
    ctx.rotate(r);
    prodotto(ctx, 'pasta', 0, 0, 24);
    ctx.restore();
  }
  ctx.restore();
  vieta([300, 380, 780, 1080], 'volto');
  void m;
  void out;
  grade(ctx, 0.16, 0.36);
}

// ─────────────────────────────── 03 · snack (dall'alto: il carrello finale) ───────────────────────────────

/** Il carrello alla fine della spesa: la verdura e la pasta sotto, gli snack sopra (ben visibili). */
export const FINALE = [
  { kind: 'pasta', x: 0.28, y: 0.28, rot: 0.12 },
  { kind: 'cavolo', x: 0.7, y: 0.3, rot: -0.55 },
  { kind: 'spinaci', x: 0.32, y: 0.64, rot: 0.2 },
  { kind: 'carciofo', x: 0.56, y: 0.5, rot: 0.3 },
  { kind: 'carciofo', x: 0.2, y: 0.86, rot: -0.2 },
  { kind: 'peperoncino', x: 0.84, y: 0.58, rot: 0.9 },
  { kind: 'limone', x: 0.74, y: 0.74, rot: 0 },
  { kind: 'limone', x: 0.64, y: 0.82, rot: 0.5 },
  { kind: 'cioccolato', x: 0.3, y: 0.47, rot: -0.35 },
  { kind: 'patatine', x: 0.66, y: 0.56, rot: 0.22 },
  { kind: 'biscotti', x: 0.46, y: 0.2, rot: -0.12 },
];

function snack(R, u, d) {
  const { ctx } = R;
  const z = lerp(1.04, 1.12, EASE.o3(clamp(u / d)));
  cestello(ctx, W / 2, 900, 9.2 * z, FINALE, { floorShift: -u * 60 });
  grade(ctx, 0.18, 0.42);
}


// ─────────────────────────────── 04 · corsia (l'inizio vero della spesa) ───────────────────────────────

const CORSIA = spinta({ V: 95, X0: -70, yaw: 78, t0: -0.4 });
function corsia(R, u, d) {
  const { ctx } = R;
  const s = CORSIA(u, { head: [-3, -8, 0] });
  const cam = { dx: s.X + 40, z: lerp(1.02, 1.06, u / d) };
  drawLayer(ctx, L.corsia, SHOT_AISLE, cam);
  const m = mapper(SHOT_AISLE, cam);
  lightSuper(R);
  // carrello vuoto, mento alto: le ottime intenzioni
  disegnaSpinta(R, m, s, blink({ ...F2.sicuro, gaze: [0.3, 0.1] }, u, [0.9]), []);
  grade(ctx, 0.14, 0.3);
}

// ─────────────────────────────── 05 · prezzi (dettaglio: il dito sui cartellini) ───────────────────────────────

/** Cartellino bianco con prezzo e prezzo al chilo (centro in alto in x, y pixel; s px/cm). */
function cartellino(ctx, x, y, s, prezzo, kilo) {
  ctx.save();
  rr(ctx, x - 4.6 * s, y, 9.2 * s, 5 * s, 0.6 * s);
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = 'rgba(60,40,20,0.18)';
  ctx.shadowBlur = 0.6 * s;
  ctx.shadowOffsetY = 0.2 * s;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#2B2B2B';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${2.1 * s}px Nunito, sans-serif`;
  ctx.fillText(prezzo, x, y + 2.0 * s);
  ctx.font = `700 ${0.85 * s}px Nunito, sans-serif`;
  ctx.fillStyle = '#6B6258';
  ctx.fillText(kilo, x, y + 4.0 * s);
  ctx.restore();
}
/** Ripiano visto di fronte (dettaglio): bordo a quota 0 del proiettore, confezioni sopra. */
function ripiano(ctx, Pj, kinds, x0, passo, s0 = 1, opts = {}) {
  const S = Pj.S;
  const lip = Pj.p(V(0, 0, 0))[1];
  ctx.fillStyle = vgrad(ctx, 0, lip, [[0, '#D9CDB8'], [0.6, '#E2D8C6'], [1, '#D3C6B0']]);
  ctx.fillRect(0, 0, W, lip);
  // ripiano di sopra, fuori fuoco
  const up = lip - 34 * S;
  ctx.save();
  ctx.filter = 'blur(10px)';
  kinds.forEach((k, i) => {
    if (!k) return;
    const x = Pj.p(V(x0 + i * passo + passo / 2, 0, 0))[0];
    prodotto(ctx, k, x, up, S * s0, 0, { dim: 0.25 });
  });
  ctx.fillStyle = SUP.lip;
  ctx.fillRect(0, up, W, 3.2 * S);
  ctx.restore();
  kinds.forEach((k, i) => {
    if (!k) return;
    const x = Pj.p(V(x0 + i * passo, 0, 0))[0];
    prodotto(ctx, k, x, lip, S * s0, 0, { dim: opts.dim ?? 0 });
  });
  ctx.fillStyle = SUP.lip;
  ctx.fillRect(0, lip, W, 3.2 * S);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(0, lip + 3.2 * S, W, 1.2 * S);
  ctx.fillStyle = vgrad(ctx, lip + 4.4 * S, H, [[0, '#CFC2AC'], [1, '#BFB29C']]);
  ctx.fillRect(0, lip + 4.4 * S, W, H);
  return lip;
}

function prezzi(R, u, d) {
  const { ctx } = R;
  const S = 17;
  const Pj = projector(W / 2 + lerp(20, -20, u / d), 880, S);
  ripiano(ctx, Pj, ['pasta', 'pasta', 'pasta', 'pasta', 'pasta'], -26, 13);
  // due marche quasi identiche: la seconda costa 4 centesimi in meno
  const T1 = Pj.p(V(-8, -0.2, 0));
  const T2 = Pj.p(V(9, -0.2, 0));
  cartellino(ctx, T1[0], T1[1] + 0.6 * S, S, '0,99 €', '1,98 €/kg');
  cartellino(ctx, T2[0], T2[1] + 0.6 * S, S, '0,95 €', '1,90 €/kg');
  // il dito scorre sul primo prezzo, si ferma, passa al secondo e lo batte piano due volte
  const tx = track([[0, -10.5], [0.12, -10.5], [0.5, -6.0], [0.62, -6.0], [0.95, 8.4], [d, 9.4]])(u);
  const ty = track([[0, -2.6], [0.5, -2.3], [0.95, -2.6], [d, -2.4]])(u);
  const tap = Math.max(0, Math.sin(clamp((u - 1.0) / 0.42) * Math.PI * 2)) * 0.5;
  const tag = oggetto({ forma: 'box', half: [4.6, 2.5, 0.05], round: 0.05 }, M4([tx > 0 ? 9 : -8, -3.3, 0]));
  const target = V(tx, ty, 0.12 + tap);
  const rot = M4([0, 0, 0], [-35, 18, 152], 'YXZ');
  const r = manoCU(R, Pj, 'R', rot, POSE.indica, { mira: { dito: 0, target }, appoggio: [tag], contro: [tag], manica: { len: 60 } });
  misure('manoR', r);
  grade(ctx, 0.12, 0.34);
}

// ─────────────────────────────── 06 · pasta / 10 · prende (dettaglio: dallo scaffale) ───────────────────────────────

/**
 * Presa di una confezione dallo scaffale: la mano arriva aperta, si chiude sul fianco (presa laterale vera), poi la
 * confezione esce verso la camera e scende fuori campo (verso il carrello). `cfg` = { kind, half, fila, x, ritmo }.
 */
function dalloScaffale(R, u, d, cfg) {
  const { ctx } = R;
  const S = cfg.S ?? 15;
  const Pj = projector(W / 2 + (cfg.pan ?? 0) * u, 900, S);
  const lip = ripiano(ctx, Pj, cfg.fila, cfg.x0, cfg.passo, 1, { dim: 0.03 });
  void lip;
  const [hx, hy, hz] = cfg.half;
  const k = cfg.ritmo ?? 1;
  const tA = 0.55 * k;
  const tL = 0.75 * k;
  const Mshelf = M4([cfg.x, hy + 0.05, -hz - 0.5], [0, 0, 0]);
  const Mbox = traccia([
    [0, [cfg.x, hy + 0.05, -hz - 0.5], [0, 0, 0]],
    [tL, [cfg.x, hy + 0.05, -hz - 0.5], [0, 0, 0]],
    [tL + 0.35 * k, [cfg.x + 1, hy + 1.6, 3], [-8, -6, 2], 'io'],
    [d, [cfg.x + 14, hy - 26, 8], [-14, -16, 10], 'i'],
  ])(u);
  const grip = presaLato('R', cfg.half, { alto: cfg.alto ?? 0, dietro: cfg.dietro ?? -0.6, incl: 58 });
  // avvicinamento: la mano parte in basso a destra, aperta, e arriva sul fianco
  const a = EASE.o3(clamp(u / tA));
  // spostamento nel sistema della scatola: da destra, in basso e verso la camera (mai attraverso la confezione)
  const off = M4([(1 - a) * 9, -(1 - a) * 16, (1 - a) * 8], [0, 0, 0]);
  const Mroot = Mbox.clone().multiply(off).multiply(grip);
  const ob = oggetto({ forma: 'box', half: cfg.half, round: 0.3 }, Mbox);
  const chiusa = a > 0.97;
  const r = manoCU(R, Pj, 'R', Mroot, chiusa ? POSE.aperta : mixPose(POSE.aperta, POSE.riposo, 0.15), {
    objs: [{ ob, draw: (P) => pacco3(R, P, Mbox, cfg.kind, cfg.half, cfg.colori) }],
    presa: chiusa ? SPEC_LATO() : undefined,
    contro: chiusa ? [] : [ob],
    manica: { len: 80 },
  });
  misure('manoR', r);
  void Mshelf;
  grade(ctx, 0.12, 0.34);
}

function pasta(R, u, d) {
  dalloScaffale(R, u, d, { kind: 'pasta', half: PASTA, fila: ['pasta', 'pasta', 'pasta', null, null], x0: -40, passo: 13, x: 13, alto: -3, colori: { lato: '#2A5390', sopra: '#3A66A8' }, pan: -30 });
}
const BISCOTTI = [11, 7.5, 3];
function prende(R, u, d) {
  // calma: stesso gesto della pasta, più lento (nessuna fretta, nessun senso di colpa)
  dalloScaffale(R, u, d, { kind: 'biscotti', half: BISCOTTI, fila: ['biscotti', 'biscotti', null, null], x0: -36, passo: 23.5, x: 11, alto: -1, dietro: -1.3, ritmo: 1.45, colori: { lato: '#D08A2C', sopra: '#E9A23B' }, S: 14 });
}

// ─────────────────────────────── 07 · verdure (dettaglio: cavolo nero preso per i gambi) ───────────────────────────────

function verdure(R, u, d) {
  const { ctx } = R;
  const S = 13.5;
  const Pj = projector(W / 2, 980, S);
  // cassetta inclinata vista di fronte, piena di mazzi di cavolo nero
  ctx.fillStyle = vgrad(ctx, 0, H, [[0, '#E6DCCB'], [1, '#CDBFA6']]);
  ctx.fillRect(0, 0, W, H);
  const crate = (c) => {
    c.fillStyle = '#C79D6E';
    rr(c, 60, 700, 960, 820, 30);
    c.fill();
    c.fillStyle = '#B98C62';
    for (let i = 0; i < 5; i++) c.fillRect(60, 760 + i * 160, 960, 14);
  };
  crate(ctx);
  const theta = -72; // i mazzi giacciono quasi orizzontali, gambi a destra
  const bunches = [[-14, 9], [-2, 4], [-16, -3], [-4, -9], [-15, -15]];
  for (const [bx, by] of bunches) {
    const p = Pj.p(V(bx, by, -2));
    prodotto(ctx, 'cavolo', p[0], p[1], S, (theta * Math.PI) / 180);
  }
  // il mazzo davanti: gambi (cilindro) presi a mano piena, poi sollevato e portato fuori campo in basso a destra
  const tA = 0.5;
  const tL = 0.62;
  const Mst = traccia([
    [0, [4, -10, 0], [0, 0, theta]],
    [tL, [4, -10, 0], [0, 0, theta]],
    [tL + 0.4, [8, -4, 6], [10, 0, theta + 12], 'io'],
    [d, [24, -30, 10], [16, 0, theta + 30], 'i'],
  ])(u);
  // il disegno del mazzo segue la stessa matrice (rotazione nel piano + posizione)
  const e = new THREE.Euler().setFromRotationMatrix(Mst);
  const stemC = V(0, 0, 0).applyMatrix4(Mst);
  const p0 = Pj.p(stemC);
  const mazzo = () => {
    ctx.save();
    ctx.translate(p0[0], p0[1]);
    ctx.rotate(-e.z);
    // gambi: dal centro della presa la base del mazzo è 4 cm più in là lungo l'asse
    prodotto(ctx, 'cavolo', 0, 4.5 * S, S, 0);
    ctx.restore();
  };
  const Mcyl = Mst.clone().multiply(M4([0, 0, 0], [0, 0, 180]));
  const ob = oggetto({ forma: 'cil', r: 1.25, h: 4 }, Mcyl);
  // mano dall'alto sui gambi: palmo verso la cassetta, dita che girano sotto
  const X = V(0, -1, 0).transformDirection(Mcyl);
  const Z = V(0, 0, -1);
  const Y = Z.clone().cross(X).normalize();
  const Rg = new THREE.Matrix4().makeBasis(X, Y, Z);
  const off0 = V(0, -7.7, 2.25).applyMatrix4(Rg);
  const a = EASE.o3(clamp(u / tA));
  const away = V((1 - a) * 8, -(1 - a) * 14, (1 - a) * 10);
  Rg.setPosition(stemC.x - off0.x + away.x, stemC.y - off0.y + away.y, stemC.z - off0.z + away.z + 0.15);
  const chiusa = a > 0.97;
  const r = manoCU(R, Pj, 'R', Rg, POSE.aperta, {
    objs: [{ ob, z: stemC.z - 1, draw: mazzo }],
    presa: chiusa ? { f: WRAP([0, 90, 110, 80]), t: { da: [50, 20, -40, 0, 0], a: [6, 60, -80, 40, 40] } } : undefined,
    contro: chiusa ? [] : [ob],
    manica: { len: 80 },
  });
  misure('manoR', r);
  grade(ctx, 0.12, 0.34);
}

// ─────────────────────────────── 08 · dolci (passa, rallenta, si ferma, torna indietro) ───────────────────────────────

/** Nel carrello: pasta, cavolo nero, spinaci, peperoncino (la lista vera li segna già presi). */
const DENTRO = [
  { kind: 'pasta', dx: 24, y: 0, rot: -0.06 },
  { kind: 'spinaci', dx: 42, y: 0, rot: 0.05 },
  { kind: 'cavolo', dx: 60, y: 2, rot: 1.25 },
  { kind: 'peperoncino', dx: 34, y: 18, rot: 0.7 },
];
const DOLCI = spinta({ V: 92, X0: -210, yaw: 78, t0: -0.3, tStop: 2.7, dStop: 236, handle: 39 });
const PROMO_X = -86;
const U_STOP = 2.75;
const U_BACK = 3.15;
function dolci(R, u, d) {
  const { ctx } = R;
  // passa davanti ai dolci, si ferma più in là; poi fa due passi indietro (la stessa camminata al contrario)
  const back = u > U_BACK;
  const τ = back ? Math.max(1.55, U_STOP - (u - U_BACK) * 0.95) : Math.min(u, U_STOP);
  const turn = ramp(u, 2.55, 3.05);
  const pass = ramp(u, 0.7, 1.15) * (1 - ramp(u, 1.6, 2.0));
  const s = DOLCI(τ, { head: [0, -10 * pass + 38 * turn * (1 - 0.6 * ramp(u, 3.6, 4.1)), 0] });
  const cam = { dx: lerp(-60, s.X + 30, 0.75), z: 1.05 };
  drawLayer(ctx, L.dolci, SHOT_AISLE, cam);
  const m = mapper(SHOT_AISLE, cam);
  lightSuper(R);
  drawPromo(ctx, m, PROMO_X, [3, 3, 3, 3], ['bibita', 'patatine', 'biscotti', 'cereali']);
  const face = blink(turn > 0.5 ? { ...F2.tentato, gaze: [-0.8, 0] } : pass > 0.3 ? { ...F2.sicuro, gaze: [-0.6, 0] } : F2.sicuro, u, [0.4, 2.2, 3.4]);
  disegnaSpinta(R, m, s, face, [], { contenuto: DENTRO });
  grade(ctx, 0.14, 0.3);
}

// ─────────────────────────────── 09 · guarda (mezzo primo piano, tentato) ───────────────────────────────

function guarda(R, u, d) {
  const face = track([
    [0, { ...F2.neutra, gaze: [-0.7, 0] }],
    [0.35, { ...F2.tentato, gaze: [-0.8, 0] }, 'o'],
    [1.0, { ...F2.tentato, gaze: [-0.8, 0.05], mouth: { curve: 0.7, open: 0, w: 1.0, skew: 0.45 } }],
    [d, { ...F2.tentato, gaze: [-0.8, 0.05], mouth: { curve: 0.7, open: 0, w: 1.0, skew: 0.45 } }],
  ]);
  const pose = track([
    [0, P(CU_BASE, { head: [2, 14, 0] })],
    [0.5, P(CU_BASE, { head: [-2, 18, -5], neck: [-2, 4, 0] }), 'io'],
    [d, P(CU_BASE, { head: [-3, 19, -7], neck: [-2, 5, 0] })],
  ]);
  closeup(R, u, {
    bg: L.bokeh, shot: CU_SHOT, X: 2, yaw: -16,
    cam: (k) => ({ dx: lerp(-1, 1, k / d), dy: 0, z: lerp(1.05, 1.12, EASE.io(clamp(k / d))) }),
    pose: (k) => breathe(pose(k), k), face, blinks: [1.15],
  });
  vieta([280, 360, 800, 1080], 'volto');
  grade(R.ctx, 0.16, 0.36);
}

// ─────────────────────────────── 11 · lista (soggettiva: il telefono in mano) ───────────────────────────────

const CULLA = M4([4.6, -6.5, 1.98], [0, 0, -90]);
const SPEC_TEL = { f: WRAP([0, 70, 105, 70]), t: { da: [26, 80, -62, 0, 0], a: [26, 40, -62, 40, 50] } };
/** Punto dello schermo (px dell'app 390×844) → coordinate locali del telefono. */
const schermo = (x, y, h = 0.02) => {
  const w = 6.64;
  const hh = w * (844 / 390);
  return V(-w / 2 + (x / 390) * w, hh / 2 - (y / 844) * hh, 0.42 + h);
};
function lista(R, u, d, env) {
  const { ctx } = R;
  sfondo(ctx, L.bokeh2, 10 * u, 0, 1.2);
  ctx.fillStyle = 'rgba(40,30,20,0.18)';
  ctx.fillRect(0, 0, W, H);
  const S = 64;
  const Pj = projector(W / 2 + 40, 800, S);
  const Mphone = traccia([
    [0, [0, -0.6, 0], [-8, 4, 3]],
    [d, [0, 0, 0], [-6, 2, 2]],
  ])(u);
  const ph = oggetto({ forma: 'box', half: [3.6, 7.4, 0.42], round: 0.42 }, Mphone);
  const Mroot = Mphone.clone().multiply(CULLA.clone().invert());
  const drawPh = (P) => telefono(R, P, Mphone, (c, w, h) => c.drawImage(env.ui.lista, 0, 0, w, h));
  // una mano sola, presa a culla (dita attorno al bordo, pollice sul fianco): legge, il telefono respira con lui
  const rL = manoCU(R, Pj, 'L', Mroot, POSE.aperta, { objs: [{ ob: ph, draw: drawPh }], presa: SPEC_TEL, manica: { len: 30 } });
  misure('manoL', rL);
  // schermo: niente sottotitoli sopra
  const c = [schermo(0, 0), schermo(390, 844)].map((v) => Pj.p(v.applyMatrix4(Mphone)));
  vieta([Math.min(c[0][0], c[1][0]), Math.min(c[0][1], c[1][1]), Math.max(c[0][0], c[1][0]), Math.max(c[0][1], c[1][1])], 'schermo');
  grade(ctx, 0.1, 0.36);
}

// ─────────────────────────────── 12 · completa (dall'alto) / 13 · carrello ───────────────────────────────

const PRIMA = ['pasta', 'cavolo', 'spinaci', 'peperoncino', 'biscotti'];
function completa(R, u, d) {
  const { ctx } = R;
  const s = 9.6;
  // limoni, carciofi e cioccolato entrano a ritmo; le patatine restano un attimo sospese in mano (esitazione) e poi giù
  const arrivi = { limone: [0.12, 0.3], carciofo: [0.5, 0.66], cioccolato: [0.9], patatine: [1.95] };
  const items = [];
  const count = {};
  for (const it of FINALE) {
    const n = (count[it.kind] = (count[it.kind] ?? 0) + 1) - 1;
    if (PRIMA.includes(it.kind)) {
      items.push(it);
      continue;
    }
    const t0 = arrivi[it.kind][n];
    const k = clamp((u - t0) / 0.18);
    if (k <= 0) continue;
    items.push({ ...it, drop: 1 - EASE.o(k) });
  }
  cestello(ctx, W / 2, 900, s, items, {});
  // la mano con le patatine: entra dal basso, resta sospesa (piccolo dondolio), lascia andare
  const pat = FINALE.find((i) => i.kind === 'patatine');
  const bx = W / 2 + (pat.x - 0.5) * 56 * s;
  const by = 900 + (pat.y - 0.5) * 86 * s;
  const inn = EASE.o3(ramp(u, 1.0, 1.35));
  const out = EASE.i(ramp(u, 2.0, 2.35));
  if (inn > 0 && u < 1.95) {
    const wob = Math.sin(u * 9) * 0.06 * (1 - ramp(u, 1.7, 1.95));
    ctx.save();
    ctx.translate(bx, by + (1 - inn) * 900);
    ctx.rotate(pat.rot + wob);
    ctx.globalAlpha = 1;
    ctx.filter = 'blur(2px)';
    prodotto(ctx, 'patatine', 0, (27 * s * 1.35) / 2, s * 1.35, 0);
    ctx.restore();
  }
  if (inn > 0 && out < 1) {
    // mano vista dall'alto: palmo sulla busta vicino al bordo, dita distese sopra, pollice sotto il bordo
    const sc = s * 1.35;
    const Pj = projector(bx, by + (1 - inn) * 900 + out * 900, sc);
    const rot = -(pat.rot + (u < 1.95 ? Math.sin(u * 9) * 0.06 * (1 - ramp(u, 1.7, 1.95)) : 0)) * 180 / Math.PI;
    const Rb = M4([0, 0, 0], [0, 0, rot]);
    const edge = -13.5;
    // la busta intera (gonfia, 2,4 cm) come forma dei contatti: le dita si appoggiano sopra, il pollice sotto il bordo
    const seam = oggetto({ forma: 'box', half: [9.5, 13.5, 1.2], round: 1.0 }, Rb);
    const Mr = Rb.clone().multiply(new THREE.Matrix4().makeBasis(V(1, 0, 0), V(0, -1, 0), V(0, 0, -1)).setPosition(0, edge + 1.6 - 3.55, 1.2 + 1.47 + 0.05));
    const open = u > 1.95;
    const r = manoCU(R, Pj, 'R', Mr, open ? POSE.aperta : POSE.aperta, {
      objs: open ? [] : [{ ob: seam, z: 0, draw: () => {} }],
      presa: open ? undefined : { f: WRAP([0, 30, 40, 24]), t: { da: [50, 20, -40, 0, 0], a: [30, 70, -70, 50, 50] } },
      manica: { len: 70 },
      id: 'busta',
    });
    misure('manoR', r);
  }
  grade(ctx, 0.16, 0.4);
}
function carrello(R, u, d) {
  snack(R, u + 0.5, d + 0.5);
}

export const SHOTS = { confronto, serio, snack, corsia, prezzi, pasta, verdure, dolci, guarda, prende, lista, completa, carrello };
