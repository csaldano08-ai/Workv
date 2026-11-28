import { useState, type ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { brand, colors } from '../../theme/tokens';

/*
 * Forme della Home, ridisegnate sulla reference approvata (941×1672 px, ~2,41 px per punto).
 * Le misure sono nello spazio della reference: la larghezza della card/banner vale 900 unità e la scala è
 * UNIFORME (k = larghezza reale / 900), così onde e curve restano uguali su ogni telefono senza deformarsi.
 * Nessun id SVG (gradienti, clipPath): sul web un id ripetuto in pagina rompe i disegni (vedi Mina trasparente).
 */

const hidden = { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const, pointerEvents: 'none' as const };

/** Misura la propria larghezza/altezza (per disegnare le forme in punti reali). */
function useSize(): [{ w: number; h: number }, (e: LayoutChangeEvent) => void] {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (Math.abs(width - size.w) > 0.5 || Math.abs(height - size.h) > 0.5) setSize({ w: width, h: height });
  };
  return [size, onLayout];
}

/**
 * Fondo del banner di benvenuto: salvia tenue con il bordo superiore ondulato (alto a sinistra, avvallamento al
 * centro, di nuovo alto dietro Mina) e due onde più scure in basso: un lobo a sinistra e la collina a destra su cui
 * appoggia Mina. Le onde in basso sono ancorate al fondo, il bordo in alto alla cima: il banner può crescere in altezza
 * (testi lunghi) senza stirare le forme.
 */
export function WelcomeBackdrop() {
  const [{ w, h }, onLayout] = useSize();
  const k = w / 900;
  const H = h / (k || 1); // altezza nello spazio della reference
  const top = 'M0,46 Q0,4 42,3 C190,0 262,46 400,46 C505,46 560,4 662,1 L858,5 Q900,5 900,47';
  const body = `${top} L900,${H} L0,${H} Z`;
  const lobe = `M0,${H - 60} C64,${H - 60} 132,${H - 32} 214,${H} L0,${H} Z`;
  const hill = `M330,${H} C400,${H - 20} 440,${H - 53} 502,${H - 55} C562,${H - 57} 602,${H - 40} 662,${H - 43} C742,${H - 49} 796,${H - 112} 900,${H - 140} L900,${H} Z`;
  return (
    <View style={styles.backdrop} onLayout={onLayout} {...hidden}>
      {w > 0 ? (
        <Svg width={w} height={h} viewBox={`0 0 900 ${H}`}>
          <Path d={body} fill={colors.sageWash} />
          <Path d={lobe} fill={colors.sageWave} />
          <Path d={hill} fill={colors.sageWave} />
        </Svg>
      ) : null}
    </View>
  );
}

/**
 * Bordo curvo tra la foto del piatto e la parte bianca della card: alto a sinistra (dove stanno etichetta e titolo),
 * scende con una S fino al punto più basso a circa due terzi, poi risale appena verso destra. Misurato colonna per
 * colonna sulla reference. Disegnato dal bordo fino in fondo con il colore della card, sopra la foto. È ancorato al
 * fondo della foto (va messo dentro il suo contenitore): la foto può crescere in altezza senza spostare la curva.
 */
export const CURVE = { top: 340, bottom: 480, photo: 468, content: 386 } as const;
export function PhotoCurve({ width }: { width: number }) {
  const k = width / 900;
  const d = 'M0,358 C110,344 196,346 282,392 C382,446 482,462 572,459 C682,456 762,432 900,437 L900,480 L0,480 Z';
  return (
    <View style={[styles.curve, { bottom: -(CURVE.bottom - CURVE.photo) * k, height: (CURVE.bottom - CURVE.top) * k }]} {...hidden}>
      <Svg width={width} height={(CURVE.bottom - CURVE.top) * k} viewBox={`0 ${CURVE.top} 900 ${CURVE.bottom - CURVE.top}`}>
        <Path d={d} fill={colors.card} />
      </Svg>
    </View>
  );
}

/**
 * Trattini arancioni «di gioia» (tre raggi a ventaglio) della reference: accanto a «Ciao!», sulla mano di Mina, sulla
 * foto e sopra le icone dei riquadri. `flip` li specchia (raggi verso sinistra).
 */
export function Sparkle({ size = 22, flip, style }: { size?: number; flip?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ width: size, height: size }, flip && styles.flip, style]} {...hidden}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d="M5.5 10.5 L3.8 2.6 M10.2 13.4 L16.4 7.6 M11.6 19.6 L19.8 19.1" stroke={brand.basket} strokeWidth={2.6} strokeLinecap="round" />
      </Svg>
    </View>
  );
}

/** Tratto arancione morbido sotto il sottotitolo del banner. */
export function Underline({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.underline, style]} {...hidden}>
      <Svg width="100%" height={8} viewBox="0 0 100 8" preserveAspectRatio="none">
        <Path d="M2 5.6 Q50 0.8 98 4.2" stroke={brand.basket} strokeWidth={2.6} strokeLinecap="round" fill="none" vectorEffect="non-scaling-stroke" />
      </Svg>
    </View>
  );
}

