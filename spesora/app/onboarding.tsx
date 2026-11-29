import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { addDays, rangeDays, toIsoLocal, weekdayOf, weekdayShort } from '../src/core/domain/dates';
import { generatePlan, type PlannerOutput } from '../src/core/domain/planner';
import { parseProfile } from '../src/core/domain/profile';
import { hashString } from '../src/core/domain/random';
import { toMilli } from '../src/core/domain/quantity';
import { requestPermission } from '../src/core/notifications/NotificationScheduler';
import { catalogIndex, useApp } from '../src/features/app/AppProvider';
import { PLAN_DAYS } from '../src/features/app/SpesoraService';
import { newDraft, pantryItems, restoreDraft, type OnboardingDraft } from '../src/features/onboarding/draft';
import { moveProgress, PREVIEW_ID, readProgress, resumeStep, type OnboardingProgress } from '../src/features/onboarding/progress';
import { ONBOARDING_STEPS as STEPS, PREVIEW_STEP } from '../src/features/onboarding/registry';
import { useT } from '../src/i18n';
import { recipeName } from '../src/i18n/content';
import { MEAL_LABELS } from '../src/i18n/labels';
import { colors, radius, space } from '../src/theme/tokens';
import { Reveal } from '../src/ui/Reveal';
import { LOADER_TEXT, withLoader } from '../src/ui/loader/loaderBus';
import { MinaMascot, type MinaPose } from '../src/ui/mascot/Mina';
import { RATIO } from '../src/ui/mascot/minaC/art';
import { BackCircle, SegmentProgress } from '../src/ui/mina/choices';
import { DayBadge, InfoToggle, InlineError, InfoNote, ListCard, ListRow, MascotStage } from '../src/ui/mina/kit';
import { RecipeImage } from '../src/ui/RecipeImage';
import { Button } from '../src/ui/Button';
import { Text } from '../src/ui/Text';

/*
 * Questionario (telefoni 3 e 4 del riferimento) e anteprima del piano (telefono 5).
 * Percorso V2 (docs/personalizzazione/MAPPA_DOMANDE.md): 14 passi, 5 facoltativi, salvataggio a ogni modifica.
 * I progressi si salvano per id del passo e si riprendono anche dopo un aggiornamento dell'app (progress.ts).
 * La barra in alto ha un segmento per fase. Alla fine il caricamento con Mina Chef dura quanto il calcolo vero
 * del piano (nessuna attesa aggiunta), poi l'anteprima e l'abbonamento.
 */

/** Fasi della barra di avanzamento: gruppi di passi (id) e, per ultima, l'anteprima. */
const PHASES: string[][] = [
  ['lingua', 'persone', 'pasti', 'dieta'],
  ['esclusioni', 'non-graditi', 'cucine', 'priorita'],
  ['tempo', 'cucina', 'spesa', 'budget'],
  ['dispensa', 'notifiche'],
];
const BAR_SEGMENTS = PHASES.length + 1;

/** I progressi si salvano per id del passo (mai solo per numero): vedi src/features/onboarding/progress.ts. */
const STEP_IDS = STEPS.map((s) => s.id);
const idAt = (index: number) => STEPS[index]?.id ?? PREVIEW_ID;
const indexOf = (id: string) => (id === PREVIEW_ID ? PREVIEW_STEP : Math.max(0, STEP_IDS.indexOf(id)));

function progressOf(stepId: string): { phase: number; within: number } {
  const phase = Math.max(0, PHASES.findIndex((p) => p.includes(stepId)));
  const ids = PHASES[phase];
  return { phase, within: (ids.indexOf(stepId) + 1) / ids.length };
}

/** Mina compare solo in alcuni passi (momenti scelti), grande e senza fumetto. */
const MINA_MAX = 180;
const MINA_MIN = 96;

const STEP_MINA: Record<string, MinaPose> = {
  lingua: 'wave',
  persone: 'shopping',
  pasti: 'happy',
  spesa: 'shopping',
  budget: 'savings',
  notifiche: 'reminder',
};

