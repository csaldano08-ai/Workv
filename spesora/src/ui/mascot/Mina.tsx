import { memo } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import type { Brows, Eyes, Mouth } from './minaC/art';
import { MinaC, MinaCBadge } from './minaC/MinaC';
import type { MinaAction, MinaPose } from './minaC/poses';

export type { MinaPose } from './minaC/poses';
export { MINA_POSES, resolvePose } from './minaC/poses';
/** Altezza / larghezza del riquadro di Mina nelle pagine. */
export { RATIO as MINA_RATIO } from './minaC/art';

export type MinaMotion = 'auto' | 'none';

export interface MinaMascotProps {
  /** Posa (nomi inglesi) oppure, per compatibilità, i vecchi nomi italiani. */
  pose?: MinaPose | string;
  /** Larghezza in punti: piccola 40–56, media 64–96, grande 120–180. */
  size?: number;
  /** Se vero, entra con il gesto della posa. Rispetta "Riduci movimento". */
  animated?: boolean;
  /** Dopo il gesto resta viva (respiro, battiti di ciglia). Solo per la Mina principale di una schermata. */
  idle?: boolean;
  /** Toccandola fa un saltello felice. */
  interactive?: boolean;
  /** Se presente, Mina è esposta agli screen reader con questa etichetta; altrimenti è decorativa. */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  replayKey?: string | number;
  /** Espressioni al posto di quelle della posa (occhi, bocca, sopracciglia). */
  eyes?: Eyes;
  mouth?: Mouth;
  brows?: Brows;
  /** Ripete il gesto ogni volta che la schermata torna in primo piano (altrimenti solo la prima volta). */
  replayOnFocus?: boolean;
  /** Gesto al posto di quello della posa (es. `emerge` nell'intro). */
  gesture?: MinaAction;
  /** Chiamata alla fine del gesto della posa. */
  onDone?: () => void;
  /** Quando cambia, Mina dà un'occhiata breve al contenuto accanto. */
  glance?: string | number;
}

/**
 * Mina, la mascotte dell’app (concept C): la borsetta della spesa; Mina Chef, con il cappello, nelle pose di cucina e
 * ricette. Vettoriale e offline, con animazioni semplici (entrata, gesti a fotogrammi, respiro, saltello al tocco).
 * Vedi `minaC/` e docs/proposte/concept/.
 */
export const MinaMascot = memo(function MinaMascot(props: MinaMascotProps) {
  return <MinaC {...props} />;
});

/** Variante compatta (solo il volto) per righe, badge e richiami piccoli. */
export const MinaBadge = memo(function MinaBadge({ size = 36, style, variant }: { size?: number; style?: StyleProp<ViewStyle>; variant?: 'classic' | 'chef' }) {
  return <MinaCBadge size={size} style={style} variant={variant} />;
});
