import { router } from 'expo-router';
import { formatLongDate } from '../../core/domain/dates';
import { conflictReasons, type MealConflict } from '../../core/domain/planner';
import type { PlanIssue } from '../../core/domain/types';
import { t } from '../../i18n';
import { recipeName } from '../../i18n/content';
import { MEAL_LABELS } from '../../i18n/labels';
import { catalogIndex } from '../app/AppProvider';

/*
 * Testi e azioni degli avvisi già presenti (nota gialla di Settimana, Home e Ricetta):
 * - pasti tenuti dopo «Salva senza aggiornare» che non rispettano più i vincoli tassativi;
 * - pasti senza ricetta per una scelta troppo stretta (cucine, esperienza, tempo): la nota apre quella preferenza.
 */

/** Variabili del testo di un conflitto: ricetta, quando, motivi. */
export function conflictVars(c: MealConflict) {
  const recipe = catalogIndex.recipe(c.recipeId);
  return { recipe: recipe ? recipeName(recipe) : '', when: `${MEAL_LABELS[c.mealType]}, ${formatLongDate(c.date)}`, meal: MEAL_LABELS[c.mealType], reasons: conflictReasons(c.reasons) };
}

/** Apre il pasto in conflitto (dalla ricetta si cambia con il menu del pasto). */
export function openConflict(c: MealConflict): void {
  router.push(`/ricetta/${c.recipeId}?mealId=${encodeURIComponent(c.mealId)}`);
}

/** Azione della nota per un pasto senza ricetta: apre la preferenza da allargare, se ce n'è una. */
export function issueAction(issue: PlanIssue | undefined): { onPress?: () => void; hint?: string } {
  if (!issue?.fix) return {};
  const section = issue.fix;
  return { onPress: () => router.push(`/preferenze/${section}`), hint: t('week:issueFix') };
}
