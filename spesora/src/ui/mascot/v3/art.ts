/**
 * Mina V3: il disegno. Ogni parte del personaggio è un percorso vettoriale indipendente, in coordinate di progetto
 * (la borsa è larga 120 unità). Le misure vengono dalla scheda di riferimento «Mascotte 2D – Reference Ufficiale»,
 * rilevate su griglia: corpo più largo che alto, contorno verde scurissimo, colori piatti con poche ombre.
 *
 * Nessun id SVG, nessun gradiente, nessun clipPath: sul web un id ripetuto in pagina rende la figura trasparente.
 */
import { add, arc, ellipse, polar, rotate, smoothClosed, smoothOpen, softPoly, transformCmds, type Cmd, type Mat, type Pt } from './geometry';

/** Colori campionati dalla reference. */
export const INK = '#13291C';
export const P = {
  ink: INK,
  body: '#FDF1DA',
  bodyShade: '#F4E0BF',
  handle: '#6AA562',
  handleHi: '#8DC072',
  limb: '#3F8A50',
  limbHi: '#5FA56E',
  leg: '#3A814C',
  foot: '#438C57',
  footHi: '#6FAE7C',
  tomato: '#F05849',
  tomatoShade: '#D9443A',
  calyx: '#8CC44B',
  carrot: '#F8A33B',
  carrotShade: '#EE8A2C',
  carrotLine: '#E26C24',
  leafy: '#A9CF55',
  leafyVein: '#86B740',
  lettuce: '#A3C94A',
  lettuceVein: '#82B03C',
  bread: '#EBA34D',
  breadTop: '#F2B862',
  breadHi: '#FCE6B8',
  cheek: '#F9B293',
  eye: '#0F2117',
  mouthIn: '#D9473C',
  tongue: '#F59985',
  shadow: '#13291C',
  spark: '#F7B52C',
  question: '#F6A623',
  drop: '#7CC6EC',
  dropHi: '#E6F6FD',
  hat: '#FFFFFF',
  hatShade: '#D5E1EC',
  apron: '#FFFFFF',
  apronShade: '#EEF1EA',
  apronLeaf: '#8CC44B',
  apronLeafVein: '#C9E59A',
  string: '#3F8A50',
  wood: '#C98A43',
  woodDark: '#A86C2E',
  woodHi: '#E3AE6E',
  white: '#FFFFFF',
} as const;

/** Spessore del contorno delle forme piene (centrato sul bordo). */
export const SW = 3.2;
/** Contorno di braccia, gambe e manico, per lato. */
export const TUBE_OUT = 2.9;

export const CX = 100;
/** Corpo: vertici in senso orario (alto sinistra, alto destra, basso destra, basso sinistra). */
export const BODY = {
  top: 81,
  bot: 171,
  tl: [45, 81.5] as Pt,
  tr: [153.5, 80.5] as Pt,
  br: [159.8, 167.8] as Pt,
  bl: [40.8, 171.2] as Pt,
  radii: [5, 5, 14, 15],
  /** Freccia dei lati: alto (negativa: avvallamento dell'apertura), destra, basso, sinistra. */
  bulges: [-3.4, 1.1, 1.3, 1.1],
} as const;
/** Punto fisso delle deformazioni del corpo (centro della base). */
export const PIVOT: Pt = [CX, BODY.bot];
export const GROUND = 196;

export const bodyCmds: Cmd[] = softPoly([BODY.tl, BODY.tr, BODY.br, BODY.bl], BODY.radii, BODY.bulges);

/** Bordo sinistro/destro del corpo all'altezza y (senza la bombatura), per attacchi e controlli. */
export function bodyEdgeX(y: number, side: -1 | 1): number {
  const t = (y - BODY.top) / (BODY.bot - BODY.top);
  const a = side < 0 ? BODY.tl : BODY.tr;
  const b = side < 0 ? BODY.bl : BODY.br;
  const bulge = BODY.bulges[side < 0 ? 3 : 1] * 4 * t * (1 - t);
  return a[0] + (b[0] - a[0]) * t + side * bulge;
}

