import { targetOf, type Look, type Pt, type Side, type Target } from './art';

/** Pose pubbliche della mascotte: gli stessi nomi di prima (le schermate non cambiano), con il disegno di Mina C. */
export const MINA_POSES = [
  'neutral',
  'welcome',
  'wave',
  'explaining',
  'thinking',
  'calendar',
  'shopping',
  'cooking',
  'recipe',
  'mixing',
  'serving',
  'checklist',
  'pantry',
  'missing',
  'savings',
  'happy',
  'success',
  'sleepy',
  'empty',
  'reminder',
  'concerned',
  'pointing',
  'goodbye',
  'waveLeft',
  'lifting',
  'jumping',
  'satisfied',
] as const;
export type MinaPose = (typeof MINA_POSES)[number];

/** Vecchi nomi italiani, per compatibilità con i dati già salvati (es. pose nei festeggiamenti). */
const LEGACY: Record<string, MinaPose> = {
  saluto: 'welcome',
  felice: 'happy',
  pensierosa: 'thinking',
  calendario: 'calendar',
  spesa: 'shopping',
  cucina: 'cooking',
  ricetta: 'recipe',
  dispensa: 'pantry',
  manca: 'missing',
  risparmio: 'savings',
  successo: 'success',
  assonnata: 'sleepy',
  vuoto: 'empty',
  promemoria: 'reminder',
};

export function resolvePose(pose: string): MinaPose {
  return (MINA_POSES as readonly string[]).includes(pose) ? (pose as MinaPose) : (LEGACY[pose] ?? 'neutral');
}

/** Gesto eseguito una volta all'ingresso della posa. */
export type MinaAction = 'greet' | 'greetL' | 'happy' | 'think' | 'done' | 'recipe' | 'present' | 'remind' | 'concern' | 'worry' | 'point' | 'lift' | 'jump' | 'pump' | 'stir' | 'emerge' | 'none';

// posizioni delle mani (coordinate del disegno) condivise dalle pose
export const HAND = {
  waveR: [214, 104] as Pt,
  waveL: [26, 104] as Pt,
  cheerL: [26, 102] as Pt,
  cheerR: [214, 102] as Pt,
  chin: [137, 190] as Pt,
  pointR: [233, 138] as Pt,
  openR: [234, 162] as Pt,
  holdR: [216, 156] as Pt,
  spoonR: [212, 116] as Pt,
  stirR: [196, 150] as Pt,
  upR: [214, 100] as Pt,
  pumpR: [214, 108] as Pt,
  surpriseL: [40, 168] as Pt,
  surpriseR: [200, 168] as Pt,
  worryL: [106, 208] as Pt,
  worryR: [134, 208] as Pt,
} as const;

const base = (look: Partial<Look>): Look => ({ L: 'rest', R: 'rest', eyes: 'open', mouth: 'smile', ...look });
const chef = (look: Partial<Look>): Look => base({ chef: true, ...look });

export interface PoseSpec {
  look: Look;
  action: MinaAction;
}

/**
 * Ogni posa: l'aspetto finale (mostrato anche da fermo e con "Riduci movimento") e il gesto d'ingresso.
 * Mina per casa, calendario, spesa e promemoria; Mina Chef (cappello) solo per ricette e cucina.
 */
