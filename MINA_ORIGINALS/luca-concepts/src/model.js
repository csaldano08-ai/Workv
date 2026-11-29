/**
 * Luca — modello condiviso dai tre concept (A 2D cel, B 2.5D, C 3D).
 *
 * Un solo scheletro (ossa three.js, unità: centimetri, y in alto, z verso la camera), le stesse proporzioni, la stessa
 * palette, le stesse pose e le stesse espressioni. I concept cambiano solo il modo di disegnare: così il confronto è
 * sullo stile e non su tre personaggi diversi, e le pose approvate valgono per qualunque motore si scelga.
 */
import * as THREE from '/node_modules/three/build/three.module.js';

export const PAL = {
  hair: '#5A3A2A',
  hairDark: '#3E271C',
  hairLight: '#7A5238',
  skin: '#F2B48F',
  skinShade: '#DB9370',
  skinLight: '#FBCDAE',
  blush: '#F0957C',
  hoodie: '#5B6E9C',
  hoodieShade: '#44547D',
  hoodieLight: '#7E90BC',
  tee: '#F3EBDD',
  teeShade: '#D9CDB8',
  pants: '#3B3E47',
  pantsShade: '#2A2C34',
  pantsLight: '#555965',
  shoe: '#EDEAE4',
  shoeGrey: '#A9ADB5',
  sole: '#FFFFFF',
  pack: '#34343A',
  packShade: '#232327',
  packLight: '#4C4C55',
  eye: '#2A1C16',
  white: '#FFFFFF',
  mouth: '#7C2F27',
  tongue: '#E7786B',
  line: '#2B2233',
  phone: '#23252B',
  screen: '#BFE3C8',
};

/** Proporzioni (cm). Circa 6,2 teste: giovane adulto snello e stilizzato, non un bambino. */
export const DIM = {
  height: 178,
  pelvisY: 96,
  spine: 12,
  chest: 20,
  neck: 18,
  headPivot: 6.5,
  shoulderX: 16.8,
  shoulderY: 13,
  upperArm: 28,
  foreArm: 25,
  hand: 8,
  hipX: 8.6,
  hipY: -4,
  thigh: 42,
  shin: 42,
  ankleY: 8,
};

const deg = (d) => (d * Math.PI) / 180;

/** Scheletro: gruppo radice (orientamento della vista) → bacino → colonna, braccia, gambe. */
export function buildSkeleton() {
  const J = {};
  const mk = (name, parent, x, y, z, order = 'XYZ') => {
    const o = new THREE.Object3D();
    o.name = name;
    o.position.set(x, y, z);
    o.rotation.order = order;
    o.userData.rest = new THREE.Vector3(x, y, z);
    if (parent) parent.add(o);
    J[name] = o;
    return o;
  };
  const view = mk('view', null, 0, 0, 0);
  const root = mk('root', view, 0, DIM.pelvisY, 0);
  const spine = mk('spine', root, 0, DIM.spine, 0);
  const chest = mk('chest', spine, 0, DIM.chest, 0);
  const neck = mk('neck', chest, 0, DIM.neck, 0);
  mk('head', neck, 0, DIM.headPivot, 0.5);
  for (const s of ['L', 'R']) {
    const k = s === 'L' ? 1 : -1;
    // Spalla: prima abduzione poi flessione (ordine XZY), come consiglia la guida tecnica.
    const sh = mk('sh' + s, chest, k * DIM.shoulderX, DIM.shoulderY, 0, 'XZY');
    const el = mk('el' + s, sh, 0, -DIM.upperArm, 0);
    const wr = mk('wr' + s, el, 0, -DIM.foreArm, 0);
    mk('tip' + s, wr, 0, -DIM.hand, 0);
    const hip = mk('hip' + s, root, k * DIM.hipX, DIM.hipY, 0, 'XZY');
    const kn = mk('kn' + s, hip, 0, -DIM.thigh, 0);
    const an = mk('an' + s, kn, 0, -DIM.shin, 0);
    mk('toe' + s, an, 0, -DIM.ankleY + 1.2, 17);
    mk('heel' + s, an, 0, -DIM.ankleY + 1.2, -6.5);
  }
  return J;
}

/**
 * Posa: angoli in gradi. Braccia e gambe: `flex` (in avanti), `abd` (verso fuori), `twist`; gomito e ginocchio: un
 * solo angolo di piega. Il lato destro è specchiato in automatico.
 */
