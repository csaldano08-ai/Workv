/**
 * Mina C, la mascotte dell'app (concept C approvato, docs/proposte/concept/): borsetta della spesa a sacchetto, tonda
 * in basso, volumi morbidi senza contorno scuro, occhi grandi, gambe corte. Mina Chef è la stessa figura con il
 * cappello da chef grande al posto delle verdure.
 *
 * Disegno vettoriale generato in codice, in due livelli sovrapposti con le stesse coordinate:
 *  - `base`: ombra a terra, gambe, verdure (o cappello), manico e corpo;
 *  - `front`: viso, braccia, mani, oggetti in mano e segni (trattini, «?», «!», goccia).
 * Il livello `base` cambia solo tra Mina e Mina Chef; i gesti cambiano solo `front` (un fotogramma per posa).
 *
 * Scheletro 2D: spalla → gomito → polso, anca → ginocchio → caviglia. Una posa dice solo dove va la mano; il gomito lo
 * calcola la cinematica inversa a due segmenti, sempre verso l'esterno: il braccio non si piega mai al contrario.
 *
 * Nessun id SVG (gradienti, clipPath): sul web un id ripetuto in pagina rende la figura trasparente. Luci e ombre sono
 * copie rimpicciolite della stessa sagoma, quindi restano sempre dentro il contorno.
 */

export type Pt = readonly [number, number];
export type Side = 'L' | 'R';
export type Hand = 'mitten' | 'open' | 'point';
export type Eyes = 'open' | 'happy' | 'closed' | 'wink' | 'laugh' | 'star' | 'heart' | 'surprised' | 'up';
export type Mouth = 'smile' | 'grin' | 'small' | 'o' | 'hmm' | 'open' | 'wavy';
export type Brows = 'none' | 'soft' | 'worried' | 'raised' | 'focus';
export type Prop = 'none' | 'spoon' | 'list' | 'phone' | 'whisk' | 'cloche' | 'clipboard' | 'fist';
export type Mark = 'none' | 'question' | 'bang' | 'sweat' | 'zz' | 'hearts';
/** Dove va la mano: `'rest'` = braccio a riposo lungo il fianco. */
export type Target = 'rest' | Pt;

/** Aspetto di Mina in una posa (o in un fotogramma di un gesto). */
export interface Look {
  L: Target;
  R: Target;
  Lh?: Hand;
  Rh?: Hand;
  /** Rotazione della mano destra (gradi), per l'oscillazione del saluto. */
  tiltR?: number;
  tiltL?: number;
  eyes: Eyes;
  mouth: Mouth;
  brows?: Brows;
  /** Mina Chef: cappello da chef al posto delle verdure. */
  chef?: boolean;
  /** Oggetto nella mano destra. */
  prop?: Prop;
  /** Trattini di gioia accanto alle mani alzate. */
  spark?: '' | 'L' | 'R' | 'LR';
  mark?: Mark;
}

// ─────────────────────────────────────────── geometria ───────────────────────────────────────────

export const CX = 120;
/** Riquadro del disegno: più largo della borsa, così mani alzate, dito teso e trattini non vengono tagliati. */
export const VIEW = { x: -24, y: 0, w: 288, h: 285 } as const;
export const VIEWBOX = `${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`;
/**
 * Riquadro di impaginazione nelle schermate: la figura a riposo (borsa, braccia, verdure, piedi). La larghezza di Mina
 * nelle pagine (`size`) è la larghezza di questo riquadro; mani alzate, trattini e cappello possono uscirne (il disegno
 * completo è più largo e non viene ritagliato).
 */
export const LAYOUT = { x: 20, y: 6, w: 200, h: 256 } as const;
/** Altezza / larghezza del riquadro di impaginazione. */
export const RATIO = LAYOUT.h / LAYOUT.w;

export const BODY = { top: 104, bot: 226, w0: 58, w1: 77, r0: 22, r1: 36, bulge: 6 } as const;
export const EYE = { y: 155, dx: 23, rx: 9, ry: 13.5 } as const;
const LEG = 18;
const LIMB = 17;
const UPPER = 27;
const FORE = 25;

export const C = {
  green: '#2E8B47',
  greenDark: '#1F6B35',
  greenLight: '#5DB36A',
  creamHi: '#FFFBF1',
  cream: '#FBEBCB',
  creamLo: '#EFD5A3',
  rim: '#E6CB97',
  edge: '#E0C287',
  carrotHi: '#FFC36E',
  carrot: '#F59321',
  carrotLine: '#E07812',
  tomatoHi: '#FF8A6E',
  tomato: '#E2432A',
  tomatoLo: '#C7321D',
  lettuce: '#8DCB5C',
  lettuceLo: '#62AE43',
  vein: '#4D9638',
  eye: '#232A25',
  cheek: '#F4A096',
  mouth: '#8A2B1B',
  tongue: '#F06A5A',
  leaf: '#5DB548',
  leafVein: '#A6DB7E',
  spark: '#F59B0C',
  hat: '#FFFFFF',
  hatShade: '#EDE7DB',
  hatLine: '#DCD2C0',
  wood: '#B9783F',
  woodLight: '#D99A58',
} as const;

