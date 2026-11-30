/**
 * Mina Originals — Fase 2: test di animazione di Luca (concept B, rig 2.5D), 30 FPS, senza parlato.
 *
 *   1 · ingresso   0,0 – 4,8 s   apre la porta, entra camminando, si ferma, si toglie lo zaino e lo appoggia a terra
 *   2 · frigo      4,8 – 10,0 s  apre il frigo, guarda dentro, esita, lo richiude
 *   3 · divano    10,0 – 14,6 s  si lascia cadere sul divano, prende il telefono dalla tasca, lo guarda
 *
 * `render(t)` disegna il fotogramma al tempo `t` (secondi): stesso `t`, stessa immagine.
 * `probe(t)` restituisce le misure dei contatti (piedi, mani, zaino, seduta) senza disegnare.
 */
import { drawLuca, makeRenderer } from '../../luca-concepts/src/draw2d.js';
import { EASE, FACE, blink, clamp, constrain, fk, fullPose, hermite, lerp, mix, pulse, ramp, smooth, toChar, toStage, track } from './anim.js';
import { H, W, drawLayer, glow, grade, mapper } from './stage.js';
import { DOOR, FRIDGE, SOFA, buildCucina, buildIngresso, buildSoggiorno, drawDoor, drawFridge, drawPack, drawSofa, fridgeLight, fridgePoints, packShapes } from './sets.js';
import { PAL } from '../../luca-concepts/src/model.js';
import { paint } from '../../luca-concepts/src/draw2d.js';

export const FPS = 30;
export const CUTS = [0, 4.8, 10.0, 14.6];
export const DUR = CUTS[3];

const rad = (d) => (d * Math.PI) / 180;
const breathe = (pose, t, amp = 1) => ({ ...pose, chest: [pose.chest[0] + 0.8 * amp * Math.sin((t * Math.PI * 2) / 3.4), pose.chest[1], pose.chest[2]] });
const P = (base, over = {}) => fullPose({ ...base, ...over });

// ═══════════════════════════════ 1 · INGRESSO ═══════════════════════════════

