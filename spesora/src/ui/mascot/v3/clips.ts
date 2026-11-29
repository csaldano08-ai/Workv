/**
 * Libreria delle animazioni di Mina V3. Ogni clip è una funzione del tempo (secondi) che restituisce la posa
 * completa: niente stato nascosto, quindi ogni fotogramma si può calcolare, testare ed esportare.
 *
 * Una clip ha un gesto iniziale (`intro`) e poi una tenuta: ferma con piccoli movimenti, oppure a ciclo (caricamento).
 * Le clip «una tantum» (saluto, successo, reazione al tocco) finiscono nella posa a riposo e lo stato torna `idle`.
 */
import { EXPRESSIONS, POSES, ARM_REACH_R, ARM_THINK_L, ARM_THINK_PREP_L, arm, mirrorArm } from './poses';
import type { Pt } from './geometry';
import { EYE_SWAP, bump, ease, mixArm, mixFace, num, poseTrack, type Key } from './motion';
import type { Params } from './rig';

export type MinaV3State =
  | 'idle'
  | 'greeting'
  | 'greetingLeft'
  | 'pointingLeft'
  | 'pointingRight'
  | 'happy'
  | 'thinking'
  | 'worried'
  | 'loading'
  | 'success'
  | 'tapReaction'
  | 'chef';

export const MINA_V3_STATES: MinaV3State[] = ['idle', 'greeting', 'greetingLeft', 'pointingLeft', 'pointingRight', 'happy', 'thinking', 'worried', 'loading', 'success', 'tapReaction', 'chef'];

/** Canali del corpo che una clip muove durante il gesto (due clip non muovono mai lo stesso arto insieme). */
export type Channel = 'corpo' | 'viso' | 'braccioL' | 'braccioR';

export interface Clip {
  name: MinaV3State;
  /** Durata del gesto iniziale (s). */
  intro: number;
  /** Posa al tempo t ≥ 0 (s) dall'inizio della clip, senza respiro né battiti. */
  at(t: number): Params;
  /** Posa ferma, per «Riduci movimento». */
  still: Params;
  /** Finito il gesto, lo stato torna a riposo da solo. */
  oneShot: boolean;
  /** Durante la tenuta le braccia sono libere: il tocco può muoverle. */
  armsFree: boolean;
  /** Respiro e sguardo vagante durante la tenuta. */
  idleMotion: boolean;
  /** Canali mossi durante il gesto. */
  channels: Channel[];
  /** Fusione dalla posa precedente (s). */
  blendIn: number;
  /** Uscita sicura (s) prima di un'altra clip: riporta un braccio da davanti a dietro il corpo. */
  exit?: { duration: number; at(t: number): Params };
}

const N = POSES.neutra;
const with_ = (base: Params, o: Partial<Params>): Params => ({ ...base, ...o });
const body = (sx: number, sy: number, y = 0, tilt = 0) => ({ x: 0, y, tilt, sx, sy });
const smile = with_(N, { face: { ...EXPRESSIONS.neutra, mouth: { ...EXPRESSIONS.neutra.mouth, curve: 1.4, w: 1.08 } } });

// ─────────────────────────────── riposo ───────────────────────────────

const idle: Clip = { name: 'idle', intro: 0, at: () => N, still: N, oneShot: false, armsFree: true, idleMotion: true, channels: [], blendIn: 0.35 };

// ─────────────────────────────── saluto ───────────────────────────────

