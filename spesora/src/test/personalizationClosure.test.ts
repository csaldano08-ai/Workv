import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { currentLanguage, setLanguage, t } from '../i18n';
import type { LanguageCode } from '../i18n/languages';
import { cuisineFamilyOf } from '../core/domain/meta';
import { conflictReasons, cuisineCoverage, cuisinesFor, generatePlan, mealConflicts } from '../core/domain/planner';
import { REFERENCE_PRICES } from '../core/domain/prices';
import { recipeCost } from '../core/domain/cost';
import { defaultDays, draftProfile, parseProfile } from '../core/domain/profile';
import { CUISINE_FAMILIES, type PlannedMeal, type UserProfile } from '../core/domain/types';
import { DEFAULT_NOTIFICATION_SETTINGS } from '../core/notifications/schedule';
import { MIGRATIONS, LATEST_VERSION, migrate } from '../core/storage/migrations';
import { SpesoraService } from '../features/app/SpesoraService';
import { newDraft, restoreDraft } from '../features/onboarding/draft';
import {
  fromLegacyIndex,
  moveProgress,
  ONBOARDING_FLOW,
  PREVIEW_ID,
  readProgress,
  resumeStep,
  startProgress,
  V1_STEP_ORDER,
  V2_0_STEP_ORDER,
} from '../features/onboarding/progress';
import { catalog, onboardedService, profile } from './helpers';
import { openNodeDb } from './nodeDb';

/*
 * Chiusura della Personalizzazione V2: ripresa del questionario, salvataggio con e senza ricalcolo, cucine, budget,
 * persistenza e lingue.
 */

const MONDAY = '2026-11-02';
const FLOW = ONBOARDING_FLOW;

/** Bozza come la salvava la V1: senza i campi aggiunti dalla V2 (cucine, priorità, esperienza, ritmo). */
function v1Draft() {
  const { cuisines: _c, priorities: _p, skill: _s, shoppingRhythm: _r, ...profile } = draftProfile();
  return {
    profile: { ...profile, servings: 3, diet: 'vegetariano', excludedAllergens: ['glutine'], dislikedIngredientIds: ['cipolla'], days: defaultDays(25, 40) },
    shoppingFrequency: 2,
    pantry: { pasta_secca: 500, sale: null },
    notifications: { ...DEFAULT_NOTIFICATION_SETTINGS },
  };
}

