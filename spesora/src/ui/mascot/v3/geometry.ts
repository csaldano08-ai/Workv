/**
 * Geometria di base del rig di Mina V3: punti, matrici affini, curve di Bézier, percorsi SVG.
 * Modulo puro (nessun import di React Native): lo usano il componente, i test e gli script di esportazione.
 */

export type Pt = readonly [number, number];
/** Matrice affine SVG `matrix(a b c d e f)`: x' = a·x + c·y + e, y' = b·x + d·y + f. */
export type Mat = readonly [number, number, number, number, number, number];

export const ID: Mat = [1, 0, 0, 1, 0, 0];

export const rad = (deg: number) => (deg * Math.PI) / 180;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerpPt = (a: Pt, b: Pt, t: number): Pt => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
export const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
export const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
export const mulPt = (a: Pt, k: number): Pt => [a[0] * k, a[1] * k];
export const dot = (a: Pt, b: Pt) => a[0] * b[0] + a[1] * b[1];
export const len = (a: Pt) => Math.hypot(a[0], a[1]);
export const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const norm = (a: Pt): Pt => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l];
};
/** Perpendicolare (ruotata di +90° nel sistema SVG, y verso il basso). */
export const perp = (a: Pt): Pt => [-a[1], a[0]];
export const polar = (r: number, deg: number): Pt => [r * Math.cos(rad(deg)), r * Math.sin(rad(deg))];
export const angleOf = (a: Pt) => (Math.atan2(a[1], a[0]) * 180) / Math.PI;

/** m ∘ n: applica prima n, poi m. */
export function mul(m: Mat, n: Mat): Mat {
  const [a, b, c, d, e, f] = m;
  const [A, B, C, D, E, F] = n;
  return [a * A + c * B, b * A + d * B, a * C + c * D, b * C + d * D, a * E + c * F + e, b * E + d * F + f];
}
export const chain = (...ms: Mat[]): Mat => ms.reduce((acc, m) => mul(acc, m), ID);
export const translate = (x: number, y: number): Mat => [1, 0, 0, 1, x, y];
export function rotate(deg: number, cx = 0, cy = 0): Mat {
  const c = Math.cos(rad(deg));
  const s = Math.sin(rad(deg));
  return [c, s, -s, c, cx - c * cx + s * cy, cy - s * cx - c * cy];
}
export const scale = (sx: number, sy = sx, cx = 0, cy = 0): Mat => [sx, 0, 0, sy, cx - sx * cx, cy - sy * cy];
export const apply = (m: Mat, p: Pt): Pt => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];
export const isIdentity = (m: Mat) => m[0] === 1 && m[1] === 0 && m[2] === 0 && m[3] === 1 && m[4] === 0 && m[5] === 0;

// ──────────────────────────────── Bézier ────────────────────────────────

export type Cubic = readonly [Pt, Pt, Pt, Pt];

export function cubicAt(c: Cubic, t: number): Pt {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const d = 3 * u * t * t;
  const e = t * t * t;
  return [a * c[0][0] + b * c[1][0] + d * c[2][0] + e * c[3][0], a * c[0][1] + b * c[1][1] + d * c[2][1] + e * c[3][1]];
}

/** Tangente (non normalizzata) della cubica in t. */
export function cubicTangent(c: Cubic, t: number): Pt {
  const u = 1 - t;
  return [
    3 * u * u * (c[1][0] - c[0][0]) + 6 * u * t * (c[2][0] - c[1][0]) + 3 * t * t * (c[3][0] - c[2][0]),
    3 * u * u * (c[1][1] - c[0][1]) + 6 * u * t * (c[2][1] - c[1][1]) + 3 * t * t * (c[3][1] - c[2][1]),
  ];
}

export function cubicLength(c: Cubic, steps = 16): number {
  let l = 0;
  let prev = c[0];
  for (let i = 1; i <= steps; i++) {
    const p = cubicAt(c, i / steps);
    l += dist(prev, p);
    prev = p;
  }
  return l;
}

// ──────────────────────────────── Percorsi ────────────────────────────────

/** Comandi di percorso in coordinate assolute (solo M, L, C, Z: si trasformano esattamente con una matrice). */
export type Cmd = readonly ['M', Pt] | readonly ['L', Pt] | readonly ['C', Pt, Pt, Pt] | readonly ['Z'];

const num = (n: number) => {
  const r = Math.round(n * 100) / 100;
  return Object.is(r, -0) ? '0' : String(r);
};
const pt = (p: Pt) => `${num(p[0])} ${num(p[1])}`;

