import { currentLanguage, t } from '../../i18n';
import { ingredientName } from '../../i18n/content';
import { CatalogIndex } from './catalog';
import { addDays, diffDays, rangeDays, weekdayOf } from './dates';
import { ingredientNeed } from './portions';
import { CUISINE_MEALS, cuisineFamilyOf, mainIngredientOf, metaOf, seasonOfMonth } from './meta';
import type { IngredientPriceEngine } from './prices';
import { isProteinDish, LIKE_LABELS, matchesLike } from './classify';
import { createRng } from './random';
import {
  CUISINE_FAMILIES,
  PERISHABILITY_MAX_DAYS,
  type CuisineFamily,
  type DishCategory,
  type HistoryEntry,
  type IsoDate,
  type MealType,
  type PantryStock,
  type IssueFix,
  type PlanIssue,
  type PlannedMeal,
  type Priority,
  type Recipe,
  type UserProfile,
} from './types';

/**
 * MealPlannerEngine — pianificazione deterministica basata su vincoli e punteggi.
 * Nessuna AI: stessa entrata + stesso seed ⇒ stesso piano.
 *
 * Quattro fasi, in quest'ordine:
 * 1. vincoli obbligatori (dieta, allergeni, esclusioni, non graditi, strumenti): mai rilassati;
 * 2. scelte pratiche (pasto, tempo del giorno, cucine per pranzi e cene, esperienza): filtrano i candidati e, se
 *    lasciano uno slot vuoto, lo slot resta vuoto con una spiegazione (mai una cucina non scelta);
 * 3. preferenze (priorità, budget, gusti, preferiti, varietà, stagione, dispensa): spostano solo il punteggio;
 * 4. organizzazione della settimana (ingredienti condivisi, freschi vicino alla spesa, scadenze): punteggio sullo
 *    stato del piano già costruito, così la lista della spesa resta coerente.
 */

export const MEAL_ORDER: Record<MealType, number> = { colazione: 0, pranzo: 1, spuntino: 2, cena: 3 };

export interface PlannerInput {
  profile: UserProfile;
  catalog: CatalogIndex;
  startDate: IsoDate;
  days: number;
  /** Dispensa confermata (milli-unità). */
  pantry: PantryStock;
  history: HistoryEntry[];
  favorites: Set<string>;
  seed: number;
  /** Pasti già fissati nel periodo (cucinati, saltati, scelti a mano): non vengono rigenerati. */
  keep?: PlannedMeal[];
  /** Nel primo giorno, non pianificare i pasti il cui orario è già passato (minuti dalla mezzanotte). */
  skipFirstDayBefore?: number;
  /** Prezzi indicativi (facoltativi): usati solo se il budget è attivo. */
  prices?: IngredientPriceEngine;
  /** Scadenze inserite dall'utente per gli ingredienti in dispensa: privilegia chi li usa prima. */
  expiries?: Map<string, IsoDate>;
}

/** Giorni prima della scadenza in cui un ingrediente in dispensa diventa prioritario. */
export const EXPIRY_PRIORITY_DAYS = 3;

export interface PlannerOutput {
  meals: PlannedMeal[];
  issues: PlanIssue[];
}

export type RejectionReason = 'allergeni' | 'allergeni_non_verificati' | 'escluso' | 'non_gradito' | 'dieta' | 'attrezzatura';