// ─────────────────────────────── ingredienti ───────────────────────────────

/** Lattuga dietro il fianco destro. */
export const lettuceCmds: Cmd[] = smoothClosed(
  [
    [151, 66],
    [155.5, 59.5],
    [161, 56.5],
    [167, 58],
    [170.5, 62.5],
    [176.5, 63.5],
    [181, 68.5],
    [180.5, 75.5],
    [177.5, 79.5],
    [181.5, 84],
    [182.5, 91],
    [179.5, 96.5],
    [180, 102],
    [176.5, 107.5],
    [170.5, 109],
    [165, 112.5],
    [158.5, 110],
    [154, 102],
    [152, 92],
  ],
  0.95,
);
export const lettuceVeins: Cmd[][] = [
  smoothOpen([
    [155, 103],
    [163, 84],
    [167, 66],
  ]),
  smoothOpen([
    [163, 85],
    [175, 79],
  ]),
  smoothOpen([
    [160, 95],
    [172, 99],
  ]),
];

/** Pane a sinistra, quasi dritto, con la cupola in alto. */
const breadAxis = rotate(-3, 50, 80);
export const breadCmds: Cmd[] = transformCmds(
  smoothClosed(
    [
      [47, 104],
      [40, 97],
      [35.5, 88],
      [34, 76],
      [34.5, 60],
      [37.5, 51.5],
      [43, 46.5],
      [49.5, 45.5],
      [56, 48],
      [61, 54],
      [63.5, 63],
      [65, 78],
      [66, 104],
    ],
    0.85,
  ),
  breadAxis,
);
/** Tagli chiari del pane. */
export const breadHi: Cmd[][] = [
  transformCmds(
    smoothOpen([
      [47.6, 57.5],
      [44, 66.5],
    ]),
    breadAxis,
  ),
  transformCmds(
    smoothOpen([
      [55.6, 69.5],
      [50.8, 77],
    ]),
    breadAxis,
  ),
];

/** Carota a destra: larga e tonda in alto, si stringe verso il fondo della borsa. */
export const carrotCmds: Cmd[] = smoothClosed(
  [
    [124.5, 58],
    [126, 50],
    [131, 46],
    [139, 44.5],
    [147, 45.5],
    [152, 49.5],
    [153.5, 57],
    [151, 68],
    [147, 82],
    [142, 100],
    [137, 112],
    [132, 100],
    [128, 82],
    [125, 68],
  ],
  0.8,
);
export const carrotLines: Cmd[][] = [
  smoothOpen([
    [136.5, 59.5],
    [147, 63.5],
  ]),
  smoothOpen([
    [134.5, 69],
    [141, 71.5],
  ]),
];
/** Ciuffo della carota: tre lobi tondi. */
export const carrotLeafCmds: Cmd[] = smoothClosed(
  [
    [139.5, 45],
    [133, 40],
    [128.5, 32.5],
    [129.5, 25],
    [135, 22],
    [138.5, 23.5],
    [139.5, 16],
    [145, 11.5],
    [151.5, 12.5],
    [154.5, 18.5],
    [160.5, 18.5],
    [165.5, 23.5],
    [165.5, 31],
    [160.5, 37],
    [152.5, 42],
    [147, 45.5],
  ],
  0.95,
);
export const carrotLeafVeins: Cmd[][] = [
  smoothOpen([
    [143.5, 43],
    [145, 30],
    [146, 17],
  ]),
  smoothOpen([
    [142, 40],
    [134.5, 28],
  ]),
  smoothOpen([
    [146, 40],
    [158, 27],
  ]),
];

