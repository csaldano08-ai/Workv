/**
 * Rig di Mina V3: dai parametri di posa alla scena vettoriale.
 *
 * Braccia: una curva di Bézier cubica dalla spalla al polso. La partenza esce dal fianco (direzione `out`), l'arrivo
 * segue l'orientamento della mano (direzione `dir`): la curva si piega da un solo lato, senza gomiti appuntiti, e la
 * mano è sempre disegnata sull'estremità, ruotata come la tangente finale. Spessore costante (un tratto, non una forma
 * scalata). Le braccia non si deformano con il corpo: seguono solo i punti di attacco.
 *
 * Corpo: una matrice con respiro, schiacciamento e allungamento attorno alla base, inclinazione e salto. Ingredienti e
 * manico si muovono con il corpo e hanno un'oscillazione secondaria (inclinazione con la base ferma), così restano
 * sempre dentro la borsa.
 */
import {
  BODY,
  CX,
  GROUND,
  HANDLE_W,
  HAT,
  APRON_TOP,
  INK,
  P,
  PIVOT,
  SW,
  TUBE_OUT,
  apronCmds,
  apronStrings,
  bodyCmds,
  breadCmds,
  breadHi,
  calyxCmds,
  carrotCmds,
  carrotLeafCmds,
  carrotLeafVeins,
  carrotLines,
  dropCmds,
  footCmds,
  footHiCmds,
  handShape,
  handleCmds,
  handleEndsCmds,
  handleHiCmds,
  hatBandCmds,
  hatBandShade,
  hatFolds,
  hatPuffCmds,
  leafCmds,
  lettuceCmds,
  lettuceVeins,
  questionCmds,
  sparkCmds,
  spoonLocal,
  tomatoCmds,
  tomatoHi,
  tomatoShadeCmds,
} from './art';
import type { HandParams } from './art';
import { FACE, browCmds, eyeCmds, mouthCmds, type FaceParams } from './face';
import { add, apply, chain, cubicAt, cubicLength, dist, ellipse, lerpPt, mulPt, polar, rotate, scale, sub, translate, type Cubic, type Mat, type Pt } from './geometry';
import { flat, group, line, shape, tube, type SceneNode } from './scene';

export type Side = 'L' | 'R';

export interface ArmParams {
  /** Attacco al corpo (coordinate del corpo). */
  root: Pt;
  /** Polso (coordinate del corpo). */
  wrist: Pt;
  /** Direzione con cui il braccio esce dal corpo (gradi, 0 = destra, 90 = giù). */
  out: number;
  /** Direzione della mano = tangente finale del braccio (gradi). */
  dir: number;
  /** Curvatura: lunghezza relativa delle tangenti (0 = dritto). */
  bend: number;
  /** Rotazione del polso (gradi): la mano saluta senza muovere tutto il braccio. */
  twist: number;
  /** Forma della mano: nocche, indice, pollice, tagli delle dita, lato verso il corpo. */
  hand: HandParams;
  /** 1 = braccio davanti al corpo (mano al mento), 0 = dietro (esce dal fianco). */
  front: number;
  /** Cucchiaio in mano (Mina Chef). */
  spoon: number;
}

export interface BodyParams {
  x: number;
  y: number;
  /** Inclinazione (gradi) attorno al centro della base. */
  tilt: number;
  sx: number;
  sy: number;
}

export interface Params {
  body: BodyParams;
  face: FaceParams;
  arms: Record<Side, ArmParams>;
  /** Spostamento delle caviglie rispetto al riposo (coordinate del mondo, il salto è già nel corpo). */
  feet: Record<Side, Pt>;
  /** Oscillazione secondaria di manico e ingredienti (gradi) e loro sobbalzo verticale. */
  sway: number;
  bounce: number;
  /** Ingredienti sollevati o sistemati (0 = a riposo, 1 = alzati di 4 unità: restano sempre nella borsa). */
  lift: { bread: number; tomato: number; carrot: number };
  /** Segni: 0 = assenti, 1 = pieni. */
  marks: { sparkL: number; sparkR: number; question: number; drop: number };
  /** Accessori di Mina Chef (cappello, grembiule): 0 = assenti, 1 = indossati (valori intermedi: compaiono). */
  chef: number;
  /** Foglia del marchio sul corpo (la reference non la mostra: spenta per default). */
  leaf: number;
}