/** Vincoli rigidi: mai rilassati per completare il calendario. */
export function checkHardConstraints(recipe: Recipe, profile: UserProfile, catalog: CatalogIndex): RejectionReason[] {
  const reasons: RejectionReason[] = [];
  const facts = catalog.factsOf(recipe);
  if (profile.excludedAllergens.length > 0) {
    if (facts.allergens.some((a) => profile.excludedAllergens.includes(a))) reasons.push('allergeni');
    else if (facts.allergenInfoIncomplete) reasons.push('allergeni_non_verificati');
  }
  const ids = recipe.ingredients.map((i) => i.ingredientId);
  if (ids.some((id) => profile.excludedIngredientIds.includes(id))) reasons.push('escluso');
  if (ids.some((id) => profile.dislikedIngredientIds.includes(id))) reasons.push('non_gradito');
  const dietOk =
    profile.diet === 'onnivoro' ||
    (profile.diet === 'vegano' && facts.vegan) ||
    (profile.diet === 'vegetariano' && facts.vegetarian) ||
    (profile.diet === 'pescetariano' && facts.pescatarian);
  if (!dietOk) reasons.push('dieta');
  if (!recipe.equipment.every((e) => profile.equipment.includes(e))) reasons.push('attrezzatura');
  return reasons;
}

/** Pasto del piano che non rispetta più i vincoli tassativi del profilo (dopo una modifica salvata senza aggiornare). */
export interface MealConflict {
  mealId: string;
  date: IsoDate;
  mealType: MealType;
  recipeId: string;
  reasons: RejectionReason[];
}

/**
 * Pasti ancora da cucinare, da oggi in poi, la cui ricetta non rispetta più dieta, allergie, ingredienti esclusi o da
 * evitare, strumenti. Non vengono cambiati da soli: si segnalano, e non si presentano più come adatti.
 */
export function mealConflicts(meals: PlannedMeal[], profile: UserProfile, catalog: CatalogIndex, today: IsoDate): MealConflict[] {
  const out: MealConflict[] = [];
  for (const m of meals) {
    if (m.status !== 'planned' || m.date < today) continue;
    const recipe = catalog.recipe(m.recipeId);
    if (!recipe) continue;
    const reasons = checkHardConstraints(recipe, profile, catalog);
    if (reasons.length > 0) out.push({ mealId: m.id, date: m.date, mealType: m.mealType, recipeId: m.recipeId, reasons });
  }
  return out.sort((a, b) => (a.date === b.date ? MEAL_ORDER[a.mealType] - MEAL_ORDER[b.mealType] : a.date < b.date ? -1 : 1));
}

/** Motivi di un conflitto, in breve e nella lingua corrente (es. «ingredienti non graditi»). */
export function conflictReasons(reasons: RejectionReason[]): string {
  return reasons.map((k) => t(`services:conflict.${k}`)).join(', ');
}

export function compatibleRecipes(profile: UserProfile, catalog: CatalogIndex): Recipe[] {
  return catalog.catalog.recipes
    .filter((r) => checkHardConstraints(r, profile, catalog).length === 0)
    .sort((a, b) => (a.id < b.id ? -1 : 1));
}

export function mealId(date: IsoDate, mealType: MealType): string {
  return `m_${date}_${mealType}`;
}

export function maxMinutesFor(profile: UserProfile, date: IsoDate): number {
  return profile.days[weekdayOf(date)].maxMinutes;
}

export function mealTimeFor(profile: UserProfile, date: IsoDate, mealType: MealType): number {
  return profile.days[weekdayOf(date)].mealTimes[mealType];
}

/**
 * Cucine valide per pranzi e cene. Predefinito esplicito: nessuna cucina scelta vale «tutte le cucine del catalogo»,
 * mai un filtro che toglie tutte le ricette. Una scelta non viene mai allargata da sola ad altre cucine.
 */
export function cuisinesFor(profile: UserProfile): readonly CuisineFamily[] {
  const chosen = profile.cuisines ?? [];
  return chosen.length === 0 ? CUISINE_FAMILIES : chosen;
}

/** Fase 2: la ricetta è di una cucina scelta (solo pranzi e cene; colazioni e spuntini restano liberi). */
export function fitsCuisines(recipe: Recipe, profile: UserProfile, mealType: MealType): boolean {
  return !CUISINE_MEALS.includes(mealType) || cuisinesFor(profile).includes(cuisineFamilyOf(recipe));
}

/** Fase 2: chi inizia non riceve ricette difficili. */
export function fitsSkill(recipe: Recipe, profile: UserProfile): boolean {
  return profile.skill !== 'principiante' || metaOf(recipe).difficulty < 3;
}

