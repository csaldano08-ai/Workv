import { t } from '../../i18n';

/**
 * Caricamento illustrato (concept C): gli ingredienti ballano mentre Mina lavora, poi si riuniscono.
 * `withLoader` mostra l'animazione, esegue il lavoro e restituisce il suo risultato.
 * Senza un LoaderHost montato (test, script) il lavoro viene eseguito direttamente.
 */
export interface LoaderText {
  title: string;
  subtitle?: string;
  /** Frase mostrata quando gli ingredienti si riuniscono. */
  done?: string;
}
type Handler = <T>(text: LoaderText, task: () => Promise<T>) => Promise<T>;
let handler: Handler | null = null;

export function setLoaderHandler(h: Handler | null): void {
  handler = h;
}

export function withLoader<T>(text: LoaderText, task: () => Promise<T>): Promise<T> {
  return handler ? handler(text, task) : task();
}

/**
 * Nessuna attesa aggiunta: il caricamento resta aperto quanto il lavoro vero, poi un breve momento finale
 * (gli ingredienti si riuniscono e compare la frase di chiusura). Più breve con "Riduci movimento".
 */
export function loaderDoneMs(reducedMotion: boolean): { gather: number; hold: number } {
  return reducedMotion ? { gather: 1, hold: 250 } : { gather: 450, hold: 450 };
}

/** Oltre questo tempo il caricamento si chiude con un errore invece di restare aperto all'infinito. */
export const LOADER_TIMEOUT_MS = 20000;

export class LoaderTimeoutError extends Error {}

/** Esegue il lavoro, ma si arrende dopo `ms` millisecondi (il caricamento non resta mai aperto per sempre). */
export function withTimeout<T>(task: () => Promise<T>, ms = LOADER_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new LoaderTimeoutError(t('ui:loader.timeout'))), ms);
  });
  return Promise.race([task(), timeout]).finally(() => clearTimeout(timer));
}

/** Frasi del caricamento nei momenti in cui Mina compone le ricette (getter: lette nella lingua corrente). */
export const LOADER_TEXT = {
  get firstWeek(): LoaderText {
    return { title: t('mascot:loader.firstWeek.title'), subtitle: t('mascot:loader.firstWeek.subtitle'), done: t('mascot:loader.firstWeek.done') };
  },
  get regenerate(): LoaderText {
    return { title: t('mascot:loader.regenerate.title'), subtitle: t('mascot:loader.regenerate.subtitle'), done: t('mascot:loader.regenerate.done') };
  },
  get expiring(): LoaderText {
    return { title: t('mascot:loader.expiring.title'), subtitle: t('mascot:loader.expiring.subtitle'), done: t('mascot:loader.expiring.done') };
  },
};
