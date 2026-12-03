/**
 * Testi della waitlist in italiano e inglese (un'unica base di codice, due percorsi: /it/ e /en/).
 * Nessuna recensione, nessun numero di iscritti, nessuna data di lancio: non esistono ancora.
 */
export type Lang = 'it' | 'en';
export const LANGS: Lang[] = ['it', 'en'];

export const ROUTES = {
  it: { home: '/it/', privacy: '/it/privacy/', terms: '/it/condizioni/', confirmed: '/it/iscrizione-confermata/' },
  en: { home: '/en/', privacy: '/en/privacy/', terms: '/en/terms/', confirmed: '/en/subscription-confirmed/' },
} as const;

const it = {
  htmlLang: 'it',
  meta: {
    title: 'Mina — La tua settimana. Un pensiero in meno.',
    description: 'Mina organizza i tuoi pasti, semplifica la spesa e ti guida in cucina. Iscriviti alla waitlist per ricevere un avviso al lancio.',
  },
  skip: 'Vai al modulo di iscrizione',
  langLabel: 'Lingua',
  langNames: { it: 'Italiano', en: 'English' },
  hero: {
    eyebrow: 'Presto disponibile',
    title1: 'La tua settimana.',
    title2: 'Un pensiero in meno.',
    lead: 'Organizza i tuoi pasti, semplifica la spesa e cucina secondo i tuoi ritmi.',
    mockAlt1: 'La schermata «La tua settimana» dell’app Mina con i pasti del 1–7 dicembre',
    mockAlt2: 'La schermata «Oggi» dell’app Mina con la cena di stasera, pasta e broccoli',
    chips: ['Pianifica i pasti', 'Fai la spesa', 'Cucina con facilità'],
    note: ['Pianifica', 'Spesa', 'Cucina'],
  },
  form: {
    title: 'Avvisami al lancio',
    info: 'Iscriviti per ricevere un avviso quando Mina sarà disponibile.',
    emailLabel: 'Il tuo indirizzo email',
    emailPlaceholder: 'nome@esempio.it',
    consent: 'Accetto di ricevere da Mina un’email per l’avviso di lancio. Ho letto l’',
    consentLink: 'informativa privacy',
    consentEnd: '. Posso annullare l’iscrizione in qualsiasi momento.',
    submit: 'Avvisami al lancio',
    sending: 'Invio in corso…',
    sentTitle: 'Controlla la tua casella di posta.',
    sent: 'Controlla la tua casella di posta. Ti abbiamo inviato un’email per confermare l’iscrizione.',
    sentHint: 'Se non la trovi, guarda anche nella cartella spam o promozioni.',
    errors: {
      empty: 'Scrivi il tuo indirizzo email.',
      invalid: 'Questo indirizzo email non sembra corretto. Controlla e riprova.',
      consent: 'Per iscriverti serve il tuo consenso a ricevere l’avviso di lancio.',
      offline: 'Sembra che tu sia offline. Controlla la connessione e riprova.',
      unavailable: 'Il servizio di iscrizione non risponde in questo momento. Riprova tra qualche minuto.',
      generic: 'Non siamo riusciti a inviare la richiesta. Riprova tra qualche minuto.',
    },
    closedTitle: 'Le iscrizioni apriranno a breve',
    closed: 'La lista d’attesa non è ancora aperta. Torna presto: il modulo sarà attivo qui.',
    demoBadge: 'Modalità dimostrativa',
    demoNote: 'Questa è una prova: nessuna email viene raccolta, salvata o inviata.',
    demoScenario: 'Risposta simulata del servizio',
    demoScenarios: {
      ok: 'Richiesta accettata',
      duplicate: 'Email già presente (stessa risposta)',
      unavailable: 'Servizio non disponibile',
      error: 'Errore generico',
    },
    privacyNote: 'Raccogliamo solo l’email, per questo unico avviso.',
    legalPrefix: 'Leggi l’',
    legalAnd: ' e le ',
    termsLink: 'condizioni dell’iscrizione',
    previewBadge: 'Anteprima',
    previewNote: 'Modulo reale di Brevo, solo in anteprima: le iscrizioni non sono ancora aperte al pubblico.',
  },
  benefits: {
    title: 'Cosa fa Mina',
    items: [
      { title: 'I tuoi pasti, già organizzati.', text: 'Mina prepara la tua settimana partendo dai tuoi gusti, dai tuoi orari e da quante persone siete a tavola.', shot: 'settimana', alt: 'La settimana dei pasti nell’app Mina' },
      { title: 'Una lista della spesa pensata per la tua settimana.', text: 'Gli ingredienti del piano, con le quantità giuste e divisi per reparto. Prendi, spunti, fatto.', shot: 'spesa', alt: 'La lista della spesa nell’app Mina, divisa per reparto' },
      { title: 'Ricette da seguire passo dopo passo.', text: 'La Modalità Cucina ti accompagna un passaggio alla volta, con il timer quando serve.', shot: 'cucina', alt: 'La Modalità Cucina dell’app Mina al passaggio 2 di 5' },
    ],
  },
  closing: { slogan: 'Mina. Un pensiero in meno.', line1: 'Mina.', line2: 'Un pensiero in meno.', sub: 'La tua settimana sta per diventare più semplice.', cta: 'Iscriviti alla lista d’attesa' },
  footer: { terms: 'Condizioni', privacy: 'Informativa privacy', contacts: 'Contatti', social: 'Social', rights: 'Mina' },
  confirmed: {
    title: 'Ci sei!',
    text: 'Ci sei! Ti avviseremo quando Mina sarà disponibile.',
    note: 'Se sei arrivato qui senza aver cliccato il link nell’email di conferma, l’iscrizione non è ancora completa: controlla la tua casella di posta.',
    back: 'Torna alla pagina di Mina',
  },
  notFound: { title: 'Pagina non trovata', text: 'Questa pagina non esiste. Ma Mina sì.', back: 'Vai alla pagina di Mina' },
};