export function fitsChoices(recipe: Recipe, profile: UserProfile, mealType: MealType): boolean {
  return fitsCuisines(recipe, profile, mealType) && fitsSkill(recipe, profile);
}

/** Candidati di uno slot: ricette già compatibili (fase 1) filtrate per pasto, scelte pratiche e tempo (fase 2). */
export function slotCandidates(compatible: Recipe[], profile: UserProfile, mealType: MealType, maxMinutes: number): Recipe[] {
  return compatible.filter((r) => r.mealTypes.includes(mealType) && r.totalMinutes <= maxMinutes && fitsChoices(r, profile, mealType));
}

/**
 * Ricette per pranzo e cena di ogni cucina: nel catalogo e compatibili con i vincoli obbligatori del profilo e con
 * l'esperienza. Con `maxMinutes` contano solo quelle che si preparano in quel tempo (nel Profilo, dove il tempo è già
 * una risposta; nel questionario le cucine vengono prima della domanda sul tempo).
 * Il questionario e il Profilo mostrano solo le cucine con ricette e avvisano quando la scelta è stretta.
 */
export function cuisineCoverage(profile: UserProfile, catalog: CatalogIndex, maxMinutes = Infinity): Record<CuisineFamily, { total: number; compatible: number }> {
  const out = Object.fromEntries(CUISINE_FAMILIES.map((c) => [c, { total: 0, compatible: 0 }])) as Record<CuisineFamily, { total: number; compatible: number }>;
  for (const r of catalog.catalog.recipes) {
    if (!r.mealTypes.some((m) => CUISINE_MEALS.includes(m))) continue;
    const row = out[cuisineFamilyOf(r)];
    row.total++;
    if (r.totalMinutes <= maxMinutes && checkHardConstraints(r, profile, catalog).length === 0 && fitsSkill(r, profile)) row.compatible++;
  }
  return out;
}

/** Spiega perché uno slot non ha ricette, senza mai suggerire di ignorare le esclusioni. */
export function explainNoCandidates(
  profile: UserProfile,
  catalog: CatalogIndex,
  mealType: MealType,
  maxMinutes: number,
): { code: PlanIssue['code']; message: string; fix?: IssueFix } {
  const forMeal = catalog.catalog.recipes.filter((r) => r.mealTypes.includes(mealType));
  const compatible = forMeal.filter((r) => checkHardConstraints(r, profile, catalog).length === 0);
  if (compatible.length > 0) {
    const inCuisines = compatible.filter((r) => fitsCuisines(r, profile, mealType));
    if (inCuisines.length === 0) return { code: 'no_recipes_for_choices', message: t('services:issue.noCuisine'), fix: 'cucine' };
    const chosen = inCuisines.filter((r) => fitsSkill(r, profile));
    if (chosen.length === 0) return { code: 'no_recipes_for_choices', message: t('services:issue.noSkill'), fix: 'cucina' };
    const fastest = Math.min(...chosen.map((r) => r.totalMinutes));
    if (inCuisines.length < compatible.length && compatible.some((r) => r.totalMinutes <= maxMinutes && fitsSkill(r, profile))) {
      return { code: 'no_recipes_for_choices', message: t('services:issue.noCuisineInTime', { max: maxMinutes, fastest }), fix: 'cucine' };
    }
    return {
      code: 'no_recipes_in_time',
      message: t('services:issue.noTime', { max: maxMinutes, fastest }),
      fix: 'tempo',
    };
  }
  const counts = new Map<RejectionReason, number>();
  for (const r of forMeal) {
    for (const reason of checkHardConstraints(r, profile, catalog)) counts.set(reason, (counts.get(reason) ?? 0) + 1);
  }
  const detail = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([k, n]) => `${t(`services:issue.reason.${k}`)} (${n})`)
    .join(', ');
  return {
    code: 'no_compatible_recipes',
    message: t('services:issue.noCompatible', { detail: detail || t('services:issue.noneForMeal') }),
  };
}