export default function Onboarding() {
  // ridisegna al cambio di lingua (primo passo): titolo, testi e pulsanti seguono subito la lingua scelta
  const { t } = useT();
  const { snapshot, service, run } = useApp();
  const [initial] = useState(() => (snapshot?.onboarding && !snapshot.onboarding.completed ? snapshot.onboarding : null));
  const [draft, setDraftState] = useState<OnboardingDraft>(() => (initial ? restoreDraft(initial.draft) : newDraft()));
  // ripresa: il passo salvato se esiste ancora, altrimenti il primo senza risposta (anche dopo un aggiornamento)
  const [start] = useState<OnboardingProgress>(() => {
    const saved = readProgress(initial, STEP_IDS[0]);
    return { ...saved, current: resumeStep(saved, STEP_IDS) };
  });
  const [progress, setProgress] = useState(start);
  const [step, setStep] = useState(() => indexOf(start.current));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // piano dell'anteprima, calcolato durante il caricamento (undefined = da calcolare all'apertura)
  const [planned, setPlanned] = useState<PlannerOutput | null | undefined>(undefined);

  const setDraft = (fn: (d: OnboardingDraft) => OnboardingDraft) => {
    setError(null);
    setDraftState(fn);
  };

  // Salvataggio progressivo: ogni modifica e ogni passo vengono memorizzati.
  useEffect(() => {
    const handle = setTimeout(() => void service?.saveOnboardingStep(draft, step, progress).catch(() => undefined), 250);
    return () => clearTimeout(handle);
  }, [draft, step, progress, service]);

  const def = STEPS[step];
  // direzione del passaggio: avanti il passo nuovo entra da destra, indietro da sinistra
  const [dir, setDir] = useState<'left' | 'right'>('right');
  // Mina in fondo alla domanda: grande quando c'è posto, più piccola sugli schermi bassi, assente se non ci sta
  // intera (mai tagliata dal pulsante in basso). Si misurano l'area visibile e il blocco domanda+risposte.
  const [viewH, setViewH] = useState(0);
  const [topH, setTopH] = useState(0);
  const onView = (e: LayoutChangeEvent) => setViewH(e.nativeEvent.layout.height);
  const onTop = (e: LayoutChangeEvent) => setTopH(e.nativeEvent.layout.height);
  const go = (next: number) => {
    setError(null);
    const to = Math.max(0, Math.min(PREVIEW_STEP, next));
    setDir(to >= step ? 'right' : 'left');
    setProgress((p) => moveProgress(p, idAt(step), idAt(to), to > step));
    setStep(to);
  };
  const back = () => {
    if (step > 0) go(step - 1);
    else if (router.canGoBack()) router.back();
    else router.replace('/benvenuto');
  };

  const next = async () => {
    if (!def) return;
    const problem = def.validate?.(draft) ?? null;
    if (problem) {
      setError(problem);
      return;
    }
    if (def.id === 'notifiche' && (draft.notifications.mealReminders || draft.notifications.shoppingReminders || draft.notifications.planEndReminder)) {
      setBusy(true);
      await requestPermission(); // se negato, l'app continua a funzionare senza avvisi
      setBusy(false);
    }
    if (step + 1 >= PREVIEW_STEP) {
      // la settimana viene composta davvero mentre Mina Chef mescola: il caricamento dura quanto il calcolo
      let result: PlannerOutput | null;
      try {
        result = await withLoader(LOADER_TEXT.firstWeek, async () => previewPlan(draft));
      } catch {
        setError(t('ui:loader.timeout'));
        return;
      }
      setPlanned(result);
      go(step + 1);
      return;
    }
    go(step + 1);
  };

  // conferma: salva profilo, dispensa, promemoria e il piano (stesso motore e stesso seme dell'anteprima),
  // poi la schermata dell'abbonamento (che con gli acquisti spenti lascia entrare)
  const finish = async () => {
    setBusy(true);
    const ok = await run(async (s, today) => {
      await s.completeOnboarding(draft.profile, pantryItems(draft), draft.notifications, today, minutesNow());
      await s.updateNotificationSettings(draft.notifications, true);
      return true;
    });
    setBusy(false);
    if (ok) router.replace('/abbonamento?da=questionario');
  };

  if (step >= PREVIEW_STEP) {
    return (
      <Preview
        draft={draft}
        planned={planned}
        busy={busy}
        onBack={() => {
          setPlanned(undefined);
          go(STEPS.length - 1);
        }}
        onConfirm={finish}
      />
    );
  }

  const reaction = def.react?.(draft) ?? null;
  const pose = reaction?.pose ?? STEP_MINA[def.id];
  const { phase, within } = progressOf(def.id);
  const last = step === STEPS.length - 1;
  const label = last ? t('action.continue') : def.optional && isEmptyOptional(def.id, draft) ? t('action.skip') : t('action.next');
  const room = viewH - topH - (space.lg + space.xl) - space.lg - space.lg - space.sm - (reaction ? 48 : 0);
  const minaSize = viewH > 0 && topH > 0 ? Math.min(MINA_MAX, Math.floor(room / RATIO)) : MINA_MAX;
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.top}>
        <View style={styles.bar}>
          <SegmentProgress phases={BAR_SEGMENTS} phase={phase} within={within} label={t('onboarding:progress.question', { current: step + 1, total: STEPS.length })} />
        </View>
      </View>
      <ScrollView contentContainerStyle={[styles.content, styles.grow]} keyboardShouldPersistTaps="handled" onLayout={onView}>
        {/* il passo nuovo scivola dentro dalla direzione del movimento; la barra resta ferma. Domanda e risposte in
            alto, Mina in basso sul suo «palco» salvia: la pagina è composta su tutta l'altezza, senza un vuoto sotto */}
        <Reveal key={step} from={dir} style={[styles.stepBody, styles.fill]}>
          <View style={styles.stepTop} onLayout={onTop}>
          <Text variant="screen" center accessibilityRole="header" style={styles.question}>
            {def.title}
          </Text>
          {def.subtitle ? (
            <Text variant="body" color={colors.inkSoft} center>
              {def.subtitle}
            </Text>
          ) : null}
          {def.tip && !reaction ? (
            <View style={styles.center}>
              <InfoToggle text={def.tip} />
            </View>
          ) : null}
          <def.Component draft={draft} setDraft={setDraft} />
          {error ? <InlineError text={error} /> : null}
          </View>
          {pose && minaSize >= MINA_MIN ? (
            <View style={styles.mina} testID="mina-stage">
              {reaction ? (
                <Text variant="small" color={colors.inkSoft} center style={styles.reaction}>
                  {reaction.tip}
                </Text>
              ) : null}
              <MascotStage width={Math.round(minaSize * 1.28)} height={Math.round(minaSize * 0.31)}>
                <MinaMascot pose={pose} size={minaSize} animated idle interactive replayKey={reaction ? reaction.tip : def.id} />
              </MascotStage>
            </View>
          ) : null}
        </Reveal>
      </ScrollView>
      <View style={styles.footer}>
        <BackCircle onPress={back} label={step > 0 ? t('onboarding:nav.prev') : t('onboarding:nav.welcome')} />
        <Button label={label} iconRight="arrow-forward" size="large" onPress={next} loading={busy} style={styles.mainBtn} />
      </View>
    </SafeAreaView>
  );
}

