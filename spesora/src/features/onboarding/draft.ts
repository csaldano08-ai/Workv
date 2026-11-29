import { z } from 'zod';
import { draftProfile, notificationSettingsSchema, profileSchema } from '../../core/domain/profile';
import { DEFAULT_NOTIFICATION_SETTINGS, type NotificationSettings } from '../../core/notifications/schedule';
import { toMilli } from '../../core/domain/quantity';
import type { UserProfile } from '../../core/domain/types';
import type { InitialPantryItem } from '../app/SpesoraService';

export interface OnboardingDraft {
  profile: UserProfile;
  shoppingFrequency: number;
  /** Dispensa iniziale: quantità in unità canonica (g, ml, pz); null = presente (q.b.). */
  pantry: Record<string, number | null>;
  notifications: NotificationSettings;
}

export function newDraft(): OnboardingDraft {
  return { profile: draftProfile(), shoppingFrequency: 2, pantry: {}, notifications: { ...DEFAULT_NOTIFICATION_SETTINGS } };
}

const draftSchema = z.object({
  profile: profileSchema,
  shoppingFrequency: z.number().int().min(1).max(7),
  pantry: z.record(z.string(), z.number().nonnegative().nullable()),
  notifications: notificationSettingsSchema,
});

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Tiene i campi leggibili di un oggetto e mette il valore predefinito solo dove il campo salvato non è valido. */
function salvage<T extends object>(schema: z.ZodObject, raw: unknown, fallback: T): T {
  if (!isRecord(raw)) return fallback;
  const out: Record<string, unknown> = { ...(fallback as Record<string, unknown>) };
  for (const [key, field] of Object.entries(schema.shape)) {
    if (!(key in raw)) continue;
    const res = (field as z.ZodType).safeParse(raw[key]);
    if (res.success) out[key] = res.data;
  }
  const whole = schema.safeParse(out);
  return whole.success ? (whole.data as T) : fallback;
}

/**
 * Ripristina una bozza salvata, anche da una versione precedente dell'app: i campi nuovi ricevono il valore
 * predefinito e un campo non più valido non fa perdere le altre risposte (senza crash).
 */
export function restoreDraft(raw: unknown): OnboardingDraft {
  const parsed = draftSchema.safeParse(raw);
  if (parsed.success) return parsed.data as OnboardingDraft;
  const base = newDraft();
  if (!isRecord(raw)) return base;
  const frequency = draftSchema.shape.shoppingFrequency.safeParse(raw.shoppingFrequency);
  const pantry: Record<string, number | null> = {};
  if (isRecord(raw.pantry)) {
    for (const [id, qty] of Object.entries(raw.pantry)) if (qty === null || (typeof qty === 'number' && Number.isFinite(qty) && qty >= 0)) pantry[id] = qty;
  }
  return {
    profile: salvage(profileSchema, raw.profile, base.profile),
    shoppingFrequency: frequency.success ? frequency.data : base.shoppingFrequency,
    pantry,
    notifications: salvage(notificationSettingsSchema, raw.notifications, base.notifications),
  };
}

export function pantryItems(draft: OnboardingDraft): InitialPantryItem[] {
  return Object.entries(draft.pantry).map(([ingredientId, qty]) => ({ ingredientId, qty: qty === null ? null : toMilli(qty) }));
}

/** Ingredienti comuni proposti per la dispensa iniziale. */
export const QUICK_PANTRY: string[] = [
  'pasta_secca',
  'riso',
  'pomodori_pelati',
  'passata_pomodoro',
  'ceci_cotti',
  'fagioli_cannellini',
  'tonno_scatola',
  'uova',
  'latte',
  'parmigiano',
  'cipolla',
  'patata',
  'carota',
  'fiocchi_avena',
  'fette_biscottate',
  'farina',
  'olio_evo',
  'sale',
  'pepe',
  'aglio',
  'origano',
  'zucchero',
];

/** Ingredienti spesso non graditi, proposti come scorciatoia. */
export const COMMON_DISLIKES: string[] = [
  'cipolla',
  'aglio',
  'peperone',
  'melanzana',
  'funghi_champignon',
  'zucca',
  'cavolfiore',
  'broccolo',
  'finocchio',
  'olive_nere',
  'capperi',
  'tonno_scatola',
  'salmone',
  'tofu',
  'lenticchie_cotte',
  'peperoncino',
];

/** Tempo per cucinare nel questionario: 10–15, 15–30, 30–45 minuti o nessun limite (il massimo del profilo). */
export const NO_TIME_LIMIT = 240;
export const TIME_CHOICES = [15, 30, 45, NO_TIME_LIMIT] as const;
