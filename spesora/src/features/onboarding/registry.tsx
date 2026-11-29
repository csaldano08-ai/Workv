import type { ComponentType } from 'react';
import type { OnboardingDraft } from './draft';
import {
  AllergenStep,
  BudgetStep,
  DietStep,
  DislikeStep,
  LanguageStep,
  MealsStep,
  NotificationsStep,
  PantryStep,
  PeopleStep,
  TimeStep,
  TimesStep,
  type StepProps,
} from './steps';
import { PortionProfileStep, QuantitiesStep, TastesStep } from './stepsPersonal';
import { BudgetQuickStep, CuisineStep, KitchenStep, PrioritiesStep, ShoppingStep, validateCuisines } from './stepsV2';
import type { MinaPose } from '../../ui/mascot/Mina';
import { t } from '../../i18n';
import { ONBOARDING_FLOW } from './progress';

export interface StepDef {
  id: string;
  title: string;
  subtitle?: string;
  Component: ComponentType<StepProps>;
  optional?: boolean;
  /** Messaggio di errore se il passo non è valido, altrimenti null. */
  /** `inProfile`: modifica dal Profilo, con tutte le risposte già date. */
  validate?: (d: OnboardingDraft, inProfile?: boolean) => string | null;
  /** Modificabile dalle Impostazioni. */
  editable?: boolean;
  /** Frase di Mina mostrata nel passo. */
  tip?: string;
  pose?: MinaPose;
  /** Reazione di Mina alle scelte già fatte nel passo (posa e frase); assente = usa `tip`/`pose`. */
  react?: (d: OnboardingDraft) => { pose: MinaPose; tip: string } | null;
  /** Funzione di personalizzazione avanzata (Mina Plus in futuro; oggi disponibile a tutti). */
  premium?: boolean;
  /** Fa parte del questionario iniziale (predefinito: sì). I passi con `false` si trovano solo nel Profilo. */
  onboarding?: boolean;
}