function minutesNow(): number {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

function isEmptyOptional(id: string, d: OnboardingDraft): boolean {
  if (id === 'esclusioni') return d.profile.excludedAllergens.length === 0 && d.profile.excludedIngredientIds.length === 0;
  if (id === 'non-graditi') return d.profile.dislikedIngredientIds.length === 0;
  if (id === 'gusti') return d.profile.tastes.likes.length === 0 && d.profile.tastes.weekStyles.length === 0;
  if (id === 'priorita') return !d.profile.priorities.primary;
  if (id === 'budget') return d.profile.budget.amountCents === null;
  if (id === 'dispensa') return Object.keys(d.pantry).length === 0;
  return false;
}

/** Quanti giorni mostrare subito nell'anteprima (gli altri a richiesta). */
const PREVIEW_DAYS = 3;

/** Piano dell'anteprima: stesso motore e stesso seme usati alla conferma. Null se le risposte non sono valide. */
function previewPlan(draft: OnboardingDraft): PlannerOutput | null {
  const today = toIsoLocal(new Date());
  try {
    const profile = parseProfile(draft.profile);
    const pantry = new Map(Object.entries(draft.pantry).filter(([, v]) => v !== null).map(([k, v]) => [k, toMilli(v as number)]));
    return generatePlan({ profile, catalog: catalogIndex, startDate: today, days: PLAN_DAYS, pantry, history: [], favorites: new Set(), seed: hashString(`spesora|${today}`), skipFirstDayBefore: minutesNow() });
  } catch {
    return null;
  }
}

/** Anteprima reale (telefono 5): lo stesso motore e lo stesso seme usati alla conferma. */
function Preview({ draft, planned, busy, onBack, onConfirm }: { draft: OnboardingDraft; planned: PlannerOutput | null | undefined; busy: boolean; onBack: () => void; onConfirm: () => void }) {
  const { t } = useT();
  const today = toIsoLocal(new Date());
  const [all, setAll] = useState(false);
  const short = useWindowDimensions().height < 720;
  // riaprendo l'app sull'anteprima il piano si ricalcola qui
  const result = useMemo(() => (planned !== undefined ? planned : previewPlan(draft)), [planned, draft]);
  const days = result ? rangeDays(today, PLAN_DAYS).filter((d) => result.meals.some((m) => m.date === d)) : [];
  // sugli schermi bassi 2 giorni invece di 3, così Mina e la nota sotto restano interi sopra il pulsante
  const preview = short ? PREVIEW_DAYS - 1 : PREVIEW_DAYS;
  const shown = all ? days : days.slice(0, preview);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.top}>
        <View style={styles.bar}>
          <SegmentProgress phases={BAR_SEGMENTS} phase={BAR_SEGMENTS - 1} within={0.5} label={t('onboarding:preview.progress')} />
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.stepBody}>
          <View>
            <Text variant="screen" center accessibilityRole="header" style={styles.question}>
              {t('onboarding:preview.title')}
            </Text>
            <Text variant="body" color={colors.inkSoft} center>
              {t('onboarding:preview.subtitle')}
            </Text>
          </View>
          {!result ? <InlineError text={t('onboarding:preview.invalid')} /> : null}
          {result && result.issues.length > 0 ? <InfoNote tone="warning" text={t('onboarding:preview.issues', { count: result.issues.length, message: result.issues[0].message })} /> : null}
          <View style={styles.days}>
            {shown.map((date, i) => {
              const meals = result!.meals.filter((m) => m.date === date);
              const main = meals.find((m) => m.mealType === 'cena') ?? meals.find((m) => m.mealType === 'pranzo') ?? meals[0];
              const recipe = catalogIndex.recipe(main.recipeId);
              const others = meals.filter((m) => m !== main);
              return (
                <Reveal key={date} index={i} style={styles.dayRow}>
                  <DayBadge weekday={capitalizeShort(weekdayShort(weekdayOf(date)))} day={String(Number(date.slice(8)))} size={62} />
                  <ListCard style={styles.flex}>
                    <ListRow
                      left={recipe ? <RecipeImage variant="thumb" recipe={recipe} rounded={radius.md} aspectRatio={1} style={styles.thumb} /> : undefined}
                      title={recipe ? recipeName(recipe) : ''}
                      subtitle={others.length > 0 ? t('onboarding:preview.moreMeals', { meal: MEAL_LABELS[main.mealType], count: others.length }) : MEAL_LABELS[main.mealType]}
                      onPress={recipe ? () => router.push(`/ricetta/${recipe.id}`) : undefined}
                      accessibilityLabel={`${date}: ${meals
                        .map((m) => {
                          const r = catalogIndex.recipe(m.recipeId);
                          return `${MEAL_LABELS[m.mealType]} ${r ? recipeName(r) : ''}`;
                        })
                        .join(', ')}`}
                    />
                  </ListCard>
                </Reveal>
              );
            })}
          </View>
          {days.length > preview ? (
            <Button kind="ghost" compact label={all ? t('onboarding:preview.showLess') : t('onboarding:preview.showAll', { days: days.length })} icon={all ? 'chevron-up' : 'chevron-down'} onPress={() => setAll((a) => !a)} />
          ) : null}
          <MascotStage width={short ? 170 : 220} height={short ? 42 : 54} style={styles.mina}>
            <MinaMascot pose="success" size={short ? 116 : 150} animated idle interactive accessibilityLabel={t('onboarding:preview.minaA11y')} />
          </MascotStage>
          <Text variant="small" color={colors.inkSoft} center>
            {t('onboarding:preview.range', { from: shortDate(today), to: shortDate(addDays(today, PLAN_DAYS - 1)) })}
          </Text>
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <BackCircle onPress={onBack} label={t('onboarding:preview.edit')} />
        <Button label={t('onboarding:preview.proceed')} iconRight="arrow-forward" size="large" onPress={onConfirm} loading={busy} disabled={!result || result.meals.length === 0} style={styles.mainBtn} />
      </View>
    </SafeAreaView>
  );
}