function greeting(side: 'L' | 'R'): Clip {
  const up = side === 'R' ? POSES.salutoDestra : POSES.salutoSinistra;
  const k = side === 'R' ? 1 : -1;
  const waving = side === 'R' ? 'R' : 'L';
  // Anticipazione: il braccio scende appena e il corpo si raccoglie, poi il braccio sale.
  const ant = with_(N, {
    body: body(1.015, 0.975, 0, -0.8 * k),
    face: mixFace(N.face, up.face, 1),
    arms: { ...N.arms, [waving]: arm(waving, { wrist: side === 'R' ? [168, 154] : [32, 154], out: side === 'R' ? 40 : 140, dir: side === 'R' ? 70 : 110 }) },
  });
  const over = { ...up.arms[waving], wrist: [up.arms[waving].wrist[0] + 1.5 * k, up.arms[waving].wrist[1] - 2.5] as const };
  const keys: Key<Params>[] = [
    [0, N],
    [0.16, ant, ease.inOut],
    [0.6, with_(up, { arms: { ...up.arms, [waving]: over } }), ease.inOut],
    [0.72, up, ease.inOut],
    [1.3, up],
    [1.78, N, ease.inOut],
  ];
  return {
    name: side === 'R' ? 'greeting' : 'greetingLeft',
    intro: 1.8,
    at(t) {
      const p = poseTrack(t, keys);
      // Il polso saluta (rotazione della mano) mentre il braccio resta su: si distingue dal movimento del braccio.
      const env = bump(t, 0.56, 1.42) ** 0.6;
      const a = p.arms[waving];
      const twist = env * 20 * Math.sin(((t - 0.56) / 0.3) * Math.PI * 2);
      const bob = env * 1.2 * Math.sin(((t - 0.56) / 0.3) * Math.PI * 2 - 0.9);
      const arms = { ...p.arms, [waving]: { ...a, twist: a.twist + twist, wrist: [a.wrist[0], a.wrist[1] + bob] as const } };
      const spark = num(t, [
        [0, 0],
        [0.42, 0],
        [0.6, 1, ease.outBack],
        [1.25, 1],
        [1.45, 0],
      ]);
      return { ...p, arms, marks: { ...p.marks, sparkR: side === 'R' ? spark : 0, sparkL: side === 'L' ? spark : 0 } };
    },
    still: up,
    oneShot: true,
    armsFree: true,
    idleMotion: true,
    channels: ['corpo', 'viso', side === 'R' ? 'braccioR' : 'braccioL'],
    blendIn: 0.3,
  };
}

// ─────────────────────────────── indica ───────────────────────────────

function pointing(side: 'L' | 'R'): Clip {
  const final = side === 'R' ? POSES.indicaDestra : POSES.indicaSinistra;
  const look = with_(N, { face: final.face });
  const s = side;
  // Arrivo con un piccolo superamento come fotogramma chiave (non con una curva che parte di scatto).
  const fa = final.arms[s];
  const push = { ...fa, wrist: [fa.wrist[0] + (side === 'R' ? 2.5 : -2.5), fa.wrist[1] - 0.5] as const };
  const keys: Key<Params>[] = [
    [0, N],
    [0.16, look, ease.inOut],
    [0.56, with_(final, { arms: { ...final.arms, [s]: push } }), ease.inOut],
    [0.72, final, ease.inOut],
  ];
  return {
    name: side === 'R' ? 'pointingRight' : 'pointingLeft',
    intro: 0.9,
    at(t) {
      const p = poseTrack(t, keys);
      const a = p.arms[s];
      // Tenuta: il dito «insiste» appena verso il punto indicato.
      const w = t > 0.72 ? Math.min(1, (t - 0.72) / 0.5) ** 2 : 0;
      const push = w * 1.4 * Math.sin((t - 0.72) * Math.PI * 1.25);
      const dx = side === 'R' ? push : -push;
      const spark = num(t, [
        [0, 0],
        [0.5, 0],
        [0.7, 1, ease.outBack],
      ]);
      return {
        ...p,
        arms: { ...p.arms, [s]: { ...a, wrist: [a.wrist[0] + dx, a.wrist[1]] as const } },
        marks: { ...p.marks, sparkR: side === 'R' ? spark : 0, sparkL: side === 'L' ? spark : 0 },
      };
    },
    still: final,
    oneShot: false,
    armsFree: false,
    idleMotion: true,
    channels: ['viso', side === 'R' ? 'braccioR' : 'braccioL'],
    blendIn: 0.3,
  };
}

// ─────────────────────────────── felice e successo ───────────────────────────────

