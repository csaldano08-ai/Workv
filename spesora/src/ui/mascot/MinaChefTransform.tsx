import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useT } from '../../i18n';
import { useReducedMotion } from '../useReducedMotion';
import { BODY, CX, FEET_Y, LAYOUT, RATIO, VIEW, basePart, crownPart, frontPart, minaSvg, svg, type Look } from './minaC/art';
import { POSES, between } from './minaC/poses';
import { EASE, T, useScreenFocused } from './minaC/time';

const native = Platform.OS !== 'web';

const START: Look = POSES.neutral.look;
const LOOK_UP: Look = { ...START, eyes: 'up' };
const FINAL: Look = POSES.cooking.look;
const FRONTS = [START, LOOK_UP, ...[1, 2, 3, 4, 5].map((i) => between(LOOK_UP, FINAL, i / 6)), FINAL];
const LAST = FRONTS.length - 1;

const XML = {
  base: svg(basePart(false, { crown: false })),
  veg: svg(crownPart(false)),
  hat: svg(crownPart(true)),
  fronts: FRONTS.map((l) => svg(frontPart(l))),
  final: minaSvg(FINAL),
};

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
 * Mina diventa Mina Chef (~1,4 s), con animazioni semplici: guarda in alto, uno sbuffo di vapore, le verdure spariscono
 * e il cappello da chef scende sulla borsa con un piccolo rimbalzo, poi il mestolo in mano, l'occhiolino e un saltello.
 * Va mostrata una volta, quando si entra nel mondo delle ricette; con "Riduci movimento" Mina Chef è già pronta.
 */
export function MinaChefTransform({ size = 120, play = true, onDone, accessibilityLabel: customLabel, style }: MinaChefTransformProps) {
  const { t } = useT();
  const reduced = useReducedMotion();
  const focused = useScreenFocused();
  const W = size;
  const H = size * RATIO;
  const k = size / LAYOUT.w;
  const [v] = useState(() => ({ f: new Animated.Value(0), crown: new Animated.Value(0), hat: new Animated.Value(0), puff: new Animated.Value(0), hop: new Animated.Value(0), squash: new Animated.Value(1) }));
  const [done, setDone] = useState(false);
  const started = useRef(false);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);
  const label = customLabel ?? t('mascot:a11y.chefTransform');

  useEffect(() => {
    if (!play || !focused || started.current) return;
    started.current = true;
    // con "Riduci movimento" Mina Chef è già pronta (vedi il render): si avvisa solo che è finita
    if (reduced) {
      onDoneRef.current?.();
      return;
    }
    const tw = (x: Animated.Value, to: number, ms: number, easing = EASE.out) => Animated.timing(x, { toValue: to, duration: T(ms), easing, useNativeDriver: native });
    const a = Animated.sequence([
      tw(v.f, 1, 240),
      Animated.parallel([tw(v.puff, 1, 520, EASE.out), Animated.sequence([Animated.delay(T(120)), tw(v.crown, 1, 260, EASE.inOut)]), Animated.sequence([Animated.delay(T(200)), tw(v.hat, 1, 420, EASE.back)])]),
      tw(v.f, LAST, 420, EASE.inOut),
      tw(v.squash, 0.92, 90),
      Animated.parallel([tw(v.hop, -size * 0.09, 200), tw(v.squash, 1.05, 200)]),
      Animated.parallel([tw(v.hop, 0, 180, EASE.in), tw(v.squash, 1, 180)]),
    ]);
    a.start(({ finished }) => {
      if (!finished) return;
      setDone(true);
      onDoneRef.current?.();
    });
    return () => a.stop();
  }, [play, focused, reduced, size, v]);

  const fig = (xml: string) => <SvgXml xml={xml} width={VIEW.w * k} height={VIEW.h * k} style={{ position: 'absolute', left: (VIEW.x - LAYOUT.x) * k, top: (VIEW.y - LAYOUT.y) * k }} />;
  const fill: ViewStyle = { position: 'absolute', left: 0, top: 0, width: W, height: H };
  const a11y = { accessible: true, accessibilityRole: 'image' as const, accessibilityLabel: label };
  if (done || (reduced && play)) {
    return (
      <View {...a11y} style={[{ width: W, height: H }, style]}>
        {fig(XML.final)}
      </View>
    );
  }
  const feet = (FEET_Y - LAYOUT.y) * k - H / 2;
  // un fotogramma alla volta, netto (nessuna dissolvenza tra pose)
  const op = (i: number) => v.f.interpolate({ inputRange: [i - 0.5 - 1e-3, i - 0.5, i + 0.5 - 1e-3, i + 0.5], outputRange: [0, 1, 1, 0], extrapolate: 'clamp' });
  // sbuffo di vapore: cerchi bianchi attorno alla cima della borsa che si allargano e svaniscono
  const top = (BODY.top - 30 - LAYOUT.y) * k;
  const cx = (CX - LAYOUT.x) * k;
  const puffs = [-34, -12, 12, 34].map((dx, i) => {
    const r = (14 + (i % 2) * 5) * k;
    return (
      <Animated.View
        key={dx}
        style={[
          styles.puff,
          {
            left: cx + dx * k - r,
            top: top - (i % 2) * 10 * k - r,
            width: 2 * r,
            height: 2 * r,
            borderRadius: r,
            opacity: v.puff.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 0.95, 0] }),
            transform: [{ scale: v.puff.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.4] }) }, { translateY: v.puff.interpolate({ inputRange: [0, 1], outputRange: [0, -10 * k] }) }],
          },
        ]}
      />
    );
  });
  return (
    <View {...a11y} style={[{ width: W, height: H }, style]}>
      <Animated.View style={[fill, { transform: [{ translateY: v.hop }, { translateY: feet }, { scaleY: v.squash }, { translateY: -feet }] }]}>
        <View style={fill} pointerEvents="none">
          {fig(XML.base)}
        </View>
        <Animated.View style={[fill, { opacity: v.crown.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }]} pointerEvents="none">
          {fig(XML.veg)}
        </Animated.View>
        <Animated.View style={[fill, { opacity: v.hat.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 1] }), transform: [{ translateY: v.hat.interpolate({ inputRange: [0, 1], outputRange: [-46 * k, 0] }) }] }]} pointerEvents="none">
          {fig(XML.hat)}
        </Animated.View>
        {XML.fronts.map((x, i) => (
          <Animated.View key={i} style={[fill, { opacity: op(i) }]} pointerEvents="none">
            {fig(x)}
          </Animated.View>
        ))}
        {puffs}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({ puff: { position: 'absolute', backgroundColor: '#FFFFFF' } });