const capitalizeShort = (s: string) => s.charAt(0).toUpperCase() + s.slice(1, 3);
const shortDate = (d: string) => `${Number(d.slice(8))}/${Number(d.slice(5, 7))}`;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.desk },
  flex: { flex: 1 },
  center: { alignItems: 'center' },
  top: { paddingTop: space.md, paddingBottom: space.sm, alignItems: 'center' },
  bar: { width: '62%', maxWidth: 260 },
  content: { paddingHorizontal: space.lg, paddingTop: space.lg, paddingBottom: space.xl, width: '100%', maxWidth: 560, alignSelf: 'center' },
  stepBody: { gap: space.lg },
  grow: { flexGrow: 1 },
  fill: { flexGrow: 1, justifyContent: 'space-between' },
  stepTop: { gap: space.xl },
  question: { fontSize: 30, lineHeight: 36, marginTop: space.sm },
  mina: { alignItems: 'center', marginTop: space.lg, gap: space.sm, paddingBottom: space.sm },
  reaction: { maxWidth: 300 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.lg, paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: space.md, width: '100%', maxWidth: 560, alignSelf: 'center' },
  mainBtn: { flex: 1, maxWidth: 260 },
  days: { gap: space.md },
  dayRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  thumb: { width: 56, height: 56 },
});