export const SIDES: Side[] = ['L', 'R'];
const sgn = (s: Side) => (s === 'L' ? -1 : 1);

/** Spalle (nascoste dietro il fianco), polsi a riposo, anche e caviglie. */
export const RIG = {
  shoulderY: 131,
  /** Centro delle anche: come nella reference, un poco a destra. */
  hipCX: 102,
  hipDX: 15.6,
  hipY: 164,
  ankleY: 185.5,
  armW: 5.8,
  armOut: 2.7,
  legW: 3.5,
  legOut: 2.2,
} as const;

export const shoulderOf = (s: Side): Pt => [s === 'L' ? 49 : 151, RIG.shoulderY];

export function restArm(s: Side): ArmParams {
  const k = sgn(s);
  return {
    root: shoulderOf(s),
    wrist: k < 0 ? [34, 149] : [166, 148.5],
    // Partenza più orizzontale della corda e arrivo più verticale: il braccio si piega da un solo lato, verso fuori.
    out: k < 0 ? 150 : 30,
    dir: k < 0 ? 103 : 77,
    bend: 0.8,
    twist: 0,
    hand: { fist: 0, point: 0, thumb: 0, notch: 1, side: k < 0 ? -1 : 1 },
    front: 0,
    spoon: 0,
  };
}

export function neutralFace(): FaceParams {
  return {
    eyeL: { shape: 'oval', open: 1, scale: 1 },
    eyeR: { shape: 'oval', open: 1, scale: 1 },
    gaze: [0, 0],
    mouth: { open: 0, curve: 1.1, w: 1, round: 0, x: 0, y: 0, tilt: 0 },
    browL: { show: 0, raise: 0, angle: 0 },
    browR: { show: 0, raise: 0, angle: 0 },
    blush: 1,
  };
}

export function neutralParams(): Params {
  return {
    body: { x: 0, y: 0, tilt: 0, sx: 1, sy: 1 },
    face: neutralFace(),
    arms: { L: restArm('L'), R: restArm('R') },
    feet: { L: [0, 0], R: [0, 0] },
    sway: 0,
    bounce: 0,
    lift: { bread: 0, tomato: 0, carrot: 0 },
    marks: { sparkL: 0, sparkR: 0, question: 0, drop: 0 },
    chef: 0,
    leaf: 0,
  };
}

// ─────────────────────────────── calcoli del rig ───────────────────────────────

export function bodyMatrix(b: BodyParams): Mat {
  return chain(translate(b.x, b.y), translate(PIVOT[0], PIVOT[1]), rotate(b.tilt), scale(b.sx, b.sy), translate(-PIVOT[0], -PIVOT[1]));
}

const wrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

/**
 * Tangenti del braccio rispetto alla corda spalla→polso. Una sola piega: se partenza e arrivo deviano dallo stesso
 * lato (la curva farebbe una «S»), si toglie a entrambe la deviazione comune. La correzione è continua: nessun salto
 * quando un gesto attraversa quella zona. Deviazioni oltre 100° vengono limitate (niente anelli).
 */
export function armAngles(a: ArmParams, S: Pt, W: Pt, tilt: number): { out: number; end: number } {
  const chord = (Math.atan2(W[1] - S[1], W[0] - S[0]) * 180) / Math.PI;
  let d1 = Math.max(-100, Math.min(100, wrap(a.out + tilt - chord)));
  let d2 = Math.max(-100, Math.min(100, wrap(a.dir + tilt - chord)));
  if (d1 * d2 > 0) {
    const m = Math.sign(d1) * Math.min(Math.abs(d1), Math.abs(d2));
    d1 -= m;
    d2 -= m;
  }
  // Le due deviazioni devono essere simili (almeno il 65% l'una dell'altra), altrimenti il poligono di controllo non
  // è convesso e vicino a un'estremità comparirebbe un flesso.
  const big = Math.max(Math.abs(d1), Math.abs(d2));
  if (big > 0) {
    const sg = Math.abs(d1) >= Math.abs(d2) ? Math.sign(d1) : -Math.sign(d2);
    d1 = sg * Math.max(Math.abs(d1), 0.65 * big);
    d2 = -sg * Math.max(Math.abs(d2), 0.65 * big);
  }
  return { out: chord + d1, end: chord + d2 };
}

