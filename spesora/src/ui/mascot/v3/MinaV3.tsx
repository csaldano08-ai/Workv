/**
 * Mina V3 (prototipo da approvare, non ancora usato nelle schermate): componente animato.
 *
 * Un solo componente per tutte le pose e animazioni. La regia (`director.ts`) calcola i parametri del rig per ogni
 * fotogramma; il rig (`rig.ts`) li trasforma in percorsi SVG disegnati con react-native-svg. Le parti fisse
 * (ingredienti, corpo, cappello) sono create una volta sola e spostate con una matrice: a ogni fotogramma cambiano
 * solo trasformazioni, braccia, gambe e viso.
 *
 * - Si ferma quando la schermata non è in primo piano, quando l'app va in background o con `paused`.
 * - Con «Riduci movimento» mostra una sola posa ferma per stato.
 * - Nelle tenute tranquille disegna a 30 fotogrammi al secondo, nei gesti a 60.
 * - Nessun timer residuo: allo smontaggio il ciclo di animazione viene cancellato.
 */
import { memo, useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import { AppState, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { useReducedMotion } from '../../useReducedMotion';
import { useScreenFocused } from '../minaC/time';
import type { MinaV3State } from './clips';
import { MinaDirector, type MinaV3Variant } from './director';
import { LAYOUT, RATIO, VIEW, VIEWBOX, buildScene } from './rig';
import type { SceneNode } from './scene';
import type { Params } from './rig';

export interface MinaV3Props {
  state?: MinaV3State;
  variant?: MinaV3Variant;
  /** Larghezza della figura a riposo (pt). L'altezza è `size × MINA_V3_RATIO`. */
  size?: number;
  /** Reagisce al tocco. */
  interactive?: boolean;
  paused?: boolean;
  /** Cambiandolo, lo stato corrente riparte (per esempio un nuovo saluto). */
  replayKey?: number;
  /** Rallentatore per controllo qualità (2 = due volte più lento). */
  timeScale?: number;
  /** Forza «Riduci movimento» (prove); altrimenti segue l'impostazione di sistema. */
  reducedMotion?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  onTap?: () => void;
}

export const MINA_V3_RATIO = RATIO;

/** Elementi già creati per le liste fisse (stesso oggetto a ogni fotogramma: React non li ridisegna). */
const cache = new WeakMap<readonly SceneNode[], ReactElement[]>();

function renderNodes(nodes: readonly SceneNode[]): ReactElement[] {
  const hit = cache.get(nodes);
  if (hit) return hit;
  const out = nodes.map((n, i) =>
    n.k === 'p' ? (
      <Path key={i} d={n.d} fill={n.fill ?? 'none'} stroke={n.stroke} strokeWidth={n.sw} strokeLinecap={n.cap ?? 'round'} strokeLinejoin="round" opacity={n.op} />
    ) : (
      <G key={`${n.part}-${i}`} transform={n.m ? [...n.m] : undefined}>
        {renderNodes(n.c)}
      </G>
    ),
  );
  if (Object.isFrozen(nodes)) cache.set(nodes, out);
  return out;
}

function useAppActive(): boolean {
  const [active, setActive] = useState(AppState.currentState !== 'background');
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setActive(s === 'active'));
    return () => sub.remove();
  }, []);
  return active;
}

export const MinaV3 = memo(function MinaV3({
  state = 'idle',
  variant = 'standard',
  size = 160,
  interactive = true,
  paused = false,
  replayKey,
  timeScale = 1,
  reducedMotion,
  accessibilityLabel,
  style,
  onTap,
}: MinaV3Props) {
  const systemReduced = useReducedMotion();
  const reduced = reducedMotion ?? systemReduced;
  const focused = useScreenFocused();
  const appActive = useAppActive();
  const running = focused && appActive && !paused && !reduced;

  const clock = useRef(0);
  // La regia è creata una volta sola (stato mai sostituito); la scena è lo stato che fa ridisegnare.
  const [director] = useState(() => new MinaDirector({ state, variant, reduced }, 0));
  const [scene, setScene] = useState<SceneNode[]>(() => buildScene(director.sample(0)));

  const draw = useCallback(() => {
    director.update(clock.current);
    setScene(buildScene(director.sample(clock.current)));
  }, [director]);

  useEffect(() => {
    director.setReduced(reduced);
    draw();
  }, [director, draw, reduced]);
  useEffect(() => {
    director.setState(state, clock.current);
    draw();
  }, [director, draw, state]);
  useEffect(() => {
    director.setVariant(variant, clock.current);
    draw();
  }, [director, draw, variant]);
  useEffect(() => {
    if (replayKey === undefined) return;
    director.replay(clock.current);
    draw();
  }, [director, draw, replayKey]);

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last: number | null = null;
    let odd = false;
    const tick = (ts: number) => {
      const dt = last === null ? 0 : Math.min(0.1, (ts - last) / 1000);
      last = ts;
      clock.current += dt / Math.max(0.25, timeScale);
      director.update(clock.current);
      // Nelle tenute tranquille basta un fotogramma su due.
      odd = director.isCalm(clock.current) ? !odd : false;
      if (!odd) setScene(buildScene(director.sample(clock.current)));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [director, running, timeScale]);

  const k = size / LAYOUT.w;
  const a11y = accessibilityLabel
    ? { accessible: true, accessibilityRole: 'image' as const, accessibilityLabel }
    : { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const };
  const art = (
    <Svg width={VIEW.w * k} height={VIEW.h * k} viewBox={VIEWBOX} style={{ position: 'absolute', left: (VIEW.x - LAYOUT.x) * k, top: (VIEW.y - LAYOUT.y) * k }}>
      {renderNodes(scene)}
    </Svg>
  );
  return (
    <View style={[{ width: size, height: size * RATIO }, style]} {...a11y}>
      {interactive ? (
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => {
            if (director.tap(clock.current)) draw();
            onTap?.();
          }}
        >
          {art}
        </Pressable>
      ) : (
        art
      )}
    </View>
  );
});

/** Una posa ferma, disegnata dagli stessi parametri del rig (tavole e anteprime: nessuna animazione). */
export const MinaV3Pose = memo(function MinaV3Pose({ params, size = 160, style }: { params: Params; size?: number; style?: StyleProp<ViewStyle> }) {
  const k = size / LAYOUT.w;
  return (
    <View style={[{ width: size, height: size * RATIO }, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={VIEW.w * k} height={VIEW.h * k} viewBox={VIEWBOX} style={{ position: 'absolute', left: (VIEW.x - LAYOUT.x) * k, top: (VIEW.y - LAYOUT.y) * k }}>
        {renderNodes(buildScene(params))}
      </Svg>
    </View>
  );
});