export const STEPS: StepDef[] = [
  {
    id: 'lingua',
    get title() {
      return t('language:title');
    },
    get subtitle() {
      return t('language:subtitle');
    },
    Component: LanguageStep,
    pose: 'wave',
    get tip() {
      return t('language:tip');
    },
  },
  {
    id: 'persone',
    get title() {
      return t('onboarding:people.title');
    },
    Component: PeopleStep,
    editable: true,
    pose: 'wave',
    get tip() {
      return t('onboarding:people.tip');
    },
  },
  {
    id: 'pasti',
    get title() {
      return t('onboarding:meals.title');
    },
    get subtitle() {
      return t('onboarding:meals.subtitle');
    },
    Component: MealsStep,
    editable: true,
    validate: (d) => (d.profile.mealTypes.length === 0 ? t('onboarding:meals.invalid') : null),
  },
  {
    id: 'dieta',
    get title() {
      return t('onboarding:diet.title');
    },
    Component: DietStep,
    editable: true,
  },
  {
    id: 'esclusioni',
    get title() {
      return t('onboarding:exclusions.title');
    },
    get subtitle() {
      return t('onboarding:exclusions.subtitle');
    },
    Component: AllergenStep,
    optional: true,
    editable: true,
    react: (d) => (d.profile.excludedAllergens.length + d.profile.excludedIngredientIds.length > 0 ? { pose: 'thinking', tip: t('onboarding:exclusions.react') } : null),
  },
  {
    id: 'non-graditi',
    get title() {
      return t('onboarding:dislikes.title');
    },
    get subtitle() {
      return t('onboarding:dislikes.subtitle');
    },
    Component: DislikeStep,
    optional: true,
    editable: true,
    react: (d) => (d.profile.dislikedIngredientIds.length > 0 ? { pose: 'happy', tip: t('onboarding:dislikes.react') } : null),
  },
  {
    id: 'cucine',
    get title() {
      return t('onboarding:cuisines.title');
    },
    get subtitle() {
      return t('onboarding:cuisines.subtitle');
    },
    Component: CuisineStep,
    editable: true,
    validate: validateCuisines,
    react: (d) => (d.profile.cuisines.length > 0 ? { pose: 'happy', tip: t('onboarding:cuisines.react') } : null),
  },
  {
    id: 'priorita',
    get title() {
      return t('onboarding:priorities.title');
    },
    get subtitle() {
      return t('onboarding:priorities.subtitle');
    },
    Component: PrioritiesStep,
    optional: true,
    editable: true,
    react: (d) =>
      d.profile.priorities.primary === 'risparmio'
        ? { pose: 'savings', tip: t('onboarding:budget.react') }
        : d.profile.priorities.primary === 'velocita'
          ? { pose: 'happy', tip: t('onboarding:time.react') }
          : null,
  },
  {
    id: 'tempo',
    get title() {
      return t('onboarding:time.title');
    },
    get subtitle() {
      return t('onboarding:time.subtitle');
    },
    Component: TimeStep,
    editable: true,
    react: (d) => (d.profile.days[0].maxMinutes <= 30 ? { pose: 'happy', tip: t('onboarding:time.react') } : null),
  },
  {
    id: 'cucina',
    get title() {
      return t('onboarding:kitchen.title');
    },
    get subtitle() {
      return t('onboarding:kitchen.subtitle');
    },
    Component: KitchenStep,
    editable: true,
    validate: (d) => (d.profile.equipment.length === 0 ? t('onboarding:equipment.invalid') : null),
  },
  {
    id: 'spesa',
    get title() {
      return t('onboarding:shopping.title');
    },
    pose: 'shopping',
    get tip() {
      return t('onboarding:shoppingDays.tip');
    },
    Component: ShoppingStep,
    editable: true,
    validate: (d) => (d.profile.shoppingDays.length === 0 ? t('onboarding:shoppingDays.invalid') : null),
  },
  {
    id: 'budget',
    get title() {
      return t('onboarding:budget.quickTitle');
    },
    get subtitle() {
      return t('onboarding:budget.quickSubtitle');
    },
    Component: BudgetQuickStep,
    optional: true,
    pose: 'savings',
    react: (d) => (d.profile.budget.amountCents !== null ? { pose: 'savings', tip: t('onboarding:budget.react') } : null),
  },
  {
    id: 'dispensa',
    get title() {
      return t('onboarding:pantry.title');
    },
    get subtitle() {
      return t('onboarding:pantry.subtitle');
    },
    Component: PantryStep,
    optional: true,
  },
  {
    id: 'notifiche',
    get title() {
      return t('onboarding:notifications.title');
    },
    get subtitle() {
      return t('onboarding:notifications.subtitle');
    },
    Component: NotificationsStep,
    pose: 'thinking',
    get tip() {
      return t('onboarding:notifications.tip');
    },
  },
  {
    id: 'porzioni',
    get title() {
      return t('onboarding:portions.title');
    },
    get subtitle() {
      return t('onboarding:portions.subtitle');
    },
    Component: PortionProfileStep,
    editable: true,
    premium: true,
    get tip() {
      return t('onboarding:portions.tip');
    },
    onboarding: false,
  },
  {
    id: 'quantita',
    get title() {
      return t('onboarding:quantities.title');
    },
    get subtitle() {
      return t('onboarding:quantities.subtitle');
    },
    Component: QuantitiesStep,
    editable: true,
    premium: true,
    pose: 'cooking',
    get tip() {
      return t('onboarding:quantities.tip');
    },
    onboarding: false,
  },
  {
    id: 'gusti',
    get title() {
      return t('onboarding:tastes.title');
    },
    get subtitle() {
      return t('onboarding:tastes.subtitle');
    },
    Component: TastesStep,
    optional: true,
    editable: true,
    premium: true,
    pose: 'thinking',
    get tip() {
      return t('onboarding:tastes.tip');
    },
    onboarding: false,
  },
  {
    id: 'orari',
    get title() {
      return t('onboarding:times.title');
    },
    get subtitle() {
      return t('onboarding:times.subtitle');
    },
    Component: TimesStep,
    editable: true,
    onboarding: false,
  },
  {
    id: 'budget-dettagli',
    get title() {
      return t('onboarding:budget.title');
    },
    get subtitle() {
      return t('onboarding:budget.subtitle');
    },
    Component: BudgetStep,
    editable: true,
    premium: true,
    pose: 'savings',
    get tip() {
      return t('onboarding:budget.tip');
    },
    onboarding: false,
  },
];

/** Passi del questionario iniziale, nell'ordine; gli altri si modificano solo dal Profilo. */
/** Passi del questionario nell'ordine di ONBOARDING_FLOW (identificativi stabili, vedi progress.ts). */
export const ONBOARDING_STEPS: StepDef[] = ONBOARDING_FLOW.map((id) => {
  const def = STEPS.find((s) => s.id === id && s.onboarding !== false);
  if (!def) throw new Error(`Passo del questionario mancante: ${id}`);
  return def;
});

export const PREVIEW_STEP = ONBOARDING_STEPS.length;
