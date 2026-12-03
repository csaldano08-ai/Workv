/**
 * SOLA LETTURA. Dato un export CSV dei contatti (scaricato da Brevo e tenuto FUORI dal repository), conta quanti hanno
 * superato la conservazione massima di due mesi dalla conferma dell'iscrizione. Non cancella, non scrive, non invia:
 * stampa conteggi e indirizzi mascherati (m***@g***.com).
 *   node scripts/scadenze.mjs <export.csv> --data <colonna data conferma> [--email EMAIL] [--mesi 2] [--oggi AAAA-MM-GG]
 * Date accettate: AAAA-MM-GG[ ora] oppure GG/MM/AAAA[ ora]. Separatore , o ;
 */
import { readFileSync } from 'node:fs';

export function parseDate(v) {
  const s = String(v ?? '').trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return new Date(Date.UTC(+m[3], +m[2] - 1, +m[1]));
  return null;
}
/** Scadenza = data di conferma + N mesi (stesso giorno del mese, o ultimo giorno se non esiste). */
export function scadenza(conferma, mesi = 2) {
  const d = new Date(Date.UTC(conferma.getUTCFullYear(), conferma.getUTCMonth() + mesi, 1));
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(conferma.getUTCDate(), last));
  return d;
}
export const mask = (e) => e.replace(/^(.).*@(.).*(\.[^.]+)$/, '$1***@$2***$3');
export function analizza(csv, { data, email = 'EMAIL', mesi = 2, oggi = new Date() }) {
  const righe = csv.replace(/^﻿/, '').split(/\r?\n/).filter((r) => r.trim());
  const sep = righe[0].includes(';') ? ';' : ',';
  const cols = righe[0].split(sep).map((c) => c.replace(/^"|"$/g, '').trim());
  const iE = cols.indexOf(email), iD = cols.indexOf(data);
  if (iE < 0 || iD < 0) throw new Error(`colonne non trovate: servono «${email}» e «${data}» (presenti: ${cols.join(', ')})`);
  const out = { totale: 0, scaduti: [], senzaData: 0, inScadenza7gg: 0 };
  for (const r of righe.slice(1)) {
    const c = r.split(sep).map((x) => x.replace(/^"|"$/g, '').trim());
    out.totale++;
    const d = parseDate(c[iD]);
    if (!d) { out.senzaData++; continue; }
    const sc = scadenza(d, mesi);
    if (sc <= oggi) out.scaduti.push(mask(c[iE]));
    else if (sc - oggi <= 7 * 864e5) out.inScadenza7gg++;
  }
  return out;
}
if (process.argv[1] && process.argv[1].endsWith('scadenze.mjs')) {
  const a = process.argv.slice(2);
  const opt = (n, d) => (a.includes(n) ? a[a.indexOf(n) + 1] : d);
  const file = a[0];
  if (!file || !opt('--data')) { console.error('uso: node scripts/scadenze.mjs <export.csv> --data <colonna> [--email EMAIL] [--mesi 2] [--oggi AAAA-MM-GG]'); process.exit(2); }
  const oggi = opt('--oggi') ? parseDate(opt('--oggi')) : new Date();
  const r = analizza(readFileSync(file, 'utf8'), { data: opt('--data'), email: opt('--email', 'EMAIL'), mesi: +opt('--mesi', 2), oggi });
  console.log(`contatti: ${r.totale} · scaduti (≥ ${opt('--mesi', 2)} mesi dalla conferma): ${r.scaduti.length} · senza data di conferma: ${r.senzaData} · in scadenza entro 7 giorni: ${r.inScadenza7gg}`);
  for (const m of r.scaduti) console.log('  scaduto:', m);
  console.log('SOLA LETTURA: nessuna cancellazione eseguita.');
}
