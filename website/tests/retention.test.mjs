import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analizza, scadenza, parseDate, mask } from '../scripts/scadenze.mjs';

test('scadenza: 60 giorni esatti dalla conferma (non mesi di calendario)', () => {
  const f = (s, g = 60) => scadenza(parseDate(s), g).toISOString().slice(0, 10);
  assert.equal(f('2026-12-04'), '2027-02-02');
  assert.equal(f('2027-01-01'), '2027-03-02');
  assert.equal(f('2028-01-01'), '2028-03-01'); // 2028 bisestile
  assert.equal(f('2026-12-31'), '2027-03-01');
  assert.equal(f('15/11/2026'), '2027-01-14');
  assert.notEqual(f('2026-12-04'), '2027-02-04', 'due mesi di calendario ≠ 60 giorni');
});
test('analizza: dati SINTETICI (nessun contatto reale), solo lettura, indirizzi mascherati', () => {
  const csv = 'EMAIL;DATA_CONFERMA\nprova.uno@esempio.test;2026-10-01\nprova.due@esempio.test;2026-12-01\nprova.tre@esempio.test;\nprova.quattro@esempio.test;2026-12-10 09:30\n';
  const r = analizza(csv, { data: 'DATA_CONFERMA', oggi: parseDate('2026-12-05') });
  assert.equal(r.totale, 4);
  assert.deepEqual(r.scaduti, [mask('prova.uno@esempio.test')]);
  assert.equal(r.senzaData, 1);
  assert.ok(!r.scaduti.join().includes('prova.uno'));
  // dati: conferme al 1/10, 1/12, (nessuna), 10/12 → scadenze 30/11, 30/1, —, 8/2
  assert.equal(analizza(csv, { data: 'DATA_CONFERMA', oggi: parseDate('2027-01-29') }).scaduti.length, 1, 'giorno 59 dalla conferma del 1/12: non scaduto');
  assert.equal(analizza(csv, { data: 'DATA_CONFERMA', oggi: parseDate('2027-01-30') }).scaduti.length, 2, 'giorno 60: scaduto');
  assert.equal(analizza(csv, { data: 'DATA_CONFERMA', oggi: parseDate('2027-02-08') }).scaduti.length, 3);
  assert.throws(() => analizza(csv, { data: 'NON_ESISTE' }), /colonne non trovate/);
});