describe('Questionario interrotto — ripresa per identificativo', () => {
  it('il percorso attuale ha identificativi unici e diversi dall’anteprima', () => {
    expect(new Set(FLOW).size).toBe(FLOW.length);
    expect(FLOW).not.toContain(PREVIEW_ID);
  });

  it('V1, passi ancora esistenti prima delle domande nuove: si riprende dalla stessa domanda', () => {
    for (let i = 0; i <= 5; i++) {
      const id = V1_STEP_ORDER[i];
      expect(resumeStep(fromLegacyIndex(i, V1_STEP_ORDER), FLOW)).toBe(id);
    }
  });

  it('V1, ogni numero salvato: mai la domanda che ora ha lo stesso numero se è un’altra', () => {
    for (let i = 0; i <= V1_STEP_ORDER.length; i++) {
      const old = V1_STEP_ORDER[i] ?? PREVIEW_ID;
      const resumed = resumeStep(fromLegacyIndex(i, V1_STEP_ORDER), FLOW);
      expect(resumed === PREVIEW_ID || FLOW.includes(resumed)).toBe(true);
      // si riprende dalla domanda salvata o da una domanda a cui l'utente non ha ancora risposto
      const answeredBefore = V1_STEP_ORDER.slice(0, i) as readonly string[];
      expect(resumed === old || !answeredBefore.includes(resumed)).toBe(true);
    }
  });

  it('V1, domanda tolta dal percorso (porzioni, orari) o già oltre: riprende dalla prima domanda nuova (cucine)', () => {
    for (const id of ['porzioni', 'quantita', 'gusti', 'tempo', 'orari', 'frequenza', 'giorni-spesa', 'budget', 'strumenti', 'dispensa', 'notifiche']) {
      const i = V1_STEP_ORDER.indexOf(id as (typeof V1_STEP_ORDER)[number]);
      expect(resumeStep(fromLegacyIndex(i, V1_STEP_ORDER), FLOW)).toBe('cucine');
    }
    // il vecchio errore: il numero 13 (budget nella V1) apriva i promemoria e saltava budget e dispensa
    expect(FLOW[13]).toBe('notifiche');
    expect(resumeStep(fromLegacyIndex(13, V1_STEP_ORDER), FLOW)).not.toBe('notifiche');
    // dall'anteprima della V1 si torna alle domande nuove, non all'anteprima
    expect(resumeStep(fromLegacyIndex(17, V1_STEP_ORDER), FLOW)).toBe('cucine');
  });

  it('progressi per id: riprende dal passo salvato; se prima è comparsa una domanda nuova, riprende da quella', () => {
    const saved = { version: 2 as const, current: 'budget', seen: FLOW.slice(0, FLOW.indexOf('budget')) };
    expect(resumeStep(saved, FLOW)).toBe('budget');
    const withNew = [...FLOW.slice(0, 3), 'domanda-nuova', ...FLOW.slice(3)];
    expect(resumeStep(saved, withNew)).toBe('domanda-nuova');
    // un passo salvato che non esiste più: il primo senza risposta
    expect(resumeStep({ ...saved, current: 'passo-tolto' }, FLOW)).toBe('budget');
    // tutto risposto e passo tolto: l'ultimo passo (promemoria), non un passo a caso
    expect(resumeStep({ version: 2, current: 'passo-tolto', seen: [...FLOW] }, FLOW)).toBe('notifiche');
    expect(resumeStep({ version: 2, current: PREVIEW_ID, seen: [...FLOW] }, FLOW)).toBe(PREVIEW_ID);
  });

  it('tornare indietro non cancella i passi confermati; andare avanti li aggiunge una volta', () => {
    let p = startProgress('lingua');
    p = moveProgress(p, 'lingua', 'persone', true);
    p = moveProgress(p, 'persone', 'pasti', true);
    p = moveProgress(p, 'pasti', 'persone', false);
    expect(p).toEqual({ version: 2, current: 'persone', seen: ['lingua', 'persone'] });
    p = moveProgress(p, 'persone', 'pasti', true);
    expect(p.seen).toEqual(['lingua', 'persone']);
    expect(resumeStep(p, FLOW)).toBe('pasti');
  });

  it('progressi illeggibili o assenti: dal numero salvato, con l’ordine della versione che l’ha scritto', () => {
    expect(readProgress(null, 'lingua')).toEqual(startProgress('lingua'));
    expect(readProgress({ draft: v1Draft(), step: 9, progress: { version: 2, current: 7 } }, 'lingua').current).toBe('tempo');
    // la prima V2 (numero senza id) si riconosce dai campi nuovi della bozza
    const v2Draft = newDraft();
    expect(readProgress({ draft: v2Draft, step: 7, progress: null }, 'lingua')).toEqual(fromLegacyIndex(7, V2_0_STEP_ORDER));
    expect(resumeStep(readProgress({ draft: v2Draft, step: 7, progress: null }, 'lingua'), FLOW)).toBe('priorita');
  });

  it('bozza della V1: tutte le risposte restano, i campi nuovi ricevono il valore predefinito', () => {
    const d = restoreDraft(v1Draft());
    expect(d.profile.servings).toBe(3);
    expect(d.profile.diet).toBe('vegetariano');
    expect(d.profile.excludedAllergens).toEqual(['glutine']);
    expect(d.profile.dislikedIngredientIds).toEqual(['cipolla']);
    expect(d.profile.days[0].maxMinutes).toBe(25);
    expect(d.pantry).toEqual({ pasta_secca: 500, sale: null });
    expect(d.profile.cuisines).toEqual([]);
    expect(d.profile.skill).toBe('intermedio');
  });

  it('un campo non più valido non fa perdere le altre risposte', () => {
    const raw = v1Draft();
    const d = restoreDraft({ ...raw, profile: { ...raw.profile, diet: 'dieta-sconosciuta', servings: 4 }, pantry: { ...raw.pantry, riso: -1 } });
    expect(d.profile.diet).toBe('onnivoro');
    expect(d.profile.servings).toBe(4);
    expect(d.profile.dislikedIngredientIds).toEqual(['cipolla']);
    expect(d.pantry).toEqual({ pasta_secca: 500, sale: null });
    expect(restoreDraft('non è una bozza')).toEqual(newDraft());
  });

  it('migrazione del database: i progressi della V1 restano leggibili, quelli nuovi si salvano per id', async () => {
    const db = openNodeDb();
    await migrate(db, MIGRATIONS.filter((m) => m.version <= 3));
    await db.run('INSERT INTO user_preferences (id, data, onboarding_step, onboarding_completed, updated_at) VALUES (1, ?, 9, 0, ?)', [
      JSON.stringify(v1Draft()),
      '2026-11-01T10:00:00.000Z',
    ]);
    expect(await migrate(db)).toBe(LATEST_VERSION);
    const service = new SpesoraService(db, catalog);
    const before = (await service.snapshot(MONDAY)).onboarding!;
    expect(before).toMatchObject({ step: 9, progress: null, completed: false });
    expect(restoreDraft(before.draft).profile.servings).toBe(3);
    const resumed = resumeStep(readProgress(before, FLOW[0]), FLOW);
    expect(resumed).toBe('cucine');

    const progress = { version: 2, current: resumed, seen: [...V1_STEP_ORDER.slice(0, 9)] };
    await service.saveOnboardingStep(restoreDraft(before.draft), FLOW.indexOf(resumed), progress);
    const after = (await service.snapshot(MONDAY)).onboarding!;
    expect(after.progress).toEqual(progress);
    expect(resumeStep(readProgress(after, FLOW[0]), FLOW)).toBe('cucine');
  });
});