/** Pomodoro al centro, dietro il manico. */
export const tomatoCmds: Cmd[] = smoothClosed(
  [
    [76.5, 72],
    [77.5, 60],
    [80, 53],
    [86, 49.2],
    [98, 47.8],
    [109, 48.2],
    [115, 51.5],
    [118, 58],
    [118.8, 72],
    [118, 92],
    [77, 92],
  ],
  0.8,
);
export const tomatoShadeCmds: Cmd[] = smoothClosed(
  [
    [78, 80],
    [98, 77.5],
    [118, 79],
    [118, 92],
    [78, 92],
  ],
  0.6,
);
export const tomatoHi: Cmd[] = smoothOpen([
  [82, 64.5],
  [81.2, 70.2],
]);
/** Picciolo a stella, con una punta verso il basso. */
export const calyxCmds: Cmd[] = (() => {
  const c: Pt = [91, 55.5];
  const pts: Pt[] = [];
  for (let i = 0; i < 10; i++) pts.push(add(c, polar(i % 2 ? 6.4 : 12, 90 + i * 36)));
  return smoothClosed(pts, 0.7);
})();

// ─────────────────────────────── manico ───────────────────────────────

export const HANDLE_W = 7.8;
/** Linea centrale del manico: gamba sinistra dritta, arco, gamba destra leggermente aperta. */
export const handleCmds: Cmd[] = [
  ['M', [70, 90]],
  ['L', [70, 56]],
  ['C', [70, 32], [80, 19.5], [94, 19.5]],
  ['C', [108, 19.5], [116.5, 31], [118.5, 48]],
  ['L', [125, 90]],
];
/** Solo le due estremità, ridisegnate sopra il corpo nella variante Chef (il cappello copre l'arco). */
export const handleEndsCmds: Cmd[][] = [
  [
    ['M', [70, 90]],
    ['L', [70, 74]],
  ],
  [
    ['M', [125, 90]],
    ['L', [122.6, 74]],
  ],
];
/** Riflesso chiaro lungo il manico. */
export const handleHiCmds: Cmd[] = [
  ['M', [68, 82]],
  ['L', [68, 56]],
  ['C', [68, 34], [77, 22], [89, 20.8]],
];

// ─────────────────────────────── Mina Chef ───────────────────────────────

/**
 * Cappello da chef indossato sulla testa: la fascia avvolge la parte alta della borsa (davanti al bordo, come un
 * cappello calzato) e lo sbuffo copre manico e pomodoro. Pane e carota restano ai lati, come nella reference, ma il
 * cappello non è più appoggiato sopra gli ingredienti.
 */
export const HAT = { cx: 99, bandBot: 91, bandTop: 70, bandHalf: 36, tilt: -4 } as const;
const hatM: Mat = rotate(HAT.tilt, HAT.cx, HAT.bandBot);
export const hatBandCmds: Cmd[] = transformCmds(
  softPoly(
    [
      [HAT.cx - HAT.bandHalf + 1.5, HAT.bandTop],
      [HAT.cx + HAT.bandHalf - 1.5, HAT.bandTop],
      [HAT.cx + HAT.bandHalf, HAT.bandBot],
      [HAT.cx - HAT.bandHalf, HAT.bandBot],
    ],
    [3, 3, 4, 4],
    [-0.6, 0.4, 2.6, 0.4],
  ),
  hatM,
);
/** Punto d'incontro superiore di due cerchi (per unire i lobi in un solo contorno). */
function upperMeet(a: Pt, ra: number, b: Pt, rb: number): Pt {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const k = (ra * ra - rb * rb + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, ra * ra - k * k));
  const ux = (b[0] - a[0]) / d;
  const uy = (b[1] - a[1]) / d;
  const base: Pt = [a[0] + ux * k, a[1] + uy * k];
  const p1: Pt = [base[0] - uy * h, base[1] + ux * h];
  const p2: Pt = [base[0] + uy * h, base[1] - ux * h];
  return p1[1] < p2[1] ? p1 : p2;
}
const angTo = (c: Pt, p: Pt) => (Math.atan2(p[1] - c[1], p[0] - c[0]) * 180) / Math.PI;
const norm360 = (a: number, min: number) => {
  let x = a;
  while (x < min) x += 360;
  return x;
};