/**
 * Saltello: raccolta con le braccia che già salgono, stacco, punto più alto, atterraggio schiacciato, assestamento.
 * Le braccia salgono in due tempi, così nessun fotogramma fa uno scatto.
 */
function hopKeys(peak: Params, end: Params, height: number): Key<Params>[] {
  const halfUp = (s: 'L' | 'R') =>
    s === 'R'
      ? arm('R', { root: [151, 124], wrist: [171, 126], out: 12, dir: -8, bend: 1, hand: { fist: 0.6, thumb: 0.6, notch: 0, side: -0.2 } })
      : arm('L', { root: [49, 124], wrist: [29, 126], out: 168, dir: 188, bend: 1, hand: { fist: 0.6, thumb: 0.6, notch: 0, side: 0.2 } });
  const crouch = with_(N, { body: body(1.05, 0.93), face: peak.face, arms: { L: halfUp('L'), R: halfUp('R') } });
  const rise = with_(peak, { body: body(0.95, 1.07, -height * 0.8), feet: { L: [1, -2.5], R: [-1, -2.5] } });
  const top = with_(peak, { body: body(0.99, 1.02, -height), feet: { L: [1.5, -3], R: [-1.5, -3] } });
  // Contatto con il suolo e poi schiacciamento che continua lo stesso movimento: l'atterraggio non ha scatti.
  const contact = with_(peak, { body: body(1.01, 0.99, 0) });
  const land = with_(peak, { body: body(1.06, 0.925, 0) });
  const over = with_(end, { body: body(0.985, 1.025, 0) });
  return [
    [0, N],
    [0.2, crouch, ease.inOut],
    [0.5, rise, ease.inOut],
    [0.62, top, ease.outQuad],
    [0.8, contact, ease.inQuad],
    [0.9, land, ease.outQuad],
    [1.22, over, ease.inOut],
    [1.45, end, ease.inOut],
  ];
}

const happyKeys = hopKeys(POSES.felice, smile, 11);
const happy: Clip = {
  name: 'happy',
  intro: 1.45,
  at: (t) => poseTrack(t, happyKeys),
  still: POSES.felice,
  oneShot: false,
  armsFree: true,
  idleMotion: true,
  channels: ['corpo', 'viso', 'braccioL', 'braccioR'],
  blendIn: 0.25,
};

const successPeak = with_(POSES.felice, { marks: { sparkL: 1, sparkR: 1, question: 0, drop: 0 } });
const successKeys: Key<Params>[] = [...hopKeys(successPeak, successPeak, 12).slice(0, -2), [1.1, successPeak, ease.inOut], [1.55, N, ease.inOut]];
const success: Clip = {
  name: 'success',
  intro: 1.55,
  at: (t) => poseTrack(t, successKeys),
  still: successPeak,
  oneShot: true,
  armsFree: true,
  idleMotion: true,
  channels: ['corpo', 'viso', 'braccioL', 'braccioR'],
  blendIn: 0.25,
};

// ─────────────────────────────── pensierosa ───────────────────────────────

const thinkFace = with_(N, { face: EXPRESSIONS.pensierosa, body: body(1, 1, 0, -1.5) });
const thinkPrep = with_(thinkFace, { arms: { L: ARM_THINK_PREP_L, R: arm('R') } });
const thinkPrepFront = with_(thinkPrep, { arms: { L: { ...ARM_THINK_PREP_L, front: 1 }, R: arm('R') } });
const thinkFinal = POSES.pensierosa;
const thinkKeys: Key<Params>[] = [
  [0, N],
  [0.3, thinkFace, ease.inOut],
  [0.62, thinkPrep, ease.inOut],
  [0.64, thinkPrepFront, ease.linear],
  [1.15, with_(thinkFinal, { marks: { ...thinkFinal.marks, question: 0 } }), ease.inOut],
  [1.5, thinkFinal, ease.inOut],
];
/**
 * Dal basso al mento la mano gira attorno all'attacco del braccio (coordinate polari), così il braccio non si
 * accorcia mai fino a sparire mentre la mano sale.
 */
