import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { CUISINE_MEALS } from '../../core/domain/meta';
import { cuisineCoverage } from '../../core/domain/planner';
import { prioritiesOf, rhythmDays, rhythmOf, weeklyBudgetCents } from '../../core/domain/profile';
import { parseUserQty } from '../../core/domain/quantity';
import { CUISINE_FAMILIES, EQUIPMENT, PRIORITIES, SHOPPING_RHYTHMS, SKILLS, type CuisineFamily, type Priority, type UserProfile } from '../../core/domain/types';
import { lazyLabels, t as translate, useT } from '../../i18n';
import { EQUIPMENT_LABELS } from '../../i18n/labels';
import { colors, radius, space, TOUCH } from '../../theme/tokens';
import { Chip, ChipGroup } from '../../ui/Chip';
import { InfoNote, InfoToggle } from '../../ui/mina/kit';
import { SectionTitle } from '../../ui/Row';
import { Text } from '../../ui/Text';
import { catalogIndex } from '../app/AppProvider';
import type { OnboardingDraft } from './draft';
import { ShoppingDaysStep, type StepProps } from './steps';

/*
 * Passi nuovi del questionario V2: cucine, priorità, esperienza in cucina, ritmo della spesa e budget rapido.
 * Usano gli stessi controlli degli altri passi (chip, note, sezioni): nessun elemento grafico nuovo.
 */

export const CUISINE_LABELS = lazyLabels(CUISINE_FAMILIES, (k) => `onboarding:cuisine.${k}`);
export const PRIORITY_LABELS = lazyLabels(PRIORITIES, (k) => `onboarding:priority.${k}`);
export const SKILL_LABELS = lazyLabels(SKILLS, (k) => `onboarding:kitchen.skill.${k}`);
export const RHYTHM_LABELS = lazyLabels(SHOPPING_RHYTHMS, (k) => `onboarding:shopping.rhythm.${k}`);

const setProfile = (setDraft: StepProps['setDraft'], fn: (p: UserProfile) => UserProfile) => setDraft((d) => ({ ...d, profile: fn(d.profile) }));
const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

/** Pranzi e cene della settimana: quante ricette servono senza ripetizioni. */
function mainSlots(p: UserProfile): number {
  return p.mealTypes.filter((m) => CUISINE_MEALS.includes(m)).length * 7;
}

/**
 * Cucine con ricette nel catalogo (le altre non compaiono) e ricette adatte alla scelta attuale. Nel Profilo contano
 * solo le ricette che stanno nel giorno con più tempo: una cucina le cui ricette non stanno mai nel tempo non è adatta.
 */
export function cuisineChoice(p: UserProfile, inProfile = false) {
  const coverage = cuisineCoverage(p, catalogIndex, inProfile ? Math.max(...p.days.map((d) => d.maxMinutes)) : Infinity);
  // una cucina senza ricette adatte a questo profilo non compare (resta visibile solo se era già scelta, per toglierla)
  const shown = CUISINE_FAMILIES.filter((c) => coverage[c].total > 0 && (coverage[c].compatible > 0 || p.cuisines.includes(c)));
  const chosen = p.cuisines.length === 0 ? shown : p.cuisines.filter((c) => shown.includes(c));
  const compatible = chosen.reduce((n, c) => n + coverage[c].compatible, 0);
  return { coverage, shown, compatible, slots: mainSlots(p) };
}

export function validateCuisines(d: OnboardingDraft, inProfile = false): string | null {
  if (d.profile.cuisines.length === 0 || !d.profile.mealTypes.some((m) => CUISINE_MEALS.includes(m))) return null;
  return cuisineChoice(d.profile, inProfile).compatible === 0 ? translate('onboarding:cuisines.invalid') : null;
}

