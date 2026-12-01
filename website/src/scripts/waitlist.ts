/**
 * Comportamento della pagina (un solo file, servito come script esterno: la CSP non permette script in linea).
 *  - Modulo in modalità demo: validazione, consenso, stato di caricamento, niente doppi invii, risposte simulate.
 *    L'indirizzo non lascia mai il browser: nessuna richiesta di rete, nessun salvataggio, nessun log.
 *  - Mascotte Mina V3: saluto una volta, poi respiro leggero; festa dopo un invio accettato. Rispetta
 *    prefers-reduced-motion (nessuna animazione).
 *  - Comparsa discreta delle sezioni durante lo scorrimento.
 */
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');

// ─────────────────────────────── mascotte ───────────────────────────────

const hero = document.getElementById('mina-hero');
let playing = false;
async function play(name: 'greeting' | 'success') {
  if (!hero || reduce || playing) return;
  playing = true;
  try {
    const res = await fetch(`/mina/mina-${name}.json`, { credentials: 'omit' });
    if (!res.ok) return;
    const clip: { fps: number; frames: string[] } = await res.json();
    hero.classList.remove('breathe');
    const t0 = performance.now();
    await new Promise<void>((done) => {
      let last = -1;
      const step = (now: number) => {
        const i = Math.min(clip.frames.length - 1, Math.floor(((now - t0) / 1000) * clip.fps));
        if (i !== last) {
          hero.innerHTML = clip.frames[i];
          last = i;
        }
        if (i < clip.frames.length - 1) requestAnimationFrame(step);
        else done();
      };
      requestAnimationFrame(step);
    });
  } catch {
    /* la mascotte resta ferma: nessun errore mostrato */
  } finally {
    playing = false;
    hero.classList.add('breathe');
  }
}
if (hero && !reduce) {
  const start = () => setTimeout(() => play('greeting'), 500);
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
}

// ─────────────────────────────── comparsa allo scorrimento ───────────────────────────────

const reveals = document.querySelectorAll<HTMLElement>('.reveal');
if ('IntersectionObserver' in window && !reduce) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    },
    { rootMargin: '0px 0px -10% 0px' },
  );
  reveals.forEach((el) => io.observe(el));
} else reveals.forEach((el) => el.classList.add('in'));

// ─────────────────────────────── modulo (demo) ───────────────────────────────

const EMAIL = /^[^\s@"(),:;<>[\\\]]+@[^\s@"(),:;<>[\\\]]+\.[^\s@"(),:;<>[\\\]]{2,}$/;
export function emailOk(v: string): boolean {
  return v.length <= 254 && EMAIL.test(v) && !v.includes('..') && !v.split('@')[1].startsWith('.') && !v.split('@')[1].startsWith('-');
}

const form = document.getElementById('waitlist-demo') as HTMLFormElement | null;
if (form) {
  const msgs = JSON.parse(form.dataset.messages || '{}') as Record<string, string>;
  const email = form.querySelector<HTMLInputElement>('#wl-email')!;
  const consent = form.querySelector<HTMLInputElement>('#wl-consent')!;
  const err = form.querySelector<HTMLElement>('#wl-error')!;
  const btn = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
  const sent = document.getElementById('waitlist-sent')!;
  const scenario = document.getElementById('demo-scenario') as HTMLSelectElement | null;
  let busy = false;
  const fail = (key: string, field?: HTMLInputElement) => {
    err.textContent = msgs[key] ?? msgs.generic;
    email.setAttribute('aria-invalid', field === email ? 'true' : 'false');
    consent.setAttribute('aria-invalid', field === consent ? 'true' : 'false');
    field?.focus();
  };
  const setBusy = (on: boolean) => {
    busy = on;
    btn.disabled = on;
    form.setAttribute('aria-busy', String(on));
    btn.innerHTML = '';
    if (on) {
      const sp = document.createElement('span');
      sp.className = 'spinner';
      sp.setAttribute('aria-hidden', 'true');
      btn.append(sp, document.createTextNode(btn.dataset.sending || ''));
    } else btn.textContent = btn.dataset.label || '';
  };
  email.addEventListener('input', () => {
    if (email.getAttribute('aria-invalid') === 'true') {
      email.removeAttribute('aria-invalid');
      err.textContent = '';
    }
  });
  consent.addEventListener('change', () => {
    if (consent.checked && consent.getAttribute('aria-invalid') === 'true') {
      consent.removeAttribute('aria-invalid');
      err.textContent = '';
    }
  });
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (busy) return; // niente invii multipli durante la stessa richiesta
    const v = email.value.trim();
    if (!v) return fail('empty', email);
    if (!emailOk(v)) return fail('invalid', email);
    if (!consent.checked) return fail('consent', consent);
    if (!navigator.onLine) return fail('offline');
    err.textContent = '';
    setBusy(true);
    // DEMO: nessuna rete. Si simula solo il tempo di risposta del servizio.
    await new Promise((r) => setTimeout(r, 900));
    const outcome = scenario?.value ?? 'ok';
    if (!navigator.onLine) {
      setBusy(false);
      return fail('offline');
    }
    if (outcome === 'ok' || outcome === 'duplicate') {
      // Stesso messaggio per un indirizzo nuovo o già presente: nessuno può scoprire chi è iscritto.
      email.value = '';
      consent.checked = false;
      setBusy(false);
      form.hidden = true;
      sent.hidden = false;
      sent.focus();
      play('success');
      return;
    }
    setBusy(false);
    fail(outcome === 'unavailable' ? 'unavailable' : 'generic');
  });
}

// ─────────────────────────────── modulo ufficiale Brevo (produzione) ───────────────────────────────
// Il modulo di Brevo gestisce da sé invio, CAPTCHA e messaggi. Qui si osserva soltanto quando mostra il suo
// messaggio di successo, per far festeggiare la mascotte (nessun dato letto).
const skin = document.querySelector('.brevo-skin');
if (skin) {
  const ok = () => {
    const s = skin.querySelector<HTMLElement>('#success-message, [id*="success"]');
    return !!s && getComputedStyle(s).display !== 'none' && s.textContent?.trim();
  };
  const mo = new MutationObserver(() => {
    if (ok()) {
      mo.disconnect();
      play('success');
    }
  });
  mo.observe(skin, { attributes: true, childList: true, subtree: true });
}