/* ------------------------------------------------------------------ */
/* Salvataggio delle preferenze                                        */
/* ------------------------------------------------------------------ */

const recipeOf = (m: PlannedMeal) => catalog.recipe(m.recipeId)!;
/** Ingrediente quantificato (non q.b.) di un pasto: escluderlo crea un conflitto vero. */
const mainIngredient = (m: PlannedMeal) => recipeOf(m).ingredients.find((i) => !i.toTaste && !catalog.ingredient(i.ingredientId).staple)!.ingredientId;

/** Piano con un pasto cucinato, una spesa confermata e una ricetta scelta a mano. */
async function lived(start: UserProfile) {
  const { service, db } = await onboardedService(start, MONDAY);
  let snap = await service.snapshot(MONDAY);
  const cooked = snap.meals[0];
  await service.markCooked(cooked.id);
  snap = await service.snapshot(MONDAY);
  const trip = snap.shopping.trips[0];
  const bought = trip.lines.filter((l) => !l.toTaste).slice(0, 3);
  await service.confirmShopping(trip.date, bought.map((l) => ({ ingredientId: l.ingredientId, qty: l.qty, toTaste: false })), true, 2350);
  snap = await service.snapshot(MONDAY);
  const manual = snap.meals.find((m) => m.status === 'planned' && m.mealType === 'cena' && m.date > MONDAY)!;
  const pick = catalog.catalog.recipes.find((r) => r.mealTypes.includes('cena') && r.id !== manual.recipeId && r.totalMinutes <= 30 && r.equipment.every((e) => start.equipment.includes(e)))!;
  await service.replaceRecipe(manual.id, pick.id);
  return { service, db, cooked, manualId: manual.id, pickId: pick.id, before: await service.snapshot(MONDAY) };
}

/** Ciò che nessun salvataggio può toccare: pasti cucinati, spesa confermata, acquisti, dispensa. */
function untouchable(snap: Awaited<ReturnType<SpesoraService['snapshot']>>) {
  return {
    done: snap.meals.filter((m) => m.status !== 'planned'),
    trips: snap.confirmedTrips,
    purchased: [...snap.purchased.entries()].sort(),
    pantry: [...snap.pantry.entries()].sort(),
    history: snap.history,
  };
}