/** Sbuffo: tre lobi tondi (sinistro, centrale più alto, destro) uniti in un solo contorno. */
export const hatPuffCmds: Cmd[] = transformCmds(
  (() => {
    const c = HAT.cx;
    const y = HAT.bandTop + 2;
    const L: Pt = [c - 30, y - 27];
    const C: Pt = [c, y - 39];
    const R: Pt = [c + 30, y - 27];
    const rL = 18;
    const rC = 23;
    const rR = 18;
    const mLC = upperMeet(L, rL, C, rC);
    const mCR = upperMeet(C, rC, R, rR);
    const l0 = 160;
    const l1 = norm360(angTo(L, mLC), l0);
    const c0 = angTo(C, mLC);
    const c1 = norm360(angTo(C, mCR), c0);
    const r0 = angTo(R, mCR);
    const r1 = norm360(20, r0);
    const startL = add(L, polar(rL, l0));
    const endR = add(R, polar(rR, r1));
    const out: Cmd[] = [['M', [c - 34, y]]];
    out.push(['C', [c - 44, y - 1], [startL[0] - 3, startL[1] + 8], startL]);
    out.push(...arc(L, rL, l0, l1));
    out.push(...arc(C, rC, c0, c1));
    out.push(...arc(R, rR, r0, r1));
    out.push(['C', [endR[0] + 3, endR[1] + 8], [c + 44, y - 1], [c + 34, y]]);
    out.push(['C', [c + 12, y + 2.5], [c - 12, y + 2.5], [c - 34, y]]);
    out.push(['Z']);
    return out;
  })(),
  hatM,
);
/** Pieghe dello sbuffo e ombra sotto lo sbuffo (linee azzurrine come nella reference). */
export const hatFolds: Cmd[][] = [
  transformCmds(
    smoothOpen([
      [HAT.cx - 17, HAT.bandTop - 1],
      [HAT.cx - 21, HAT.bandTop - 14],
    ]),
    hatM,
  ),
  transformCmds(
    smoothOpen([
      [HAT.cx + 16, HAT.bandTop - 1],
      [HAT.cx + 20, HAT.bandTop - 14],
    ]),
    hatM,
  ),
];
export const hatBandShade: Cmd[] = transformCmds(
  smoothOpen([
    [HAT.cx - HAT.bandHalf + 4, HAT.bandTop + 3.6],
    [HAT.cx, HAT.bandTop + 5],
    [HAT.cx + HAT.bandHalf - 4, HAT.bandTop + 3.6],
  ]),
  hatM,
);

/** Grembiule bianco con la foglia del marchio. */
export const apronCmds: Cmd[] = softPoly(
  [
    [66, 148],
    [134, 148],
    [138.5, 185],
    [61.5, 185],
  ],
  [4, 4, 7, 7],
  [0.8, 0.6, 1.6, 0.6],
);
export const APRON_TOP = 148;
export const apronStrings: Cmd[][] = [
  smoothOpen([
    [66.5, 149],
    [54, 146.5],
    [42.5, 142],
  ]),
  smoothOpen([
    [133.5, 149],
    [146, 146.5],
    [157.5, 142],
  ]),
];
/** Foglia (marchio): sul grembiule della Chef; disponibile anche sul corpo. */
export function leafCmds(c: Pt, size: number, deg: number): { leaf: Cmd[]; vein: Cmd[] } {
  const m = rotate(deg, c[0], c[1]);
  const s = size;
  const leaf: Cmd[] = [
    ['M', [c[0] - s, c[1]]],
    ['C', [c[0] - s * 0.45, c[1] - s * 0.62], [c[0] + s * 0.5, c[1] - s * 0.6], [c[0] + s, c[1]]],
    ['C', [c[0] + s * 0.5, c[1] + s * 0.6], [c[0] - s * 0.45, c[1] + s * 0.62], [c[0] - s, c[1]]],
    ['Z'],
  ];
  const vein: Cmd[] = [
    ['M', [c[0] - s * 0.75, c[1]]],
    ['C', [c[0] - s * 0.2, c[1] - s * 0.05], [c[0] + s * 0.3, c[1] - s * 0.05], [c[0] + s * 0.72, c[1]]],
  ];
  return { leaf: transformCmds(leaf, m), vein: transformCmds(vein, m) };
}

