/**
 * Curve di animazione, fotogrammi chiave e interpolazione dei parametri di Mina V3. Modulo puro.
 *
 * Regola degli occhi: se due pose hanno forme d'occhio diverse (ovale, felice, occhiolino), l'occhio si chiude e si
 * riapre con la nuova forma in pochi centesimi di secondo, come un battito: nessuna dissolvenza, nessun salto.
 */
import type { BrowParams, EyeParams, FaceParams, MouthParams } from './face';
import type { HandParams } from './art';
import { clamp, lerp, type Pt } from './geometry';
import type { ArmParams, BodyParams, Params } from './rig';

// ─────────────────────────────── curve ───────────────────────────────

export type Ease = (u: number) => number;
export const ease = {
  linear: (u: number) => u,
  inQuad: (u: number) => u * u,
  outQuad: (u: number) => 1 - (1 - u) * (1 - u),
  inOut: (u: number) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2),
  inOutSine: (u: number) => -(Math.cos(Math.PI * u) - 1) / 2,
  outCubic: (u: number) => 1 - Math.pow(1 - u, 3),
  inCubic: (u: number) => u * u * u,
  /** Arrivo con un piccolo superamento (gesti vivaci). */
  outBack: (u: number) => {
    const c1 = 1.5;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
  },
} as const satisfies Record<string, Ease>;

/** Fotogramma chiave: tempo (s), valore, curva usata per arrivarci. */
export type Key<T> = readonly [number, T, Ease?];

/** Valore di una traccia al tempo t (prima del primo e dopo l'ultimo fotogramma resta fermo). */
export function track<T>(t: number, keys: readonly Key<T>[], mix: (a: T, b: T, u: number) => T): T {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1, e] = keys[i];
    if (t <= t1) {
      const [t0, v0] = keys[i - 1];
      const u = t1 > t0 ? (t - t0) / (t1 - t0) : 1;
      return mix(v0, v1, (e ?? ease.inOut)(u));
    }
  }
  return keys[keys.length - 1][1];
}
export const num = (t: number, keys: readonly Key<number>[]) => track(t, keys, lerp);

/** Onda morbida 0→1→0 tra a e b (per respiro, rimbalzi brevi, battiti). */
export function bump(t: number, a: number, b: number): number {
  if (t <= a || t >= b) return 0;
  return Math.sin(((t - a) / (b - a)) * Math.PI);
}

// ─────────────────────────────── interpolazione ───────────────────────────────

const lerpAng = (a: number, b: number, u: number) => {
  let d = ((b - a + 540) % 360) - 180;
  if (d === -180) d = 180;
  return a + d * u;
};
const lp = (a: Pt, b: Pt, u: number): Pt => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];

/** Durata della chiusura-riapertura dell'occhio quando cambia forma (s). */
export const EYE_SWAP = 0.16;

export function mixEye(a: EyeParams, b: EyeParams, u: number): EyeParams {
  if (a.shape === b.shape) return { shape: a.shape, open: lerp(a.open, b.open, u), scale: lerp(a.scale, b.scale, u) };
  if (u < 0.5) return { shape: a.shape, open: a.open * (1 - u * 2), scale: a.scale };
  return { shape: b.shape, open: b.open * (u * 2 - 1), scale: b.scale };
}

const mixMouth = (a: MouthParams, b: MouthParams, u: number): MouthParams => ({
  open: lerp(a.open, b.open, u),
  curve: lerp(a.curve, b.curve, u),
  w: lerp(a.w, b.w, u),
  round: lerp(a.round, b.round, u),
  x: lerp(a.x, b.x, u),
  y: lerp(a.y, b.y, u),
  tilt: lerp(a.tilt, b.tilt, u),
});
const mixBrow = (a: BrowParams, b: BrowParams, u: number): BrowParams => ({ show: lerp(a.show, b.show, u), raise: lerp(a.raise, b.raise, u), angle: lerp(a.angle, b.angle, u) });

