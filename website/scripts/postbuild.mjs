/** Dopo la build: controlla che ci siano _headers, _redirects e 404, e che nella build non ci siano segreti. */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const out = process.env.WAITLIST_OUTDIR || join(ROOT, 'dist');
for (const f of ['_headers', '_redirects', '404.html', 'it/index.html', 'en/index.html', 'it/privacy/index.html', 'it/condizioni/index.html', 'en/terms/index.html', 'en/privacy/index.html', 'it/iscrizione-confermata/index.html', 'en/subscription-confirmed/index.html']) {
  if (!existsSync(join(out, f))) throw new Error(`manca ${f} nella build`);
}
execFileSync(process.execPath, [join(ROOT, 'scripts', 'check-secrets.mjs'), out], { stdio: 'inherit' });
console.log('[waitlist] build verificata');