describe('Salvataggio delle preferenze — tre azioni esplicite', () => {
  it('«Salva senza aggiornare»: nessun pasto cambia; quelli con un nuovo allergene sono segnalati e non più presentati come adatti', async () => {
    const start = profile({ servings: 2 });
    const { service, before } = await lived(start);
    const result = await service.updateProfile({ ...start, excludedAllergens: ['glutine'] }, MONDAY, 'keep');
    const after = await service.snapshot(MONDAY);
    expect(after.meals).toEqual(before.meals);
    expect(after.profile?.excludedAllergens).toEqual(['glutine']);
    const withGluten = before.meals.filter((m) => m.status === 'planned' && catalog.factsOf(recipeOf(m)).allergens.includes('glutine'));
    expect(withGluten.length).toBeGreaterThan(0);
    expect(result.replaced).toBe(0);
    expect(result.conflicts).toBe(after.conflicts.length);
    for (const m of withGluten) expect(after.conflicts.find((c) => c.mealId === m.id)?.reasons).toContain('allergeni');
    // un pasto segnalato non è mai uno già cucinato
    for (const c of after.conflicts) expect(after.meals.find((m) => m.id === c.mealId)?.status).toBe('planned');
    // il conflitto si risolve cambiando ricetta: le alternative proposte rispettano già il nuovo vincolo
    const first = after.conflicts[0];
    const alternatives = await service.alternatives(first.mealId, MONDAY);
    expect(alternatives.length).toBeGreaterThan(0);
    for (const a of alternatives) expect(catalog.factsOf(a.recipe).allergens).not.toContain('glutine');
    await service.replaceRecipe(first.mealId, alternatives[0].recipe.id);
    expect((await service.snapshot(MONDAY)).conflicts.find((c) => c.mealId === first.mealId)).toBeUndefined();
  });

  it('«Salva e aggiorna il piano»: ricalcola i pasti futuri, tiene la ricetta scelta a mano se compatibile, nessun conflitto resta', async () => {
    const start = profile({ servings: 2 });
    const { service, before, manualId, pickId } = await lived(start);
    const other = before.meals.find((m) => m.status === 'planned' && m.source === 'auto')!;
    const excluded = mainIngredient(other);
    const pickUsesIt = catalog.recipe(pickId)!.ingredients.some((i) => i.ingredientId === excluded);
    const result = await service.updateProfile({ ...start, dislikedIngredientIds: [excluded] }, MONDAY, 'update');
    const after = await service.snapshot(MONDAY);
    expect(result.replaced).toBeGreaterThan(0);
    expect(result.conflicts).toBe(0);
    expect(after.conflicts).toEqual([]);
    for (const m of after.meals.filter((x) => x.status === 'planned')) expect(recipeOf(m).ingredients.some((i) => i.ingredientId === excluded)).toBe(false);
    // la scelta manuale resta se rispetta ancora i vincoli, altrimenti viene sostituita
    expect(after.meals.find((m) => m.id === manualId)?.recipeId === pickId).toBe(!pickUsesIt);
  });

  it('la ricetta scelta a mano diventata incompatibile viene sostituita solo con «aggiorna», segnalata con «senza aggiornare»', async () => {
    const start = profile({ servings: 2 });
    const a = await lived(start);
    const excluded = mainIngredient(a.before.meals.find((m) => m.id === a.manualId)!);
    await a.service.updateProfile({ ...start, excludedIngredientIds: [excluded] }, MONDAY, 'keep');
    let snap = await a.service.snapshot(MONDAY);
    expect(snap.meals.find((m) => m.id === a.manualId)?.recipeId).toBe(a.pickId);
    expect(snap.conflicts.some((c) => c.mealId === a.manualId)).toBe(true);
    await a.service.updateProfile({ ...start, excludedIngredientIds: [excluded] }, MONDAY, 'update');
    snap = await a.service.snapshot(MONDAY);
    expect(snap.meals.find((m) => m.id === a.manualId)?.recipeId).not.toBe(a.pickId);
    expect(snap.conflicts).toEqual([]);
  });

  it('nessuna scelta modifica o cancella pasti cucinati, spesa confermata, acquisti o dispensa', async () => {
    const start = profile({ servings: 2 });
    for (const mode of ['keep', 'update', 'times'] as const) {
      const { service, before, cooked } = await lived(start);
      // il nuovo vincolo colpisce proprio la ricetta già cucinata
      const excluded = mainIngredient(cooked);
      const next = mode === 'times' ? { ...start, days: start.days.map((d) => ({ ...d, mealTimes: { ...d.mealTimes, cena: 21 * 60 } })) } : { ...start, excludedIngredientIds: [excluded], servings: 4 };
      await service.updateProfile(next, MONDAY, mode);
      const after = await service.snapshot(MONDAY);
      expect(untouchable(after)).toEqual(untouchable(before));
      expect(after.meals.find((m) => m.id === cooked.id)).toEqual(before.meals.find((m) => m.id === cooked.id));
      expect(after.conflicts.some((c) => c.mealId === cooked.id)).toBe(false);
    }
  });

  it('solo orari cambiati: nessuna ricetta cambia; si spostano i pasti all’orario di prima, non quelli con un orario scelto a mano', async () => {
    const start = profile({ servings: 2 });
    const { service, before } = await lived(start);
    const dinners = before.meals.filter((m) => m.status === 'planned' && m.mealType === 'cena');
    await service.setMealTime(dinners[1].id, 19 * 60 + 15);
    const next = { ...start, days: start.days.map((d) => ({ ...d, mealTimes: { ...d.mealTimes, cena: 21 * 60 } })) };
    const result = await service.updateProfile(next, MONDAY, 'times');
    const after = await service.snapshot(MONDAY);
    expect(result).toEqual({ replaced: 0, conflicts: 0 });
    expect(after.meals.map((m) => m.recipeId)).toEqual(before.meals.map((m) => m.recipeId));
    expect(after.meals.find((m) => m.id === dinners[0].id)?.timeMinutes).toBe(21 * 60);
    expect(after.meals.find((m) => m.id === dinners[1].id)?.timeMinutes).toBe(19 * 60 + 15);
  });

  it('dati non validi: niente viene salvato e il piano resta com’è (come «Annulla»)', async () => {
    const start = profile({ servings: 2 });
    const { service, before } = await lived(start);
    await expect(service.updateProfile({ ...start, servings: 0 }, MONDAY, 'update')).rejects.toThrow();
    const after = await service.snapshot(MONDAY);
    expect(after.profile).toEqual(before.profile);
    expect(after.meals).toEqual(before.meals);
  });
});

