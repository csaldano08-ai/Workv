import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analizza, scadenza, parseDate, mask } from '../scripts/scadenze.mjs';

test('scadenza: due mesi dalla conferma (anche a fine mese e anno bisestile)', () => {
  const f = (s, m = 2) => scadenza(parseDate(s), m).toISOString().slice(0, 10);
  assert.equal(f('2027-01-15'), '2027-03-15');
  assert.equal(f('2026-12-31'), '2027-02-28');
  assert.equal(f('2027-12-31'), '2028-02-29');
  assert.equal(f('15/11/2026'), '2027-01-15');
});
test('analizza: dati SINTETICI (nessun contatto reale), solo lettura, indirizzi mascherati', () => {
  const csv = 'EMAIL;DATA_CONFERMA\nprova.uno@esempio.test;2026-10-01\nprova.due@esempio.test;2026-12-01\nprova.tre@esempio.test;\nprova.quattro@esempio.test;2026-12-10 09:30\n';
  const r = analizza(csv, { data: 'DATA_CONFERMA', oggi: parseDate('2026-12-05') });
  assert.equal(r.totale, 4);
  assert.deepEqual(r.scaduti, [mask('prova.uno@esempio.test')]);
  assert.equal(r.senzaData, 1);
  assert.ok(!r.scaduti.join().includes('prova.uno'));
  assert.equal(analizza(csv, { data: 'DATA_CONFERMA', oggi: parseDate('2027-02-01') }).scaduti.length, 2);
  assert.throws(() => analizza(csv, { data: 'NON_ESISTE' }), /colonne non trovate/);
});
