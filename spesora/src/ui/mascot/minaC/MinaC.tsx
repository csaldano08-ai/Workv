import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, AppState, Platform, Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useT } from '../../../i18n';
import { useReducedMotion } from '../../useReducedMotion';
import { FEET_Y, LAYOUT, RATIO, VIEW, basePart, frontPart, minaSvg, svg, type Brows, type Eyes, type Look, type Mouth } from './art';
import { HAND, POSES, between, gestureOf, resolvePose, type MinaAction, type MinaPose } from './poses';
import { EASE, T, useScreenFocused } from './time';

/*
 * Mina C animata, con animazioni semplici:
 *  - entrata morbida (dissolvenza, piccolo spostamento e scala);
 *  - gesti a fotogrammi chiave calcolati dal rig, mostrati uno alla volta, netti (saluto, felice, pensierosa…);
 *  - cambio posa con una dissolvenza breve dalla posa precedente;
 *  - respiro e battito di ciglia quando resta in scena (`idle`);
 *  - saltello felice al tocco (`interactive`).
 * Tutto sul driver nativo (opacità e trasformazioni), nessun ridisegno a ogni fotogramma. Con "Riduci movimento" o
 * senza `animated` resta un solo disegno fermo nella posa finale.
 */

const native = Platform.OS !== 'web';

// stringhe SVG in cache: gli stessi fotogrammi servono a tutte le istanze
const cache = new Map<string, string>();
function cached(key: string, make: () => string) {
  let v = cache.get(key);
  if (!v) {
    if (cache.size > 500) cache.clear();
    v = make();
    cache.set(key, v);
  }
  return v;
}
const baseXml = (chef: boolean) => cached(`base|${chef}`, () => svg(basePart(chef)));
const frontXml = (look: Look) => cached(`front|${JSON.stringify(look)}`, () => svg(frontPart(look)));
const staticXml = (look: Look) => cached(`static|${JSON.stringify(look)}`, () => minaSvg(look));
const sameLook = (a: Look, b: Look) => JSON.stringify(a) === JSON.stringify(b);

export interface MinaCProps {
  pose?: MinaPose | string;
  /** Larghezza in punti della figura a riposo (l'altezza è `RATIO` × la larghezza). */
  size?: number;
  /** Espressione degli occhi al posto di quella della posa (es. una reazione a una scelta). */
  eyes?: Eyes;
  mouth?: Mouth;
  brows?: Brows;
  /** Chiamata quando il gesto della posa è finito (non con "Riduci movimento", dove non c'è gesto). */
  onDone?: () => void;
  /** Quando cambia, Mina si inclina un momento verso il contenuto accanto. */
  glance?: string | number;
  /** Entra con il gesto della posa. Rispetta "Riduci movimento". */
  animated?: boolean;
  /** Dopo il gesto resta viva: respiro e battito di ciglia. Solo per le Mina grandi in primo piano. */
  idle?: boolean;
  /** Toccandola fa un saltello felice. */
  interactive?: boolean;
  /** Ripete il gesto ogni volta che la schermata torna in primo piano. */
  replayOnFocus?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  /** Ripete il gesto quando cambia (es. lista appena completata). */
  replayKey?: string | number;
  /** Gesto al posto di quello della posa (es. `emerge` nell'intro: esce dal basso e saluta). */
  gesture?: MinaAction;
}

/** Il disegno completo, posato sul riquadro di impaginazione (può uscirne: mani alzate, cappello). */
function Figure({ xml, size }: { xml: string; size: number }) {
  const k = size / LAYOUT.w;
  return <SvgXml xml={xml} width={VIEW.w * k} height={VIEW.h * k} style={{ position: 'absolute', left: (VIEW.x - LAYOUT.x) * k, top: (VIEW.y - LAYOUT.y) * k }} />;
}