/* ------------------------------------------------------------------ */
/* Cucine                                                              */
/* ------------------------------------------------------------------ */

function weekOf(p: UserProfile) {
  return generatePlan({ profile: p, catalog, startDate: MONDAY, days: 7, pantry: new Map(), history: [], favorites: new Set(), seed: 7 });
}
const mains = (meals: PlannedMeal[]) => meals.filter((m) => m.mealType === 'pranzo' || m.mealType === 'cena');

describe('Cucine — predefinito esplicito, scelte strette, mai cucine non scelte', () => {
  it('nessuna cucina scelta = tutte le cucine del catalogo, non un filtro vuoto', () => {
    const p = profile();
    expect(p.cuisines).toEqual([]);
    expect(cuisinesFor(p)).toEqual(CUISINE_FAMILIES);
    const out = weekOf(p);
    expect(mains(out.meals)).toHaveLength(14);
    expect(out.issues).toEqual([]);
  });

  it('cucina con poche ricette (spagnola): solo piatti spagnoli, i pasti scoperti restano vuoti con la preferenza da cambiare', () => {
    const p = profile({ cuisines: ['spagnola'] });
    const coverage = cuisineCoverage(p, catalog);
    expect(coverage.spagnola.compatible).toBeGreaterThan(0);
    expect(coverage.spagnola.compatible).toBeLessThan(14);
    const out = weekOf(p);
    for (const m of mains(out.meals)) expect(cuisineFamilyOf(recipeOf(m))).toBe('spagnola');
    const empty = out.issues.filter((i) => i.mealType === 'pranzo' || i.mealType === 'cena');
    expect(mains(out.meals).length + empty.length).toBe(14);
    for (const i of empty) expect(['cucine', 'cucina', 'tempo']).toContain(i.fix);
  });

  it('cucina senza ricette (tedesca): nessun piatto di un’altra cucina, ogni pasto vuoto dice di cambiare le cucine', () => {
    const p = profile({ cuisines: ['tedesca'] });
    expect(cuisineCoverage(p, catalog).tedesca.total).toBe(0);
    const out = weekOf(p);
    expect(mains(out.meals)).toHaveLength(0);
    expect(out.issues).toHaveLength(14);
    for (const i of out.issues) {
      expect(i.code).toBe('no_recipes_for_choices');
      expect(i.fix).toBe('cucine');
    }
  });

  it('nel Profilo il numero di ricette per cucina tiene conto del tempo per cucinare', () => {
    const p = profile();
    const all = cuisineCoverage(p, catalog);
    const quick = cuisineCoverage(p, catalog, 30);
    for (const c of CUISINE_FAMILIES) expect(quick[c].compatible).toBeLessThanOrEqual(all[c].compatible);
    expect(CUISINE_FAMILIES.some((c) => quick[c].compatible < all[c].compatible)).toBe(true);
    const spanish = catalog.catalog.recipes.filter((r) => cuisineFamilyOf(r) === 'spagnola' && r.mealTypes.some((m) => m === 'pranzo' || m === 'cena'));
    const fitting = spanish.filter((r) => r.totalMinutes <= 30).length;
    expect(quick.spagnola.compatible).toBeLessThanOrEqual(fitting);
  });

  it('i vincoli tassativi (impossibili) non rimandano a una preferenza da allargare', () => {
    const p = profile({ diet: 'vegano', excludedIngredientIds: catalog.catalog.ingredients.map((i) => i.id) });
    const out = weekOf(p);
    expect(out.meals).toHaveLength(0);
    for (const i of out.issues) {
      expect(i.code).toBe('no_compatible_recipes');
      expect(i.fix).toBeUndefined();
    }
  });
});