interface SlotContext {
  date: IsoDate;
  mealType: MealType;
}

interface PlanState {
  usedThisPlan: Map<string, number>;
  categoryCount: Map<string, number>;
  neededIngredients: Set<string>;
  projectedPantry: PantryStock;
  lastCategoryByDate: Map<IsoDate, string[]>;
  /** Famiglie di varianti, ingredienti principali e tecniche per data (varietà). */
  familyCount: Map<string, number>;
  mainByDate: Map<IsoDate, string[]>;
  mainCount: Map<string, number>;
  methodByDate: Map<IsoDate, string[]>;
}

export interface ScoredCandidate {
  recipe: Recipe;
  score: number;
  reasons: string[];
}

function lastShopDate(date: IsoDate, mealType: MealType, profile: UserProfile, startDate: IsoDate): IsoDate {
  for (let d = date; diffDays(startDate, d) >= 0; d = addDays(d, -1)) {
    const sameDayOk = d !== date || mealType !== 'colazione';
    if (sameDayOk && profile.shoppingDays.includes(weekdayOf(d))) return d;
  }
  return startDate; // spesa iniziale
}

function scoreCandidate(
  recipe: Recipe,
  slot: SlotContext,
  input: PlannerInput,
  state: PlanState,
  historyLastDate: Map<string, IsoDate>,
  jitter: number,
): ScoredCandidate {
  const { catalog, profile, favorites, startDate } = input;
  const reasons: string[] = [];
  let score = 100;
  const isBreakfastLike = slot.mealType === 'colazione' || slot.mealType === 'spuntino';
  const repetitionWeight = isBreakfastLike ? 0.4 : 1;

  const used = state.usedThisPlan.get(recipe.id) ?? 0;
  score -= used * 80 * repetitionWeight;

  const last = historyLastDate.get(recipe.id);
  if (last) {
    const ago = diffDays(last, slot.date);
    if (ago <= 3) score -= 50 * repetitionWeight;
    else if (ago <= 7) score -= 30 * repetitionWeight;
    else if (ago <= 14) score -= 12 * repetitionWeight;
  }

  if (favorites.has(recipe.id)) {
    score += 12;
    if (!last || diffDays(last, slot.date) >= 10) score += 10;
    reasons.push(t('services:reason.favorite'));
  }

  // Priorità della versione 2; senza priorità valgono lo stile della settimana e l'obiettivo dei profili precedenti.
  const weights = priorityWeights(profile);
  const weekStyles = weights ? [] : (profile.tastes?.weekStyles ?? []);
  const wSave = weights?.risparmio ?? (weekStyles.includes('economica') ? 1 : 0);
  if (!isBreakfastLike) {
    const catCount = state.categoryCount.get(recipe.dishCategory) ?? 0;
    score -= catCount * (weights ? 10 + 8 * (weights.varieta ?? 0) : weekStyles.includes('varia') ? 15 : 10);
    const recent = [
      ...(state.lastCategoryByDate.get(slot.date) ?? []),
      ...(state.lastCategoryByDate.get(addDays(slot.date, -1)) ?? []),
    ];
    if (recent.includes(recipe.dishCategory)) score -= 20;
    else if (catCount === 0) reasons.push(t('services:reason.variety'));
  }

  // Varietà con un catalogo grande: famiglie di varianti, ingrediente principale, tecnica.
  const meta = metaOf(recipe);
  if (meta.family) score -= (state.familyCount.get(meta.family) ?? 0) * (isBreakfastLike ? 15 : 35);
  if (!isBreakfastLike) {
    const main = mainIngredientOf(recipe, catalog);
    if (main) {
      const near = [...(state.mainByDate.get(slot.date) ?? []), ...(state.mainByDate.get(addDays(slot.date, -1)) ?? [])];
      if (near.includes(main)) score -= 15;
      score -= Math.max(0, (state.mainCount.get(main) ?? 0) - 1) * 8;
    }
    if ((state.methodByDate.get(slot.date) ?? []).includes(meta.method) && meta.method !== 'nessuna_cottura') score -= 5;
  }
  if (meta.seasons) {
    const season = seasonOfMonth(Number(slot.date.slice(5, 7)));
    if (meta.seasons.includes(season)) {
      score += 5;
      reasons.push(t('services:reason.season'));
    } else score -= 10;
  }

  const taste = tasteScore(recipe, slot, profile, catalog);
  score += taste.score;
  reasons.push(...taste.reasons);

  // Equilibrio: nello stesso giorno alterna un piatto di pasta, riso, cereali o pane con uno diverso.
  const wBalance = weights?.equilibrio ?? 0;
  const today = state.lastCategoryByDate.get(slot.date) ?? [];
  if (wBalance > 0 && !isBreakfastLike && today.length > 0 && today.some((c) => isCarbCategory(c as DishCategory)) !== isCarbCategory(recipe.dishCategory)) {
    score += 8 * wBalance;
    reasons.push(t('services:reason.balance'));
  }

  // Esperienza: chi inizia parte dalle ricette facili; chi è esperto trova anche quelle più elaborate.
  if (profile.skill === 'principiante') {
    if (meta.difficulty === 1) {
      score += 4;
      if (!isBreakfastLike) reasons.push(t('services:reason.easy'));
    } else score -= 14;
  } else if (profile.skill === 'esperto' && meta.difficulty >= 2 && !isBreakfastLike) score += 4;

  let shared = 0;
  let newItems = 0;
  let marginalCents = 0;
  let unknownPrices = 0;
  let fromPantry: string[] = [];
  const expiring: string[] = [];
  let perishablePenalty = 0;
  const shop = lastShopDate(slot.date, slot.mealType, profile, startDate);
  const heldDays = diffDays(shop, slot.date);
  for (const ri of recipe.ingredients) {
    const ing = catalog.ingredient(ri.ingredientId);
    if (ing.staple || ri.toTaste) continue;
    const need = ingredientNeed(recipe, ri, ing, profile.servings, profile.portions);
    const available = state.projectedPantry.get(ing.id) ?? 0;
    if (available >= need && need > 0) {
      fromPantry.push(ingredientName(ing.id, ing.name));
      const exp = input.expiries?.get(ing.id);
      if (exp) {
        const left = diffDays(slot.date, exp);
        if (left >= 0 && left <= EXPIRY_PRIORITY_DAYS) expiring.push(ingredientName(ing.id, ing.name));
      }
      continue;
    }
    if (state.neededIngredients.has(ing.id)) shared++;
    else newItems++;
    if (input.prices) {
      const c = input.prices.costForQty(ing.id, Math.max(0, need - available));
      if (c === null) unknownPrices++;
      else marginalCents += c;
    }
    if (heldDays > PERISHABILITY_MAX_DAYS[ing.perishability]) perishablePenalty += 25;
  }
  fromPantry = fromPantry.slice(0, 3);
  score += Math.min(fromPantry.length * 6, 18);
  score += Math.min(shared * (4 + 4 * wSave), 12 + 12 * wSave);
  if (weights) score -= newItems * 2 * wSave;
  score -= Math.min(perishablePenalty, 60);
  score += Math.min(expiring.length * 14, 28);
  if (expiring.length > 0) reasons.push(t('services:reason.expiring', { items: expiring.slice(0, 2).join(', ') }));
  else if (fromPantry.length > 0) reasons.push(t('services:reason.pantry', { items: fromPantry.join(', ') }));
  if (shared > 0) reasons.push(t('services:reason.shared'));
  if (perishablePenalty > 0) reasons.push(t('services:reason.perishable'));

  // Budget (BudgetMealPlanner): mai prima dei vincoli rigidi, già applicati a monte.
  const budget = profile.budget?.mode ?? 'off';
  if (budget !== 'off') {
    const w = BUDGET_WEIGHTS[budget];
    score -= newItems * w.perNewItem;
    if (input.prices && unknownPrices === 0) {
      const perServing = marginalCents / Math.max(1, profile.servings);
      score -= (perServing / 100) * w.perEuro;
    }
  }
  if ((budget !== 'off' || (weights?.risparmio ?? 0) > 0) && newItems === 0 && !isBreakfastLike) reasons.push(t('services:reason.noNewItems'));

  const maxMinutes = maxMinutesFor(profile, slot.date);
  reasons.unshift(t('services:reason.time', { minutes: recipe.totalMinutes, max: maxMinutes }));
  score += jitter * 8;
  return { recipe, score, reasons };
}