export const POSES: Record<MinaPose, PoseSpec> = {
  neutral: { look: base({}), action: 'none' },
  // saluto: da ferma Mina è a riposo; il gesto alza la mano, saluta e la riporta giù
  welcome: { look: base({}), action: 'greet' },
  wave: { look: base({}), action: 'greet' },
  explaining: { look: base({ R: HAND.openR, Rh: 'open' }), action: 'none' },
  thinking: { look: base({ R: HAND.chin, eyes: 'up', mouth: 'hmm', mark: 'question' }), action: 'think' },
  calendar: { look: base({ R: HAND.holdR, prop: 'phone' }), action: 'none' },
  shopping: { look: base({ R: HAND.holdR, prop: 'list' }), action: 'none' },
  cooking: { look: chef({ R: HAND.spoonR, prop: 'spoon', eyes: 'wink', mouth: 'open' }), action: 'recipe' },
  recipe: { look: chef({ R: HAND.spoonR, prop: 'spoon' }), action: 'recipe' },
  mixing: { look: chef({ R: HAND.stirR, prop: 'whisk', eyes: 'happy', mouth: 'small' }), action: 'stir' },
  serving: { look: chef({ R: HAND.spoonR, prop: 'cloche', mouth: 'open' }), action: 'present' },
  checklist: { look: chef({ R: HAND.holdR, prop: 'clipboard', mouth: 'small' }), action: 'present' },
  pantry: { look: base({ R: HAND.openR, Rh: 'open', mouth: 'small' }), action: 'none' },
  missing: { look: base({ L: HAND.surpriseL, Lh: 'open', R: HAND.surpriseR, Rh: 'open', eyes: 'surprised', mouth: 'o' }), action: 'none' },
  savings: { look: base({ R: HAND.pumpR, prop: 'fist', eyes: 'star', mouth: 'grin', spark: 'R' }), action: 'happy' },
  happy: { look: base({ L: HAND.cheerL, Lh: 'open', R: HAND.cheerR, Rh: 'open', eyes: 'happy', mouth: 'grin', spark: 'LR' }), action: 'happy' },
  success: { look: base({ L: HAND.cheerL, Lh: 'open', R: HAND.cheerR, Rh: 'open', eyes: 'happy', mouth: 'grin', spark: 'LR' }), action: 'done' },
  sleepy: { look: base({ eyes: 'closed', mouth: 'small', mark: 'zz' }), action: 'none' },
  empty: { look: base({ R: HAND.chin, mouth: 'hmm', mark: 'question' }), action: 'think' },
  reminder: { look: base({ R: HAND.upR, Rh: 'point', mark: 'bang' }), action: 'remind' },
  // preoccupata ma gentile: mani alle guance, sopracciglia in su, goccia (errori e avvisi, mai in Home)
  concerned: { look: base({ L: HAND.worryL, R: HAND.worryR, brows: 'worried', mouth: 'wavy', mark: 'sweat' }), action: 'concern' },
  pointing: { look: base({ R: HAND.pointR, Rh: 'point', mouth: 'open' }), action: 'point' },
  goodbye: { look: base({ R: HAND.waveR, Rh: 'open', eyes: 'happy', mouth: 'smile', spark: 'R' }), action: 'greet' },
  waveLeft: { look: base({ L: HAND.waveL, Lh: 'open', spark: 'L' }), action: 'greetL' },
  lifting: { look: base({ R: HAND.upR, prop: 'list', eyes: 'happy', mouth: 'grin', brows: 'raised' }), action: 'lift' },
  jumping: { look: base({ eyes: 'happy', mouth: 'grin' }), action: 'jump' },
  satisfied: { look: base({ R: HAND.pumpR, prop: 'fist', eyes: 'happy', mouth: 'grin' }), action: 'pump' },
};

// ───────────────────────────────────── gesti a fotogrammi chiave ─────────────────────────────────────

/** Un passo del gesto: porta il fotogramma visibile all'indice `to` in `ms` millisecondi. */
export interface Step {
  to: number;
  ms: number;
  ease?: 'out' | 'inOut' | 'linear';
}

/** Effetti sul corpo intero durante il gesto (sul driver nativo). */
export interface BodyFx {
  /** Saltelli felici alla fine del gesto. */
  hops?: number;
  /** Uscita dal basso (intro). */
  emerge?: boolean;
}

