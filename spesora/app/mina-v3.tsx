import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../src/theme/tokens';
import { Screen } from '../src/ui/Screen';
import { Text } from '../src/ui/Text';
import { MINA_V3_STATES, type MinaV3State } from '../src/ui/mascot/v3/clips';
import { MinaV3, MinaV3Pose } from '../src/ui/mascot/v3/MinaV3';
import { EXPRESSIONS, EXPRESSION_NAMES, POSES } from '../src/ui/mascot/v3/poses';
import { neutralParams } from '../src/ui/mascot/v3/rig';

/**
 * Laboratorio di Mina V3: prototipo isolato da approvare. Non è collegato da nessuna schermata e non sostituisce la
 * mascotte dell'app (Mina C resta ovunque fino all'approvazione).
 *   /mina-v3                      palco interattivo, pose, espressioni
 *   /mina-v3?stato=greeting       un solo stato sul palco
 *   &chef=1                       variante Mina Chef
 *   &lento=3                      rallentatore
 *   &regia=1                      tutte le animazioni in sequenza (per il video)
 *   &seq=greeting,thinking         solo alcune, in quest'ordine (con &regia=1)
 *   &solo=1                       solo il palco, senza comandi
 */
const LABELS: Record<MinaV3State, string> = {
  idle: 'Riposo',
  greeting: 'Saluto destro',
  greetingLeft: 'Saluto sinistro',
  pointingLeft: 'Indica a sinistra',
  pointingRight: 'Indica a destra',
  happy: 'Felice',
  thinking: 'Pensierosa',
  worried: 'Preoccupata',
  loading: 'Caricamento',
  success: 'Successo',
  tapReaction: 'Reazione al tocco',
  chef: 'Mina Chef',
};

/** Sequenza del video dimostrativo: stato e durata (s). */
const REEL: [MinaV3State, number][] = [
  ['idle', 3],
  ['greeting', 2.4],
  ['greetingLeft', 2.4],
  ['pointingRight', 2],
  ['pointingLeft', 2],
  ['happy', 2.2],
  ['thinking', 3],
  ['worried', 2.4],
  ['loading', 5],
  ['success', 2.2],
  ['tapReaction', 1.4],
  ['chef', 3.6],
  ['idle', 2],
];

const GALLERY: { label: string; params: ReturnType<typeof neutralParams> }[] = [
  { label: 'Neutra', params: POSES.neutra },
  { label: 'Saluto sinistro', params: POSES.salutoSinistra },
  { label: 'Saluto destro', params: POSES.salutoDestra },
  { label: 'Indica', params: POSES.indicaDestra },
  { label: 'Felice', params: POSES.felice },
  { label: 'Pensierosa', params: POSES.pensierosa },
  { label: 'Mina Chef', params: POSES.chef },
];

function query() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return new URLSearchParams();
  return new URLSearchParams(window.location.search);
}

export default function MinaV3Lab() {
  const q = query();
  const startState = (MINA_V3_STATES as string[]).includes(q.get('stato') ?? '') ? (q.get('stato') as MinaV3State) : 'idle';
  const reel = q.get('regia') === '1';
  const seq = (q.get('seq') ?? '').split(',').filter((x): x is MinaV3State => (MINA_V3_STATES as string[]).includes(x));
  const reelList: [MinaV3State, number][] = seq.length ? [...seq.map((st) => REEL.find((r) => r[0] === st) ?? ([st, 2.4] as [MinaV3State, number])), ['idle', 1.5]] : REEL;
  const solo = q.get('solo') === '1' || reel;
  const [state, setState] = useState<MinaV3State>(startState);
  const [chef, setChef] = useState(q.get('chef') === '1');
  const [slow, setSlow] = useState(Number(q.get('lento') ?? 1) || 1);
  const [still, setStill] = useState(false);
  const [replay, setReplay] = useState(0);

  // Sequenza automatica per il video (solo in questa pagina di prova).
  useEffect(() => {
    if (!reel) return;
    let i = 0;
    let timer: ReturnType<typeof setTimeout>;
    const next = () => {
      const [st, sec] = reelList[i % reelList.length];
      setState(st);
      setReplay((n) => n + 1);
      i += 1;
      if (i < reelList.length) timer = setTimeout(next, sec * 1000 * slow);
    };
    timer = setTimeout(next, 600);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- la sequenza si legge una volta dall'indirizzo
  }, [reel, slow]);

  const choose = (s: MinaV3State) => {
    setState(s);
    setReplay((n) => n + 1);
  };

  return (
    <Screen edges={['bottom']} reveal={false}>
      <Stack.Screen options={{ title: 'Mina V3 · prototipo' }} />
      <View style={[styles.stage, solo && styles.stageSolo]}>
        <MinaV3 state={state} variant={chef ? 'chef' : 'standard'} size={solo ? 300 : 240} replayKey={replay} timeScale={slow} reducedMotion={still} accessibilityLabel="Mina" />
        <Text variant="heading" color={colors.ink} style={styles.caption} testID="mina-v3-stato">
          {LABELS[state]}
          {chef && state !== 'chef' ? ' · Chef' : ''}
        </Text>
      </View>
      {!solo && (
        <>
          <View style={styles.row}>
            {MINA_V3_STATES.map((s) => (
              <Chip key={s} label={LABELS[s]} active={s === state} onPress={() => choose(s)} />
            ))}
          </View>
          <View style={styles.row}>
            <Chip label="Variante Chef" active={chef} onPress={() => setChef((c) => !c)} />
            <Chip label="Rallenta ×3" active={slow > 1} onPress={() => setSlow((v) => (v > 1 ? 1 : 3))} />
            <Chip label="Riduci movimento" active={still} onPress={() => setStill((v) => !v)} />
            <Chip label="Ripeti" active={false} onPress={() => setReplay((n) => n + 1)} />
          </View>
          <Text variant="heading" color={colors.ink} style={styles.section}>
            Pose
          </Text>
          <View style={styles.grid}>
            {GALLERY.map((g) => (
              <View key={g.label} style={styles.cell}>
                <MinaV3Pose params={g.params} size={120} />
                <Text variant="small" color={colors.inkSoft} style={styles.label}>
                  {g.label}
                </Text>
              </View>
            ))}
          </View>
          <Text variant="heading" color={colors.ink} style={styles.section}>
            Espressioni
          </Text>
          <View style={styles.grid}>
            {EXPRESSION_NAMES.map((e) => (
              <View key={e} style={styles.cell}>
                <MinaV3Pose params={{ ...neutralParams(), face: EXPRESSIONS[e] }} size={96} />
                <Text variant="small" color={colors.inkSoft} style={styles.label}>
                  {e}
                </Text>
              </View>
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onPress} style={[styles.chip, active && styles.chipOn]}>
      <Text variant="small" color={active ? colors.white : colors.ink} style={styles.label}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stage: { alignItems: 'center', paddingTop: space.xl, paddingBottom: space.md, gap: space.md },
  stageSolo: { paddingTop: 70, paddingBottom: 40 },
  caption: { marginTop: space.lg },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm, paddingHorizontal: space.md, marginTop: space.sm },
  chip: { paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.pill, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  chipOn: { backgroundColor: colors.green, borderColor: colors.green },
  section: { marginTop: space.xl, marginBottom: space.sm, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.md, paddingHorizontal: space.md },
  cell: { alignItems: 'center', gap: space.xs, paddingVertical: space.md, paddingHorizontal: space.sm, backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line },
  label: { fontWeight: '700' },
});