/** Curva del braccio nel mondo. */
export function armCurve(a: ArmParams, B: Mat, tilt: number): Cubic {
  const S = apply(B, a.root);
  const W = apply(B, a.wrist);
  const D = Math.max(1, dist(S, W));
  const g = armAngles(a, S, W, tilt);
  return [S, add(S, mulPt(polar(1, g.out), D * 0.42 * a.bend)), sub(W, mulPt(polar(1, g.end), D * 0.4 * a.bend)), W];
}

/** Matrice della mano: sul polso, orientata come la fine del braccio più la rotazione del polso. */
export function handMatrix(a: ArmParams, curve: Cubic, s: Side, tilt: number): Mat {
  const W = curve[3];
  const end = (Math.atan2(W[1] - curve[2][1], W[0] - curve[2][0]) * 180) / Math.PI;
  const ang = dist(W, curve[2]) > 1e-6 ? end : a.dir + tilt;
  return chain(translate(W[0], W[1]), rotate(ang + a.twist * sgn(s)));
}

export function hipOf(s: Side): Pt {
  return [RIG.hipCX + sgn(s) * RIG.hipDX, RIG.hipY];
}

export function ankleOf(p: Params, s: Side): Pt {
  const f = p.feet[s];
  return [RIG.hipCX + sgn(s) * RIG.hipDX + f[0] + p.body.x, RIG.ankleY + f[1] + p.body.y];
}

export function legCurve(p: Params, B: Mat, s: Side): Cubic {
  const H = apply(B, hipOf(s));
  const A = ankleOf(p, s);
  const D = Math.max(1, dist(H, A));
  return [H, [H[0], H[1] + D * 0.4], [A[0], A[1] - D * 0.35], A];
}

// ─────────────────────────────── parti statiche ───────────────────────────────

const STATIC = (() => {
  const lettuce = [shape(lettuceCmds, P.lettuce), ...lettuceVeins.map((v) => line(v, P.lettuceVein, 1.8))];
  const bread = [shape(breadCmds, P.bread), ...breadHi.map((v) => line(v, P.breadHi, 2.2))];
  const carrot = [shape(carrotLeafCmds, P.leafy), ...carrotLeafVeins.map((v) => line(v, P.leafyVein, 1.7)), shape(carrotCmds, P.carrot), ...carrotLines.map((v) => line(v, P.carrotLine, 2))];
  const tomato = [shape(tomatoCmds, P.tomato), flat(tomatoShadeCmds, P.tomatoShade), line(tomatoHi, P.white, 2.1), shape(calyxCmds, P.calyx, 2.2)];
  const handle = [...tube(handleCmds, P.handle, HANDLE_W, TUBE_OUT, undefined, 'butt'), line(handleHiCmds, P.handleHi, 2, undefined, 'round')];
  const handleEnds = handleEndsCmds.flatMap((c) => tube(c, P.handle, HANDLE_W, TUBE_OUT, undefined, 'butt'));
  const bodyShade = flat(bodyCmds, P.bodyShade);
  const bodyFill = flat(bodyCmds, P.body, undefined, scale(0.972, 0.966, BODY.tl[0] + 5, BODY.top + 4));
  const bodyLine: SceneNode = { k: 'p', d: shape(bodyCmds, 'none').d, stroke: INK, sw: SW };
  const hat = [shape(hatPuffCmds, P.hat), ...hatFolds.map((f) => line(f, P.hatShade, 1.6)), shape(hatBandCmds, P.hat), line(hatBandShade, P.hatShade, 1.8)];
  const leafA = leafCmds([100, 168], 8.5, -28);
  const apron = [...apronStrings.map((s) => line(s, P.string, 1.6)), shape(apronCmds, P.apron), shape(leafA.leaf, P.apronLeaf, 1.6, P.limb), line(leafA.vein, P.apronLeafVein, 1.3)];
  const leafB = leafCmds([136, 158], 6.5, -30);
  const bodyLeaf = [shape(leafB.leaf, P.apronLeaf, 1.6, P.limb), line(leafB.vein, P.apronLeafVein, 1.2)];
  const body = [bodyShade, bodyFill, bodyLine];
  // Liste congelate: il componente crea i loro elementi una volta sola e li riusa a ogni fotogramma.
  const f = <T,>(a: T[]) => Object.freeze(a) as readonly T[];
  return { lettuce: f(lettuce), bread: f(bread), carrot: f(carrot), tomato: f(tomato), handle: f(handle), handleEnds: f(handleEnds), body: f(body), hat: f(hat), apron: f(apron), bodyLeaf: f(bodyLeaf) };
})();