const f = (n: number) => Math.round(n * 10) / 10;
const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
const pol = (len: number, ang: number): Pt => [len * Math.cos(ang), len * Math.sin(ang)];
const rad = (d: number) => (d * Math.PI) / 180;
const H = BODY.bot - BODY.top;

/** Bordo esterno del fianco destro all'altezza y (con la bombatura). */
const sideX = (y: number) => CX + BODY.w0 + ((BODY.w1 - BODY.w0) * (y - BODY.top)) / H + BODY.bulge * 0.6;
const SHOULDER_Y = BODY.top + H * 0.42;
export const SHOULDER: Record<Side, Pt> = { L: [2 * CX - sideX(SHOULDER_Y) + 4, SHOULDER_Y], R: [sideX(SHOULDER_Y) - 4, SHOULDER_Y] };
const HIP: Record<Side, Pt> = { L: [CX - 21, BODY.bot - 4], R: [CX + 21, BODY.bot - 4] };
const ANKLE_Y = BODY.bot + LEG;
export const FEET_Y = ANKLE_Y + 4;

/** Mano a riposo: lungo il fianco, poco staccata dalla borsa (braccio quasi disteso). */
export const restOf = (side: Side): Pt => [SHOULDER[side][0] + (side === 'L' ? -17 : 17), SHOULDER[side][1] + 47];
export const targetOf = (t: Target, side: Side): Pt => (t === 'rest' ? restOf(side) : t);

export interface Limb {
  s: Pt;
  e: Pt;
  h: Pt;
}

/** Cinematica inversa a due segmenti: gomito (o ginocchio) verso l'esterno; la mano resta dove arriva il braccio. */
export function ik(s: Pt, target: Pt, l1: number, l2: number, side: 1 | -1): Limb {
  let t = target;
  let dx = t[0] - s[0];
  let dy = t[1] - s[1];
  let d = Math.hypot(dx, dy);
  const max = l1 + l2 - 0.6;
  const min = Math.abs(l1 - l2) + 2;
  if (d > max || d < min) {
    const k = (d > max ? max : min) / (d || 1);
    t = [s[0] + dx * k, s[1] + dy * k];
    dx = t[0] - s[0];
    dy = t[1] - s[1];
    d = Math.hypot(dx, dy);
  }
  const a = Math.atan2(dy, dx);
  const b = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const e1 = add(s, pol(l1, a + b));
  const e2 = add(s, pol(l1, a - b));
  // esterno = lontano dal centro della borsa e, a parità, verso il basso
  const score = (e: Pt) => (e[0] - CX) * side + 0.25 * e[1];
  return { s, e: score(e1) >= score(e2) ? e1 : e2, h: t };
}

/** Braccia della posa (spalla, gomito, mano). */
export function armsOf(look: Look): Record<Side, Limb> {
  return {
    L: ik(SHOULDER.L, targetOf(look.L, 'L'), UPPER, FORE, -1),
    R: ik(SHOULDER.R, targetOf(look.R, 'R'), UPPER, FORE, 1),
  };
}

function legsOf(): Record<Side, Limb> {
  return {
    L: ik(HIP.L, [CX - 23, ANKLE_Y], LEG * 0.56, LEG * 0.56, -1),
    R: ik(HIP.R, [CX + 23, ANKLE_Y], LEG * 0.56, LEG * 0.56, 1),
  };
}

/** Tubo morbido che passa esattamente per l'articolazione centrale. */
const limbPath = ({ s, e, h }: Limb) => {
  const c: Pt = [2 * e[0] - (s[0] + h[0]) / 2, 2 * e[1] - (s[1] + h[1]) / 2];
  return `M${f(s[0])},${f(s[1])} Q${f(c[0])},${f(c[1])} ${f(h[0])},${f(h[1])}`;
};

/** Profilo della borsa: angoli arrotondati, fianchi appena bombati, svasata verso il basso. */
export function bodyPath() {
  const { top: y0, bot: y1, w0, w1, r0, r1, bulge } = BODY;
  const xr = (y: number) => CX + w0 + ((w1 - w0) * (y - y0)) / H;
  const xl = (y: number) => 2 * CX - xr(y);
  return [
    `M${CX - w0 + r0},${y0}`,
    `C${f(CX - w0 / 3)},${y0 - 3} ${f(CX + w0 / 3)},${y0 - 3} ${CX + w0 - r0},${y0}`,
    `Q${CX + w0},${y0} ${f(xr(y0 + r0))},${y0 + r0}`,
    `C${f(xr(y0 + r0) + bulge)},${f(y0 + r0 + H / 3)} ${f(xr(y1 - r1) + bulge)},${f(y1 - r1 - H / 4)} ${f(xr(y1 - r1))},${y1 - r1}`,
    `Q${CX + w1},${y1} ${CX + w1 - r1},${y1}`,
    `C${f(CX + w1 / 3)},${y1 + 4} ${f(CX - w1 / 3)},${y1 + 4} ${CX - w1 + r1},${y1}`,
    `Q${CX - w1},${y1} ${f(xl(y1 - r1))},${y1 - r1}`,
    `C${f(xl(y1 - r1) - bulge)},${f(y1 - r1 - H / 4)} ${f(xl(y0 + r0) - bulge)},${f(y0 + r0 + H / 3)} ${f(xl(y0 + r0))},${y0 + r0}`,
    `Q${CX - w0},${y0} ${CX - w0 + r0},${y0} Z`,
  ].join(' ');
}