export function applyPose(J, pose, yaw = 0) {
  const P = { ...POSES.stand, ...pose };
  J.view.rotation.set(0, deg(yaw), 0);
  J.root.position.set(P.rootX ?? 0, DIM.pelvisY + (P.rootY ?? 0), P.rootZ ?? 0);
  const r3 = (o, a = [0, 0, 0]) => o.rotation.set(deg(a[0]), deg(a[1]), deg(a[2]));
  r3(J.root, P.root);
  r3(J.spine, P.spine);
  r3(J.chest, P.chest);
  r3(J.neck, P.neck);
  r3(J.head, P.head);
  for (const s of ['L', 'R']) {
    const k = s === 'L' ? 1 : -1;
    const a = P['arm' + s] ?? {};
    J['sh' + s].rotation.set(deg(-(a.flex ?? 0)), deg(k * (a.twist ?? 0)), deg(k * (a.abd ?? 6)));
    J['el' + s].rotation.set(deg(-(a.elbow ?? 6)), 0, 0);
    J['wr' + s].rotation.set(deg(-(a.wrist ?? 0)), 0, deg(k * (a.wristSide ?? 0)));
    const l = P['leg' + s] ?? {};
    J['hip' + s].rotation.set(deg(-(l.flex ?? 0)), deg(k * (l.twist ?? 0)), deg(k * (l.abd ?? 1.5)));
    J['kn' + s].rotation.set(deg(l.knee ?? 0), 0, 0);
    J['an' + s].rotation.set(deg(-(l.ankle ?? 0)), deg(k * (l.toeOut ?? 8)), 0);
  }
  J.view.updateMatrixWorld(true);
}

export const POSES = {
  stand: {},
  /** Riposo naturale: peso un poco su una gamba, mani in tasca (come nella scheda del personaggio). */
  relaxed: {
    root: [0, 0, -1.5],
    spine: [1, 0, 1.5],
    chest: [-1, 0, 1],
    head: [2, 0, -1],
    armL: { flex: 4, abd: 10, elbow: 38, twist: 30 },
    armR: { flex: 4, abd: 10, elbow: 38, twist: 30 },
    legL: { abd: 3, toeOut: 10 },
    legR: { abd: 4, toeOut: 12 },
  },
  /** Seduto sul divano, un poco affondato, avambracci sulle cosce. */
  seated: {
    rootY: -47,
    root: [-10, 0, 0],
    spine: [7, 0, 0],
    chest: [7, 0, 0],
    neck: [0, 0, 0],
    head: [2, 0, 0],
    armL: { flex: 22, abd: 6, elbow: 48, twist: -4 },
    armR: { flex: 22, abd: 6, elbow: 48, twist: -4 },
    legL: { flex: 88, abd: 11, knee: 98, ankle: 0, toeOut: 4 },
    legR: { flex: 88, abd: 11, knee: 98, ankle: 0, toeOut: 4 },
    pack: false,
  },
  /** In piedi con il telefono: avambraccio destro alzato, testa china sullo schermo, l'altra mano in tasca. */
  phone: {
    root: [0, 0, 1.5],
    spine: [3, 0, -1.5],
    chest: [4, 0, -1],
    neck: [10, 0, 0],
    head: [14, -6, 0],
    armR: { flex: 14, abd: 4, elbow: 112, twist: -14, wrist: 0 },
    armL: { flex: 6, abd: 9, elbow: 42, twist: -30 },
    pocketL: true,
    legL: { abd: 4, toeOut: 12 },
    legR: { abd: 3, toeOut: 10 },
    prop: 'phone',
  },
  /** Seduto con il telefono (per la tavola del concept 2.5D). */
  seatedPhone: {
    rootY: -47,
    root: [-10, 0, 0],
    spine: [7, 0, 0],
    chest: [8, 0, 0],
    neck: [8, 0, 0],
    head: [12, -5, 0],
    armR: { flex: 34, abd: 4, elbow: 112, twist: -16, wrist: 0 },
    armL: { flex: 22, abd: 6, elbow: 48, twist: -4 },
    legL: { flex: 88, abd: 11, knee: 98, ankle: 0, toeOut: 4 },
    legR: { flex: 88, abd: 11, knee: 98, ankle: 0, toeOut: 4 },
    pack: false,
    prop: 'phone',
  },
};

/**
 * Espressioni: sopracciglia (alzata interna/esterna in cm), palpebre (0 aperte, 1 chiuse), sguardo, bocca.
 * `happyEyes` chiude gli occhi ad arco. Valgono per tutti e tre i concept.
 */
export const EXPRESSIONS = {
  neutra: { browL: [0, 0], browR: [0, 0], lid: 0.08, gaze: [0, 0], mouth: { curve: 0.35, open: 0, w: 1, skew: 0 } },
  stanca: { browL: [1.1, -0.9], browR: [1.1, -0.9], lid: 0.56, gaze: [0, -0.5], mouth: { curve: -0.25, open: 0.28, w: 0.62, skew: 0 }, bags: 1, head: [9, 0, -7] },
  confusa: { browL: [2.6, 1.9], browR: [-1.5, 0.3], lid: 0.12, gaze: [0.7, 0.55], mouth: { curve: -0.5, open: 0, w: 0.7, skew: 0.7 }, head: [-3, 0, 8], mark: '?' },
  felice: { browL: [1.4, 1.2], browR: [1.4, 1.2], lid: 0, gaze: [0, 0], happyEyes: 1, mouth: { curve: 1, open: 0.85, w: 1.25, skew: 0 }, blush: 1, head: [-4, 0, 3] },
};

export { THREE, deg };