/** Cucchiaio di legno in coordinate locali della mano (polso in 0,0; asse x verso le dita): il pugno lo stringe. */
export const spoonLocal = {
  handle: [
    ['M', [-7, 0]],
    ['L', [27, 0]],
  ] as Cmd[],
  bowl: ellipse(36, 0, 10.5, 7.6),
  bowlIn: ellipse(36.6, 0.6, 7, 4.9),
  bowlHi: transformCmds(ellipse(33.5, -3.6, 2.8, 1.2), rotate(-8, 33.5, -3.6)),
};

// ─────────────────────────────── mani e piedi ───────────────────────────────

/**
 * Mano in coordinate locali: polso in (0,0), asse x lungo l'avambraccio (verso le dita). `side` (−1..1) dice da che
 * parte (y locale) stanno pollice e dita piegate: verso il corpo. Passando da un lato all'altro pollice e tagli delle
 * dita rientrano nel palmo e riescono dall'altra parte, come una mano che ruota (il palmo non si schiaccia mai).
 */
export interface HandParams {
  /** Nocche del pugno alzato, 0–1. */
  fist: number;
  /** Indice teso, 0–1. */
  point: number;
  /** Pollice visibile, 0–1. */
  thumb: number;
  /** Tagli delle dita della muffola a riposo, 0–1. */
  notch: number;
  /** Lato di pollice e dita (−1..1). */
  side: number;
}
export interface HandShape {
  /** Parti dietro il palmo (indice, nocche, dita piegate), il palmo, il pollice, i tagli, il riflesso. */
  back: Cmd[][];
  palm: Cmd[];
  thumb: Cmd[] | null;
  notches: Cmd[][];
  hi: Cmd[];
}
export const HAND_PALM = { cx: 7.6, rx: 8.6, ry: 8.1 } as const;
export function handShape(h: HandParams): HandShape {
  const s = Math.max(-1, Math.min(1, h.side));
  const k = Math.abs(s);
  const sg = s < 0 ? -1 : 1;
  const back: Cmd[][] = [];
  if (h.point > 0.02) {
    // Indice lungo l'asse, un poco lontano dal pollice; sotto, le dita piegate.
    const l = 3 + 10.5 * h.point;
    back.push(capsule([7.5, -0.8 * sg], [7.5 + l, -0.8 * sg + 1.2 * sg * h.point], 2.7));
    back.push(ellipse(11.5, -5 * s, 3.4 * h.point * k + 0.4, 3.1 * h.point * k + 0.4));
  }
  if (h.fist > 0.02) {
    const r = 2.8 * h.fist;
    back.push(ellipse(13.4, -4.4, r, r * 1.05), ellipse(14.3, 0, r, r * 1.05), ellipse(13.4, 4.4, r, r * 1.05));
  }
  const palm = ellipse(HAND_PALM.cx, 0, HAND_PALM.rx - 0.6 * h.point, HAND_PALM.ry);
  const tk = h.thumb * k;
  const thumb = tk > 0.04 ? transformCmds(ellipse(6, 6.9 * sg, 3.7 * tk, 2.9 * tk), rotate(36 * sg, 6, 6.9 * sg)) : null;
  const notches: Cmd[][] = [];
  const nk = h.notch * k;
  if (nk > 0.05) {
    for (const x of [9, 12]) {
      notches.push([
        ['M', [x, (HAND_PALM.ry - 0.2) * sg]],
        ['L', [x - 0.6, (HAND_PALM.ry - 0.2 - 3.4 * nk) * sg]],
      ]);
    }
  }
  const hi = transformCmds(ellipse(6.2, -2.4 * sg, 2.6, 1.6), rotate(-20 * sg, 6.2, -2.4 * sg));
  return { back, palm, thumb, notches, hi };
}

