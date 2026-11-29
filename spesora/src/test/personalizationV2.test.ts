import { describe, expect, it } from 'vitest';
import { setLanguage } from '../i18n';
import { cuisineFamilyOf, metaOf } from '../core/domain/meta';
import { cuisineCoverage, explainNoCandidates, generatePlan, suggestAlternatives, type PlannerInput } from '../core/domain/planner';
import { defaultDays, draftProfile, legacyPriorities, parseProfile, rhythmDays } from '../core/domain/profile';
import { CUISINE_FAMILIES, type PlannedMeal, type UserProfile } from '../core/domain/types';
import { catalog, onboardedService, profile } from './helpers';

/*
 * Scenari della Personalizzazione V2 (A–E). Il punto F (mascotte) è coperto da src/test/minaV3.test.ts e src/test/minaApp.test.ts e
 * src/test/motion.test.ts.
 */

const MONDAY = '2026-11-02';

function plan(p: UserProfile, extra: Partial<PlannerInput> = {}) {
  return generatePlan({ profile: p, catalog, startDate: MONDAY, days: 7, pantry: new Map(), history: [], favorites: new Set(), seed: 42, ...extra });
}

const recipeOf = (m: PlannedMeal) => catalog.recipe(m.recipeId)!;
const usesIngredient = (m: PlannedMeal, id: string) => recipeOf(m).ingredients.some((i) => i.ingredientId === id);

/** Studente: 1 persona, budget, poco tempo, principiante, spesa una volta a settimana. */
function student(): UserProfile {
  return parseProfile({
    ...draftProfile(),
    servings: 1,
    mealTypes: ['pranzo', 'cena'],
    days: defaultDays(15, 15),
    skill: 'principiante',
    priorities: { primary: 'risparmio', secondary: 'velocita' },
    shoppingRhythm: 'settimanale',
    shoppingDays: rhythmDays('settimanale'),
    budget: { mode: 'off', amountCents: 3500, period: 'settimana', scope: 'pasti_spesora', store: 'non_indicato' },
    equipment: ['fornelli', 'microonde'],
  });
}

describe('Scenario A — studente', () => {
  const p = student();
  const out = plan(p);

  it('il profilo salva budget, ritmo e una sola spesa', () => {
    expect(p.budget.mode).toBe('limite');
    expect(p.weeklyBudgetCents).toBe(3500);
    expect(p.shoppingDays).toHaveLength(1);
  });

  it('14 pasti, tutti entro 15 minuti, per 1 persona, con gli strumenti disponibili', () => {
    expect(out.meals).toHaveLength(14);
    expect(out.issues).toEqual([]);
    for (const m of out.meals) {
      const r = recipeOf(m);
      expect(r.totalMinutes).toBeLessThanOrEqual(15);
      expect(m.servings).toBe(1);
      expect(r.equipment.every((e) => p.equipment.includes(e))).toBe(true);
    }
  });

  it('principiante: nessuna ricetta difficile e quasi tutte facili', () => {
    const levels = out.meals.map((m) => metaOf(recipeOf(m)).difficulty);
    expect(levels).not.toContain(3);
    expect(levels.filter((d) => d === 1).length).toBeGreaterThanOrEqual(12);
  });

  it('risparmio: gli ingredienti si ripetono nella settimana più che senza priorità', () => {
    const distinct = (meals: PlannedMeal[]) =>
      new Set(meals.flatMap((m) => recipeOf(m).ingredients.filter((i) => !i.toTaste && !catalog.ingredient(i.ingredientId).staple).map((i) => i.ingredientId))).size;
    const neutral = plan({ ...p, priorities: { primary: null, secondary: null } });
    expect(distinct(out.meals)).toBeLessThan(distinct(neutral.meals));
  });

  it('il budget resta indicativo: senza prezzi inseriti non dice «entro il budget»', async () => {
    const { service } = await onboardedService(p, MONDAY);
    const snap = await service.snapshot(MONDAY);
    expect(snap.economics?.budget.weeklyLimitCents).toBe(3500);
    expect(snap.economics?.budget.withinBudget).toBeNull();
    expect(snap.economics?.budget.completeness).not.toBe('completa');
  });
});