/** Pesi del budget: "minimo" privilegia il risparmio, ma la varietà resta attiva. */
export const BUDGET_WEIGHTS = {
  minimo: { perNewItem: 6, perEuro: 8 },
  equilibrato: { perNewItem: 3, perEuro: 3 },
  limite: { perNewItem: 4, perEuro: 5 },
} as const;

/** Pesi delle priorità scelte: la principale conta il doppio della secondaria. Null nei profili senza priorità. */
export function priorityWeights(profile: UserProfile): Partial<Record<Priority, number>> | null {
  const p = profile.priorities;
  if (!p?.primary) return null;
  const weights: Partial<Record<Priority, number>> = { [p.primary]: 1 };
  if (p.secondary && p.secondary !== p.primary) weights[p.secondary] = 0.5;
  return weights;
}

const CARB_CATEGORIES = new Set<DishCategory>(['pasta', 'riso', 'cereali', 'pane']);
const LIGHT_CATEGORIES = new Set<DishCategory>(['verdure', 'zuppa', 'pesce', 'legumi']);

/** Piatto a base di pasta, riso, cereali o pane (dalla categoria, non da valori nutrizionali). */
export function isCarbCategory(category: DishCategory): boolean {
  return CARB_CATEGORIES.has(category);
}

/**
 * Gusti e stile della settimana: spostano il punteggio, non escludono mai ricette
 * (le esclusioni restano solo quelle alimentari e degli strumenti).
 */