/** Capsula (dito) tra due punti con raggio r. */
export function capsule(a: Pt, b: Pt, r: number): Cmd[] {
  const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  const out: Cmd[] = [['M', add(a, polar(r, ang - 90))]];
  out.push(['L', add(b, polar(r, ang - 90))]);
  out.push(...arc(b, r, ang - 90, ang + 90));
  out.push(['L', add(a, polar(r, ang + 90))]);
  out.push(...arc(a, r, ang + 90, ang + 270));
  out.push(['Z']);
  return out;
}

/** Scarpa destra in coordinate locali (caviglia in 0,0; punta verso x positivo). La sinistra è specchiata. */
export const footCmds: Cmd[] = smoothClosed(
  [
    [-3.6, -2.5],
    [-6.6, 2.2],
    [-6.2, 8.4],
    [2, 10],
    [11, 10],
    [15.6, 7.4],
    [14.6, 2.6],
    [8.5, 0.2],
    [3.6, -2.4],
  ],
  0.9,
);
export const footHiCmds: Cmd[] = transformCmds(ellipse(6.5, 3.4, 4, 1.8), rotate(10, 6.5, 3.4));

// ─────────────────────────────── segni ───────────────────────────────

/** Tre trattini di gioia attorno a un punto, aperti verso `deg`. */
export function sparkCmds(c: Pt, deg: number, k: number, count: 2 | 3 = 3): Cmd[][] {
  return (count === 3 ? [-38, 0, 38] : [-24, 24]).map((d, i) => {
    const a = deg + d;
    const r0 = 6 + (count === 3 && i === 1 ? 1 : 0);
    const r1 = r0 + 7 * k;
    return [
      ['M', add(c, polar(r0, a))],
      ['L', add(c, polar(r1, a))],
    ] as Cmd[];
  });
}

/** Punto interrogativo (tratto) e puntino, centrati in c con scala k. */
export function questionCmds(c: Pt, k: number): { hook: Cmd[]; dot: Cmd[] } {
  const s = (p: Pt): Pt => [c[0] + p[0] * k, c[1] + p[1] * k];
  return {
    hook: [
      ['M', s([-5.5, -5])],
      ['C', s([-5.5, -11.5]), s([5.8, -12]), s([5.8, -5.5])],
      ['C', s([5.8, -1]), s([0.2, 0]), s([0.2, 5])],
    ],
    dot: ellipse(c[0] + 0.2 * k, c[1] + 11 * k, 2.4 * k, 2.4 * k),
  };
}

/** Goccia di sudore (preoccupata). */
export function dropCmds(c: Pt, k: number): { drop: Cmd[]; hi: Cmd[] } {
  const s = (p: Pt): Pt => [c[0] + p[0] * k, c[1] + p[1] * k];
  return {
    drop: [['M', s([0, -8])], ['C', s([2.5, -4]), s([5.5, 0]), s([5.5, 3])], ['C', s([5.5, 6.5]), s([2.7, 8.6]), s([0, 8.6])], ['C', s([-2.7, 8.6]), s([-5.5, 6.5]), s([-5.5, 3])], ['C', s([-5.5, 0]), s([-2.5, -4]), s([0, -8])], ['Z']],
    hi: smoothOpen([s([-2.4, 2]), s([-2.2, 5])]),
  };
}