/** `eyeU` separato: gli occhi cambiano forma più in fretta del resto del viso. */
export function mixFace(a: FaceParams, b: FaceParams, u: number, eyeU = u): FaceParams {
  return {
    eyeL: mixEye(a.eyeL, b.eyeL, eyeU),
    eyeR: mixEye(a.eyeR, b.eyeR, eyeU),
    gaze: lp(a.gaze, b.gaze, u),
    mouth: mixMouth(a.mouth, b.mouth, u),
    browL: mixBrow(a.browL, b.browL, u),
    browR: mixBrow(a.browR, b.browR, u),
    blush: lerp(a.blush, b.blush, u),
  };
}

const mixHand = (a: HandParams, b: HandParams, u: number): HandParams => ({
  fist: lerp(a.fist, b.fist, u),
  point: lerp(a.point, b.point, u),
  thumb: lerp(a.thumb, b.thumb, u),
  notch: lerp(a.notch, b.notch, u),
  side: lerp(a.side, b.side, u),
});

export function mixArm(a: ArmParams, b: ArmParams, u: number): ArmParams {
  return {
    root: lp(a.root, b.root, u),
    wrist: lp(a.wrist, b.wrist, u),
    out: lerpAng(a.out, b.out, u),
    dir: lerpAng(a.dir, b.dir, u),
    bend: lerp(a.bend, b.bend, u),
    twist: lerp(a.twist, b.twist, u),
    hand: mixHand(a.hand, b.hand, u),
    // Davanti/dietro il corpo cambia a metà: le clip lo fanno solo quando il braccio è fuori dalla sagoma.
    front: u < 0.5 ? a.front : b.front,
    spoon: lerp(a.spoon, b.spoon, u),
  };
}

const mixBody = (a: BodyParams, b: BodyParams, u: number): BodyParams => ({
  x: lerp(a.x, b.x, u),
  y: lerp(a.y, b.y, u),
  tilt: lerp(a.tilt, b.tilt, u),
  sx: lerp(a.sx, b.sx, u),
  sy: lerp(a.sy, b.sy, u),
});

export function mixParams(a: Params, b: Params, u: number, eyeU = u): Params {
  return {
    body: mixBody(a.body, b.body, u),
    face: mixFace(a.face, b.face, u, eyeU),
    arms: { L: mixArm(a.arms.L, b.arms.L, u), R: mixArm(a.arms.R, b.arms.R, u) },
    feet: { L: lp(a.feet.L, b.feet.L, u), R: lp(a.feet.R, b.feet.R, u) },
    sway: lerp(a.sway, b.sway, u),
    bounce: lerp(a.bounce, b.bounce, u),
    lift: { bread: lerp(a.lift.bread, b.lift.bread, u), tomato: lerp(a.lift.tomato, b.lift.tomato, u), carrot: lerp(a.lift.carrot, b.lift.carrot, u) },
    marks: {
      sparkL: lerp(a.marks.sparkL, b.marks.sparkL, u),
      sparkR: lerp(a.marks.sparkR, b.marks.sparkR, u),
      question: lerp(a.marks.question, b.marks.question, u),
      drop: lerp(a.marks.drop, b.marks.drop, u),
    },
    chef: lerp(a.chef, b.chef, u),
    leaf: u < 0.5 ? a.leaf : b.leaf,
  };
}

/** Traccia di pose complete: ogni segmento usa la sua curva; gli occhi cambiano forma in EYE_SWAP secondi. */
export function poseTrack(t: number, keys: readonly Key<Params>[]): Params {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1, e] = keys[i];
    if (t <= t1) {
      const [t0, v0] = keys[i - 1];
      const span = t1 - t0;
      const u = span > 0 ? (t - t0) / span : 1;
      const eyeU = span > 0 ? clamp((t - t0) / Math.min(span, EYE_SWAP)) : 1;
      return mixParams(v0, v1, (e ?? ease.inOut)(u), eyeU);
    }
  }
  return keys[keys.length - 1][1];
}