/** Foglia d'insalata con il bordo arricciato (contorno modulato, chiuso e liscio). */
function ruffle(cx: number, cy: number, rx: number, ry: number, rot: number, n = 9, amp = 0.09) {
  const pts: string[] = [];
  const r = rad(rot);
  for (let i = 0; i < 72; i++) {
    const th = (i / 72) * Math.PI * 2;
    const k = 1 + amp * Math.sin(n * th) * (th > Math.PI ? 1 : 0.55);
    const x = Math.cos(th) * rx * k;
    const y = Math.sin(th) * ry * k;
    pts.push(`${f(cx + x * Math.cos(r) - y * Math.sin(r))},${f(cy + x * Math.sin(r) + y * Math.cos(r))}`);
  }
  return `M${pts.join(' L')} Z`;
}

/** Copia della sagoma rimpicciolita attorno a un punto interno: resta dentro il contorno (luci e ombre senza id). */
const shrink = (px: number, py: number, k: number) => `translate(${f(px)},${f(py)}) scale(${k}) translate(${f(-px)},${f(-py)})`;

// ─────────────────────────────────────────── livello base ───────────────────────────────────────────

const tube = (d: string, w: number, hi = true) =>
  `<path d="${d}" stroke="${C.green}" stroke-width="${w}" stroke-linecap="round" fill="none"/>` +
  (hi ? `<path d="${d}" stroke="${C.greenLight}" stroke-width="${f(w * 0.28)}" stroke-linecap="round" fill="none" opacity=".65" transform="translate(-1.6,-1.8)"/>` : '');

function foot(lg: Limb, side: 1 | -1) {
  const cx = lg.h[0] + side * 4;
  const cy = lg.h[1] + 4;
  return (
    `<path d="M${f(cx - 15)},${f(cy + 5)} Q${f(cx - 16)},${f(cy - 9)} ${f(cx)},${f(cy - 9)} Q${f(cx + 16)},${f(cy - 9)} ${f(cx + 15)},${f(cy + 5)} Q${f(cx)},${f(cy + 9)} ${f(cx - 15)},${f(cy + 5)} Z" fill="${C.greenDark}"/>` +
    `<ellipse cx="${f(cx - 4)}" cy="${f(cy - 4)}" rx="5" ry="2.4" fill="${C.greenLight}" opacity=".5"/>`
  );
}

function vegetables() {
  const lettuce =
    [ruffle(163, 74, 13, 24, 22), ruffle(178, 88, 12, 21, 48), ruffle(150, 68, 11, 20, 4)].map((d, i) => `<path d="${d}" fill="${i === 1 ? C.lettuceLo : C.lettuce}"/>`).join('') +
    `<path d="M156,100 Q160,78 163,56 M166,102 Q174,90 186,74 M150,98 Q150,82 150,52" stroke="${C.vein}" stroke-width="2" stroke-linecap="round" fill="none" opacity=".75"/>`;
  const tuft = `<path d="${ruffle(66, 98, 9, 16, -48, 7)}" fill="${C.lettuceLo}"/><path d="${ruffle(58, 104, 8, 13, -70, 7)}" fill="${C.lettuce}"/>`;
  const ridge = (y: number, w: number) => `<path d="M${-w},${y} Q0,${y + 3} ${w},${y - 1}" stroke="${C.carrotLine}" stroke-width="2.2" stroke-linecap="round" fill="none"/>`;
  const carrot =
    `<g transform="translate(84,110) rotate(-25) scale(1.06)">` +
    `<path d="M-5,-74 Q-12,-90 -4,-96 Q0,-86 0,-76 Q2,-92 12,-94 Q10,-82 4,-74 Z" fill="${C.leaf}"/>` +
    `<path d="M-9,0 C-12,-24 -17,-46 -16,-60 C-15,-78 15,-78 16,-60 C17,-46 12,-24 9,0 Z" fill="${C.carrot}"/>` +
    `<path d="M-10,-62 C-11,-46 -10,-32 -7,-18" stroke="${C.carrotHi}" stroke-width="6" stroke-linecap="round" fill="none" opacity=".55"/>` +
    `${ridge(-58, 7)}${ridge(-44, 8)}${ridge(-30, 6)}</g>`;
  const tomato =
    `<g transform="translate(120,82) scale(1.06) translate(-120,-82)">` +
    `<circle cx="120" cy="84" r="24" fill="${C.tomatoLo}"/>` +
    `<circle cx="118.5" cy="82.5" r="22" fill="${C.tomato}"/>` +
    `<circle cx="113" cy="77" r="12" fill="${C.tomatoHi}" opacity=".5"/>` +
    `<ellipse cx="110" cy="74" rx="7.5" ry="4.6" fill="#FFB09C" opacity=".8" transform="rotate(-28 110 74)"/>` +
    `<path d="M120,63 l5,-7 l2.6,7.6 l8.6,-1.6 l-6,6.4 l-10.2,2.4 l-10.2,-2.4 l-6,-6.4 l8.6,1.6 l2.6,-7.6 z" fill="${C.green}"/>` +
    `<path d="M120,62 Q121,56 124,53" stroke="${C.greenDark}" stroke-width="3" stroke-linecap="round" fill="none"/></g>`;
  const handle = tube(`M${CX - 37},${BODY.top + 12} C${CX - 44},20 ${CX + 44},20 ${CX + 37},${BODY.top + 12}`, 15);
  return lettuce + handle + tuft + carrot + tomato;
}

