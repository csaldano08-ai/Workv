/**
 * Volto di Mina V3: occhi, palpebre, sopracciglia, bocca e guance come forme parametriche.
 *
 * Gli occhi hanno una forma (ovale, felice ∩, occhiolino > <) e un'apertura 0–1. Con apertura 0 tutte le forme
 * diventano la stessa linea chiusa ‿: per cambiare forma l'occhio si chiude e si riapre, come nel disegno animato,
 * senza dissolvenze. La bocca è una sola forma che va da linea (sorriso o broncio) a bocca aperta con la lingua.
 */
import { lerp, smoothClosed, smoothOpen, type Cmd, type Pt } from './geometry';

export type EyeShape = 'oval' | 'happy' | 'wink';

export interface EyeParams {
  shape: EyeShape;
  /** 0 = chiuso (linea), 1 = aperto. */
  open: number;
  /** Grandezza (sorpresa > 1). */
  scale: number;
}

export interface MouthParams {
  /** 0 = linea, 1 = bocca aperta. */
  open: number;
  /** +1 sorriso, −1 broncio. */
  curve: number;
  /** Larghezza relativa. */
  w: number;
  /** Bocca a «o»: arrotonda anche il bordo superiore. */
  round: number;
  /** Spostamento e inclinazione (bocca di lato, pensierosa). */
  x: number;
  y: number;
  tilt: number;
}

export interface BrowParams {
  /** 0 = nascoste, 1 = visibili. */
  show: number;
  /** Alzate (positivo) o abbassate. */
  raise: number;
  /** Gradi: positivo alza l'estremità interna (preoccupata). */
  angle: number;
}

export interface FaceParams {
  eyeL: EyeParams;
  eyeR: EyeParams;
  /** Direzione dello sguardo, −1..1 per asse. */
  gaze: Pt;
  mouth: MouthParams;
  browL: BrowParams;
  browR: BrowParams;
  /** Intensità delle guance (scala). */
  blush: number;
}

export const FACE = {
  /** Centro del viso: nella reference è un poco a destra del centro della borsa. */
  cx: 104,
  eyeY: 118,
  eyeDX: 20,
  eyeRX: 4,
  eyeRY: 7.5,
  /** Spessore del tratto degli occhi (forma piena + contorno dello stesso colore). */
  eyeStroke: 2.7,
  closedHalf: 4.6,
  mouthY: 131,
  mouthHalf: 7.8,
  cheekDX: 34.5,
  cheekY: 133.5,
  browY: 103,
} as const;

/** Linea dell'occhio chiuso ‿, x normalizzata −1..1. */
const closedY = (u: number) => 2 + 1.3 * (1 - u * u);

/**
 * Occhio come percorso. `fill` vero per l'ovale (forma piena + contorno), falso per le forme a tratto.
 * `dir` = +1 per l'occhio sinistro (l'occhiolino punta verso il naso: «>»), −1 per il destro («<»).
 */