export const MinaC = memo(function MinaC({
  pose = 'neutral',
  size = 120,
  animated = false,
  idle = false,
  interactive = false,
  replayOnFocus = false,
  eyes,
  mouth,
  brows,
  onDone,
  glance,
  accessibilityLabel,
  style,
  replayKey,
  gesture,
}: MinaCProps) {
  const resolved = resolvePose(pose);
  const spec = POSES[resolved];
  const look = useMemo<Look>(() => ({ ...spec.look, ...(eyes ? { eyes } : null), ...(mouth ? { mouth } : null), ...(brows ? { brows } : null) }), [spec, eyes, mouth, brows]);
  const reduced = useReducedMotion();
  const still = !animated || reduced;
  const focused = useScreenFocused();
  const [seenFocus, setSeenFocus] = useState(focused);
  const [visits, setVisits] = useState(0);
  // l'entrata solo la prima volta: i cambi di posa successivi partono dalla posa già in scena
  const [appeared, setAppeared] = useState(false);
  if (seenFocus !== focused) {
    setSeenFocus(focused);
    if (focused && replayOnFocus) setVisits((n) => n + 1);
  }
  // cambio posa: la nuova Mina parte dalla posa mostrata prima (dissolvenza). Calcolato durante il render, quando
  // cambia la chiave dell'animazione; una ripetizione della stessa posa riparte invece da Mina a riposo
  const key = `${resolved}|${gesture ?? ''}|${animated}|${reduced}|${idle}|${eyes ?? ''}|${mouth ?? ''}|${brows ?? ''}|${replayKey ?? ''}|${visits}`;
  const [cur, setCur] = useState({ key, look });
  const [from, setFrom] = useState<Look | null>(null);
  if (cur.key !== key) {
    setFrom(appeared && !sameLook(cur.look, look) ? cur.look : null);
    setCur({ key, look });
  }
  const a11y = accessibilityLabel ? { accessible: true, accessibilityRole: 'image' as const, accessibilityLabel } : { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const };
  const W = size;
  const H = size * RATIO;
  if (still && !interactive) {
    return (
      <View {...a11y} style={[{ width: W, height: H }, style]}>
        <Figure xml={staticXml(look)} size={size} />
      </View>
    );
  }
  return (
    <AnimatedMinaC
      key={key}
      look={look}
      from={from}
      action={animated && !reduced ? (gesture ?? spec.action) : 'none'}
      size={size}
      a11y={a11y}
      style={style}
      reduced={reduced}
      idle={idle && !reduced}
      interactive={interactive && !reduced}
      onDone={onDone}
      glance={glance}
      entrance={!appeared && animated && !reduced}
      onAppear={appeared ? undefined : () => setAppeared(true)}
    />
  );
});