/** Cappello da chef grande, a toque: fascia svasata e sbuffo largo; un solo contorno esterno, ombra in basso a destra. */
function chefHat() {
  const t0 = BODY.top;
  const puffs: [number, number, number][] = [
    [CX - 44, t0 - 44, 22],
    [CX - 19, t0 - 62, 27],
    [CX + 12, t0 - 67, 28],
    [CX + 42, t0 - 50, 24],
    [CX + 1, t0 - 44, 28],
  ];
  const band = `M${CX - 37},${t0 + 4} L${CX - 42},${t0 - 30} Q${CX},${t0 - 37} ${CX + 42},${t0 - 30} L${CX + 37},${t0 + 4} Q${CX},${t0 + 9} ${CX - 37},${t0 + 4} Z`;
  return (
    `<path d="${band}" fill="${C.hat}" stroke="${C.hatLine}" stroke-width="4.4" stroke-linejoin="round"/>` +
    `<path d="M${CX - 20},${t0 - 26} L${CX - 18},${t0 + 4} M${CX},${t0 - 28} L${CX},${t0 + 6} M${CX + 20},${t0 - 26} L${CX + 18},${t0 + 4}" stroke="#EFE9DE" stroke-width="3" stroke-linecap="round"/>` +
    `<path d="M${CX - 33},${t0 - 1} Q${CX},${t0 + 4} ${CX + 33},${t0 - 1}" stroke="#ECE5D8" stroke-width="5" stroke-linecap="round" fill="none"/>` +
    puffs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${f(r + 2.2)}" fill="${C.hatLine}"/>`).join('') +
    puffs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.hatShade}"/>`).join('') +
    puffs.map(([x, y, r]) => `<circle cx="${f(x - 2.4)}" cy="${y - 3}" r="${r - 3}" fill="${C.hat}"/>`).join('') +
    `<ellipse cx="${CX - 22}" cy="${t0 - 70}" rx="9" ry="5.5" fill="${C.hat}" opacity=".95"/>` +
    `<path d="M${CX - 52},${t0 - 30} Q${CX},${t0 - 18} ${CX + 52},${t0 - 33}" stroke="#E6DFD1" stroke-width="3" stroke-linecap="round" fill="none" opacity=".9"/>`
  );
}

function body() {
  const d = bodyPath();
  const t = BODY.top;
  return (
    `<path d="${d}" fill="${C.creamLo}"/>` +
    `<path d="${d}" fill="${C.cream}" transform="${shrink(CX - 22, t + 30, 0.955)}"/>` +
    `<path d="${d}" fill="${C.creamHi}" opacity=".7" transform="${shrink(CX - 34, t + 24, 0.74)}"/>` +
    `<path d="M${CX - BODY.w0 + 12},${t + 9} C${CX - 20},${t + 4} ${CX + 20},${t + 4} ${CX + BODY.w0 - 12},${t + 9}" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" fill="none" opacity=".55"/>` +
    `<path d="M${CX - BODY.w0 + 4},${t + 7} C${CX - 30},${t + 2} ${CX + 30},${t + 2} ${CX + BODY.w0 - 4},${t + 7}" stroke="${C.rim}" stroke-width="2.4" stroke-linecap="round" fill="none" opacity=".8"/>` +
    `<path d="${d}" fill="none" stroke="${C.edge}" stroke-width="1.6" stroke-linejoin="round" opacity=".7"/>` +
    // foglia del marchio, in basso a destra
    `<g transform="translate(${f(CX + BODY.w1 * 0.42)},${BODY.bot - 25}) rotate(38)"><path d="M0,-16 Q13,0 0,16 Q-13,0 0,-16 Z" fill="${C.leaf}"/><path d="M0,-11 L0,12" stroke="${C.leafVein}" stroke-width="2.2" stroke-linecap="round"/></g>`
  );
}