// ─────────────────────────────── scena ───────────────────────────────

const skewAround = (deg: number, py: number, dy = 0): Mat => {
  const t = Math.tan((deg * Math.PI) / 180);
  return [1, 0, -t, 1, t * py, dy];
};

function faceNodes(f: FaceParams): SceneNode[] {
  const out: SceneNode[] = [];
  const shift: Pt = [f.gaze[0] * 1.4, f.gaze[1] * 0.8];
  const look: Pt = [f.gaze[0] * 1.6, f.gaze[1] * 1.4];
  for (const s of SIDES) {
    const k = sgn(s);
    const b = f.blush;
    out.push(flat(ellipse(FACE.cx + k * FACE.cheekDX + shift[0], FACE.cheekY + shift[1], 8.8 * b, 5.8 * b), P.cheek));
  }
  for (const s of SIDES) {
    const k = sgn(s);
    const e = s === 'L' ? f.eyeL : f.eyeR;
    const c: Pt = [FACE.cx + k * FACE.eyeDX + shift[0] + look[0], FACE.eyeY + shift[1] + look[1]];
    const eye = eyeCmds(c, e, s === 'L' ? 1 : -1);
    out.push(eye.fill ? shape(eye.cmds, P.eye, FACE.eyeStroke, P.eye) : line(eye.cmds, P.eye, FACE.eyeStroke + 0.2));
    const br = s === 'L' ? f.browL : f.browR;
    if (br.show > 0.04) out.push(line(browCmds([c[0], FACE.browY + shift[1]], br, k as -1 | 1), INK, 2.3 * Math.min(1, br.show * 1.5)));
  }
  const m = mouthCmds([FACE.cx + shift[0], FACE.mouthY + shift[1]], f.mouth);
  if (m.isOpen) {
    out.push(flat(m.shape, P.mouthIn));
    if (m.tongue) out.push(flat(m.tongue, P.tongue));
  }
  out.push({ k: 'p', d: shape(m.shape, 'none').d, stroke: INK, sw: 2.6 });
  return out;
}

function handNodes(a: ArmParams, M: Mat): SceneNode[] {
  const h = handShape(a.hand);
  const out: SceneNode[] = [...h.back.map((c) => shape(c, P.limb, 2.6, INK, M)), shape(h.palm, P.limb, 2.6, INK, M), flat(h.hi, P.limbHi, 0.6, M)];
  for (const n of h.notches) out.push(line(n, INK, 1.7, M));
  if (h.thumb) out.push(shape(h.thumb, P.limb, 2.4, INK, M));
  return out;
}

function spoonNodes(M: Mat): SceneNode[] {
  return [...tube(spoonLocal.handle, P.wood, 3.4, 1.9, M), shape(spoonLocal.bowl, P.wood, 2.2, INK, M), flat(spoonLocal.bowlIn, P.woodDark, undefined, M), flat(spoonLocal.bowlHi, P.woodHi, 0.9, M)];
}

/** Contorno del corpo come poligono nel mondo (per sapere dove il braccio passa sopra la borsa). */
const BODY_POLY: Pt[] = (() => {
  const pts: Pt[] = [];
  let cur: Pt = [0, 0];
  for (const c of bodyCmds) {
    if (c[0] === 'M') cur = c[1];
    if (c[0] === 'C') {
      for (let i = 1; i <= 6; i++) pts.push(cubicAt([cur, c[1], c[2], c[3]], i / 6));
      cur = c[3];
    }
  }
  return pts;
})();
export function insideBody(B: Mat, p: Pt, poly: readonly Pt[] = BODY_POLY.map((q) => apply(B, q))): boolean {
  let r = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) r = !r;
  }
  return r;
}

/** Parte della cubica tra t0 e t1 (de Casteljau). */
function subCubic(c: Cubic, t0: number, t1: number): Cubic {
  const split = (q: Cubic, t: number): [Cubic, Cubic] => {
    const ab = lerpPt(q[0], q[1], t);
    const bc = lerpPt(q[1], q[2], t);
    const cd = lerpPt(q[2], q[3], t);
    const abc = lerpPt(ab, bc, t);
    const bcd = lerpPt(bc, cd, t);
    const m = lerpPt(abc, bcd, t);
    return [
      [q[0], ab, abc, m],
      [m, bcd, cd, q[3]],
    ];
  };
  const right = split(c, t0)[1];
  return split(right, (t1 - t0) / (1 - t0 || 1))[0];
}