/* ------------------------------------------------------------------ */
/* Budget                                                              */
/* ------------------------------------------------------------------ */

describe('Budget senza prezzi attendibili', () => {
  const p = parseProfile({ ...draftProfile(), budget: { mode: 'limite', amountCents: 4000, period: 'settimana', scope: 'pasti_spesora', store: 'non_indicato' } });

  it('nessun prezzo di riferimento incluso nell’app: niente cifre stimate', async () => {
    expect(REFERENCE_PRICES).toEqual([]);
    const { service } = await onboardedService(p, MONDAY);
    const snap = await service.snapshot(MONDAY);
    expect(snap.economics?.shopping.completeness).toBe('assente');
    expect(snap.economics?.shopping.knownCents).toBe(0);
    expect(snap.economics?.budget.withinBudget).toBeNull();
    const meal = snap.meals[0];
    const cost = recipeCost(recipeOf(meal), catalog, snap.prices, meal.servings, p.portions, new Map());
    expect(cost.completeness).toBe('assente');
    expect(cost.perServingCents).toBeNull();
  });

  it('con un solo prezzo inserito la stima è parziale e il budget non dà verdetti', async () => {
    const { service } = await onboardedService(p, MONDAY);
    const line = (await service.snapshot(MONDAY)).shopping.trips[0].lines.find((l) => !l.toTaste)!;
    await service.setUserPrice(line.ingredientId, 150, 500, MONDAY);
    const snap = await service.snapshot(MONDAY);
    expect(snap.economics?.shopping.completeness).toBe('parziale');
    expect(snap.economics?.budget.withinBudget).toBeNull();
  });

  it('i testi del budget sono un riferimento, non una garanzia, in tutte le lingue', async () => {
    for (const lang of LANGS) {
      await setLanguage(lang);
      expect(t('onboarding:budget.notGuarantee').length).toBeGreaterThan(40);
    }
    // nessuna stringa promette di rispettare il budget
    await setLanguage('it');
    expect(t('onboarding:budget.notGuarantee')).toMatch(/non una garanzia/);
    await setLanguage('en');
    expect(t('onboarding:budget.notGuarantee')).toMatch(/not a guarantee/);
  });
});

/* ------------------------------------------------------------------ */
/* Persistenza e lingue                                                */
/* ------------------------------------------------------------------ */

const LANGS: LanguageCode[] = ['it', 'en', 'es', 'de', 'fr', 'pt-BR'];
const startLanguage = currentLanguage();
afterAll(async () => {
  await setLanguage(startLanguage);
});

