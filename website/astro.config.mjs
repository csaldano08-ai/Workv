// Configurazione del sito della waitlist (statico). Indipendente dall'app mobile: nessun file di `spesora/` è usato
// nella build. L'indirizzo pubblico si imposta con PUBLIC_SITE_URL (oggi il sottodominio gratuito pages.dev,
// domani un dominio personalizzato senza ricostruire il progetto).
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || 'https://getmina.pages.dev',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'never', assets: '_astro' },
  compressHTML: true,
  devToolbar: { enabled: false },
  vite: { build: { assetsInlineLimit: 0 } },
});