export function tasteScore(recipe: Recipe, slot: { mealType: MealType }, profile: UserProfile, catalog: CatalogIndex): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let score = 0;
  const likes = profile.tastes?.likes ?? [];
  const styles = profile.tastes?.weekStyles ?? [];
  const matched = likes.filter((l) => matchesLike(l, recipe, catalog, slot.mealType));
  if (matched.length > 0) {
    score += Math.min(matched.length * 12, 24);
    // in tedesco i sostantivi restano maiuscoli
    const lower = (s: string) => (currentLanguage() === 'de' ? s : s.toLowerCase());
    reasons.push(t('services:reason.tastes', { items: matched.map((m) => lower(LIKE_LABELS[m])).join(', ') }));
  }
  const main = slot.mealType === 'pranzo' || slot.mealType === 'cena';
  const weights = priorityWeights(profile);
  if (weights) {
    const quick = Math.max(0, (30 - recipe.totalMinutes) / 2);
    if (weights.velocita) score += quick * weights.velocita;
    if (weights.proteine && main && isProteinDish(recipe)) {
      score += 12 * weights.proteine;
      reasons.push(t('services:reason.protein'));
    }
    if (weights.carboidrati && main && isCarbCategory(recipe.dishCategory)) {
      score += 12 * weights.carboidrati;
      reasons.push(t('services:reason.carbs'));
    }
    if (weights.risparmio && main && (recipe.dishCategory === 'legumi' || recipe.dishCategory === 'pasta')) score += 5 * weights.risparmio;
    if (weights.equilibrio && main && LIGHT_CATEGORIES.has(recipe.dishCategory)) score += 6 * weights.equilibrio;
    return { score, reasons };
  }
  if (styles.includes('veloce')) score += Math.max(0, (30 - recipe.totalMinutes) / 2);
  if (styles.includes('pratica')) {
    const items = recipe.ingredients.filter((i) => !i.toTaste).length;
    score += (recipe.totalMinutes <= 20 ? 5 : 0) - Math.max(0, items - 6) * 2;
  }
  if (styles.includes('proteica') && main && isProteinDish(recipe)) score += 10;
  if (styles.includes('vegetariana') && main && catalog.factsOf(recipe).vegetarian) score += 10;
  if (styles.includes('economica') && main && (recipe.dishCategory === 'legumi' || recipe.dishCategory === 'pasta')) score += 4;
  const goal = profile.portions?.goal ?? 'equilibrati';
  if (main) {
    if (goal === 'leggeri' && ['verdure', 'zuppa', 'pesce', 'legumi'].includes(recipe.dishCategory)) score += 8;
    if (goal === 'sostanziosi' && ['pasta', 'riso', 'carne', 'cereali'].includes(recipe.dishCategory)) score += 8;
    if (goal === 'proteici' && isProteinDish(recipe)) score += 8;
  }
  return { score, reasons };
}