/** Solo le verdure con il manico (Mina) o solo il cappello (Mina Chef): per la trasformazione in Mina Chef. */
export const crownPart = (chef: boolean) => (chef ? chefHat() : vegetables());

/**
 * Ombra a terra, gambe, verdure (o cappello), manico e corpo. Cambia solo tra Mina e Mina Chef.
 * `crown: false` lascia fuori verdure e cappello (la trasformazione li anima a parte).
 */
export function basePart(chef = false, { shadow = true, crown = true } = {}) {
  const legs = legsOf();
  const backRim = `<path d="M${CX - BODY.w0 + 7},${BODY.top + 6} C${CX - BODY.w0 + 9},${BODY.top - 9} ${CX + BODY.w0 - 9},${BODY.top - 9} ${CX + BODY.w0 - 7},${BODY.top + 6} Z" fill="${C.rim}"/>`;
  return [
    shadow ? `<ellipse cx="${CX}" cy="${ANKLE_Y + 12}" rx="${BODY.w1 - 4}" ry="7" fill="#3B2A10" opacity=".1"/>` : '',
    tube(limbPath(legs.R), LIMB + 1, false),
    foot(legs.R, 1),
    tube(limbPath(legs.L), LIMB + 1, false),
    foot(legs.L, -1),
    backRim,
    crown ? crownPart(chef) : '',
    body(),
  ].join('');
}

// ─────────────────────────────────────────── livello davanti ───────────────────────────────────────────

function eyesPart(kind: Eyes) {
  const ex = [CX - EYE.dx, CX + EYE.dx];
  const open = (x: number, dy = 0, lx = 0, ry: number = EYE.ry) =>
    `<ellipse cx="${x}" cy="${EYE.y + dy}" rx="${EYE.rx}" ry="${ry}" fill="${C.eye}"/>` +
    `<circle cx="${f(x + EYE.rx * 0.32 + lx)}" cy="${f(EYE.y + dy - ry * 0.38)}" r="${f(EYE.rx * 0.4)}" fill="#fff"/>` +
    `<circle cx="${f(x - EYE.rx * 0.3 + lx)}" cy="${f(EYE.y + dy + ry * 0.36)}" r="${f(EYE.rx * 0.17)}" fill="#fff" opacity=".85"/>`;
  const arc = (x: number) => `<path d="M${x - EYE.rx - 1},${EYE.y + 2} Q${x},${EYE.y - EYE.ry} ${x + EYE.rx + 1},${EYE.y + 2}" stroke="${C.eye}" stroke-width="4.2" stroke-linecap="round" fill="none"/>`;
  const shut = (x: number) => `<path d="M${x - EYE.rx},${EYE.y + 1} Q${x},${EYE.y + 7} ${x + EYE.rx},${EYE.y + 1}" stroke="${C.eye}" stroke-width="4" stroke-linecap="round" fill="none"/>`;
  const heart = (x: number) =>
    `<path d="M${x},${EYE.y + 10} C${x - 14},${EYE.y} ${x - 10},${EYE.y - 12} ${x},${EYE.y - 5} C${x + 10},${EYE.y - 12} ${x + 14},${EYE.y} ${x},${EYE.y + 10} Z" fill="#E2432A"/><circle cx="${x - 4}" cy="${EYE.y - 4}" r="2.2" fill="#fff" opacity=".85"/>`;
  const star = (x: number) => {
    const pts: string[] = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 4.6 : 11;
      const a = rad(-90 + i * 36);
      pts.push(`${f(x + r * Math.cos(a))},${f(EYE.y + r * Math.sin(a))}`);
    }
    return `<path d="M${pts.join(' L')} Z" fill="${C.eye}" stroke="${C.eye}" stroke-width="2" stroke-linejoin="round"/><circle cx="${x + 2.5}" cy="${EYE.y - 3}" r="2" fill="#fff"/>`;
  };
  switch (kind) {
    case 'happy':
    case 'laugh':
      return arc(ex[0]) + arc(ex[1]);
    case 'closed':
      return shut(ex[0]) + shut(ex[1]);
    case 'wink':
      return open(ex[0]) + arc(ex[1]);
    case 'heart':
      return heart(ex[0]) + heart(ex[1]);
    case 'star':
      return star(ex[0]) + star(ex[1]);
    case 'surprised':
      return open(ex[0], -1, 0, EYE.ry + 1.5) + open(ex[1], -1, 0, EYE.ry + 1.5);
    case 'up':
      return open(ex[0], -1.5, 1.5) + open(ex[1], -1.5, 1.5);
    default:
      return open(ex[0]) + open(ex[1]);
  }
}