export function eyeCmds(c: Pt, e: EyeParams, dir: 1 | -1): { cmds: Cmd[]; fill: boolean } {
  const o = Math.min(1, Math.max(0, e.open));
  const s = e.scale;
  if (e.shape === 'oval') {
    const rx = lerp(FACE.closedHalf, FACE.eyeRX * s, o);
    const ry = FACE.eyeRY * s * o;
    const yc = lerp(c[1] + 0.6, c[1], o);
    const pts: Pt[] = [];
    const n = 14;
    for (let i = 0; i < n; i++) {
      const th = (i / n) * Math.PI * 2;
      const u = Math.cos(th);
      pts.push([c[0] + rx * u, yc - ry * Math.sin(th) + (1 - o) * closedY(u)]);
    }
    return { cmds: smoothClosed(pts, 1), fill: true };
  }
  if (e.shape === 'happy') {
    const half = lerp(FACE.closedHalf, 5.8 * s, o);
    const pts: Pt[] = [];
    for (let i = 0; i <= 6; i++) {
      const u = -1 + (i / 6) * 2;
      const arcY = 2.2 - 6 * s * Math.pow(1 - u * u, 0.85);
      pts.push([c[0] + half * u, c[1] + lerp(closedY(u), arcY, o)]);
    }
    return { cmds: smoothOpen(pts, 1), fill: false };
  }
  // Occhiolino «>» / «<»: tre punti che vanno dalla linea chiusa al chevron.
  const closed: Pt[] = [
    [-FACE.closedHalf, closedY(-1)],
    [0, closedY(0)],
    [FACE.closedHalf, closedY(1)],
  ];
  const chev: Pt[] = [
    [-4.2 * dir * s, -4.6 * s],
    [4.4 * dir * s, 0.4],
    [-4.2 * dir * s, 5.2 * s],
  ];
  const pts = closed.map((p, i): Pt => [c[0] + lerp(p[0], chev[i][0], o), c[1] + lerp(p[1], chev[i][1], o)]);
  return { cmds: smoothOpen(pts, 0.25), fill: false };
}

/** Bocca: contorno completo e, se aperta, interno e lingua. Coordinate centrate in c. */
export function mouthCmds(c: Pt, m: MouthParams): { shape: Cmd[]; tongue: Cmd[] | null; isOpen: boolean } {
  const o = Math.min(1, Math.max(0, m.open));
  const hw = FACE.mouthHalf * m.w;
  const cornerY = -2 * m.curve;
  const topMid = lerp(3 * m.curve, cornerY + 1.4, o) - m.round * o * 4.2;
  const botMid = topMid + o * 10.5;
  const topCtrl = (topMid - 0.25 * cornerY) / 0.75;
  const botCtrl = (botMid - 0.25 * cornerY) / 0.75;
  const kx = lerp(0.45, 0.82, o);
  const rot = (m.tilt * Math.PI) / 180;
  const T = (p: Pt): Pt => [c[0] + m.x + p[0] * Math.cos(rot) - p[1] * Math.sin(rot), c[1] + m.y + p[0] * Math.sin(rot) + p[1] * Math.cos(rot)];
  const L: Pt = [-hw, cornerY];
  const R: Pt = [hw, cornerY];
  const shape: Cmd[] = [
    ['M', T(L)],
    ['C', T([-hw * 0.45, topCtrl]), T([hw * 0.45, topCtrl]), T(R)],
    ['C', T([hw * kx, botCtrl]), T([-hw * kx, botCtrl]), T(L)],
    ['Z'],
  ];
  let tongue: Cmd[] | null = null;
  if (o > 0.3) {
    const k = (o - 0.3) / 0.7;
    const ty = botMid - 2.9 * o;
    const rx = hw * 0.52;
    const ry = 2.9 * o * k + 0.4;
    const pts: Pt[] = [
      [-rx, ty + ry * 0.35],
      [-rx * 0.55, ty - ry * 0.75],
      [0, ty - ry * 0.45],
      [rx * 0.55, ty - ry * 0.75],
      [rx, ty + ry * 0.35],
      [0, ty + ry * 1.25],
    ];
    tongue = smoothClosed(pts.map(T), 1);
  }
  return { shape, tongue, isOpen: o > 0.04 };
}

export function browCmds(c: Pt, b: BrowParams, side: -1 | 1): Cmd[] {
  const half = 4.4;
  const a = (b.angle * Math.PI) / 180;
  const y = c[1] - b.raise;
  // Estremità interna verso il centro del viso: per il sopracciglio sinistro è a destra.
  const inner: Pt = [c[0] - side * half * Math.cos(a), y - half * Math.sin(a)];
  const outer: Pt = [c[0] + side * half * Math.cos(a), y + half * Math.sin(a)];
  const mid: Pt = [(inner[0] + outer[0]) / 2, (inner[1] + outer[1]) / 2 - 1.1];
  return smoothOpen([inner, mid, outer], 1);
}
