/**
 * Controllo dei contatti su tutti i fotogrammi resi (misure scritte da render.cjs, una riga per fotogramma).
 *   node check2.cjs <cartella fotogrammi> [rapporto.json]
 * Per inquadratura: scivolamento e distacco dei piedi in appoggio (cm di scena), scarto della cinematica inversa
 * di piedi e mani, distanza mano–prodotto nell'istante della presa e del rilascio.
 */
const fs = require('fs');
const path = require('path');
const [dir, out] = process.argv.slice(2);
const byFrame = new Map();
for (const f of fs.readdirSync(dir).filter((f) => f.startsWith('misure_'))) {
  for (const line of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const r = JSON.parse(line);
    byFrame.set(r.f, r);
  }
}
const rows = [...byFrame.values()].sort((a, b) => a.f - b.f);
const byShot = {};
for (const r of rows) (byShot[r.shot] ??= []).push(r);
const max = (a) => (a.length ? Math.max(...a) : null);
const r3 = (v) => (v == null ? null : +v.toFixed(3));
const rep = { fotogrammi: rows.length, inquadrature: {} };
for (const [shot, R] of Object.entries(byShot)) {
  const o = { fotogrammi: R.length };
  for (const f of ['footL', 'footR']) {
    const slip = [];
    const lift = [];
    for (let k = 1; k < R.length; k++) {
      const a = R[k - 1][f];
      const b = R[k][f];
      if (!a || !b || R[k].f !== R[k - 1].f + 1) continue;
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
  const ikF = R.map((r) => r.ikFoot).filter((v) => v != null);
  const ikM = R.map((r) => r.ikMano).filter((v) => v != null);
  const mp = R.map((r) => r.mano_prodotto).filter((v) => v != null);
  if (ikF.length) o.ik_piedi_scarto_max_cm = r3(max(ikF));
  if (ikM.length) o.ik_mani_scarto_max_cm = r3(max(ikM));
  if (mp.length) o.mano_prodotto_scarto_max_cm = r3(max(mp));
  rep.inquadrature[shot] = o;
}
if (out) fs.writeFileSync(out, JSON.stringify(rep, null, 2));
console.log(JSON.stringify(rep, null, 1));