function browsPart(kind: Brows | undefined, eyes: Eyes) {
  const b = kind ?? (eyes === 'surprised' ? 'raised' : 'none');
  if (b === 'none') return '';
  const by = EYE.y - EYE.ry - 7;
  return ([-1, 1] as const)
    .map((sd) => {
      const x = CX + sd * EYE.dx;
      // sd = -1 occhio sinistro: l'estremo interno (verso il centro) è a x + 9
      if (b === 'worried') return `<path d="M${x - sd * 9},${by - 6} Q${x},${by - 2} ${x + sd * 8},${by + 1}" stroke="${C.eye}" stroke-width="3.4" stroke-linecap="round" fill="none"/>`;
      if (b === 'focus') return `<path d="M${x - sd * 8},${by + 1} L${x + sd * 8},${by - 2}" stroke="${C.eye}" stroke-width="3.4" stroke-linecap="round" fill="none"/>`;
      if (b === 'soft') return `<path d="M${x - 7},${by} Q${x},${by - 4} ${x + 7},${by}" stroke="${C.eye}" stroke-width="3" stroke-linecap="round" fill="none" opacity=".8"/>`;
      return `<path d="M${x - 8},${by - 2} Q${x},${by - 8} ${x + 8},${by - 2}" stroke="${C.eye}" stroke-width="3.4" stroke-linecap="round" fill="none"/>`;
    })
    .join('');
}

function mouthPart(kind: Mouth) {
  const my = EYE.y + EYE.ry + 6;
  const open = (w: number, h: number) =>
    `<path d="M${CX - w},${my - 1} Q${CX},${my + 3} ${CX + w},${my - 1} Q${CX + w - 1},${my + h} ${CX},${my + h} Q${CX - w + 1},${my + h} ${CX - w},${my - 1} Z" fill="${C.mouth}"/>` +
    `<path d="M${f(CX - w * 0.55)},${f(my + h - 4)} Q${CX},${f(my + h - 10.5)} ${f(CX + w * 0.55)},${f(my + h - 4)} Q${CX},${f(my + h + 0.5)} ${f(CX - w * 0.55)},${f(my + h - 4)} Z" fill="${C.tongue}"/>`;
  switch (kind) {
    case 'open':
    case 'grin':
      return open(12, 17);
    case 'small':
      return `<path d="M${CX - 6},${my + 1} Q${CX},${my + 6} ${CX + 6},${my + 1}" stroke="${C.mouth}" stroke-width="3.4" stroke-linecap="round" fill="none"/>`;
    case 'o':
      return `<ellipse cx="${CX}" cy="${my + 6}" rx="6" ry="7.5" fill="${C.mouth}"/><ellipse cx="${CX}" cy="${my + 9.5}" rx="3.6" ry="2.6" fill="${C.tongue}"/>`;
    // «hmm» resta gentile: una linea appena sorridente, mai una smorfia triste
    case 'hmm':
      return `<path d="M${CX - 7},${my + 3} Q${CX},${my + 6.5} ${CX + 7},${my + 2}" stroke="${C.mouth}" stroke-width="3.4" stroke-linecap="round" fill="none"/>`;
    case 'wavy':
      return `<path d="M${CX - 10},${my + 5} q2.5,-3.5 5,0 t5,0 t5,0 t5,0" stroke="${C.mouth}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
    default:
      return `<path d="M${CX - 10},${my} Q${CX},${my + 9} ${CX + 10},${my}" stroke="${C.mouth}" stroke-width="3.6" stroke-linecap="round" fill="none"/>`;
  }
}

const cheeks = () =>
  `<ellipse cx="${CX - EYE.dx - 16}" cy="${EYE.y + EYE.ry + 5}" rx="10.5" ry="6.6" fill="${C.cheek}" opacity=".72"/>` +
  `<ellipse cx="${CX + EYE.dx + 16}" cy="${EYE.y + EYE.ry + 5}" rx="10.5" ry="6.6" fill="${C.cheek}" opacity=".72"/>`;

/** Oggetto nella mano destra, disegnato dietro il pugno. `h` = polso, `up` = direzione verso l'alto. */
function propPart(prop: Prop, h: Pt) {
  const up = rad(-96);
  const at = (d: number, a = up) => add(h, pol(d, a));
  switch (prop) {
    case 'spoon': {
      const a0 = at(-6);
      const a1 = at(28);
      const bowl = at(36);
      return (
        `<path d="M${f(a0[0])},${f(a0[1])} L${f(a1[0])},${f(a1[1])}" stroke="${C.wood}" stroke-width="5.4" stroke-linecap="round"/>` +
        `<ellipse cx="${f(bowl[0])}" cy="${f(bowl[1])}" rx="7" ry="10" transform="rotate(-6 ${f(bowl[0])} ${f(bowl[1])})" fill="${C.woodLight}"/><ellipse cx="${f(bowl[0] - 1.5)}" cy="${f(bowl[1] - 2)}" rx="3.6" ry="5.4" fill="#E9B97F"/>`
      );
    }
    case 'whisk': {
      const a0 = at(-4);
      const a1 = at(14);
      const c = at(30);
      return (
        `<path d="M${f(a0[0])},${f(a0[1])} L${f(a1[0])},${f(a1[1])}" stroke="${C.wood}" stroke-width="6" stroke-linecap="round"/>` +
        [9, 4.5].map((rx) => `<ellipse cx="${f(c[0])}" cy="${f(c[1] + 3)}" rx="${rx}" ry="20" fill="none" stroke="#8E9C95" stroke-width="2.6" transform="rotate(-6 ${f(c[0])} ${f(c[1])})"/>`).join('')
      );
    }
    case 'list':
    case 'clipboard': {
      // foglio della lista (o cartellina) tenuto in verticale sopra la mano, accanto alla borsa
      const x = h[0] - 13;
      const y = h[1] - 42;
      const board = prop === 'clipboard' ? `<rect x="${f(x - 3)}" y="${f(y - 3)}" width="34" height="44" rx="5" fill="${C.wood}"/><rect x="${f(x + 9)}" y="${f(y - 6)}" width="10" height="7" rx="2" fill="#9AA7A0"/>` : '';
      return (
        board +
        `<rect x="${f(x)}" y="${f(y)}" width="28" height="38" rx="4" fill="#FFFFFF" stroke="#E4DCCB" stroke-width="1.6" transform="rotate(8 ${f(x + 14)} ${f(y + 19)})"/>` +
        [8, 15, 22, 29]
          .map((dy, i) => `<path d="M${f(x + 6)},${f(y + dy)} l3,3 l5,-6" stroke="${C.green}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" transform="rotate(8 ${f(x + 14)} ${f(y + 19)})" opacity="${i < 2 ? 1 : 0}"/><path d="M${f(x + 16)},${f(y + dy - 1)} L${f(x + 24)},${f(y + dy - 1)}" stroke="#C9BFA9" stroke-width="2" stroke-linecap="round" transform="rotate(8 ${f(x + 14)} ${f(y + 19)})"/>`)
          .join('')
      );
    }
    case 'phone': {
      const x = h[0] - 10;
      const y = h[1] - 36;
      return `<rect x="${f(x)}" y="${f(y)}" width="22" height="36" rx="5" fill="${C.greenDark}" transform="rotate(8 ${f(x + 11)} ${f(y + 18)})"/><rect x="${f(x + 3)}" y="${f(y + 4)}" width="16" height="25" rx="2.5" fill="#E9F3E5" transform="rotate(8 ${f(x + 11)} ${f(y + 18)})"/><rect x="${f(x + 6)}" y="${f(y + 8)}" width="10" height="3" rx="1.5" fill="${C.green}" transform="rotate(8 ${f(x + 11)} ${f(y + 18)})"/>`;
    }
    case 'cloche': {
      const c = at(26);
      return (
        `<g transform="${shrink(c[0], c[1] + 9, 1.3)}">` +
        `<ellipse cx="${f(c[0])}" cy="${f(c[1] + 9)}" rx="24" ry="4.5" fill="#E9E4DA"/>` +
        `<path d="M${f(c[0] - 20)},${f(c[1] + 8)} Q${f(c[0] - 20)},${f(c[1] - 16)} ${f(c[0])},${f(c[1] - 17)} Q${f(c[0] + 20)},${f(c[1] - 16)} ${f(c[0] + 20)},${f(c[1] + 8)} Z" fill="#D9DEDB"/>` +
        `<path d="M${f(c[0] - 12)},${f(c[1] - 6)} Q${f(c[0] - 8)},${f(c[1] - 13)} ${f(c[0] - 1)},${f(c[1] - 14)}" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" fill="none" opacity=".8"/>` +
        `<circle cx="${f(c[0])}" cy="${f(c[1] - 19)}" r="3.6" fill="#C5CBC7"/></g>`
      );
    }
    default:
      return '';
  }
}

