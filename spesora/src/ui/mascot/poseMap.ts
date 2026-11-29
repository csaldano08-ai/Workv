/**
 * Da pose dell'app (nomi storici) a Mina V3. Le schermate chiedono ancora «welcome», «cooking», «thinking»…: qui
 * ognuna diventa uno stato della libreria V3 (e la variante Mina Chef dove serve), così le schermate non cambiano.
 * Modulo puro (nessun import di React Native): lo usano il componente e i test.
 */
import { CLIPS, type MinaV3State } from './v3/clips';
import type { MinaV3Variant } from './v3/director';
import type { Params } from './v3/rig';

export const MINA_POSES = [
  'neutral',
  'welcome',
  'wave',
  'waveLeft',
  'goodbye',
  'explaining',
  'pointing',
  'happy',
  'success',
  'savings',
  'jumping',
  'satisfied',
  'sleepy',
  'thinking',
  'empty',
  'reminder',
  'missing',
  'concerned',
  'calendar',
  'shopping',
  'lifting',
  'pantry',
  'cooking',
  'recipe',
  'mixing',
  'serving',
  'checklist',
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

export interface PoseSpec {
  variant: MinaV3Variant;
  state: MinaV3State;
  /** Fermo (senza animazione) mostra Mina a riposo invece della posa finale del gesto (es. il benvenuto). */
  restStill?: boolean;
}

const std = (state: MinaV3State, restStill = false): PoseSpec => ({ variant: 'standard', state, restStill });
const chef = (state: MinaV3State): PoseSpec => ({ variant: 'chef', state });

/**
 * Le 27 pose dell'app. Mina non ha più oggetti in mano nelle pose normali (telefono, lista): quelle pose usano il
 * gesto più vicino. Gli avvisi usano `worried` (gentile) solo per `concerned`; mai in Home.
 */
export const POSE_SPEC: Record<MinaPose, PoseSpec> = {
  neutral: std('idle'),
  welcome: std('greeting', true),
  wave: std('greeting'),
  waveLeft: std('greetingLeft'),
  goodbye: std('greetingLeft'),
  explaining: std('pointingRight'),
  pointing: std('pointingRight'),
  happy: std('happy'),
  success: std('success'),
  savings: std('happy'),
  jumping: std('happy'),
  satisfied: std('happy'),
  sleepy: std('idle'),
  thinking: std('thinking'),
  empty: std('thinking'),
  reminder: std('pointingRight'),
  missing: std('thinking'),
  concerned: std('worried'),
  calendar: std('idle'),
  shopping: std('idle'),
  lifting: std('success'),
  pantry: std('idle'),
  cooking: chef('chef'),
  recipe: chef('chef'),
  mixing: chef('loading'),
  serving: chef('pointingRight'),
  checklist: chef('chef'),
};

export const CHEF_POSES: MinaPose[] = MINA_POSES.filter((p) => POSE_SPEC[p].variant === 'chef');

/** Parametri della posa ferma di uno stato (per le Mine non animate). */
export function stillOf(spec: PoseSpec): Params {
  const base = spec.restStill ? CLIPS.idle.still : CLIPS[spec.state].still;
  return spec.variant === 'chef' ? { ...base, chef: 1 } : base;
}

/** Stati di recitazione di Mina, indipendenti dai nomi interni delle pose. */
export type MinaState = 'idle' | 'hello' | 'happy' | 'thinking' | 'concerned' | 'pointing' | 'cooking' | 'success' | 'celebrate' | 'goodbye';
export type MinaVariant = 'standard' | 'chef';

/**
 * Da stato a posa, per variante. Mina Chef recita con cappello e grembiule; per gli stati senza una posa da chef
 * usa quella più vicina.
 */
export const MINA_STATE_POSE: Record<MinaVariant, Record<MinaState, MinaPose>> = {
  standard: {
    idle: 'neutral',
    hello: 'welcome',
    happy: 'happy',
    thinking: 'thinking',
    concerned: 'concerned',
    pointing: 'pointing',
    cooking: 'cooking',
    success: 'success',
    celebrate: 'success',
    goodbye: 'goodbye',
  },
  chef: {
    idle: 'recipe',
    hello: 'cooking',
    happy: 'cooking',
    thinking: 'recipe',
    concerned: 'recipe',
    pointing: 'serving',
    cooking: 'cooking',
    success: 'mixing',
    celebrate: 'serving',
    goodbye: 'cooking',
  },
};