function orbitWrist(p: Params, t: number, t0: number, t1: number, from: Pt, to: Pt, e: (u: number) => number): Params {
  if (t <= t0 || t >= t1) return p;
  const root = p.arms.L.root;
  const a0 = Math.atan2(from[1] - root[1], from[0] - root[0]);
  let a1 = Math.atan2(to[1] - root[1], to[0] - root[0]);
  // Verso orario sullo schermo (la mano passa davanti, a destra dell'attacco).
  while (a1 > a0) a1 -= Math.PI * 2;
  const r0 = Math.hypot(from[0] - root[0], from[1] - root[1]);
  const r1 = Math.hypot(to[0] - root[0], to[1] - root[1]);
  const u = e((t - t0) / (t1 - t0));
  const a = a0 + (a1 - a0) * u;
  const r = r0 + (r1 - r0) * u;
  return { ...p, arms: { ...p.arms, L: { ...p.arms.L, wrist: [root[0] + r * Math.cos(a), root[1] + r * Math.sin(a)] } } };
}

const thinking: Clip = {
  name: 'thinking',
  intro: 1.5,
  at(t) {
    const p = orbitWrist(poseTrack(t, thinkKeys), t, 0.64, 1.15, ARM_THINK_PREP_L.wrist, ARM_THINK_L.wrist, ease.inOut);
    if (t <= 1.5) return p;
    // Tenuta: il pollice batte piano sul mento, lo sguardo si sposta appena.
    const a = p.arms.L;
    const tap = Math.sin((t - 1.5) * Math.PI * 1.6) * 5;
    const g = Math.sin((t - 1.5) * 0.9) * 0.12;
    return { ...p, arms: { ...p.arms, L: { ...a, twist: a.twist + tap } }, face: { ...p.face, gaze: [p.face.gaze[0] + g, p.face.gaze[1]] } };
  },
  still: thinkFinal,
  oneShot: false,
  armsFree: false,
  idleMotion: true,
  channels: ['corpo', 'viso', 'braccioL'],
  blendIn: 0.3,
  exit: {
    duration: 0.7,
    at: (t) =>
      orbitWrist(
        poseTrack(t, [
          [0, thinkFinal],
          [0.32, thinkPrepFront, ease.inOut],
          [0.34, thinkPrep, ease.linear],
          [0.7, N, ease.inOut],
        ]),
        t,
        0,
        0.32,
        ARM_THINK_L.wrist,
        ARM_THINK_PREP_L.wrist,
        ease.inOut,
      ),
  },
};

// ─────────────────────────────── preoccupata ───────────────────────────────

const worriedKeys: Key<Params>[] = [
  [0, N],
  [0.22, with_(N, { face: mixFace(N.face, EXPRESSIONS.sorpresa, 0.55), body: body(0.985, 1.02) }), ease.outQuad],
  [0.9, POSES.preoccupata, ease.inOut],
];
const worried: Clip = {
  name: 'worried',
  intro: 0.9,
  at(t) {
    const p = poseTrack(t, worriedKeys);
    const drop = num(t, [
      [0, 0],
      [0.45, 0],
      [0.8, 1, ease.outBack],
    ]);
    // Tenuta: un respiro un po' più corto, senza tremolii.
    const b = t > 0.9 ? Math.sin((t - 0.9) * Math.PI * 1.4) * 0.006 : 0;
    return { ...p, body: { ...p.body, sy: p.body.sy + b, sx: p.body.sx - b / 2 }, marks: { ...p.marks, drop } };
  },
  still: POSES.preoccupata,
  oneShot: false,
  armsFree: true,
  idleMotion: true,
  channels: ['corpo', 'viso', 'braccioL', 'braccioR'],
  blendIn: 0.3,
};

// ─────────────────────────────── caricamento ───────────────────────────────

