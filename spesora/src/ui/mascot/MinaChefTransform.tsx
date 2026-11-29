import { useEffect, useRef, useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { useT } from '../../i18n';
import { useReducedMotion } from '../useReducedMotion';
import { useScreenFocused } from './time';
import { MinaV3 } from './v3/MinaV3';

export interface MinaChefTransformProps {
  /** Larghezza in punti della figura (come Mina). */
  size?: number;
  /** Parte quando diventa vero (e la schermata è in primo piano). */
  play?: boolean;
  /** A trasformazione finita (subito con "Riduci movimento", dove Mina Chef compare già pronta). */
  onDone?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Mina diventa Mina Chef: guarda in alto, il cappello scende sulla testa con un piccolo rimbalzo, il grembiule si srotola
 * e arrivano il cucchiaio e un occhiolino (~1,1 s). È la stessa Mina V3: cambia solo la variante, quindi il corpo non
 * viene sostituito. Va mostrata una volta, quando si entra nel mondo delle ricette; con "Riduci movimento" Mina Chef è
 * già pronta.
 */
export function MinaChefTransform({ size = 120, play = true, onDone, accessibilityLabel: customLabel, style }: MinaChefTransformProps) {
  const { t } = useT();
  const reduced = useReducedMotion();
  const focused = useScreenFocused();
  const [phase, setPhase] = useState<'ready' | 'chef'>('ready');
  const started = useRef(false);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);
  const label = customLabel ?? t('mascot:a11y.chefTransform');

  useEffect(() => {
    if (!play || !focused || started.current) return;
    started.current = true;
    setPhase('chef');
    if (reduced) onDoneRef.current?.();
  }, [play, focused, reduced]);

  const chef = phase === 'chef' || (reduced && play);
  return <MinaV3 state={chef ? 'chef' : 'idle'} variant={chef ? 'chef' : 'standard'} size={size} idle={false} interactive={false} onDone={chef && !reduced ? () => onDoneRef.current?.() : undefined} accessibilityLabel={label} style={style} />;
}