export function CuisineStep({ draft, setDraft, inProfile }: StepProps) {
  const { t } = useT();
  const p = draft.profile;
  const { coverage, shown, compatible, slots } = cuisineChoice(p, inProfile);
  const onlyBreakfast = slots === 0;
  return (
    <View style={styles.gap}>
      <ChipGroup>
        <Chip label={t('onboarding:cuisines.all')} selected={p.cuisines.length === 0} onPress={() => setProfile(setDraft, (q) => ({ ...q, cuisines: [] }))} />
        {shown.map((c) => (
          <Chip
            key={c}
            tone="peach"
            label={t('onboarding:cuisines.option', { name: CUISINE_LABELS[c], n: coverage[c].compatible })}
            accessibilityHint={t('onboarding:cuisines.recipes', { count: coverage[c].compatible })}
            selected={p.cuisines.includes(c)}
            onPress={() => setProfile(setDraft, (q) => ({ ...q, cuisines: toggle(q.cuisines, c as CuisineFamily) }))}
          />
        ))}
      </ChipGroup>
      {onlyBreakfast ? (
        <InfoNote text={t('onboarding:cuisines.noMain')} />
      ) : p.cuisines.length === 0 ? (
        // nessuna cucina scelta = predefinito esplicito: tutte le cucine con ricette adatte, mai un filtro vuoto
        <Text variant="small" color={colors.inkSoft}>
          {t('onboarding:cuisines.allAvailable', { count: compatible })}
        </Text>
      ) : compatible > 0 && compatible < slots ? (
        <InfoNote tone="warning" text={t('onboarding:cuisines.few', { count: compatible })} />
      ) : compatible > 0 ? (
        <Text variant="small" color={colors.inkSoft}>
          {t('onboarding:cuisines.available', { count: compatible })}
        </Text>
      ) : null}
      <InfoToggle label={t('onboarding:cuisines.howLabel')} text={t('onboarding:cuisines.howText')} />
    </View>
  );
}

export function PrioritiesStep({ draft, setDraft }: StepProps) {
  const { t } = useT();
  // chi aggiorna l'app trova già le risposte di prima (stile della settimana, obiettivo dei pasti)
  const cur = prioritiesOf(draft.profile);
  const set = (primary: Priority | null, secondary: Priority | null) =>
    setProfile(setDraft, (q) => ({ ...q, priorities: { primary, secondary: secondary === primary ? null : secondary } }));
  return (
    <View style={styles.gap}>
      <SectionTitle>{t('onboarding:priorities.primary')}</SectionTitle>
      <ChipGroup>
        {PRIORITIES.map((k) => (
          <Chip key={k} label={PRIORITY_LABELS[k]} selected={cur.primary === k} onPress={() => set(cur.primary === k ? null : k, cur.secondary)} />
        ))}
      </ChipGroup>
      {cur.primary ? (
        <>
          <SectionTitle>{t('onboarding:priorities.secondary')}</SectionTitle>
          <ChipGroup>
            {PRIORITIES.filter((k) => k !== cur.primary).map((k) => (
              <Chip key={k} tone="peach" label={PRIORITY_LABELS[k]} selected={cur.secondary === k} onPress={() => set(cur.primary, cur.secondary === k ? null : k)} />
            ))}
          </ChipGroup>
        </>
      ) : null}
      <InfoToggle label={t('onboarding:priorities.howLabel')} text={t('onboarding:priorities.howText')} />
    </View>
  );
}

export function KitchenStep({ draft, setDraft }: StepProps) {
  const { t } = useT();
  const p = draft.profile;
  return (
    <View style={styles.gap}>
      <SectionTitle>{t('onboarding:kitchen.skillTitle')}</SectionTitle>
      <ChipGroup>
        {SKILLS.map((s) => (
          <Chip key={s} label={SKILL_LABELS[s]} selected={p.skill === s} onPress={() => setProfile(setDraft, (q) => ({ ...q, skill: s }))} />
        ))}
      </ChipGroup>
      <Text variant="small" color={colors.inkSoft}>
        {t(`onboarding:kitchen.skillNote.${p.skill}`)}
      </Text>
      <SectionTitle>{t('onboarding:equipment.title')}</SectionTitle>
      <ChipGroup>
        {EQUIPMENT.map((e) => (
          <Chip key={e} label={EQUIPMENT_LABELS[e]} selected={p.equipment.includes(e)} onPress={() => setProfile(setDraft, (q) => ({ ...q, equipment: toggle(q.equipment, e) }))} />
        ))}
      </ChipGroup>
      <InfoNote text={t('onboarding:equipment.note')} />
    </View>
  );
}

