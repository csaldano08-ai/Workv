/**
 * Espressioni e pose chiave di Mina V3. Tutte usano lo stesso rig e la stessa sorgente grafica: una posa dice solo
 * dove vanno i polsi, come esce il braccio dal corpo, la forma della mano e l'espressione.
 *
 * Lati: «sinistra» e «destra» sono i lati dello schermo (L = sinistra, R = destra).
 */
import type { HandParams } from './art';
import type { FaceParams } from './face';
import { neutralFace, neutralParams, restArm, type ArmParams, type Params, type Side } from './rig';
import type { Pt } from './geometry';

// ─────────────────────────────── espressioni ───────────────────────────────

export type Expression = 'neutra' | 'felice' | 'sorpresa' | 'concentrata' | 'pensierosa' | 'preoccupata' | 'entusiasta' | 'saluto' | 'occhiolino';

const face = (o: Partial<Omit<FaceParams, 'mouth'>> & { mouth?: Partial<FaceParams['mouth']> }): FaceParams => {
  const n = neutralFace();
  return { ...n, ...o, mouth: { ...n.mouth, ...(o.mouth ?? {}) } };
};
const oval = (open = 1, scale = 1) => ({ shape: 'oval' as const, open, scale });
const happyEye = { shape: 'happy' as const, open: 1, scale: 1 };
const wink = { shape: 'wink' as const, open: 1, scale: 1 };
const noBrow = { show: 0, raise: 0, angle: 0 };

export const EXPRESSIONS: Record<Expression, FaceParams> = {
  neutra: neutralFace(),
  felice: face({ eyeL: happyEye, eyeR: happyEye, mouth: { open: 0.95, curve: 1, w: 1.05 } }),
  sorpresa: face({
    eyeL: oval(1, 1.18),
    eyeR: oval(1, 1.18),
    mouth: { open: 0.62, curve: 0, w: 0.56, round: 1 },
    browL: { show: 1, raise: 3.2, angle: 4 },
    browR: { show: 1, raise: 3.2, angle: 4 },
  }),
  concentrata: face({
    eyeL: oval(0.78),
    eyeR: oval(0.78),
    gaze: [0, 0.35],
    mouth: { open: 0, curve: 0.25, w: 0.62 },
    browL: { show: 0.85, raise: -1.5, angle: -9 },
    browR: { show: 0.85, raise: -1.5, angle: -9 },
  }),
  pensierosa: face({ gaze: [0.85, -0.75], mouth: { open: 0, curve: 0.75, w: 0.7, x: 4.5, tilt: -9 } }),
  preoccupata: face({ eyeL: oval(1, 1.04), eyeR: oval(1, 1.04), gaze: [0, 0.15], mouth: { open: 0, curve: -0.95, w: 0.62 }, blush: 0.85, browL: noBrow, browR: noBrow }),
  entusiasta: face({ eyeL: oval(1, 1.14), eyeR: oval(1, 1.14), gaze: [0, -0.35], mouth: { open: 1, curve: 1.15, w: 1.18 }, blush: 1.15 }),
  saluto: face({ eyeL: wink, eyeR: happyEye, mouth: { open: 0.88, curve: 1, w: 1 } }),
  occhiolino: face({ eyeR: wink, mouth: { open: 0.75, curve: 1.1, w: 0.95 } }),
};

export const EXPRESSION_NAMES: Expression[] = ['neutra', 'felice', 'sorpresa', 'concentrata', 'pensierosa', 'preoccupata', 'entusiasta'];

// ─────────────────────────────── braccia ───────────────────────────────

type ArmPatch = Partial<Omit<ArmParams, 'hand'>> & { hand?: Partial<HandParams> };

export function arm(s: Side, o: ArmPatch = {}): ArmParams {
  const b = restArm(s);
  return { ...b, ...o, hand: { ...b.hand, ...(o.hand ?? {}) } };
}

/** Specchia un braccio destro sul lato sinistro (asse verticale al centro della borsa). */
export function mirrorArm(a: ArmParams): ArmParams {
  const mx = (p: Pt): Pt => [200 - p[0], p[1]];
  return { ...a, root: mx(a.root), wrist: mx(a.wrist), out: 180 - a.out, dir: 180 - a.dir, hand: { ...a.hand, side: -a.hand.side } };
}

const fistUp: Partial<HandParams> = { fist: 1, thumb: 1, notch: 0 };

/** Braccio destro alzato per salutare (pugno con le nocche in su, pollice verso il corpo). */
export const ARM_WAVE_R = arm('R', { root: [151, 117], wrist: [175, 92], out: 2, dir: -74, bend: 1.1, hand: { ...fistUp, side: -1 } });
/** Braccio destro teso a indicare (indice, pollice in su). */
export const ARM_POINT_R = arm('R', { root: [150, 127], wrist: [177, 123], out: -4, dir: -12, bend: 0.7, hand: { fist: 0, point: 1, thumb: 1, notch: 0, side: -1 } });
/** Braccio destro alzato di gioia. */
export const ARM_UP_R = arm('R', { root: [151, 115], wrist: [173, 92], out: -2, dir: -76, bend: 1.1, hand: { ...fistUp, side: -1 } });
/** Braccio a riposo più aperto (mentre l'altro saluta). */
export const ARM_OPEN_R = arm('R', { wrist: [170, 145], out: 20, dir: 66 });
/** Mani vicine al corpo (preoccupata). */
export const ARM_TUCK_R = arm('R', { wrist: [161, 158], out: 55, dir: 88, bend: 0.7 });
/** Mano che sistema la carota nella borsa (caricamento). */
export const ARM_REACH_R = arm('R', { root: [150, 116], wrist: [149, 68], out: -48, dir: -122, bend: 1.15, hand: { fist: 0.35, thumb: 0.7, notch: 0, side: 1 } });
/** Mina Chef: cucchiaio di legno alzato nella mano destra. */
export const ARM_SPOON_R = arm('R', { root: [151, 130], wrist: [167, 132], out: 8, dir: -82, bend: 1, hand: { fist: 0.85, thumb: 1, notch: 0, side: -1 }, spoon: 1 });
/** Mina Chef: pugno sinistro sul fianco. */
export const ARM_FIST_L = arm('L', { wrist: [37, 142], out: 160, dir: 118, bend: 0.9, hand: { fist: 0.6, thumb: 1, notch: 0, side: 1 } });