/**
 * Dove il braccio rientra sopra il corpo (mano al mento): da lì in poi va disegnato davanti. Restituisce il parametro
 * della curva poco prima del rientro (ancora fuori dalla borsa), oppure null se il braccio non torna sopra il corpo.
 * La spalla resta così sempre dietro la borsa e il passaggio dietro → davanti avviene fuori dalla sagoma.
 */
export function frontSplit(c: Cubic, B: Mat): number | null {
  const n = 48;
  const poly = BODY_POLY.map((q) => apply(B, q));
  let wasOut = false;
  let lastOut = -1;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const inside = insideBody(B, cubicAt(c, t), poly);
    if (!inside) {
      wasOut = true;
      lastOut = t;
    } else if (wasOut) {
      // Rientro: si taglia appena prima, fuori dal contorno (circa 3 unità).
      const back = Math.max(0, lastOut - 3 / Math.max(1, cubicLength(c)));
      return back;
    }
  }
  return null;
}

/** Braccio: parte dietro il corpo e, se rientra sopra la borsa, parte davanti con la mano. */
function armNodes(p: Params, s: Side, B: Mat): { back: SceneNode | null; front: SceneNode | null } {
  const a = p.arms[s];
  const c = armCurve(a, B, p.body.tilt);
  const name = s === 'L' ? 'braccio-sinistro' : 'braccio-destro';
  // Il pugno è un poco più grande della muffola, come nella reference.
  const M = chain(handMatrix(a, c, s, p.body.tilt), scale(1 + 0.1 * a.hand.fist));
  const hand: SceneNode[] = [];
  if (a.spoon > 0.03) hand.push(group('cucchiaio', spoonNodes(chain(M, translate(9, 0), scale(Math.min(1.15, a.spoon)), translate(-9, 0)))));
  hand.push(group(s === 'L' ? 'mano-sinistra' : 'mano-destra', handNodes(a, M)));
  const path = (q: Cubic) => [['M', q[0]], ['C', q[1], q[2], q[3]]] as const;
  const ts = a.front >= 0.5 ? frontSplit(c, B) : null;
  if (ts === null) return { back: group(name, [...tube(path(c), P.limb, RIG.armW, RIG.armOut), ...hand]), front: null };
  // Le due parti si sovrappongono un poco (stesso colore): la giuntura non si vede.
  const backPart = subCubic(c, 0, Math.min(1, ts + 0.02));
  const frontPart = subCubic(c, ts, 1);
  return {
    back: group(`${name}-spalla`, tube(path(backPart), P.limb, RIG.armW, RIG.armOut)),
    front: group(name, [...tube(path(frontPart), P.limb, RIG.armW, RIG.armOut, undefined, 'butt'), ...hand]),
  };
}

function legNodes(p: Params, s: Side, B: Mat): SceneNode {
  const c = legCurve(p, B, s);
  const cmds = [['M', c[0]], ['C', c[1], c[2], c[3]]] as const;
  const A = c[3];
  const F = chain(translate(A[0], A[1]), s === 'L' ? scale(-1, 1) : scale(1, 1));
  return group(s === 'L' ? 'gamba-sinistra' : 'gamba-destra', [...tube(cmds, P.leg, RIG.legW, RIG.legOut, undefined, 'butt'), group(s === 'L' ? 'piede-sinistro' : 'piede-destro', [shape(footCmds, P.foot, 2.5, INK, F), flat(footHiCmds, P.footHi, 0.8, F)])]);
}