/** Mina sistema gli ingredienti nella borsa: prima la carota con la destra, poi il pane con la sinistra. */
const LOOP = 3;
const reachR = POSES.sistema;
const reachL = with_(N, {
  face: { ...EXPRESSIONS.concentrata, gaze: [-0.7, -0.9] },
  arms: { L: mirrorArm({ ...ARM_REACH_R, wrist: [149, 67] }), R: arm('R') },
  lift: { bread: 0.7, tomato: 0, carrot: 0 },
});
const between = with_(N, { face: { ...EXPRESSIONS.concentrata, gaze: [0, -0.5] }, lift: { bread: 0, tomato: 0.25, carrot: 0 } });
// A metà strada la mano passa fuori dal fianco (mai dietro l'angolo della borsa).
const midArmR = arm('R', { root: [150, 120], wrist: [174, 104], out: -8, dir: -88, bend: 1.05, hand: { fist: 0.2, thumb: 0.4, notch: 0.3, side: 0.2 } });
const midR = with_(between, { face: reachR.face, arms: { L: arm('L'), R: midArmR }, body: body(1, 1, 0, 1) });
const midL = with_(between, { face: reachL.face, arms: { L: mirrorArm(midArmR), R: arm('R') }, body: body(1, 1, 0, -1) });
const loadingKeys: Key<Params>[] = [
  [0, between],
  [0.32, midR, ease.inOut],
  [0.6, with_(reachR, { body: body(1, 1, 0, 2) }), ease.inOut],
  [1.0, with_(reachR, { body: body(1, 1, 0, 2), lift: { bread: 0, tomato: 0, carrot: 0.15 } }), ease.inOut],
  [1.22, midR, ease.inOut],
  [1.5, between, ease.inOut],
  [1.82, midL, ease.inOut],
  [2.1, with_(reachL, { body: body(1, 1, 0, -2) }), ease.inOut],
  [2.5, with_(reachL, { body: body(1, 1, 0, -2), lift: { bread: 0.15, tomato: 0, carrot: 0 } }), ease.inOut],
  [2.72, midL, ease.inOut],
  [LOOP, between, ease.inOut],
];
const loading: Clip = {
  name: 'loading',
  intro: 0,
  at(t) {
    const c = ((t % LOOP) + LOOP) % LOOP;
    const p = poseTrack(c, loadingKeys);
    // La mano spinge due volte l'ingrediente (piccoli colpetti) mentre lo sistema.
    const patR = bump(c, 0.62, 1.0) * Math.sin((c - 0.62) * Math.PI * 5.2) * 1.6;
    const patL = bump(c, 2.12, 2.5) * Math.sin((c - 2.12) * Math.PI * 5.2) * 1.6;
    const R = p.arms.R;
    const L = p.arms.L;
    return {
      ...p,
      arms: { L: { ...L, wrist: [L.wrist[0], L.wrist[1] + patL] as const }, R: { ...R, wrist: [R.wrist[0], R.wrist[1] + patR] as const } },
    };
  },
  still: between,
  oneShot: false,
  armsFree: false,
  idleMotion: false,
  channels: ['corpo', 'viso', 'braccioL', 'braccioR'],
  blendIn: 0.3,
};

// ─────────────────────────────── reazione al tocco ───────────────────────────────