function AnimatedMinaC({
  look,
  from,
  action,
  size,
  a11y,
  style,
  reduced,
  idle,
  interactive,
  onDone,
  glance,
  entrance,
  onAppear,
}: {
  look: Look;
  from: Look | null;
  action: MinaAction;
  size: number;
  a11y: object;
  style?: StyleProp<ViewStyle>;
  reduced: boolean;
  idle: boolean;
  interactive: boolean;
  onDone?: () => void;
  glance?: string | number;
  entrance: boolean;
  onAppear?: () => void;
}) {
  const { t } = useT();
  const W = size;
  const H = size * RATIO;
  const k = size / LAYOUT.w;
  const focused = useScreenFocused();
  // il componente nasce a ogni cambio di posa o gesto (key): il piano del gesto nasce qui
  const [g] = useState(() => gestureOf(action, look, from));
  const K = g.final;
  // fotogrammi extra dopo la posa finale: battito di ciglia e salto felice (vicini, per dissolversi in ordine)
  const [extra] = useState(() => {
    const blink: Look = look.eyes === 'happy' || look.eyes === 'closed' || look.eyes === 'laugh' ? look : { ...look, eyes: 'closed' };
    const holds = !!look.prop && look.prop !== 'none' && look.prop !== 'fist';
    const joy: Look = holds
      ? { ...look, eyes: 'happy', mouth: 'grin' }
      : { ...look, L: HAND.cheerL, Lh: 'open', R: HAND.cheerR, Rh: 'open', eyes: 'happy', mouth: 'grin', brows: undefined, spark: 'LR', mark: 'none', prop: 'none' };
    return [blink, between(look, joy, 0.5), joy];
  });
  const layers = useMemo(() => [...g.looks, ...extra], [g, extra]);
  const [vals] = useState(() => ({
    f: new Animated.Value(g.steps.length ? 0 : K),
    enter: new Animated.Value(entrance && !g.fx.emerge ? 0 : 1),
    hop: new Animated.Value(0),
    squash: new Animated.Value(1),
    breath: new Animated.Value(1),
    tilt: new Animated.Value(0),
  }));
  const [settled, setSettled] = useState(!g.steps.length);
  const running = useRef<Animated.CompositeAnimation | null>(null);
  const idleOn = useRef(false);
  const started = useRef(false);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  const tw = (v: Animated.Value, to: number, ms: number, easing = EASE.out) => Animated.timing(v, { toValue: to, duration: T(ms), easing, useNativeDriver: native });
  /** Saltello: si schiaccia, salta, ricade e si assesta. */
  const hopAnim = (height: number) =>
    Animated.sequence([
      tw(vals.squash, 0.92, 90),
      Animated.parallel([tw(vals.hop, -height, 200), tw(vals.squash, 1.05, 200)]),
      Animated.parallel([tw(vals.hop, 0, 180, EASE.in), tw(vals.squash, 0.95, 180, EASE.in)]),
      tw(vals.squash, 1, 140, EASE.back),
    ]);
  const startIdle = () => {
    if (!idle) return;
    idleOn.current = true;
    const loop = Animated.loop(
      Animated.parallel([
        Animated.sequence([tw(vals.breath, 1.016, 1500, EASE.inOut), tw(vals.breath, 1, 1500, EASE.inOut)]),
        // battito di ciglia netto: occhi chiusi per un attimo, senza dissolvenza
        Animated.sequence([Animated.delay(T(2400)), tw(vals.f, K + 1, 1, EASE.linear), Animated.delay(T(110)), tw(vals.f, K, 1, EASE.linear)]),
      ]),
    );
    running.current = loop;
    loop.start();
  };
  const stopAll = () => {
    running.current?.stop();
    running.current = null;
  };
  const settle = () => {
    vals.f.setValue(K);
    vals.enter.setValue(1);
    vals.hop.setValue(0);
    vals.squash.setValue(1);
    vals.tilt.setValue(0);
    setSettled(true);
  };

  useEffect(() => {
    if (!focused) {
      if (started.current) {
        stopAll();
        settle();
      }
      return;
    }
    if (started.current) startIdle();
    else {
      started.current = true;
      // nell'intro l'uscita dal basso la fa l'intro stessa: qui si aspetta solo che Mina sia salita, poi saluta
      const intro = g.fx.emerge ? Animated.delay(T(280)) : entrance ? tw(vals.enter, 1, 320) : Animated.delay(0);
      const steps = g.steps.map((s) => tw(vals.f, s.to, s.ms, EASE[s.ease ?? 'out']));
      const hops = Array.from({ length: g.fx.hops ?? 0 }, () => hopAnim(size * 0.09));
      const seq = Animated.sequence([intro, ...steps, ...hops]);
      running.current = seq;
      seq.start(({ finished }) => {
        if (!finished) return;
        setSettled(true);
        onDoneRef.current?.();
        startIdle();
      });
      onAppear?.();
    }
    // in background niente animazioni; al ritorno riprende la vita a riposo
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active') running.current?.stop();
      else if (idleOn.current) startIdle();
    });
    return () => {
      stopAll();
      sub.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focused]);

  // occhiata: quando `glance` cambia (non al primo render), Mina si inclina un momento verso il contenuto accanto
  const lastGlance = useRef<{ v?: string | number; seen: boolean }>({ seen: false });
  useEffect(() => {
    const st = lastGlance.current;
    if (!st.seen) {
      st.seen = true;
      st.v = glance;
      return;
    }
    if (glance === undefined || st.v === glance) return;
    st.v = glance;
    if (reduced) return;
    const a = Animated.sequence([tw(vals.tilt, 4, 200), Animated.delay(T(380)), tw(vals.tilt, 0, 300, EASE.inOut)]);
    a.start();
    return () => a.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [glance, reduced]);

  /** Tocco: alza le braccia felice, saltella e torna alla posa. */
  const onTap = () => {
    stopAll();
    settle();
    const a = Animated.sequence([Animated.parallel([tw(vals.f, K + 3, 240), tw(vals.squash, 0.93, 120)]), hopAnim(size * 0.1), tw(vals.f, K, 320, EASE.inOut)]);
    running.current = a;
    a.start(({ finished }) => {
      if (finished) startIdle();
    });
  };

  // trasformazioni attorno ai piedi (il centro della vista è a metà altezza)
  const feet = (FEET_Y - LAYOUT.y) * k - H / 2;
  const around = (inner: object[]) => [{ translateY: feet }, ...inner, { translateY: -feet }] as never;
  const fill: ViewStyle = { position: 'absolute', left: 0, top: 0, width: W, height: H };
  // un fotogramma alla volta, netto: il fotogramma i è visibile quando f è tra i − ½ e i + ½
  const op = (i: number) => vals.f.interpolate({ inputRange: [i - 0.5 - 1e-3, i - 0.5, i + 0.5 - 1e-3, i + 0.5], outputRange: [0, 1, 1, 0], extrapolate: 'clamp' });
  // da Mina a Mina Chef (o viceversa) anche il livello di base si dissolve durante il cambio
  const baseFrom = g.looks[0].chef !== look.chef ? !!g.looks[0].chef : null;
  const baseFade = baseFrom === null ? null : vals.f.interpolate({ inputRange: [0, Math.max(1, K)], outputRange: [0, 1], extrapolate: 'clamp' });

  const content = (
    <Animated.View
      style={{
        width: W,
        height: H,
        opacity: vals.enter,
        transform: [
          { translateY: vals.enter.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) },
          { scale: vals.enter.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) },
        ],
      }}
    >
      <Animated.View
        style={[
          fill,
          {
            transform: [
              { translateY: vals.hop },
              ...around([
                { rotate: vals.tilt.interpolate({ inputRange: [-90, 90], outputRange: ['-90deg', '90deg'] }) },
                { scaleY: Animated.multiply(vals.squash, vals.breath) },
                { scaleX: vals.squash.interpolate({ inputRange: [0.8, 1, 1.2], outputRange: [1.1, 1, 0.92] }) },
              ]),
            ],
          },
        ]}
      >
        {baseFrom !== null ? (
          <Animated.View style={[fill, { opacity: baseFade!.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }]} pointerEvents="none">
            <Figure xml={baseXml(baseFrom)} size={size} />
          </Animated.View>
        ) : null}
        <Animated.View style={[fill, baseFade ? { opacity: baseFade } : null]} pointerEvents="none">
          <Figure xml={baseXml(!!look.chef)} size={size} />
        </Animated.View>
        {layers.map((lk, i) =>
          // a gesto finito restano solo la posa finale e i fotogrammi del battito di ciglia e del tocco
          settled && i < K ? null : (
            <Animated.View key={i} style={[fill, { opacity: op(i) }]} pointerEvents="none">
              <Figure xml={frontXml(lk)} size={size} />
            </Animated.View>
          ),
        )}
      </Animated.View>
    </Animated.View>
  );

  if (interactive) {
    return (
      <Pressable {...a11y} style={[{ width: W, height: H }, style]} onPress={onTap} accessibilityHint={t('mascot:a11y.hopHint')}>
        {content}
      </Pressable>
    );
  }
  return (
    <View {...a11y} style={[{ width: W, height: H }, style]}>
      {content}
    </View>
  );
}

/** Mina piccola e ferma, ritagliata sul viso (righe, badge, avvisi). */
export const MinaCBadge = memo(function MinaCBadge({ size = 36, variant = 'classic', style }: { size?: number; variant?: 'classic' | 'chef'; style?: StyleProp<ViewStyle> }) {
  const xml = useMemo(() => cached(`badge|${variant}`, () => minaSvg(variant === 'chef' ? POSES.recipe.look : POSES.neutral.look, { badge: true })), [variant]);
  return (
    <View style={[{ width: size, height: size }, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <SvgXml xml={xml} width={size} height={size} />
    </View>
  );
});