/** Onda bassa in fondo ai riquadri rapidi (settimana: pesca; spesa: salvia). */
export function TileWave({ color, height = 22 }: { color: string; height?: number }) {
  const [{ w }, onLayout] = useSize();
  return (
    <View style={[styles.wave, { height }]} onLayout={onLayout} {...hidden}>
      {w > 0 ? (
        <Svg width={w} height={height} viewBox={`0 0 ${w} ${height}`}>
          <Path d={`M0,${height * 0.45} C${w * 0.3},${height * 0.15} ${w * 0.62},${height * 0.62} ${w},${height * 0.2} L${w},${height} L0,${height} Z`} fill={color} />
        </Svg>
      ) : null}
    </View>
  );
}

/** Cestino arancione con le foglie (riga «Ingredienti»). */
export function BasketLeaves({ size = 40 }: { size?: number }) {
  return (
    <View style={{ width: size, height: size }} {...hidden}>
      <Svg width={size} height={size} viewBox="0 0 40 40">
        <Path d="M22 13 C22 7 25 4 30 3 C30 8 27 11 22 13 Z" fill={brand.sparkle} />
        <Path d="M22 13 C20 8 16 7 13 8 C15 12 18 13 22 13 Z" fill={colors.greenBright} />
        <Path d="M11 17 Q12 8 20 8 Q28 8 29 17" stroke={colors.greenDark} strokeWidth={2.4} fill="none" strokeLinecap="round" />
        <Path d="M4 16.5 H36 Q37.5 16.5 37 18 L33.6 33 Q33 36 30 36 H10 Q7 36 6.4 33 L3 18 Q2.5 16.5 4 16.5 Z" fill={brand.basket} />
        <Rect x="3" y="16.5" width="34" height="4" rx="2" fill={brand.basketShade} />
        <Path d="M13 24 V31 M20 24 V31 M27 24 V31" stroke={colors.white} strokeWidth={2.4} strokeLinecap="round" />
      </Svg>
    </View>
  );
}

/** Calendario verde con i quadratini (riquadro «La tua settimana»). */
export function CalendarMark({ size = 38 }: { size?: number }) {
  const cells = [12, 19, 26].flatMap((x) => [21, 28].map((y) => ({ x, y })));
  return (
    <View style={{ width: size, height: size }} {...hidden}>
      <Svg width={size} height={size} viewBox="0 0 40 40">
        <Rect x="3.5" y="6.5" width="33" height="30" rx="6" fill={colors.greenMist} stroke={colors.green} strokeWidth={2.6} />
        <Path d="M3.5 13 Q3.5 6.5 10 6.5 H30 Q36.5 6.5 36.5 13 V15 H3.5 Z" fill={brand.sparkle} />
        <Path d="M3.5 15 H36.5" stroke={colors.green} strokeWidth={2.2} />
        <Path d="M12 3.5 V9.5 M28 3.5 V9.5" stroke={colors.green} strokeWidth={2.8} strokeLinecap="round" />
        {cells.map((c) => (
          <Rect key={`${c.x}-${c.y}`} x={c.x - 2.6} y={c.y - 2.6} width={5.2} height={5.2} rx={1.4} fill={brand.sparkle} opacity={0.8} />
        ))}
      </Svg>
    </View>
  );
}

/** Carrello verde (riquadro «Lista della spesa»). */
export function CartMark({ size = 38 }: { size?: number }) {
  return (
    <View style={{ width: size, height: size }} {...hidden}>
      <Svg width={size} height={size} viewBox="0 0 40 40">
        <Path d="M10 11 H35 L32 25 H12.5 Z" fill={colors.sage} />
        <Path d="M2.5 6 H7.5 L12.5 25 H32 L35 11 H9.5" stroke={colors.green} strokeWidth={2.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M12.5 25 L11 30 H33" stroke={colors.green} strokeWidth={2.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M14 31.5 a3 3 0 1 0 0.01 0 Z M29 31.5 a3 3 0 1 0 0.01 0 Z" stroke={colors.green} strokeWidth={2.6} fill={colors.card} />
      </Svg>
    </View>
  );
}

/** Contenitore che misura la propria larghezza e la passa ai figli (forme in punti reali). */
export function Measure({ style, children }: { style?: StyleProp<ViewStyle>; children: (width: number) => ReactNode }) {
  const [{ w }, onLayout] = useSize();
  return (
    <View style={style} onLayout={onLayout}>
      {children(w)}
    </View>
  );
}

const styles = StyleSheet.create({
  // solo il fondo è ritagliato con gli angoli arrotondati: Mina, davanti, non viene mai tagliata
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 24, overflow: 'hidden' },
  curve: { position: 'absolute', left: 0, right: 0 },
  flip: { transform: [{ scaleX: -1 }] },
  underline: { height: 8 },
  wave: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