function markNodes(p: Params, B: Mat): SceneNode[] {
  const out: SceneNode[] = [];
  const m = p.marks;
  for (const s of SIDES) {
    const v = s === 'L' ? m.sparkL : m.sparkR;
    if (v < 0.03) continue;
    const a = p.arms[s];
    const c = armCurve(a, B, p.body.tilt)[3];
    const pointing = a.hand.point > 0.5;
    const ang = a.dir + p.body.tilt + a.twist * sgn(s);
    const center = add(c, polar(pointing ? 21 : 12, ang));
    const deg = pointing ? ang : s === 'L' ? -125 : -55;
    out.push(group(s === 'L' ? 'trattini-sinistra' : 'trattini-destra', sparkCmds(center, deg, v, pointing ? 2 : 3).map((cm) => line(cm, P.spark, 2.8))));
  }
  if (m.question > 0.03) {
    const q = questionCmds(apply(B, [CX + 66, 40]), m.question);
    out.push(group('punto-interrogativo', [line(q.hook, P.question, 3.4), flat(q.dot, P.question)]));
  }
  if (m.drop > 0.03) {
    const d = dropCmds(apply(B, [CX + 52, 96]), m.drop);
    out.push(group('goccia', [shape(d.drop, P.drop, 1.8), line(d.hi, P.dropHi, 1.5)]));
  }
  return out;
}

/** Scena completa per i parametri dati. */
export function buildScene(p: Params): SceneNode[] {
  const B = bodyMatrix(p.body);
  const chef = p.chef > 0.02;
  const sway = skewAround(p.sway, BODY.top + 6, p.bounce);
  const lift = (v: number, pivot: Pt, deg: number): Mat => {
    const k = Math.max(-0.5, Math.min(1, v));
    return chain(translate(0, -4 * k), rotate(deg * k, pivot[0], pivot[1]));
  };
  const handleSway = skewAround(p.sway * 1.25, 88);
  const shadowK = Math.max(0.55, 1 - Math.max(0, -p.body.y) / 40);
  const nodes: SceneNode[] = [];
  nodes.push(group('ombra', [flat(ellipse(CX + p.body.x, GROUND, 56 * shadowK, 4.6 * shadowK), P.shadow, 0.12 * shadowK)]));
  nodes.push(legNodes(p, 'L', B), legNodes(p, 'R', B));
  const back: SceneNode[] = [
    group(
      'ingredienti',
      [
        group('verdure', STATIC.lettuce),
        group('pane', STATIC.bread, lift(p.lift.bread, [50, 96], -5)),
        group('carota', STATIC.carrot, lift(p.lift.carrot, [138, 96], 6)),
        group('pomodoro', STATIC.tomato, lift(p.lift.tomato, [98, 92], 3)),
      ],
      sway,
    ),
  ];
  if (chef) back.push(group('manico', STATIC.handle, handleSway));
  nodes.push(group('corpo-dietro', back, B));
  const arms = SIDES.map((s) => armNodes(p, s, B));
  for (const a of arms) if (a.back) nodes.push(a.back);
  const front: SceneNode[] = [group('corpo', STATIC.body)];
  if (p.leaf > 0.5 && !chef) front.push(group('foglia', STATIC.bodyLeaf));
  if (chef) {
    const k = Math.max(0, Math.min(1, (p.chef - 0.3) / 0.7));
    if (k > 0.02) front.push(group('grembiule', STATIC.apron, scale(1, k, CX, APRON_TOP)));
    front.push(group('manico-attacchi', STATIC.handleEnds, handleSway));
    // Il cappello calza la testa: davanti al bordo della borsa, scende dall'alto con un piccolo rimbalzo.
    const h = Math.max(0, Math.min(1.12, p.chef));
    front.push(group('cappello-chef', STATIC.hat, chain(translate(0, (1 - Math.min(1, h)) * -26), scale(h, h, HAT.cx, HAT.bandBot))));
  }
  else front.push(group('manico', STATIC.handle, handleSway));
  front.push(group('viso', faceNodes(p.face)));
  nodes.push(group('corpo-davanti', front, B));
  for (const a of arms) if (a.front) nodes.push(a.front);
  nodes.push(...markNodes(p, B));
  return nodes;
}

/** Riquadro del disegno: abbastanza largo per mani alzate, cappello e segni. */
export const VIEW = { x: -6, y: -14, w: 212, h: 218 } as const;
export const VIEWBOX = `${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`;
/** Linea dei piedi (fondo delle scarpe) nel disegno, per chi appoggia Mina su una linea (intro). */
export const FEET_Y = 190;
/** Riquadro della figura a riposo (larghezza = `size` nelle pagine). */
export const LAYOUT = { x: 18, y: 8, w: 166, h: 194 } as const;
export const RATIO = LAYOUT.h / LAYOUT.w;
/** Per i test: il corpo nel mondo. */
export const bodyOutlineY = { top: BODY.top, bot: BODY.bot };
