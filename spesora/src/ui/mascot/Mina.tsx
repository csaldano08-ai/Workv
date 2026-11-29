import { memo } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { useReducedMotion } from '../useReducedMotion';
import { POSE_SPEC, resolvePose, stillOf, type MinaPose } from './poseMap';
import { MinaV3, MinaV3Pose } from './v3/MinaV3';
import type { Params } from './v3/rig';

export type { MinaPose } from './poseMap';
export { MINA_POSES, resolvePose } from './poseMap';
/** Altezza / larghezza del riquadro di Mina nelle pagine. */
export { RATIO as MINA_RATIO } from './v3/rig';

export type MinaMotion = 'auto' | 'none';
/** Forme degli occhi accettate da chi usa Mina: quelle felici diventano occhi felici, `wink` l'occhiolino. */
export type Eyes = 'open' | 'happy' | 'closed' | 'wink' | 'laugh' | 'star' | 'heart' | 'surprised' | 'up';
/** Gesti speciali: `emerge` (intro: saluto breve dopo una piccola attesa) e `none` (posa ferma, senza gesto). */
export type MinaAction = 'emerge' | 'none';

export interface MinaMascotProps {
  /** Posa (nomi storici dell'app) oppure i vecchi nomi italiani. */
  pose?: MinaPose | string;
  /** Larghezza in punti: piccola 40–56, media 64–96, grande 120–180. */
  size?: number;
  /** Se vero, entra con il gesto della posa. Rispetta "Riduci movimento". */
  animated?: boolean;
  /** Dopo il gesto resta viva (respiro, battiti di ciglia). Solo per la Mina principale di una schermata. */
  idle?: boolean;
  /** Toccandola reagisce con un saltello. */
  interactive?: boolean;
  /** Se presente, Mina è esposta agli screen reader con questa etichetta; altrimenti è decorativa. */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  replayKey?: string | number;
  /** Occhi al posto di quelli della posa. */
  eyes?: Eyes;
  /** Gesto speciale al posto di quello della posa. */
  gesture?: MinaAction;
  /** Chiamata alla fine del gesto della posa. */
  onDone?: () => void;
  /** Quando cambia, Mina dà un'occhiata breve al contenuto accanto. */
  glance?: string | number;
}

const EYES: Partial<Record<Eyes, 'happy' | 'wink'>> = { happy: 'happy', laugh: 'happy', heart: 'happy', star: 'happy', wink: 'wink' };

/**
 * Mina, la mascotte dell'app (V3): la borsetta della spesa, con Mina Chef (cappello e grembiule) nelle pose di cucina
 * e ricette. Vettoriale e offline, un solo disegno e un solo rig per tutte le pose (`v3/`, docs/mascotte-v3/).
 * Le schermate continuano a chiedere le pose per nome: `poseMap.ts` le traduce negli stati della libreria V3.
 * Con "Riduci movimento" resta una sola posa ferma.
 */
export const MinaMascot = memo(function MinaMascot({ pose = 'neutral', size = 96, animated = false, idle = false, interactive = false, accessibilityLabel, style, replayKey, eyes, gesture, onDone, glance }: MinaMascotProps) {
  const reduced = useReducedMotion();
  const spec = POSE_SPEC[resolvePose(pose)];
  const still = gesture === 'none' || (!animated && !idle && !interactive);
  const emerge = gesture === 'emerge';
  if (still) {
    const params = stillOf(spec);
    return <MinaV3Pose params={eyes && EYES[eyes] ? withEyes(params, EYES[eyes]) : params} size={size} style={style} accessibilityLabel={accessibilityLabel} />;
  }
  // Il benvenuto (e l'intro) finiscono a riposo: Mina ferma o con «Riduci movimento» non resta con il braccio alzato.
  const state = spec.restStill && (!animated || reduced) ? 'idle' : spec.state;
  return (
    <MinaV3
      state={state}
      variant={spec.variant}
      size={size}
      interactive={interactive}
      idle={idle}
      skipGesture={!animated}
      replayKey={replayKey}
      eyes={eyes ? EYES[eyes] : undefined}
      delay={emerge ? 0.28 : 0}
      timeScale={emerge ? 0.7 : 1}
      glanceKey={glance}
      onDone={onDone}
      accessibilityLabel={accessibilityLabel}
      style={style}
    />
  );
});

function withEyes(p: Params, shape: 'happy' | 'wink' | undefined): Params {
  if (!shape) return p;
  const e = { shape, open: 1, scale: 1 } as const;
  return { ...p, face: { ...p.face, eyeL: e, eyeR: e } };
}

/** Variante compatta (solo il volto) per righe, badge e richiami piccoli. */
export const MinaBadge = memo(function MinaBadge({ size = 36, style, variant }: { size?: number; style?: StyleProp<ViewStyle>; variant?: 'classic' | 'chef' }) {
  return <MinaV3Pose params={stillOf({ variant: variant === 'chef' ? 'chef' : 'standard', state: 'idle' })} size={size} style={style} crop={variant === 'chef' ? BADGE.chef : BADGE.classic} />;
});

/** Riquadri (nel disegno) dei badge: la borsa con il viso; con il cappello, anche la Chef. */
const BADGE = { classic: [30, 70, 140, 112], chef: [26, 8, 148, 170] } as const;