export interface Gesture {
  /** Fotogrammi (aspetti); la posa finale è sempre l'ultimo, all'indice `final`. */
  looks: Look[];
  steps: Step[];
  final: number;
  fx: BodyFx;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpPt = (a: Pt, b: Pt, t: number): Pt => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

/**
 * Fotogramma intermedio tra due aspetti: le mani si spostano lungo la retta (il rig ricalcola i gomiti, quindi il
 * braccio resta sempre intero e piegato verso l'esterno); espressioni e oggetti cambiano a metà.
 */
export function between(a: Look, b: Look, t: number): Look {
  const target = (side: Side): Target => {
    const ta = side === 'L' ? a.L : a.R;
    const tb = side === 'L' ? b.L : b.R;
    if (ta === 'rest' && tb === 'rest') return 'rest';
    return lerpPt(targetOf(ta, side), targetOf(tb, side), t);
  };
  const late = t >= 0.5 ? b : a;
  return {
    ...late,
    L: target('L'),
    R: target('R'),
    Lh: t >= 0.35 ? b.Lh : a.Lh,
    Rh: t >= 0.35 ? b.Rh : a.Rh,
    tiltR: lerp(a.tiltR ?? 0, b.tiltR ?? 0, t),
    tiltL: lerp(a.tiltL ?? 0, b.tiltL ?? 0, t),
    chef: b.chef,
  };
}

/** Mina a riposo con lo stesso cappello e lo stesso oggetto della posa: punto di partenza dei gesti. */
export function restOfLook(look: Look): Look {
  return { L: 'rest', R: 'rest', eyes: 'open', mouth: 'smile', chef: look.chef, prop: look.prop === 'fist' ? 'none' : look.prop };
}

const path = (a: Look, b: Look, n = 3) => Array.from({ length: n }, (_, i) => between(a, b, (i + 1) / (n + 1)));

/**
 * Fotogrammi e passi di un gesto, dalla posa `from` (o da Mina a riposo) alla posa finale. I fotogrammi si alternano
 * netti, uno alla volta (nessuna dissolvenza: niente bordi doppi né viso semitrasparente); il rig calcola abbastanza
 * intermedi perché il movimento resti fluido.
 */
export function gestureOf(action: MinaAction, final: Look, from: Look | null): Gesture {
  const start = from ?? restOfLook(final);
  if (action === 'none' || action === 'jump') {
    if (!from) return { looks: [final], steps: [], final: 0, fx: { hops: action === 'jump' ? 2 : 0 } };
    const looks = [start, ...path(start, final, 4), final];
    return { looks, steps: [{ to: looks.length - 1, ms: 320, ease: 'out' }], final: looks.length - 1, fx: { hops: action === 'jump' ? 2 : 0 } };
  }
  if (action === 'greet' || action === 'greetL' || action === 'emerge') {
    const side: Side = action === 'greetL' ? 'L' : 'R';
    const wave = side === 'R' ? HAND.waveR : HAND.waveL;
    const up = (tilt: number): Look => ({
      ...start,
      [side]: [wave[0] + (side === 'R' ? 1 : -1) * (tilt > 0 ? 4 : 0), wave[1] + (tilt > 0 ? 2 : 0)] as Pt,
      [`${side}h`]: 'open',
      [side === 'R' ? 'tiltR' : 'tiltL']: tilt,
      eyes: final.eyes === 'happy' ? 'happy' : 'open',
      mouth: 'open',
      spark: side,
    });
    const a = up(-16);
    const b = up(16);
    const looks = [start, ...path(start, a, 5), a, ...path(a, b, 2), b, ...path(b, final, 4), final];
    const ia = 6;
    const ib = 9;
    // nell'intro il saluto è più breve: finisce prima che Mina prenda il suo posto nel Benvenuto
    const short = action === 'emerge';
    const steps: Step[] = [{ to: ia, ms: short ? 300 : 420, ease: 'out' }];
    for (let i = 0; i < (short ? 1 : 2); i++) steps.push({ to: ib, ms: short ? 150 : 180, ease: 'inOut' }, { to: ia, ms: short ? 150 : 180, ease: 'inOut' });
    steps.push({ to: ib, ms: short ? 150 : 180, ease: 'inOut' }, { to: looks.length - 1, ms: short ? 340 : 460, ease: 'inOut' });
    return { looks, steps, final: looks.length - 1, fx: { emerge: short } };
  }
  if (action === 'stir') {
    // mescola: la frusta va avanti e indietro tra due fotogrammi vicini (la posa finale è sempre l'ultimo)
    const other: Look = { ...final, R: [HAND.stirR[0] - 10, HAND.stirR[1] + 4], tiltR: -10 };
    const looks = [start, ...path(start, other, 5), other, ...path(other, final, 2), final];
    const fi = looks.length - 1;
    const oi = fi - 3;
    const steps: Step[] = [{ to: fi, ms: 420, ease: 'out' }];
    for (let i = 0; i < 3; i++) steps.push({ to: oi, ms: 220, ease: 'inOut' }, { to: fi, ms: 220, ease: 'inOut' });
    return { looks, steps, final: fi, fx: {} };
  }
  // tutti gli altri: la mano va nella posa con tre intermedi; i gesti felici finiscono con un saltello
  const looks = [start, ...path(start, final, 5), final];
  const hops = action === 'happy' || action === 'done' || action === 'pump' ? 1 : 0;
  return { looks, steps: [{ to: looks.length - 1, ms: action === 'think' || action === 'concern' || action === 'worry' ? 520 : 420, ease: 'out' }], final: looks.length - 1, fx: { hops } };
}

/** Le pose dello chef (per i test e la documentazione). */
export const CHEF_POSES: MinaPose[] = (Object.keys(POSES) as MinaPose[]).filter((p) => POSES[p].look.chef);