const S1 = (() => {
  const YAW = 80;
  const SIN = Math.sin(rad(YAW));
  const V = 125;
  const X0 = -40;
  const dist = (τ) => (τ <= 2 ? V * τ : hermite(τ, 2, 2.7, 250, 284, V, 0));
  const steps = {
    L: [-1, 0, 1, 2].map((tc) => [tc, dist(tc) + 30]),
    R: [-0.5, 0.5, 1.5].map((tc) => [tc, dist(tc) + 30]).concat([[2.5, 288]]),
  };
  /** Caviglia (lungo il cammino, altezza) e inclinazione del piede; `stance` vero quando il piede è a terra. */
  const foot = (side, τ) => {
    const list = steps[side];
    let i = 0;
    while (i + 1 < list.length && list[i + 1][0] <= τ) i++;
    const [tc, p] = list[i];
    const next = list[i + 1];
    const s = Math.max(0, τ - tc);
    const heel = (th) => [p - 6 + 6 * Math.cos(th) + 8 * Math.sin(th), -6 * Math.sin(th) + 8 * Math.cos(th)];
    const ball = (th, at = p) => [at + 11 - 11 * Math.cos(th) + 8 * Math.sin(th), 11 * Math.sin(th) + 8 * Math.cos(th)];
    if (!next || s < 0.6) {
      if (s < 0.1 && τ >= tc) {
        const th = rad(lerp(-14, 0, smooth(s / 0.1)));
        const a = heel(th);
        return { z: a[0], y: a[1], pitch: (th * 180) / Math.PI, stance: true, plant: p };
      }
      if (next && s > 0.38) {
        const th = rad(38 * smooth((s - 0.38) / 0.22));
        const a = ball(th);
        return { z: a[0], y: a[1], pitch: (th * 180) / Math.PI, stance: true, plant: p, toe: true };
      }
      return { z: p, y: 8, pitch: 0, stance: true, plant: p, flat: true };
    }
    const k = clamp((s - 0.6) / (next[0] - tc - 0.6));
    const a = ball(rad(38));
    const th1 = rad(-14);
    const b = [next[1] - 6 + 6 * Math.cos(th1) + 8 * Math.sin(th1), -6 * Math.sin(th1) + 8 * Math.cos(th1)];
    const e = EASE.io(k);
    return { z: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e) + 5.5 * Math.sin(Math.PI * k), pitch: lerp(38, -14, smooth(k)), stance: false };
  };

  const A = { rootY: -0.4, root: [1, 0, 0], spine: [2, 0, 0], chest: [5, 0, 0], neck: [3, 0, 0], head: [2, 0, 0], armL: { flex: -2, abd: 7, elbow: 14 }, armR: { flex: -2, abd: 7, elbow: 14 } };
  const post = track([
    [2.3, P(A)],
    [2.78, P(A)],
    [3.02, P(A, { rootY: -3, chest: [10, 0, 0], head: [9, 0, 0] })],
    [3.3, P(A, { chest: [5, -7, 0], head: [3, -12, 0], armR: { flex: 44, abd: 12, elbow: 132, twist: -14 } })],
    [3.62, P(A, { chest: [6, 10, 0], head: [5, -4, 0], armR: { flex: -20, abd: 11, elbow: 34 }, armL: { flex: 12, abd: 8, elbow: 34 } }), 'o'],
    [3.98, P(A, { rootY: -11, rootZ: -6, root: [20, 0, 0], spine: [8, 0, 0], chest: [12, 0, 0], neck: [-4, 0, 0], head: [-4, 0, 0], armR: { flex: 60, abd: 7, elbow: 12 }, armL: { flex: 22, abd: 9, elbow: 26 } })],
    [4.22, P(A, { rootY: -25, rootZ: -12, root: [34, 0, 0], spine: [12, 0, 0], chest: [14, 0, 0], neck: [-8, 0, 0], head: [-6, 0, 0], armR: { flex: 46, abd: 7, elbow: 6 }, armL: { flex: 30, abd: 9, elbow: 22 } }), 'o'],
    [4.36, P(A, { rootY: -25, rootZ: -12, root: [34, 0, 0], spine: [12, 0, 0], chest: [14, 0, 0], neck: [-8, 0, 0], head: [-6, 0, 0], armR: { flex: 46, abd: 7, elbow: 8 }, armL: { flex: 30, abd: 9, elbow: 22 } })],
    [4.8, P(A, { rootY: -0.3, root: [0, 0, 0], spine: [2, 0, 0], chest: [3, 0, 0], neck: [2, 0, 0], head: [-2, 0, 0], armR: { flex: 2, abd: 8, elbow: 12 }, armL: { flex: -2, abd: 7, elbow: 12 } })],
  ]);
  const face = track([
    [0, FACE.stanca],
    [2.8, FACE.stanca],
    [3.0, FACE.sospiro],
    [3.25, FACE.stanca],
    [3.9, mix(FACE.stanca, FACE.cerca, 0.5)],
    [4.45, FACE.stanca],
    [4.8, mix(FACE.stanca, FACE.neutra, 0.5)],
  ]);
  const door = track([
    [0, 0],
    [0.42, 94, 'o3'],
    [0.64, 88],
    [1.5, 88],
    [2.25, 0, 'i'],
    [2.32, 2.2, 'o'],
    [2.42, 0],
  ]);
  const T_OFF = 3.3; // lo zaino lascia la schiena
  const T_HAND = 3.62; // è appeso alla mano
  const T_REL = 4.38; // la mano lo lascia
  const HANG = 6 + 18.5; // dal palmo al centro dello zaino
  const PALM = [0, -4.6, 1.5];

  /** Posa senza vincolo sulla mano (serve per sapere dove porta lo zaino). */
  const raw = (t) => {
    const ph = Math.PI * 2 * t;
    const c = Math.cos(ph);
    const walk = P({
      rootY: -4.5 - 1.6 * Math.cos(2 * ph),
      root: [4, -5 * c, 1.5 * Math.sin(ph)],
      spine: [3, 0, 0],
      chest: [5, 10 * c, 0],
      neck: [3, 0, 0],
      head: [1, -4 * c, 0],
      armR: { flex: -2 + 26 * c, abd: 7, elbow: 16 + 14 * Math.max(0, c) },
      armL: { flex: -2 - 26 * c, abd: 7, elbow: 16 + 14 * Math.max(0, -c) },
    });
    const pose = breathe(mix(walk, post(t), ramp(t, 2.3, 2.8)), t, ramp(t, 2.6, 3));
    const d = dist(t);
    const fL = foot('L', t);
    const fR = foot('R', t);
    const feet = { L: { ankle: [9.5, fL.y, fL.z - d], pitch: fL.pitch }, R: { ankle: [-9.5, fR.y, fR.z - d], pitch: fR.pitch } };
    return { pose, feet, d, fL, fR, X: X0 + SIN * d };
  };
  const palmStage = (t) => {
    const r = raw(t);
    const { pose } = constrain(r.pose, { feet: r.feet });
    return toStage(fk(pose)('wrR', PALM), r.X, YAW);
  };
  // istante in cui lo zaino tocca terra: da lì resta dov'è, e la mano resta sulla maniglia finché non lo lascia
  let tTouch = T_REL;
  for (let t = T_HAND; t < T_REL; t += 1 / 240) {
    if (palmStage(t)[1] - HANG <= 18.5) {
      tTouch = t;
      break;
    }
  }
  const packRest = palmStage(tTouch);

  const state = (t) => {
    const r = raw(t);
    const hands = {};
    if (t >= tTouch && t < T_REL + 0.1) {
      hands.R = { pos: toChar([packRest[0], 18.5 + HANG, packRest[2]], r.X, YAW), w: 1 - ramp(t, T_REL, T_REL + 0.1), local: PALM };
    }
    const { pose, err } = constrain(r.pose, { feet: r.feet, hands });
    const f = fk(pose);
    const palm = toStage(f('wrR', PALM), r.X, YAW);
    // zaino
    let pack = { mode: 'worn' };
    if (t >= T_OFF) {
      const hang = [palm[0], Math.max(18.5, palm[1] - HANG)];
      if (t < T_HAND) {
        const k = smooth((t - T_OFF) / (T_HAND - T_OFF));
        const c0 = toStage(f('chest', [0, -1, -17]), r.X, YAW);
        const up = toStage(f('chest', [0, 9, -17]), r.X, YAW);
        const rot0 = Math.atan2(up[0] - c0[0], up[1] - c0[1]);
        // scivola giù lungo il fianco, sempre dal lato della camera: nessun salto dietro/davanti al corpo
        pack = { mode: 'slide', X: lerp(c0[0], hang[0], k * k), Y: lerp(c0[1], hang[1], k), rot: lerp(rot0, 0.1, k), wHalf: lerp(9, 10, k), front: true };
      } else if (t < T_REL) {
        const grounded = t >= tTouch;
        const sw = grounded ? 0 : 0.1 * (1 - ramp(t, T_HAND, T_HAND + 0.3));
        pack = { mode: 'hand', X: grounded ? packRest[0] : hang[0], Y: grounded ? 18.5 : hang[1], rot: sw, wHalf: lerp(10, 11.5, ramp(t, T_HAND, tTouch)), front: true, grounded };
      } else {
        const s = t - tTouch;
        pack = { mode: 'floor', X: packRest[0], Y: 18.5, rot: 0.05 * ramp(t, T_REL, T_REL + 0.25), wHalf: 11.5, squash: 1 - 0.05 * Math.exp(-s * 9) * Math.cos(s * 24), front: true, grounded: true };
      }
    }
    const an = (s) => toStage(f('an' + s), r.X, YAW);
    return {
      X: r.X,
      yaw: YAW,
      pose,
      face: blink(face(t), t, [0.95, 2.15, 3.7, 4.58]),
      door: door(t),
      pack,
      dbg: {
        footL: { X: an('L')[0], Y: an('L')[1], stance: r.fL.stance, flat: !!r.fL.flat, plant: X0 + SIN * r.fL.plant },
        footR: { X: an('R')[0], Y: an('R')[1], stance: r.fR.stance, flat: !!r.fR.flat, plant: X0 + SIN * r.fR.plant },
        ikFoot: Math.max(err.footL ?? 0, err.footR ?? 0),
        packBottom: pack.Y !== undefined ? pack.Y - 18.5 : null,
        packHeld: pack.mode === 'hand',
        handToPack: pack.mode === 'hand' ? Math.hypot(palm[0] - pack.X, palm[1] - (pack.Y + HANG)) : null,
      },
    };
  };
  return { state, tTouch, T_REL };
})();