describe('Scenario B — cucine scelte, non dedotte dalla lingua', () => {
  it('la lingua tedesca non sceglie nessuna cucina', async () => {
    await setLanguage('de');
    expect(draftProfile().cuisines).toEqual([]);
    await setLanguage('it');
  });

  it('la cucina tedesca non ha ricette: il questionario non la mostra', () => {
    const cov = cuisineCoverage(draftProfile(), catalog);
    expect(cov.tedesca.total).toBe(0);
    for (const c of ['italiana', 'francese', 'asiatica', 'mediorientale', 'messicana'] as const) expect(cov[c].total).toBeGreaterThan(0);
  });

  it('tedesca + italiana (francese esclusa): pranzi e cene solo italiani, mai francesi', () => {
    const p = profile({ cuisines: ['tedesca', 'italiana'] });
    const out = plan(p);
    expect(out.issues).toEqual([]);
    for (const m of out.meals) {
      expect(cuisineFamilyOf(recipeOf(m))).toBe('italiana');
      expect(cuisineFamilyOf(recipeOf(m))).not.toBe('francese');
    }
  });

  it('italiana + asiatica: compaiono solo le due cucine, e le alternative le rispettano', () => {
    const p = profile({ cuisines: ['italiana', 'asiatica'], priorities: { primary: 'varieta', secondary: null } });
    const input: PlannerInput = { profile: p, catalog, startDate: MONDAY, days: 7, pantry: new Map(), history: [], favorites: new Set(), seed: 42 };
    const out = generatePlan(input);
    const families = new Set(out.meals.map((m) => cuisineFamilyOf(recipeOf(m))));
    for (const f of families) expect(['italiana', 'asiatica']).toContain(f);
    const alts = suggestAlternatives(input, out.meals, out.meals[0], 20);
    for (const a of alts) expect(['italiana', 'asiatica']).toContain(cuisineFamilyOf(a.recipe));
  });

  it('nessuna cucina scelta = tutte le cucine possibili', () => {
    const fams = new Set<string>();
    for (let seed = 1; seed <= 6; seed++) for (const m of plan(profile(), { seed }).meals) fams.add(cuisineFamilyOf(recipeOf(m)));
    expect(fams.size).toBeGreaterThan(1);
    expect([...fams].every((f) => (CUISINE_FAMILIES as readonly string[]).includes(f))).toBe(true);
  });
});

describe('Scenario C — cipolla esclusa', () => {
  const p = profile({ excludedIngredientIds: ['cipolla', 'cipolla_rossa'] });

  it('nessun pasto, alternativa o voce della lista contiene cipolla', async () => {
    const { service } = await onboardedService(p, MONDAY);
    const snap = await service.snapshot(MONDAY);
    expect(snap.meals.length).toBeGreaterThan(0);
    for (const m of snap.meals) {
      expect(usesIngredient(m, 'cipolla')).toBe(false);
      expect(usesIngredient(m, 'cipolla_rossa')).toBe(false);
    }
    const lines = snap.shopping.trips.flatMap((tr) => tr.lines.map((l) => l.ingredientId));
    expect(lines).not.toContain('cipolla');
    expect(lines).not.toContain('cipolla_rossa');
    const alts = await service.alternatives(snap.meals[0].id, MONDAY, 30);
    for (const a of alts) expect(a.recipe.ingredients.some((i) => i.ingredientId === 'cipolla' || i.ingredientId === 'cipolla_rossa')).toBe(false);
  });

  it('gusto e allergia restano distinti nel profilo', () => {
    const q = profile({ dislikedIngredientIds: ['cipolla'] });
    expect(q.excludedIngredientIds).toEqual([]);
    expect(q.excludedAllergens).toEqual([]);
    for (const m of plan(q).meals) expect(usesIngredient(m, 'cipolla')).toBe(false);
  });
});

