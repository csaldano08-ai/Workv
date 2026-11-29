/**
 * Controllo dei contatti su tutti i fotogrammi (30 FPS): piedi fermi a terra, mani sugli oggetti, zaino, seduta.
 *   node tools/check.cjs <url> [rapporto.json]
 */
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [url, out] = process.argv.slice(2);
  const br = await chromium.launch({ args: ['--disable-gpu'] });
  const p = await br.newPage({ viewport: { width: 1920, height: 1080 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(url);
  await p.waitForFunction(() => window.READY === true, null, { timeout: 120000 });
  const rows = await p.evaluate(() => {
    const n = Math.round(window.DUR * window.FPS);
    const r = [];
    for (let i = 0; i < n; i++) r.push({ i, t: i / window.FPS, ...window.probe(i / window.FPS) });
    return r;
  });
  await br.close();
  if (errs.length) {
    console.log(errs.join('\n'));
    process.exit(1);
  }
  const max = (a) => (a.length ? Math.max(...a) : null);
  const min = (a) => (a.length ? Math.min(...a) : null);
  const rep = { frames: rows.length, fps: 30, shots: {} };
  for (const shot of [1, 2, 3]) {
    const R = rows.filter((r) => r.shot === shot);
    const o = { frames: R.length };
    for (const f of ['footL', 'footR']) {
      const slip = [];
      const lift = [];
      for (let k = 1; k < R.length; k++) {
        const a = R[k - 1][f];
        const b = R[k][f];
        if (a.flat && b.flat && a.stance && b.stance && (a.plant === undefined || a.plant === b.plant)) {
          slip.push(Math.abs(b.X - a.X));
          lift.push(Math.abs(b.Y - 8));
        }
      }
      o[f + '_scivolamento_max_cm'] = +(max(slip) ?? 0).toFixed(3);
      o[f + '_distacco_da_terra_max_cm'] = +(max(lift) ?? 0).toFixed(3);
      o[f + '_fotogrammi_in_appoggio'] = slip.length;
    }
    o.ik_piedi_scarto_max_cm = +max(R.map((r) => r.ikFoot)).toFixed(3);
    if (shot === 1) {
      const held = R.filter((r) => r.handToPack !== null && r.handToPack !== undefined);
      o.zaino_in_mano_fotogrammi = held.length;
      o.mano_zaino_scarto_max_cm = +(max(held.map((r) => r.handToPack)) ?? 0).toFixed(3);
      const pk = R.filter((r) => r.packBottom !== null && r.packBottom !== undefined);
      o.zaino_sotto_il_pavimento_max_cm = +Math.max(0, -(min(pk.map((r) => r.packBottom)) ?? 0)).toFixed(3);
      o.zaino_altezza_finale_cm = +pk[pk.length - 1].packBottom.toFixed(3);
    }
    if (shot === 2) {
      for (const [k, name] of [['handOnHandle', 'mano_sulla_maniglia'], ['handOnJamb', 'mano_sul_bordo_del_frigo'], ['handOnDoor', 'mano_sullo_sportello']]) {
        const v = R.filter((r) => r[k] !== null && r[k] !== undefined).map((r) => r[k]);
        o[name + '_fotogrammi'] = v.length;
        o[name + '_scarto_max_cm'] = +(max(v) ?? 0).toFixed(3);
      }
    }
    if (shot === 3) {
      const last = R[R.length - 1];
      const seated = R.filter((r) => r.t - R[0].t > 1.5);
      o.seduta_distanza_bacino_cuscino_max_cm = +max(seated.map((r) => Math.abs(r.pelvisBottom - r.seatTop))).toFixed(3);
      o.telefono_in_mano_fotogrammi = R.filter((r) => r.phone).length;
      o.bacino_finale_cm = +last.pelvisBottom.toFixed(2);
    }
    rep.shots[shot] = o;
  }
  if (out) fs.writeFileSync(out, JSON.stringify(rep, null, 2));
  console.log(JSON.stringify(rep, null, 2));
})();
