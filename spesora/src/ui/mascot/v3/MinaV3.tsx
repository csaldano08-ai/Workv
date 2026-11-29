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
import { useScreenFocused } from '../time';
import { CLIPS, type MinaV3State } from './clips';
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
  replayKey?: string | number;
  /** Rallentatore per controllo qualità (2 = due volte più lento). */
  timeScale?: number;
  /** Forza «Riduci movimento» (prove); altrimenti segue l'impostazione di sistema. */
  reducedMotion?: boolean;
  /** Parte già a gesto finito (senza ripeterlo): per le Mine che compaiono ferme nella posa. */
  skipGesture?: boolean;
  /** Dopo il gesto resta viva (respiro, battiti). Falso per le Mine secondarie: a gesto finito si fermano. */
  idle?: boolean;
  /** Occhi fissi al posto di quelli dello stato. */
  eyes?: 'happy' | 'wink';
  /** Secondi di attesa (a schermata visibile) prima di iniziare il gesto. */
  delay?: number;
  /** Cambiandolo, Mina dà un'occhiata breve di lato. */
  glanceKey?: string | number;
  /** Chiamata una volta, a gesto finito. */
  onDone?: () => void;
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
  idle = true,
  skipGesture = false,
  eyes,
  delay = 0,
  glanceKey,
  onDone,
  accessibilityLabel,
  style,
  onTap,
}: MinaV3Props) {
  const systemReduced = useReducedMotion();
  const reduced = reducedMotion ?? systemReduced;
  const focused = useScreenFocused();
  const appActive = useAppActive();
  const running = focused && appActive && !paused && !reduced;

  // Senza gesto iniziale il tempo parte oltre la fine del gesto (e della fusione).
  const [t0] = useState(() => (skipGesture ? CLIPS[state].intro + 2 : 0));
  const clock = useRef(t0);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);
  // La regia è creata una volta sola (stato mai sostituito); la scena è lo stato che fa ridisegnare.
  // Con `delay` Mina resta a riposo e inizia il gesto dopo quel tempo (conta il tempo in cui è visibile).
  const [director] = useState(() => new MinaDirector({ state: delay > 0 ? 'idle' : state, variant, reduced }, 0));
  const [scene, setScene] = useState<SceneNode[]>(() => buildScene(director.sample(t0)));
  /** Cresce a ogni richiesta di movimento: riavvia il ciclo se si era fermato (Mina non principale a riposo). */
  const [wake, setWake] = useState(0);
  const started = useRef(delay <= 0);

  const draw = useCallback(() => {
    director.update(clock.current);
    setScene(buildScene(director.sample(clock.current)));
    setWake((n) => n + 1);
  }, [director]);

  useEffect(() => {
    director.setReduced(reduced);
    director.setEyes(eyes ?? null);
    if (reduced) started.current = true;
    draw();
  }, [director, draw, reduced, eyes]);
  useEffect(() => {
    if (!started.current && !reduced) return;
    director.setState(state, clock.current);
    draw();
  }, [director, draw, state, reduced]);
  useEffect(() => {
    director.setVariant(variant, clock.current);
    draw();
  }, [director, draw, variant]);
  // Solo i cambi successivi al primo disegno: la prima volta Mina parte già come richiesto.
  const lastReplay = useRef(replayKey);
  useEffect(() => {
    if (lastReplay.current === replayKey) return;
    lastReplay.current = replayKey;
    director.replay(clock.current);
    draw();
  }, [director, draw, replayKey]);
  const lastGlance = useRef(glanceKey);
  useEffect(() => {
    if (lastGlance.current === glanceKey) return;
    lastGlance.current = glanceKey;
    director.glance(clock.current);
    draw();
  }, [director, draw, glanceKey]);

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last: number | null = null;
    let odd = false;
    const tick = (ts: number) => {
      const dt = last === null ? 0 : Math.min(0.1, (ts - last) / 1000);
      last = ts;
      clock.current += dt / Math.max(0.4, timeScale);
      if (!started.current && clock.current >= delay) {
        started.current = true;
        director.setState(state, clock.current);
      }
      director.update(clock.current);
      if (director.gestureDone(clock.current)) onDoneRef.current?.();
      const calm = director.isCalm(clock.current);
      // Nelle tenute tranquille basta un fotogramma su due.
      odd = calm ? !odd : false;
      if (!odd) setScene(buildScene(director.sample(clock.current)));
      // Le Mine secondarie (non `idle`) si fermano a gesto finito: nessun ciclo attivo finché non serve.
      if (calm && !idle && started.current && !director.glancing(clock.current)) return;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // `wake` riavvia il ciclo dopo una pausa; `state` e `delay` si leggono a ogni ciclo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [director, running, timeScale, idle, wake]);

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

/**
 * Una posa ferma, disegnata dagli stessi parametri del rig (tavole, badge, Mine non animate: nessun ciclo attivo).
 * Con `crop` (x, y, larghezza, altezza nel disegno) mostra solo quel riquadro: `size` è la larghezza mostrata.
 */
export const MinaV3Pose = memo(function MinaV3Pose({
  params,
  size = 160,
  style,
  crop,
  accessibilityLabel,
}: {
  params: Params;
  size?: number;
  style?: StyleProp<ViewStyle>;
  crop?: readonly [number, number, number, number];
  accessibilityLabel?: string;
}) {
  const a11y = accessibilityLabel
    ? { accessible: true, accessibilityRole: 'image' as const, accessibilityLabel }
    : { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const };
  if (crop) {
    return (
      <View style={[{ width: size, height: (size * crop[3]) / crop[2] }, style]} {...a11y}>
        <Svg width={size} height={(size * crop[3]) / crop[2]} viewBox={crop.join(' ')}>
          {renderNodes(buildScene(params))}
        </Svg>
      </View>
    );
  }
  const k = size / LAYOUT.w;
  return (
    <View style={[{ width: size, height: size * RATIO }, style]} {...a11y}>
      <Svg width={VIEW.w * k} height={VIEW.h * k} viewBox={VIEWBOX} style={{ position: 'absolute', left: (VIEW.x - LAYOUT.x) * k, top: (VIEW.y - LAYOUT.y) * k }}>
        {renderNodes(buildScene(params))}
      </Svg>
    </View>
  );
});