function emptyState(pantry: PantryStock): PlanState {
  return {
    usedThisPlan: new Map(),
    categoryCount: new Map(),
    neededIngredients: new Set(),
    projectedPantry: new Map(pantry),
    lastCategoryByDate: new Map(),
    familyCount: new Map(),
    mainByDate: new Map(),
    mainCount: new Map(),
    methodByDate: new Map(),
  };
}

function applyToState(state: PlanState, recipe: Recipe, meal: { date: IsoDate; servings: number; mealType: MealType }, catalog: CatalogIndex, profile: UserProfile) {
  state.usedThisPlan.set(recipe.id, (state.usedThisPlan.get(recipe.id) ?? 0) + 1);
  const meta = metaOf(recipe);
  if (meta.family) state.familyCount.set(meta.family, (state.familyCount.get(meta.family) ?? 0) + 1);
  const main = mainIngredientOf(recipe, catalog);
  if (main && (meal.mealType === 'pranzo' || meal.mealType === 'cena')) {
    state.mainByDate.set(meal.date, [...(state.mainByDate.get(meal.date) ?? []), main]);
    state.mainCount.set(main, (state.mainCount.get(main) ?? 0) + 1);
    state.methodByDate.set(meal.date, [...(state.methodByDate.get(meal.date) ?? []), meta.method]);
  }
  if (meal.mealType === 'pranzo' || meal.mealType === 'cena') {
    state.categoryCount.set(recipe.dishCategory, (state.categoryCount.get(recipe.dishCategory) ?? 0) + 1);
    const list = state.lastCategoryByDate.get(meal.date) ?? [];
    list.push(recipe.dishCategory);
    state.lastCategoryByDate.set(meal.date, list);
  }
  for (const ri of recipe.ingredients) {
    const ing = catalog.ingredient(ri.ingredientId);
    if (ing.staple || ri.toTaste) continue;
    state.neededIngredients.add(ing.id);
    const need = ingredientNeed(recipe, ri, ing, meal.servings, profile.portions);
    const left = (state.projectedPantry.get(ing.id) ?? 0) - need;
    state.projectedPantry.set(ing.id, Math.max(0, left));
  }
}

function historyIndex(history: HistoryEntry[]): Map<string, IsoDate> {
  const map = new Map<string, IsoDate>();
  for (const h of history) {
    if (h.outcome !== 'cooked') continue;
    const prev = map.get(h.recipeId);
    if (!prev || prev < h.date) map.set(h.recipeId, h.date);
  }
  return map;
}

function slotsFor(input: PlannerInput): SlotContext[] {
  const types = [...input.profile.mealTypes].sort((a, b) => MEAL_ORDER[a] - MEAL_ORDER[b]);
  return rangeDays(input.startDate, input.days).flatMap((date) => types.map((mealType) => ({ date, mealType })));
}