export function toD(cmds: readonly Cmd[], m: Mat = ID): string {
  const id = isIdentity(m);
  const T = (p: Pt) => (id ? p : apply(m, p));
  let out = '';
  for (const c of cmds) {
    switch (c[0]) {
      case 'M':
        out += `M${pt(T(c[1]))}`;
        break;
      case 'L':
        out += `L${pt(T(c[1]))}`;
        break;
      case 'C':
        out += `C${pt(T(c[1]))} ${pt(T(c[2]))} ${pt(T(c[3]))}`;
        break;
      case 'Z':
        out += 'Z';
        break;
    }
  }
  return out;
}

export const transformCmds = (cmds: readonly Cmd[], m: Mat): Cmd[] =>
  cmds.map((c): Cmd => {
    switch (c[0]) {
      case 'M':
        return ['M', apply(m, c[1])];
      case 'L':
        return ['L', apply(m, c[1])];
      case 'C':
        return ['C', apply(m, c[1]), apply(m, c[2]), apply(m, c[3])];
      default:
        return c;
    }
  });

const K = 0.5523;

/** Ellisse come quattro cubiche (si trasforma esattamente con rotazioni e scale). */
export function ellipse(cx: number, cy: number, rx: number, ry: number): Cmd[] {
  return [
    ['M', [cx + rx, cy]],
    ['C', [cx + rx, cy + ry * K], [cx + rx * K, cy + ry], [cx, cy + ry]],
    ['C', [cx - rx * K, cy + ry], [cx - rx, cy + ry * K], [cx - rx, cy]],
    ['C', [cx - rx, cy - ry * K], [cx - rx * K, cy - ry], [cx, cy - ry]],
    ['C', [cx + rx * K, cy - ry], [cx + rx, cy - ry * K], [cx + rx, cy]],
    ['Z'],
  ];
}

/** Arco di cerchio da a0 a a1 (gradi, verso orario sullo schermo se a1 > a0) in cubiche, senza il moveTo iniziale. */
export function arc(c: Pt, r: number, a0: number, a1: number): Cmd[] {
  const out: Cmd[] = [];
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / 90));
  const step = (a1 - a0) / n;
  const k = (4 / 3) * Math.tan(rad(step) / 4);
  for (let i = 0; i < n; i++) {
    const s = a0 + step * i;
    const e = s + step;
    const p0 = add(c, polar(r, s));
    const p3 = add(c, polar(r, e));
    const t0 = mulPt(perp(polar(1, s)), r * k);
    const t1 = mulPt(perp(polar(1, e)), r * k);
    out.push(['C', add(p0, t0), sub(p3, t1), p3]);
  }
  return out;
}

/**
 * Curva morbida chiusa (Catmull-Rom → cubiche) che passa per tutti i punti.
 * `tension` 0 = spigoli, 1 = curva piena.
 */
export function smoothClosed(points: readonly Pt[], tension = 1): Cmd[] {
  const n = points.length;
  const out: Cmd[] = [['M', points[0]]];
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    const k = tension / 6;
    out.push(['C', [p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k], [p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k], p2]);
  }
  out.push(['Z']);
  return out;
}

/** Curva morbida aperta per i punti dati. */
export function smoothOpen(points: readonly Pt[], tension = 1): Cmd[] {
  const n = points.length;
  const out: Cmd[] = [['M', points[0]]];
  for (let i = 0; i < n - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(n - 1, i + 2)];
    const k = tension / 6;
    out.push(['C', [p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k], [p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k], p2]);
  }
  return out;
}

/**
 * Poligono morbido: angoli arrotondati (raggio per angolo) e lati leggermente bombati (freccia per lato, positiva
 * verso l'esterno). I punti vanno in senso orario sullo schermo.
 */
export function softPoly(points: readonly Pt[], radii: readonly number[], bulges: readonly number[]): Cmd[] {
  const n = points.length;
  const corner = (i: number) => {
    const p = points[i];
    const a = norm(sub(p, points[(i - 1 + n) % n]));
    const b = norm(sub(points[(i + 1) % n], p));
    const r = radii[i];
    return { a, b, p, start: sub(p, mulPt(a, r)), end: add(p, mulPt(b, r)), r };
  };
  const cs = points.map((_, i) => corner(i));
  const out: Cmd[] = [['M', cs[0].end]];
  for (let i = 0; i < n; i++) {
    const from = cs[i];
    const to = cs[(i + 1) % n];
    const d = sub(to.start, from.end);
    const nrm = norm([d[1], -d[0]]);
    const h = (bulges[i] ?? 0) / 0.75;
    out.push(['C', add(add(from.end, mulPt(d, 1 / 3)), mulPt(nrm, h)), add(sub(to.start, mulPt(d, 1 / 3)), mulPt(nrm, h)), to.start]);
    out.push(['C', add(to.start, mulPt(to.a, to.r * K)), sub(to.end, mulPt(to.b, to.r * K)), to.end]);
  }
  out.push(['Z']);
  return out;
}