/** Reazione al tocco: sorpresa, piccolo «boing» e sorriso. Usata come clip e come sovrapposizione. */
export const TAP_DURATION = 0.66;
export function tapOverlay(p: Params, t: number, armsFree: boolean): Params {
  if (t < 0 || t > TAP_DURATION) return p;
  const y = num(t, [
    [0, 0],
    [0.1, 0],
    [0.28, -7, ease.outCubic],
    [0.46, 0, ease.inQuad],
    [TAP_DURATION, 0],
  ]);
  const sy = num(t, [
    [0, 1],
    [0.09, 0.92, ease.outQuad],
    [0.27, 1.06, ease.outCubic],
    [0.47, 0.95, ease.inQuad],
    [0.58, 1.015, ease.outQuad],
    [TAP_DURATION, 1],
  ]);
  const surprise = num(t, [
    [0, 0],
    [0.07, 1, ease.outQuad],
    [0.26, 1],
    [0.34, 0, ease.inOut],
  ]);
  const joy = num(t, [
    [0.24, 0],
    [0.38, 1, ease.inOut],
    [0.5, 1],
    [TAP_DURATION, 0, ease.inOut],
  ]);
  // Gli occhi cambiano forma con il loro tempo (chiusura e riapertura in EYE_SWAP), non con quello del viso.
  const eyeJoy = num(t, [
    [0.26, 0],
    [0.26 + EYE_SWAP, 1, ease.linear],
    [0.5, 1],
    [0.5 + EYE_SWAP, 0, ease.linear],
  ]);
  let face = mixFace(p.face, EXPRESSIONS.sorpresa, surprise);
  face = mixFace(face, EXPRESSIONS.felice, joy, eyeJoy);
  let arms = p.arms;
  if (armsFree) {
    const w = bump(t, 0.05, TAP_DURATION);
    arms = {
      L: mixArm(p.arms.L, arm('L', { wrist: [27, 128], out: 178, dir: 228, hand: { notch: 0, thumb: 0.6 } }), w),
      R: mixArm(p.arms.R, arm('R', { wrist: [173, 128], out: 2, dir: -48, hand: { notch: 0, thumb: 0.6 } }), w),
    };
  }
  return { ...p, face, arms, body: { ...p.body, y: p.body.y + y, sy: p.body.sy * sy, sx: p.body.sx / Math.sqrt(sy) } };
}
const tapReaction: Clip = {
  name: 'tapReaction',
  intro: TAP_DURATION,
  at: (t) => tapOverlay(N, t, true),
  still: N,
  oneShot: true,
  armsFree: true,
  idleMotion: true,
  channels: ['corpo', 'viso', 'braccioL', 'braccioR'],
  blendIn: 0.08,
};

// ─────────────────────────────── Mina Chef ───────────────────────────────

// Cappello e grembiule li indossa la regia (variante Chef, con il rimbalzo): la clip muove solo braccia e viso.
const chefFinal = { ...POSES.chef, chef: 0 };
const chefKeys: Key<Params>[] = [
  [0, N],
  [0.25, with_(N, { face: { ...EXPRESSIONS.neutra, gaze: [0, -0.8] }, body: body(1.02, 0.97) }), ease.inOut],
  [0.62, with_(chefFinal, { arms: { L: chefFinal.arms.L, R: { ...chefFinal.arms.R, spoon: 0 } } }), ease.inOut],
  [0.9, chefFinal, ease.inOut],
  [1.1, chefFinal],
];
const chef: Clip = {
  name: 'chef',
  intro: 1.1,
  at(t) {
    const p = poseTrack(t, chefKeys);
    if (t <= 1.1) return p;
    // Tenuta: il cucchiaio oscilla piano; ogni tanto un occhiolino.
    const R = p.arms.R;
    const sw = Math.sin((t - 1.1) * Math.PI * 0.9) * 4;
    const c = (t - 1.1) % 5.2;
    const winkW = bump(c, 3.4, 4.3);
    const face = winkW > 0 ? mixFace(p.face, EXPRESSIONS.occhiolino, Math.min(1, winkW * 1.6), Math.min(1, winkW * 3)) : p.face;
    return { ...p, face, arms: { ...p.arms, R: { ...R, twist: R.twist + sw } } };
  },
  still: POSES.chef,
  oneShot: false,
  armsFree: false,
  idleMotion: true,
  channels: ['corpo', 'viso', 'braccioR', 'braccioL'],
  blendIn: 0.3,
};

// ─────────────────────────────── elenco ───────────────────────────────

export const CLIPS: Record<MinaV3State, Clip> = {
  idle,
  greeting: greeting('R'),
  greetingLeft: greeting('L'),
  pointingLeft: pointing('L'),
  pointingRight: pointing('R'),
  happy,
  thinking,
  worried,
  loading,
  success,
  tapReaction,
  chef,
};

