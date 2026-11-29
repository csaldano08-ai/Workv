import { z } from 'zod';

/*
 * Progressi del questionario per identificativo di passo, non per numero di schermata.
 *
 * Si salvano il passo aperto e i passi già confermati («Avanti» o «Salta»). Alla ripresa:
 * - se il passo salvato esiste ancora e tutti quelli prima hanno una risposta, si riprende da lì;
 * - altrimenti si riprende dal primo passo senza risposta. Le risposte restano nella bozza, legate al loro campo:
 *   nessuna viene mai attribuita a una domanda diversa.
 *
 * Le versioni precedenti salvavano solo il numero della schermata. Per leggerlo serve l'ordine dei passi di quella
 * versione (sotto, congelato): il numero diventa l'elenco dei passi già superati.
 */

export const PREVIEW_ID = 'anteprima';
export const PROGRESS_VERSION = 2;

export interface OnboardingProgress {
  version: typeof PROGRESS_VERSION;
  /** Passo aperto (id) o l'anteprima. */
  current: string;
  /** Passi confermati almeno una volta, anche se poi l'utente è tornato indietro. */
  seen: string[];
}

/** Questionario V1 (ultima versione pubblicata prima della V2): 17 passi, poi l'anteprima. */
export const V1_STEP_ORDER = [
  'lingua',
  'persone',
  'pasti',
  'dieta',
  'esclusioni',
  'non-graditi',
  'porzioni',
  'quantita',
  'gusti',
  'tempo',
  'orari',
  'frequenza',
  'giorni-spesa',
  'budget',
  'strumenti',
  'dispensa',
  'notifiche',
] as const;

/** Prima versione della V2 (salvava ancora il numero): 14 passi, poi l'anteprima. */
export const V2_0_STEP_ORDER = [
  'lingua',
  'persone',
  'pasti',
  'dieta',
  'esclusioni',
  'non-graditi',
  'cucine',
  'priorita',
  'tempo',
  'cucina',
  'spesa',
  'budget',
  'dispensa',
  'notifiche',
] as const;

/**
 * Percorso attuale del questionario (identificativi dei passi, in ordine). È l'unica fonte dell'ordine: il registro
 * dei passi lo segue. Si può cambiare liberamente: i progressi salvati restano validi perché sono per id.
 */
export const ONBOARDING_FLOW: readonly string[] = [
  'lingua',
  'persone',
  'pasti',
  'dieta',
  'esclusioni',
  'non-graditi',
  'cucine',
  'priorita',
  'tempo',
  'cucina',
  'spesa',
  'budget',
  'dispensa',
  'notifiche',
];

/**
 * Passi attuali che uniscono passi precedenti con la stessa domanda: hanno già una risposta se l'avevano tutti.
 * I passi con domande nuove (cucine, priorità, esperienza in cucina) non compaiono: vanno sempre mostrati.
 */
const MERGED_FROM: Record<string, readonly string[]> = { spesa: ['frequenza', 'giorni-spesa'] };

const progressSchema = z.object({ version: z.literal(PROGRESS_VERSION), current: z.string().min(1), seen: z.array(z.string()) });

export function startProgress(first: string): OnboardingProgress {
  return { version: PROGRESS_VERSION, current: first, seen: [] };
}

/** Numero di schermata salvato da una versione precedente → passi già superati in quella versione. */
export function fromLegacyIndex(index: number, order: readonly string[]): OnboardingProgress {
  const i = Number.isFinite(index) ? Math.max(0, Math.floor(index)) : 0;
  return { version: PROGRESS_VERSION, current: order[i] ?? PREVIEW_ID, seen: order.slice(0, i) };
}

/** La bozza viene dalla V2? (ha i campi aggiunti dalla V2; quelle della V1 no) */
function isV2Draft(draft: unknown): boolean {
  const profile = (draft as { profile?: unknown } | null)?.profile;
  return !!profile && typeof profile === 'object' && 'skill' in profile && 'cuisines' in profile;
}

/** Progressi salvati, di qualsiasi versione. Senza nulla di leggibile si riparte dal primo passo. */
export function readProgress(saved: { draft: unknown; step: number; progress?: unknown } | null, first: string): OnboardingProgress {
  if (!saved) return startProgress(first);
  const parsed = progressSchema.safeParse(saved.progress);
  if (parsed.success) return { ...parsed.data, seen: [...new Set(parsed.data.seen)] };
  return fromLegacyIndex(saved.step, isV2Draft(saved.draft) ? V2_0_STEP_ORDER : V1_STEP_ORDER);
}

function answeredIn(progress: OnboardingProgress) {
  const seen = new Set(progress.seen);
  return (id: string) => seen.has(id) || (MERGED_FROM[id]?.every((s) => seen.has(s)) ?? false);
}

/** Passo da cui riprendere nel percorso attuale (id di `flow` o l'anteprima). */
export function resumeStep(progress: OnboardingProgress, flow: readonly string[]): string {
  if (flow.length === 0) return PREVIEW_ID;
  const answered = answeredIn(progress);
  const at = progress.current === PREVIEW_ID ? flow.length : flow.indexOf(progress.current);
  if (at >= 0 && flow.slice(0, at).every(answered)) return progress.current;
  // il passo salvato non esiste più, o prima ci sono domande nuove: il primo passo senza risposta
  return flow.find((id) => !answered(id)) ?? flow[flow.length - 1];
}

/** Aggiorna i progressi quando si cambia passo: confermare un passo (andare avanti) lo segna come visto. */
export function moveProgress(progress: OnboardingProgress, from: string, to: string, forward: boolean): OnboardingProgress {
  const seen = forward && from !== PREVIEW_ID && !progress.seen.includes(from) ? [...progress.seen, from] : progress.seen;
  return { version: PROGRESS_VERSION, current: to, seen };
}