describe('Scenario D — preferenze cambiate, conferma, ricalcolo', () => {
  it('«Aggiorna i prossimi pasti»: segue le nuove scelte, tiene le ricette scelte a mano e la lista resta coerente', async () => {
    const start = profile({ servings: 2 });
    const { service } = await onboardedService(start, MONDAY);
    let snap = await service.snapshot(MONDAY);
    const manual = snap.meals.find((m) => m.mealType === 'cena' && cuisineFamilyOf(recipeOf(m)) === 'italiana')!;
    const pick = catalog.catalog.recipes.find((r) => r.mealTypes.includes('cena') && cuisineFamilyOf(r) === 'italiana' && r.id !== manual.recipeId && r.totalMinutes <= 30)!;
    await service.replaceRecipe(manual.id, pick.id);

    const { replaced } = await service.updateProfile({ ...start, cuisines: ['italiana'], skill: 'principiante', priorities: { primary: 'velocita', secondary: null } }, MONDAY, 'update');
    expect(replaced).toBeGreaterThan(0);
    snap = await service.snapshot(MONDAY);
    expect(snap.profile?.cuisines).toEqual(['italiana']);
    expect(snap.meals.find((m) => m.id === manual.id)?.recipeId).toBe(pick.id);
    for (const m of snap.meals) expect(cuisineFamilyOf(recipeOf(m))).toBe('italiana');
    // ogni ingrediente in lista serve a un pasto del piano attuale
    const ids = new Set(snap.meals.map((m) => m.id));
    for (const line of snap.shopping.trips.flatMap((tr) => tr.lines)) for (const u of line.uses) expect(ids.has(u.mealId)).toBe(true);
  });

  it('«Salva senza aggiornare»: la settimana resta com’è, i pasti con l’ingrediente escluso vengono segnalati', async () => {
    const start = profile({ servings: 2 });
    const { service } = await onboardedService(start, MONDAY);
    const before = await service.snapshot(MONDAY);
    // un ingrediente davvero presente nel piano (non q.b.), così la prova non passa a vuoto
    const target = recipeOf(before.meals[0]).ingredients.find((i) => !i.toTaste && !catalog.ingredient(i.ingredientId).staple)!.ingredientId;
    const withTarget = before.meals.filter((m) => usesIngredient(m, target));
    expect(withTarget.length).toBeGreaterThan(0);
    const result = await service.updateProfile({ ...start, excludedIngredientIds: [target], servings: 3 }, MONDAY, 'keep');
    const after = await service.snapshot(MONDAY);
    expect(result).toEqual({ replaced: 0, conflicts: withTarget.length });
    // nessun pasto cambiato, nemmeno le persone: il piano resta quello di prima
    expect(after.meals).toEqual(before.meals);
    expect(after.profile?.excludedIngredientIds).toEqual([target]);
    expect(after.conflicts.map((c) => c.mealId).sort()).toEqual(withTarget.map((m) => m.id).sort());
    for (const c of after.conflicts) expect(c.reasons).toContain('escluso');
  });

  it('le priorità dei profili precedenti vengono riprese (stile della settimana e obiettivo)', () => {
    const old = parseProfile({ ...draftProfile(), priorities: undefined, tastes: { likes: [], weekStyles: ['economica', 'veloce'] } });
    expect(old.priorities).toEqual({ primary: null, secondary: null });
    expect(legacyPriorities(old)).toEqual({ primary: 'risparmio', secondary: 'velocita' });
    expect(legacyPriorities({ ...old, tastes: { likes: [], weekStyles: [] }, portions: { ...old.portions, goal: 'proteici' } })).toEqual({ primary: 'proteine', secondary: null });
  });
});

describe('Scenario E — esiti del calcolo', () => {
  it('completo: nessun problema con un profilo normale', () => {
    expect(plan(profile()).issues).toEqual([]);
  });

  it('catalogo insufficiente per le cucine scelte: slot vuoti con spiegazione, mai cucine non scelte', () => {
    const p = profile({ cuisines: ['spagnola'], diet: 'vegano' });
    const out = plan(p);
    for (const m of out.meals) expect(cuisineFamilyOf(recipeOf(m))).toBe('spagnola');
    expect(out.issues.length).toBeGreaterThan(0);
    for (const i of out.issues) {
      expect(i.code).toBe('no_recipes_for_choices');
      expect(i.message.length).toBeGreaterThan(20);
    }
  });

  it('cucine scelte e poco tempo: la spiegazione propone più cucine o più tempo', () => {
    const p = profile({ cuisines: ['francese'], days: defaultDays(10, 10) });
    const { code, message } = explainNoCandidates(p, catalog, 'cena', 10);
    expect(code).toBe('no_recipes_for_choices');
    expect(message).toMatch(/cucine/);
  });

  it('vincoli impossibili: nessuna ricetta, nessun errore, spiegazione dei motivi', () => {
    const everything = [...new Set(catalog.catalog.recipes.flatMap((r) => r.ingredients.map((i) => i.ingredientId)))];
    const p = profile({ excludedIngredientIds: everything });
    const out = plan(p);
    expect(out.meals).toHaveLength(0);
    expect(out.issues).toHaveLength(14);
    expect(out.issues[0].code).toBe('no_compatible_recipes');
  });
});