/** Mano: muffola con pollice, aperta (saluto) o con l'indice teso. */
function handPart(limb: Limb, kind: Hand, tilt: number) {
  const { e, h } = limb;
  const th = Math.atan2(h[1] - e[1], h[0] - e[0]) + rad(tilt);
  const perpA = th + Math.PI / 2;
  const perpB = th - Math.PI / 2;
  const toward = (a: number) => Math.cos(a) * (CX - h[0]) + Math.sin(a) * (130 - h[1]);
  const inner = toward(perpA) > toward(perpB) ? perpA : perpB;
  const finger = (ang: number, from: number, to: number, w: number, c: Pt = h) => {
    const a = add(c, pol(from, ang));
    const z = add(c, pol(to, ang));
    return `<path d="M${f(a[0])},${f(a[1])} L${f(z[0])},${f(z[1])}" stroke="${C.green}" stroke-width="${w}" stroke-linecap="round"/>`;
  };
  const degOf = (a: number) => f((a * 180) / Math.PI);
  if (kind === 'open') {
    const angs = [-38, -12, 14, 40].map((x) => th + rad(x));
    const thumb = inner + (inner > th ? -rad(18) : rad(18));
    return `<circle cx="${f(h[0])}" cy="${f(h[1])}" r="10" fill="${C.green}"/>` + angs.map((a) => finger(a, 6, 15, 6.4)).join('') + finger(thumb, 5, 13, 6.4);
  }
  if (kind === 'point') {
    const c = add(h, pol(6, th));
    const upA = Math.sin(perpA) < Math.sin(perpB) ? perpA : perpB;
    const t = add(c, pol(8.5, upA));
    return (
      `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="11" ry="10" transform="rotate(${degOf(th)} ${f(c[0])} ${f(c[1])})" fill="${C.green}"/>` +
      finger(th, 4, 22, 6.4, c) +
      `<circle cx="${f(t[0])}" cy="${f(t[1])}" r="4.6" fill="${C.green}"/>`
    );
  }
  const c = add(h, pol(2.5, th));
  const t = add(h, pol(8, inner + (inner > th ? -rad(25) : rad(25))));
  return (
    `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="11.5" ry="9.6" transform="rotate(${degOf(th)} ${f(c[0])} ${f(c[1])})" fill="${C.green}"/>` +
    `<circle cx="${f(t[0])}" cy="${f(t[1])}" r="4.8" fill="${C.green}"/>` +
    `<ellipse cx="${f(c[0] - 2)}" cy="${f(c[1] - 3)}" rx="4" ry="2.6" fill="${C.greenLight}" opacity=".55"/>`
  );
}