export function ShoppingStep({ draft, setDraft }: StepProps) {
  const { t } = useT();
  const rhythm = rhythmOf(draft.profile);
  return (
    <View style={styles.gap}>
      <ChipGroup>
        {SHOPPING_RHYTHMS.map((r) => (
          <Chip
            key={r}
            label={RHYTHM_LABELS[r]}
            selected={rhythm === r}
            onPress={() => {
              const days = rhythmDays(r);
              setDraft((d) => ({ ...d, shoppingFrequency: days.length, profile: { ...d.profile, shoppingRhythm: r, shoppingDays: days } }));
            }}
          />
        ))}
      </ChipGroup>
      <SectionTitle>{t('onboarding:shopping.days')}</SectionTitle>
      <ShoppingDaysStep draft={draft} setDraft={setDraft} />
      {rhythm === 'variabile' ? <InfoNote text={t('onboarding:shopping.variableNote')} /> : null}
    </View>
  );
}

const QUICK_AMOUNTS = [30, 50, 70, 100];

/** Budget nel questionario: solo un importo settimanale facoltativo. Modo, periodo, ambito e negozio sono nel Profilo. */
export function BudgetQuickStep({ draft, setDraft }: StepProps) {
  const { t } = useT();
  const p = draft.profile;
  const b = p.budget;
  const [text, setText] = useState(b.amountCents === null ? '' : String(b.amountCents / 100).replace('.', ','));
  const parsed = parseUserQty(text);
  const invalid = text.trim() !== '' && (parsed === null || parsed < 1);
  const setAmount = (cents: number | null) =>
    setProfile(setDraft, (q) => {
      const mode: UserProfile['budget']['mode'] = cents === null ? 'off' : q.budget.mode === 'off' ? 'limite' : q.budget.mode;
      const budget = { ...q.budget, mode, amountCents: cents, period: 'settimana' as const };
      return { ...q, budget, weeklyBudgetCents: weeklyBudgetCents(budget) };
    });
  const meals = p.mealTypes.length * 7;
  return (
    <View style={styles.gap}>
      <ChipGroup>
        <Chip
          label={t('onboarding:budget.none')}
          selected={b.amountCents === null}
          onPress={() => {
            setText('');
            setAmount(null);
          }}
        />
        {QUICK_AMOUNTS.map((v) => (
          <Chip
            key={v}
            tone="peach"
            label={`${v} €`}
            selected={b.amountCents === v * 100}
            onPress={() => {
              setText(String(v));
              setAmount(v * 100);
            }}
          />
        ))}
      </ChipGroup>
      <TextInput
        value={text}
        onChangeText={(v) => {
          setText(v);
          const n = parseUserQty(v);
          setAmount(v.trim() === '' || n === null || n < 1 ? null : Math.round(n * 100));
        }}
        placeholder={t('onboarding:budget.placeholderWeek')}
        placeholderTextColor={colors.inkSoft}
        keyboardType="decimal-pad"
        style={styles.input}
        accessibilityLabel={t('onboarding:budget.amountA11y')}
      />
      {invalid ? (
        <Text variant="small" color={colors.danger}>
          {t('onboarding:budget.invalid')}
        </Text>
      ) : null}
      <Text variant="small" color={colors.inkSoft}>
        {t('onboarding:budget.forWhom', { people: t('onboarding:budget.people', { count: p.servings }), meals: t('onboarding:budget.meals', { count: meals }) })}
      </Text>
      <InfoNote text={t('onboarding:budget.notGuarantee')} />
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: space.md },
  input: {
    minHeight: TOUCH + 4,
    borderWidth: 1.5,
    borderColor: colors.lineStrong,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.paper,
  },
});