// ═══════════════════════════════ 2 · FRIGO ═══════════════════════════════

const S2 = (() => {
  const YAW = 84;
  const door = track([
    [0.24, 0],
    [0.36, 3, 'i'],
    [0.62, 45, 'i'],
    [1.0, 91, 'o'],
    [1.2, 88],
    [4.3, 88],
    [4.72, 0, 'i'],
    [4.78, 1.6, 'o'],
    [4.86, 0],
  ]);
  const findT = (from, to, target) => {
    for (let u = from; u < to; u += 1 / 480) if ((door(u) - target) * (door(from) - target) <= 0) return u;
    return to;
  };
  const U_REL = findT(0.36, 0.62, 42); // la mano lascia la maniglia
  const U_PUSH = findT(4.3, 4.72, 30); // la mano smette di spingere

  const base = { rootY: -1.2, root: [2, 0, 0], spine: [3, 0, 0], chest: [5, 0, 0], neck: [2, 0, 0], head: [0, 0, 0], armR: { flex: 4, abd: 8, elbow: 20 }, armL: { flex: -2, abd: 7, elbow: 16 } };
  const reach = P(base, { rootY: -2, root: [12, 0, 0], spine: [4, 0, 0], chest: [8, -6, 0], neck: [-4, 0, 0], head: [-4, 0, 0], armR: { flex: 62, abd: 4, elbow: 30, twist: -10 }, armL: { flex: -6, abd: 7, elbow: 18 } });
  const grab = P(base, { rootY: -2.5, root: [15, 0, 0], spine: [4, 0, 0], chest: [9, -8, 0], neck: [-4, 0, 0], head: [-4, 0, 0], armR: { flex: 70, abd: 4, elbow: 14, twist: -10 }, armL: { flex: -8, abd: 7, elbow: 18 } });
  const pull = P(base, { rootY: -3, root: [-3, 0, 0], spine: [2, 0, 0], chest: [2, 12, 0], neck: [2, 0, 0], head: [2, -6, 0], armR: { flex: 22, abd: 10, elbow: 100, twist: -10 }, armL: { flex: 8, abd: 8, elbow: 24 } });
  const rest = P(base);
  const look = P(base, { rootY: -4, root: [18, 0, 0], spine: [8, 0, 0], chest: [10, -4, 0], neck: [-12, 0, 0], head: [-8, 0, 0], armR: { flex: 58, abd: 8, elbow: 72, twist: -10 }, armL: { flex: 10, abd: 8, elbow: 20 } });
  const lookDown = P(look, { rootY: -7, root: [20, 0, 0], neck: [-2, 0, 0], head: [6, 0, 0] });
  const lookUp = P(look, { rootY: -3, root: [14, 0, 0], neck: [-18, 0, 0], head: [-13, 0, 0] });
  const doubt = P(base, { root: [4, 0, 0], chest: [4, 5, 0], neck: [0, 0, 0], head: [0, -16, 7], armR: { flex: 44, abd: 5, elbow: 140, twist: -34, wrist: -8 }, armL: { flex: 0, abd: 8, elbow: 20 } });
  const sigh = P(doubt, { rootY: -3, chest: [10, 3, 0], head: [8, -10, 2], armR: { flex: 10, abd: 9, elbow: 40, twist: -10 }, armL: { flex: 30, abd: 8, elbow: 50 } });
  const close0 = P(base, { rootY: -2, root: [8, 0, 0], spine: [4, 0, 0], chest: [6, -12, 0], head: [2, -4, 0], armL: { flex: 52, abd: 8, elbow: 78 }, armR: { flex: -4, abd: 8, elbow: 16 } });
  const close1 = P(close0, { root: [11, 0, 0], chest: [8, -17, 0], armL: { flex: 76, abd: 6, elbow: 14 } });
  const end = P(base, { root: [1, 0, 0], chest: [7, 0, 0], neck: [5, 0, 0], head: [5, -30, 0], armL: { flex: -2, abd: 7, elbow: 14 }, armR: { flex: -2, abd: 8, elbow: 16 } });
  const body = track([
    [0, reach],
    [0.2, grab],
    [0.34, P(grab, { root: [17, 0, 0] })],
    [0.8, pull, 'o'],
    [1.15, rest],
    [1.72, look],
    [2.0, look],
    [2.32, lookDown],
    [2.5, lookDown],
    [2.86, lookUp],
    [3.02, lookUp],
    [3.5, doubt],
    [3.86, P(doubt, { head: [-3, -18, 9] })],
    [4.14, sigh],
    [4.3, close0],
    [4.6, close1, 'o'],
    [5.2, end],
  ]);
  const posX = track([
    [0, -5],
    [0.34, -5],
    [0.8, -15],
    [1.15, -14],
    [1.72, -4],
    [3.02, -4],
    [3.5, -11],
    [4.2, -14],
    [4.6, -8],
    [5.2, -11],
  ]);
  const face = track([
    [0, FACE.stanca],
    [1.2, FACE.stanca],
    [1.7, FACE.cerca],
    [2.0, FACE.cerca],
    [2.32, mix(FACE.cerca, { gaze: [0, -0.9] }, 1)],
    [2.86, mix(FACE.cerca, { gaze: [0, 0.8] }, 1)],
    [3.1, FACE.cerca],
    [3.5, FACE.dubbio],
    [3.9, FACE.dubbio],
    [4.14, FACE.sospiro],
    [4.4, FACE.rinuncia],
    [5.2, FACE.rinuncia],
  ]);
  const FEET = { L: [-2, 8, -9.5], R: [-14, 8, 9.5] };

  const state = (t) => {
    const u = t - CUTS[1];
    const X = posX(u);
    const a = door(u);
    const pts = fridgePoints(a);
    const pose0 = breathe(body(u), t);
    const feet = { L: { ankle: toChar(FEET.L, X, YAW), pitch: 0 }, R: { ankle: toChar(FEET.R, X, YAW), pitch: 0 } };
    const hands = {};
    const wHandle = ramp(u, 0.08, 0.2) * (1 - ramp(u, U_REL, U_REL + 0.1));
    const wJamb = ramp(u, 1.38, 1.72) * (1 - ramp(u, 3.02, 3.26));
    if (wHandle > 0) hands.R = { pos: toChar(pts.handle, X, YAW), w: wHandle };
    else if (wJamb > 0) hands.R = { pos: toChar(pts.jamb, X, YAW), w: wJamb };
    const wPush = ramp(u, 4.12, 4.3) * (1 - ramp(u, U_PUSH, U_PUSH + 0.08));
    if (wPush > 0) hands.L = { pos: toChar(pts.push, X, YAW), w: wPush };
    const { pose, err } = constrain(pose0, { feet, hands });
    const f = fk(pose);
    const palmR = toStage(f('wrR', [0, -4.6, 1.5]), X, YAW);
    const palmL = toStage(f('wrL', [0, -4.6, 1.5]), X, YAW);
    const shake = u > 4.72 ? 1.1 * Math.exp(-(u - 4.72) * 13) * Math.sin((u - 4.72) * 62) : 0;
    const d3 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    return {
      X,
      yaw: YAW,
      pose,
      face: blink(face(u), u, [0.92, 2.05, 3.12, 4.02, 4.95]),
      door: a,
      shake,
      mark: pulse(u, 3.3, 3.48, 3.86, 4.02),
      dbg: {
        door: a,
        handOnHandle: wHandle > 0.999 ? d3(palmR, pts.handle) : null,
        handOnJamb: wJamb > 0.999 ? d3(palmR, pts.jamb) : null,
        handOnDoor: wPush > 0.999 ? d3(palmL, pts.push) : null,
        ikFoot: Math.max(err.footL ?? 0, err.footR ?? 0),
        footL: { X: toStage(f('anL'), X, YAW)[0], Y: f('anL')[1], stance: true, flat: true },
        footR: { X: toStage(f('anR'), X, YAW)[0], Y: f('anR')[1], stance: true, flat: true },
      },
    };
  };
  return { state, U_REL, U_PUSH };
})();