export function generatePlan(input: PlannerInput): PlannerOutput {
  const { profile, catalog } = input;
  if (!(profile.servings >= 1)) throw new Error(t('services:error.invalidPeople'));
  const compatible = compatibleRecipes(profile, catalog);
  const rng = createRng(input.seed);
  const history = historyIndex(input.history);
  const keepBySlot = new Map((input.keep ?? []).map((m) => [`${m.date}|${m.mealType}`, m]));
  const state = emptyState(input.pantry);
  const meals: PlannedMeal[] = [];
  const issues: PlanIssue[] = [];

  for (const slot of slotsFor(input)) {
    const kept = keepBySlot.get(`${slot.date}|${slot.mealType}`);
    if (kept) {
      meals.push(kept);
      const r = catalog.recipe(kept.recipeId);
      if (r && kept.status === 'planned') applyToState(state, r, kept, catalog, profile);
      else if (r) state.usedThisPlan.set(r.id, (state.usedThisPlan.get(r.id) ?? 0) + 1);
      continue;
    }
    if (input.skipFirstDayBefore !== undefined && slot.date === input.startDate && mealTimeFor(profile, slot.date, slot.mealType) < input.skipFirstDayBefore) {
      continue;
    }
    const maxMinutes = maxMinutesFor(profile, slot.date);
    const candidates = slotCandidates(compatible, profile, slot.mealType, maxMinutes);
    if (candidates.length === 0) {
      issues.push({ date: slot.date, mealType: slot.mealType, ...explainNoCandidates(profile, catalog, slot.mealType, maxMinutes) });
      continue;
    }
    // Un valore casuale per candidato, estratto in ordine di ID: riproducibile.
    let best: ScoredCandidate | null = null;
    for (const recipe of candidates) {
      const scored = scoreCandidate(recipe, slot, input, state, history, rng());
      if (!best || scored.score > best.score) best = scored;
    }
    const chosen = best!;
    const meal: PlannedMeal = {
      id: mealId(slot.date, slot.mealType),
      date: slot.date,
      mealType: slot.mealType,
      timeMinutes: mealTimeFor(profile, slot.date, slot.mealType),
      recipeId: chosen.recipe.id,
      servings: profile.servings,
      status: 'planned',
      source: 'auto',
      reasons: chosen.reasons,
    };
    meals.push(meal);
    applyToState(state, chosen.recipe, meal, catalog, profile);
  }
  return { meals, issues };
}

/**
 * Alternative per uno slot, ordinate per punteggio, considerando il resto del piano.
 * Favorisce ricette che usano ingredienti già in dispensa.
 */
export function suggestAlternatives(
  input: PlannerInput,
  plan: PlannedMeal[],
  target: PlannedMeal,
  limit = 8,
): ScoredCandidate[] {
  const { profile, catalog } = input;
  const state = emptyState(input.pantry);
  const sorted = [...plan].sort((a, b) => (a.date === b.date ? MEAL_ORDER[a.mealType] - MEAL_ORDER[b.mealType] : a.date < b.date ? -1 : 1));
  for (const m of sorted) {
    if (m.id === target.id) continue;
    const r = catalog.recipe(m.recipeId);
    if (r && m.status === 'planned') applyToState(state, r, m, catalog, profile);
  }
  const maxMinutes = maxMinutesFor(profile, target.date);
  const history = historyIndex(input.history);
  return compatibleRecipes(profile, catalog)
    .filter((r) => r.mealTypes.includes(target.mealType) && r.id !== target.recipeId && fitsChoices(r, profile, target.mealType))
    .map((r) => {
      const scored = scoreCandidate(r, target, input, state, history, 0);
      if (r.totalMinutes > maxMinutes) {
        scored.score -= 40;
        scored.reasons[0] = t('services:reason.tooLong', { minutes: r.totalMinutes, max: maxMinutes });
      }
      return scored;
    })
    .sort((a, b) => b.score - a.score || (a.recipe.id < b.recipe.id ? -1 : 1))
    .slice(0, limit);
}
