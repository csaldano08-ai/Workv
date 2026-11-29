import { IsFocusedContext } from 'expo-router/build/react-navigation/core/useIsFocused';
import { useContext } from 'react';
import { Easing } from 'react-native';

let TIME = 1;
/** Rallenta (k > 1) o riporta a velocità normale tutte le animazioni di Mina. Solo per controllo qualità e video. */
export function setMinaTimeScale(k: number) {
  TIME = Math.min(8, Math.max(0.25, k));
}
/** Durata in ms con il rallentatore applicato. */
export const T = (ms: number) => ms * TIME;

export const EASE = {
  out: Easing.out(Easing.cubic),
  inOut: Easing.inOut(Easing.quad),
  in: Easing.in(Easing.quad),
  back: Easing.out(Easing.back(1.4)),
  linear: Easing.linear,
} as const;

/** Vero se la schermata che contiene Mina è in primo piano (fuori dalla navigazione: sempre vero). */
export function useScreenFocused(): boolean {
  const focused = useContext(IsFocusedContext);
  return focused ?? true;
}
