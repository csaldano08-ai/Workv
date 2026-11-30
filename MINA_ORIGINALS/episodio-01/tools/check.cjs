/**
 * Controllo dei contatti su tutti i fotogrammi resi (legge i file misure_*.json scritti da frames.cjs).
 *   node tools/check.cjs <cartella fotogrammi> [rapporto.json]
 * Per ogni inquadratura: scivolamento dei piedi in appoggio, distacco da terra, scarti della cinematica inversa di
 * piedi e mani; per quelle riprese dal test, le misure del test (maniglia, sportello, zaino, divano).
 */
const fs = require('fs');
const path = require('path');
const [dir, out] = process.argv.slice(2);
// se un tratto è stato reso di nuovo, valgono le misure più recenti di ogni fotogramma
const files = fs
  .readdirSync(dir)
  .filter((f) => f.startsWith('misure_'))
  .sort((a, b) => fs.statSync(path.join(dir, a)).mtimeMs - fs.statSync(path.join(dir, b)).mtimeMs);
const byFrame = new Map();
for (const f of files) for (const r of JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))) byFrame.set(r.f, r);
const rows = [...byFrame.values()].sort((a, b) => a.t - b.t);
const byShot = {};
for (const r of rows) (byShot[r.shot] ??= []).push(r);
const max = (a) => (a.length ? Math.max(...a) : null);
const r3 = (v) => (v == null ? null : +v.toFixed(3));
const rep = { fotogrammi: rows.length, inquadrature: {} };
for (const [shot, R] of Object.entries(byShot)) {
  const o = { fotogrammi: R.length };
  const src = R.map((r) => (r.test ? { ...r.test } : r));
  for (const f of ['footL', 'footR']) {
    const slip = [];
    const lift = [];
    for (let k = 1; k < src.length; k++) {
      const a = src[k - 1][f];
      const b = src[k][f];
      if (!a || !b) continue;
      if (src[k].visibile === false) continue;
      if (a.flat && b.flat && a.stance && b.stance && (a.plant ?? 0) === (b.plant ?? 0)) {
        slip.push(Math.abs(b.X - a.X));
        lift.push(Math.abs(b.Y - 8));
      }
    }
    if (slip.length) {
      o[`${f}_scivolamento_max_cm`] = r3(max(slip));
      o[`${f}_distacco_max_cm`] = r3(max(lift));
    }
  }
  const ikF = src.map((r) => r.ikFoot).filter((v) => v != null);
  const ikM = R.map((r) => r.ikMano).filter((v) => v != null);
  if (ikF.length) o.ik_piedi_scarto_max_cm = r3(max(ikF));
  if (ikM.length) o.ik_mani_scarto_max_cm = r3(max(ikM));
  const T = R.filter((r) => r.test).map((r) => r.test);
  if (T.length) {
    for (const [k, name] of [
      ['handOnHandle', 'mano_maniglia_frigo'],
      ['handOnJamb', 'mano_bordo_frigo'],
      ['handOnDoor', 'mano_sportello'],
      ['handToPack', 'mano_zaino'],
    ]) {
      const v = T.map((x) => x[k]).filter((x) => x != null);
      if (v.length) o[`${name}_scarto_max_cm`] = r3(max(v));
    }
    const pb = T.map((x) => x.packBottom).filter((x) => x != null);
    if (pb.length) o.zaino_sotto_pavimento_max_cm = r3(Math.max(0, -Math.min(...pb)));
    const seat = T.filter((x) => x.pelvisBottom != null && x.seatTop != null);
    if (seat.length) o.bacino_cuscino_max_cm = r3(max(seat.slice(Math.floor(seat.length / 2)).map((x) => Math.abs(x.pelvisBottom - x.seatTop))));
  }
  rep.inquadrature[shot] = o;
}
if (out) fs.writeFileSync(out, JSON.stringify(rep, null, 2));
console.log(JSON.stringify(rep, null, 1));