// ═══════════════════════════════ 3 · DIVANO ═══════════════════════════════

const S3 = (() => {
  const YAW = 34;
  const base = { rootY: -0.5, root: [2, 0, 0], spine: [3, 0, 0], chest: [7, 0, 0], neck: [6, 0, 0], head: [6, 0, 0], armL: { flex: -2, abd: 7, elbow: 14 }, armR: { flex: -2, abd: 7, elbow: 14 } };
  const hands = { armL: { flex: 22, abd: 6, elbow: 48, twist: -4 }, armR: { flex: 22, abd: 6, elbow: 48, twist: -4 } };
  const seated = { rootY: -47, rootZ: -40 };
  const stand = P(base);
  const exhale = P(base, { rootY: -2.6, chest: [11, 0, 0], head: [10, 0, 0] });
  const antic = P(base, { rootY: -5, rootZ: -5, root: [14, 0, 0], spine: [4, 0, 0], chest: [8, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], armL: { flex: 10, abd: 10, elbow: 24 }, armR: { flex: 10, abd: 10, elbow: 24 } });
  const mid = P(base, { rootY: -27, rootZ: -25, root: [30, 0, 0], spine: [6, 0, 0], chest: [8, 0, 0], neck: [-8, 0, 0], head: [-6, 0, 0], armL: { flex: -8, abd: 16, elbow: 36 }, armR: { flex: -8, abd: 16, elbow: 36 } });
  const land = P(base, { rootY: -50.5, rootZ: -40, root: [5, 0, 0], spine: [8, 0, 0], chest: [10, 0, 0], neck: [4, 0, 0], head: [9, 0, 0], armL: { flex: 14, abd: 12, elbow: 40 }, armR: { flex: 14, abd: 12, elbow: 40 } });
  const rebound = P(base, { rootY: -45.8, rootZ: -40, root: [-6, 0, 0], spine: [8, 0, 0], chest: [8, 0, 0], neck: [2, 0, 0], head: [2, 0, 0], armL: { flex: 20, abd: 9, elbow: 46 }, armR: { flex: 20, abd: 9, elbow: 46 } });
  const slump = P(base, { ...seated, root: [-14, 0, 0], spine: [8, 0, 0], chest: [6, 0, 0], neck: [-6, 0, 0], head: [-11, 0, 3], ...hands });
  const pocket = P(base, { ...seated, root: [-10, 0, 0], spine: [8, 0, 0], chest: [8, -5, 0], neck: [3, 0, 0], head: [6, -6, 0], armL: hands.armL, armR: { flex: 6, abd: 12, elbow: 86, twist: -62 } });
  const rummage = P(pocket, { chest: [9, -8, 0], armR: { flex: 3, abd: 13, elbow: 92, twist: -66 } });
  const out = P(pocket, { chest: [8, -2, 0], armR: { flex: 16, abd: 8, elbow: 98, twist: -38 } });
  const phone = P(base, { ...seated, root: [-10, 0, 0], spine: [7, 0, 0], chest: [8, 0, 0], neck: [10, 0, 0], head: [15, -5, 0], armL: hands.armL, armR: { flex: 24, abd: 5, elbow: 102, twist: -18, wrist: 0 } });
  const body = track([
    [0, stand],
    [0.28, exhale],
    [0.5, antic],
    [0.8, mid, 'i'],
    [1.03, land, 'lin'],
    [1.22, rebound, 'o'],
    [1.5, slump],
    [1.95, P(slump, { head: [-12, 0, 3] })],
    [2.32, pocket],
    [2.6, rummage],
    [2.9, out],
    [3.32, phone, 'back'],
    [4.6, P(phone, { head: [16, -5, 0], chest: [9, 0, 0] })],
  ]);
  const face = track([
    [0, FACE.stanca],
    [0.25, FACE.sospiro],
    [0.5, FACE.stanca],
    [1.25, FACE.stanca],
    [1.5, mix(FACE.sospiro, { lid: 1.12, mouth: { curve: 0.15, open: 0.25, w: 0.6, skew: 0 } }, 1)],
    [1.9, mix(FACE.stanca, { lid: 1.12 }, 1)],
    [2.2, FACE.stanca],
    [3.3, FACE.stanca],
    [3.75, mix(FACE.stanca, FACE.interesse, 0.7)],
    [4.25, FACE.interesse],
    [4.6, FACE.interesse],
  ]);
  const FEET = { L: [16, 8, 2], R: [-16, 8, 2] };

  const state = (t) => {
    const v = t - CUTS[2];
    let pose0 = breathe(body(v), t, 1.3);
    // il pollice scorre sullo schermo: piccolo movimento del polso
    const scroll = pulse(v, 3.78, 3.86, 3.92, 4.02) + pulse(v, 4.22, 4.3, 4.36, 4.46);
    if (scroll > 0) pose0 = { ...pose0, armR: { ...pose0.armR, wrist: pose0.armR.wrist - 7 * scroll } };
    const flags = { pocketR: v >= 2.3 && v < 2.74, prop: v >= 2.74 ? 'phone' : undefined, pack: false };
    const feet = { L: { ankle: FEET.L, pitch: 0 }, R: { ankle: FEET.R, pitch: 0 } };
    const { pose, err } = constrain({ ...pose0, legL: { ...pose0.legL, toeOut: 10 }, legR: { ...pose0.legR, toeOut: 10 } }, { feet });
    const f = fk(pose);
    const pelvisBottom = 96 + pose.rootY - 12;
    const dip = clamp(SOFA.seat - pelvisBottom, 0, 10);
    return {
      X: 0,
      yaw: YAW,
      pose: { ...pose, ...flags },
      face: blink(face(v), v, [0.7, 2.5, 3.55, 4.4]),
      dip,
      dipX: toStage(f('root'), 0, YAW)[0],
      screen: ramp(v, 3.36, 3.5),
      dbg: {
        footL: { X: toStage(f('anL'), 0, YAW)[0], Y: f('anL')[1], stance: true, flat: true },
        footR: { X: toStage(f('anR'), 0, YAW)[0], Y: f('anR')[1], stance: true, flat: true },
        ikFoot: Math.max(err.footL ?? 0, err.footR ?? 0),
        pelvisBottom,
        seatTop: SOFA.seat - dip,
        phone: !!flags.prop,
      },
    };
  };
  return { state };
})();