const en: typeof it = {
  htmlLang: 'en',
  meta: {
    title: 'Mina — Your week. One less thing to think about.',
    description: 'Mina plans your meals, simplifies your shopping and guides you in the kitchen. Join the waitlist to hear when it launches.',
  },
  skip: 'Skip to the sign-up form',
  langLabel: 'Language',
  langNames: { it: 'Italiano', en: 'English' },
  hero: {
    eyebrow: 'Coming soon',
    title1: 'Your week.',
    title2: 'One less thing to think about.',
    lead: 'Plan your meals, simplify your shopping and cook at your own pace.',
    mockAlt1: 'The “Your week” screen of the Mina app with the meals for 1–7 December',
    mockAlt2: 'The “Today” screen of the Mina app with tonight’s dinner, pasta with broccoli',
    chips: ['Plan your meals', 'Shop with a list', 'Cook with ease'],
    note: ['Plan', 'Shop', 'Cook'],
  },
  form: {
    title: 'Notify me at launch',
    info: 'Sign up to get an email when Mina is available.',
    emailLabel: 'Your email address',
    emailPlaceholder: 'name@example.com',
    consent: 'I agree to receive one email from Mina announcing its launch. I have read the ',
    consentLink: 'privacy notice',
    consentEnd: '. I can unsubscribe at any time.',
    submit: 'Notify me at launch',
    sending: 'Sending…',
    sentTitle: 'Check your inbox.',
    sent: 'Check your inbox. We have sent you an email to confirm your subscription.',
    sentHint: 'If you can’t find it, have a look in your spam or promotions folder.',
    errors: {
      empty: 'Please enter your email address.',
      invalid: 'This email address doesn’t look right. Please check it and try again.',
      consent: 'To sign up we need your consent to receive the launch email.',
      offline: 'You seem to be offline. Check your connection and try again.',
      unavailable: 'The sign-up service isn’t responding right now. Please try again in a few minutes.',
      generic: 'We couldn’t send your request. Please try again in a few minutes.',
    },
    closedTitle: 'Sign-ups open soon',
    closed: 'The waitlist isn’t open yet. Come back soon: the form will be live here.',
    demoBadge: 'Demo mode',
    demoNote: 'This is a test: no email is collected, stored or sent.',
    demoScenario: 'Simulated service response',
    demoScenarios: {
      ok: 'Request accepted',
      duplicate: 'Email already listed (same response)',
      unavailable: 'Service unavailable',
      error: 'Generic error',
    },
    privacyNote: 'We only collect your email, for this one announcement.',
    legalPrefix: 'Read the ',
    legalAnd: ' and the ',
    termsLink: 'sign-up terms',
    previewBadge: 'Preview',
    previewNote: 'Real Brevo form, preview only: sign-ups are not open to the public yet.',
  },
  benefits: {
    title: 'What Mina does',
    items: [
      { title: 'Your meals, already planned.', text: 'Mina builds your week around your tastes, your schedule and how many people are at the table.', shot: 'settimana', alt: 'The weekly meal plan in the Mina app' },
      { title: 'A shopping list made for your week.', text: 'The ingredients of your plan, in the right amounts and sorted by aisle. Pick, tick, done.', shot: 'spesa', alt: 'The shopping list in the Mina app, sorted by aisle' },
      { title: 'Recipes to follow step by step.', text: 'Each recipe shows the ingredients and the method, in the right amounts for your table.', shot: 'ricetta', alt: 'A recipe in the Mina app with its ingredients' },
    ],
  },
  closing: { slogan: 'Mina. One less thing to think about.', line1: 'Mina.', line2: 'One less thing to think about.', sub: 'Your week is about to get simpler.', cta: 'Join the waitlist' },
  footer: { terms: 'Terms', privacy: 'Privacy notice', contacts: 'Contact', social: 'Social', rights: 'Mina' },
  confirmed: {
    title: 'You’re in!',
    text: 'You’re in! We’ll let you know when Mina is available.',
    note: 'If you got here without clicking the link in the confirmation email, your subscription isn’t complete yet: please check your inbox.',
    back: 'Back to Mina',
  },
  notFound: { title: 'Page not found', text: 'This page doesn’t exist. Mina does, though.', back: 'Go to Mina' },
};

export const T = { it, en };
export type Strings = typeof it;