/**
 * Mano al mento (pensierosa), come nella reference: il braccio sinistro esce da sotto il bordo della borsa, vicino
 * all'angolo, e sale davanti al corpo fino al mento. La spalla è nascosta dietro la borsa; il rig disegna davanti solo
 * il tratto che torna sopra il corpo, quindi l'attacco non si vede mai sporgere.
 */
const THINK_ROOT: Pt = [55, 165];
export const ARM_THINK_PREP_L = arm('L', { root: THINK_ROOT, wrist: [44, 186], out: 105, dir: 112, bend: 0.9 });
export const ARM_THINK_L = arm('L', {
  root: THINK_ROOT,
  wrist: [79, 147],
  out: 100,
  dir: -62,
  bend: 1.5,
  twist: 10,
  front: 1,
  hand: { fist: 0.75, thumb: 1, notch: 0, side: -1 },
});

// ─────────────────────────────── pose ───────────────────────────────

const pose = (o: Partial<Params>): Params => ({ ...neutralParams(), ...o });
const marks = (o: Partial<Params['marks']>) => ({ sparkL: 0, sparkR: 0, question: 0, drop: 0, ...o });

export const POSES = {
  neutra: neutralParams(),
  salutoDestra: pose({ body: { x: 0, y: 0, tilt: 1.8, sx: 1, sy: 1 }, face: EXPRESSIONS.saluto, arms: { L: mirrorArm(ARM_OPEN_R), R: ARM_WAVE_R }, marks: marks({ sparkR: 1 }) }),
  salutoSinistra: pose({
    body: { x: 0, y: 0, tilt: -1.8, sx: 1, sy: 1 },
    face: { ...EXPRESSIONS.saluto, eyeL: EXPRESSIONS.saluto.eyeR, eyeR: EXPRESSIONS.saluto.eyeL },
    arms: { L: mirrorArm(ARM_WAVE_R), R: ARM_OPEN_R },
    marks: marks({ sparkL: 1 }),
  }),
  indicaDestra: pose({ face: { ...EXPRESSIONS.neutra, gaze: [1, -0.15] }, arms: { L: arm('L'), R: ARM_POINT_R }, marks: marks({ sparkR: 1 }) }),
  indicaSinistra: pose({ face: { ...EXPRESSIONS.neutra, gaze: [-1, -0.15] }, arms: { L: mirrorArm(ARM_POINT_R), R: arm('R') }, marks: marks({ sparkL: 1 }) }),
  felice: pose({ body: { x: 0, y: 0, tilt: 0, sx: 0.99, sy: 1.02 }, face: EXPRESSIONS.felice, arms: { L: mirrorArm(ARM_UP_R), R: ARM_UP_R }, marks: marks({ sparkL: 1 }) }),
  pensierosa: pose({ body: { x: 0, y: 0, tilt: -1.5, sx: 1, sy: 1 }, face: EXPRESSIONS.pensierosa, arms: { L: ARM_THINK_L, R: arm('R') }, marks: marks({ question: 1 }) }),
  preoccupata: pose({ body: { x: 0, y: 0, tilt: 0, sx: 1.015, sy: 0.975 }, face: EXPRESSIONS.preoccupata, arms: { L: mirrorArm(ARM_TUCK_R), R: ARM_TUCK_R }, marks: marks({ drop: 1 }) }),
  chef: pose({ face: EXPRESSIONS.felice, arms: { L: ARM_FIST_L, R: ARM_SPOON_R }, chef: 1 }),
  sorpresa: pose({ face: EXPRESSIONS.sorpresa, arms: { L: arm('L', { wrist: [30, 140], out: 168, dir: 118 }), R: arm('R', { wrist: [170, 140], out: 12, dir: 62 }) } }),
  concentrata: pose({ face: EXPRESSIONS.concentrata }),
  entusiasta: pose({ body: { x: 0, y: 0, tilt: 0, sx: 0.99, sy: 1.02 }, face: EXPRESSIONS.entusiasta, arms: { L: mirrorArm(ARM_UP_R), R: ARM_UP_R }, marks: marks({ sparkL: 1, sparkR: 1 }) }),
  sistema: pose({ face: { ...EXPRESSIONS.concentrata, gaze: [0.7, -0.9] }, arms: { L: arm('L'), R: ARM_REACH_R }, lift: { bread: 0, tomato: 0, carrot: 0.7 } }),
} satisfies Record<string, Params>;

export type PoseName = keyof typeof POSES;
export const POSE_NAMES = Object.keys(POSES) as PoseName[];