// ═══════════════════════════════ RESA ═══════════════════════════════

let R;
let sets;
const shotOf = (t) => (t < CUTS[1] ? 0 : t < CUTS[2] ? 1 : 2);

export function init(canvas) {
  R = makeRenderer(canvas, 'soft', W, H, 1);
  sets = [buildIngresso(), buildCucina(), buildSoggiorno()];
}

export function probe(t) {
  const s = [S1, S2, S3][shotOf(t)].state(t);
  return { shot: shotOf(t) + 1, ...s.dbg };
}

const luca = (m, s, extra = {}) =>
  drawLuca(R, { x: m.x(s.X), groundY: m.y(0), yaw: s.yaw, pose: s.pose, expr: s.face, scale: m.S, mark: false, shadowRx: 24, ...extra });

function shot1(t) {
  const { ctx } = R;
  const set = sets[0];
  const s = S1.state(t);
  // la camera segue Luca e si avvicina quando si ferma
  const cam = { dx: lerp(0, 4, EASE.io(clamp(t / 3.4))), z: lerp(1, 1.24, EASE.io(clamp((t - 0.4) / 3.4))) };
  const m = mapper(set.shot, cam);
  R.rimWidth = undefined;
  R.lightDir = [0.75, -0.66];
  R.rimColor = '#FFDDB0';
  R.rimAlpha = 0.6;
  drawLayer(ctx, set.bg, set.shot, cam);
  const behind = DOOR.hinge + DOOR.width * Math.cos(rad(s.door)) < 70;
  if (behind) drawDoor(ctx, m, s.door);
  const pk = s.pack;
  const packPx = pk.mode === 'worn' ? null : [m.x(pk.X), m.y(pk.Y)];
  luca(m, s, {
    pack: pk.mode === 'worn',
    extras:
      pk.mode === 'slide' || pk.mode === 'hand'
        ? ({ add, G, torsoZ }) =>
            add(pk.front ? torsoZ + 60 : torsoZ - 30, () => {
              const sh = packShapes(packPx[0], packPx[1], m.S, pk.rot, pk.wHalf, 1);
              G(sh.body, PAL.pack, { lightColor: PAL.packLight });
              G(sh.pocket, PAL.packLight, { shadeScale: 0.5, contact: false });
            })
        : undefined,
  });
  if (pk.mode === 'floor') {
    ctx.save();
    ctx.fillStyle = 'rgba(30,24,30,0.2)';
    ctx.filter = 'blur(5px)';
    ctx.beginPath();
    ctx.ellipse(packPx[0], m.y(0) + 2, 15 * m.S, 3 * m.S, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawPack(R, packPx[0], m.y(pk.Y * pk.squash + (1 - pk.squash) * 0), m.S, pk.rot, pk.wHalf, pk.squash);
  }
  drawLayer(ctx, set.near, set.shot, cam);
  if (!behind) drawDoor(ctx, m, s.door);
  drawLayer(ctx, set.fg, set.shot, cam, 1.35);
  grade(ctx, 0.24, 0.36);
}

function shot2(t) {
  const { ctx } = R;
  const set = sets[1];
  const s = S2.state(t);
  const u = t - CUTS[1];
  const k = EASE.io(clamp(u / 5.2));
  const cam = { dx: lerp(-3, 3, k), z: lerp(1, 1.06, k) };
  const m = mapper(set.shot, cam);
  const open = clamp(s.door / 30);
  R.lightDir = mix([-0.45, -0.9], [1, -0.12], open);
  R.rimColor = open > 0.5 ? '#E6F4FF' : '#FFE0B4';
  R.rimAlpha = lerp(0.5, 0.62, open);
  R.rimWidth = lerp(4.8, 5.6, open);
  drawLayer(ctx, set.bg, set.shot, cam);
  drawFridge(ctx, m, s.door, s.shake);
  const out = luca(m, s, { pack: false, groundShadow: false });
  fridgeLight(ctx, m, s.door);
  if (s.mark > 0) {
    const hp = out.P.pt(out.J.head, [0, 30, 14]);
    ctx.save();
    ctx.translate(hp[0] + 6 * m.S, hp[1] - 2 * m.S);
    const sc = EASE.back(clamp(s.mark));
    ctx.scale(sc, sc);
    ctx.rotate(0.14);
    ctx.globalAlpha = clamp(s.mark * 1.5);
    ctx.fillStyle = '#F2A33A';
    ctx.font = `800 ${13 * m.S}px Nunito, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('?', 0, 0);
    ctx.restore();
  }
  drawLayer(ctx, set.fg, set.shot, cam, 1.4);
  R.rimWidth = undefined;
  grade(ctx, 0.16, 0.38);
}

function shot3(t) {
  const { ctx } = R;
  const set = sets[2];
  const s = S3.state(t);
  const v = t - CUTS[2];
  const k = EASE.io(clamp(v / 4.6));
  const cam = { dx: lerp(0, -4, k), dy: lerp(0, 4, k), z: lerp(1, 1.3, k) };
  const m = mapper(set.shot, cam);
  R.rimWidth = undefined;
  R.lightDir = [0.72, -0.7];
  R.rimColor = '#FFDCAE';
  R.rimAlpha = 0.6;
  drawLayer(ctx, set.bg, set.shot, cam);
  drawSofa(ctx, m, s.dip, s.dipX);
  const out = luca(m, s, { groundShadow: false });
  if (s.screen > 0) {
    const ph = out.P.pt(out.J.wrR, [0, -8, 6]);
    const hd = out.P.pt(out.J.head, [0, 8, 12]);
    glow(ctx, lerp(ph[0], hd[0], 0.6), lerp(ph[1], hd[1], 0.6), 26 * m.S, 'rgba(150,220,180,0.8)', 0.3 * s.screen);
  }
  drawLayer(ctx, set.fg, set.shot, cam, 1.45);
  grade(ctx, 0.22, 0.4);
}

export function render(t) {
  const { ctx } = R;
  const tt = clamp(t, 0, DUR - 1e-6);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.filter = 'none';
  ctx.clearRect(0, 0, W, H);
  [shot1, shot2, shot3][shotOf(tt)](tt);
}

/** Per l'episodio: gli stati delle tre inquadrature, riutilizzabili con altre camere. */
export { S1, S2, S3 };