const spark = (x: number, y: number, flip = false) =>
  `<g transform="translate(${f(x)},${f(y)}) scale(${flip ? -1 : 1},1)"><path d="M0,-6 L-3,-20 M9,-2 L21,-12 M11,9 L26,9" stroke="${C.spark}" stroke-width="4.2" stroke-linecap="round"/></g>`;

function markPart(mark: Mark | undefined) {
  switch (mark) {
    case 'question':
      return `<path d="M201,46 Q201,34 211,34 Q221,34 221,44 Q221,51 213,55 Q210,57 210,63" stroke="#8CC63F" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="210" cy="74" r="4" fill="#8CC63F"/>`;
    case 'bang':
      return `<path d="M210,32 L208,60" stroke="${C.spark}" stroke-width="7" stroke-linecap="round"/><circle cx="207.5" cy="72" r="4.4" fill="${C.spark}"/>`;
    case 'sweat':
      return `<path d="M${CX + BODY.w0 + 4},${BODY.top + 14} q-7,11 0,15 q7,-4 0,-15 Z" fill="#8FD0F2"/><ellipse cx="${CX + BODY.w0 + 2}" cy="${BODY.top + 24}" rx="1.6" ry="2.6" fill="#fff" opacity=".8"/>`;
    case 'zz':
      return `<path d="M196,56 h12 l-12,13 h12 M214,34 h9 l-9,10 h9" stroke="#8CA6B8" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
    case 'hearts':
      return [
        [206, 50, 1],
        [222, 30, 0.7],
      ]
        .map(([x, y, s]) => `<path transform="translate(${x},${y}) scale(${s})" d="M0,9 C-12,0 -9,-11 0,-4 C9,-11 12,0 0,9 Z" fill="#F06A5A"/>`)
        .join('');
    default:
      return '';
  }
}

/** Viso, braccia, mani, oggetto in mano e segni. È il livello che cambia nei gesti. */
export function frontPart(look: Look) {
  const arms = armsOf(look);
  const parts = [cheeks(), eyesPart(look.eyes), browsPart(look.brows, look.eyes), mouthPart(look.mouth)];
  for (const k of ['L', 'R'] as const) {
    const limb = arms[k];
    const d = limbPath(limb);
    if (k === 'R' && look.prop && look.prop !== 'none' && look.prop !== 'fist') parts.push(propPart(look.prop, limb.h));
    parts.push(handPart(limb, (k === 'L' ? look.Lh : look.Rh) ?? 'mitten', (k === 'L' ? look.tiltL : look.tiltR) ?? 0));
    parts.push(tube(d, LIMB));
  }
  if (look.spark?.includes('R')) parts.push(spark(arms.R.h[0] + 10, arms.R.h[1] - 14));
  if (look.spark?.includes('L')) parts.push(spark(arms.L.h[0] - 10, arms.L.h[1] - 14, true));
  parts.push(markPart(look.mark));
  return parts.join('');
}

export const svg = (inner: string, viewBox = VIEWBOX) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${inner}</svg>`;

/** Riquadro del badge: solo il viso (con verdure o cappello), per righe e icone piccole. */
export const BADGE_VIEWBOX = { classic: '28 44 184 184', chef: '22 8 196 196' } as const;

/** Mina intera e ferma (una sola immagine): pose statiche, badge, icone e schede. */
export function minaSvg(look: Look, opts: { shadow?: boolean; badge?: boolean; viewBox?: string } = {}) {
  const viewBox = opts.viewBox ?? (opts.badge ? BADGE_VIEWBOX[look.chef ? 'chef' : 'classic'] : VIEWBOX);
  return svg(basePart(!!look.chef, { shadow: opts.shadow ?? !opts.badge }) + frontPart(look), viewBox);
}