describe('Persistenza delle preferenze', () => {
  it('le preferenze V2 e i pasti segnalati restano dopo la chiusura dell’app', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'mina-pref-'));
    const file = join(dir, 'mina.db');
    try {
      let db = openNodeDb(file);
      await migrate(db);
      let service = new SpesoraService(db, catalog);
      const start = profile({ servings: 2 });
      await service.completeOnboarding(start, [], DEFAULT_NOTIFICATION_SETTINGS, MONDAY);
      const target = mainIngredient((await service.snapshot(MONDAY)).meals[0]);
      const edited = {
        ...start,
        cuisines: ['italiana', 'asiatica'],
        priorities: { primary: 'velocita', secondary: 'risparmio' },
        skill: 'principiante',
        shoppingRhythm: 'settimanale',
        dislikedIngredientIds: [target],
        budget: { mode: 'limite', amountCents: 5000, period: 'settimana', scope: 'pasti_spesora', store: 'non_indicato' },
      };
      await service.updateProfile(edited, MONDAY, 'keep');
      const before = await service.snapshot(MONDAY);
      db.close();

      db = openNodeDb(file);
      expect(await migrate(db)).toBe(LATEST_VERSION);
      service = new SpesoraService(db, catalog);
      const after = await service.snapshot(MONDAY);
      expect(after.profile).toEqual(before.profile);
      expect(after.profile).toMatchObject({ cuisines: ['italiana', 'asiatica'], skill: 'principiante', shoppingRhythm: 'settimanale', priorities: { primary: 'velocita', secondary: 'risparmio' } });
      expect(after.meals).toEqual(before.meals);
      expect(after.conflicts).toEqual(before.conflicts);
      expect(after.conflicts.length).toBeGreaterThan(0);
      db.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('Testi nuovi nelle sei lingue', () => {
  const vars = { count: 2, recipe: 'X', when: 'Y', meal: 'Z', reasons: 'R', n: 3 };
  const keys = [
    'profile:replan.title',
    'profile:replan.text',
    'profile:replan.update',
    'profile:replan.keep',
    'profile:edit.savedConflicts',
    'week:conflicts',
    'week:conflictsHint',
    'week:issueFix',
    'week:meal.unsuitable',
    'home:conflict',
    'home:conflictHint',
    'recipes:detail.unsuitable',
    'onboarding:cuisines.allAvailable',
    'action.cancel',
  ];

  it('ogni testo esiste, è tradotto e non lascia variabili vuote', async () => {
    const seen = new Map<string, Set<string>>();
    for (const lang of LANGS) {
      await setLanguage(lang);
      for (const key of keys) {
        for (const count of [1, 2, 5]) {
          const text = t(key, { ...vars, count });
          expect(text, `${lang} ${key}`).not.toBe(key);
          expect(text, `${lang} ${key}`).not.toMatch(/[{}]/);
          expect(text.trim().length).toBeGreaterThan(1);
          if (count === 2) seen.set(key, (seen.get(key) ?? new Set()).add(text));
        }
      }
    }
    // traduzioni vere: almeno 4 testi diversi su 6 lingue (alcune parole coincidono, es. «Semana»)
    for (const key of keys) expect(seen.get(key)!.size, key).toBeGreaterThanOrEqual(4);
  });

  it('i motivi di un pasto non più adatto sono tradotti per ogni vincolo', async () => {
    const p = profile({ excludedAllergens: ['glutine'], excludedIngredientIds: ['cipolla'], dislikedIngredientIds: ['aglio'], diet: 'vegano', equipment: [] });
    const meals: PlannedMeal[] = catalog.catalog.recipes.slice(0, 40).map((r, i) => ({
      id: `m${i}`,
      date: MONDAY,
      mealType: 'cena',
      timeMinutes: 1200,
      recipeId: r.id,
      servings: 2,
      status: 'planned',
      source: 'auto',
      reasons: [],
    }));
    const reasons = new Set(mealConflicts(meals, p, catalog, MONDAY).flatMap((c) => c.reasons));
    expect(reasons.size).toBeGreaterThanOrEqual(4);
    for (const lang of LANGS) {
      await setLanguage(lang);
      for (const r of reasons) expect(conflictReasons([r])).not.toMatch(/services:|conflict\./);
    }
  });
});
