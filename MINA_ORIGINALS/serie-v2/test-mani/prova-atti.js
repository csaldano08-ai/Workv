import { THREE, applyPose, buildSkeleton, POSES } from '../../luca-concepts/src/model.js';
import { DBG, W, H, makeRenderer, mapper, luca, P as PP } from '../../episodio-02/src/kit2.js';
import { F2, lightSuper } from '../../episodio-02/src/common.js';
import { spinta, disegnaSpinta, maniLibere } from '../src/atti.js';

let R;
const Q = new URLSearchParams(location.search);
export async function init(c) { R = makeRenderer(c, 'soft', W, H, 1); }
const PUSH = spinta({ V: 95, X0: -40, yaw: +(Q.get('yaw') ?? 80), t0: -0.4, pitch: +(Q.get('pitch') ?? 22), tilt: +(Q.get('tilt') ?? 25) });
export function render(t) {
  const { ctx } = R;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#EFE7DA';
  ctx.fillRect(0, 0, W, H);
  DBG.cur = { t };
  const mode = Q.get('m') ?? 'push';
  if (mode === 'frame') {
    const J = buildSkeleton();
    const res = [];
    for (const [name, arm, pron] of [['giu', { flex: 0, abd: 6, elbow: 6 }, 0], ['giu', { flex: 0, abd: 6, elbow: 6 }, 90], ['avanti', { flex: 60, abd: 10, elbow: 30 }, 0], ['avanti', { flex: 60, abd: 10, elbow: 30 }, 90], ['avanti', { flex: 60, abd: 10, elbow: 30 }, -90]]) {
      applyPose(J, { ...POSES.neutral, armL: arm, armR: arm }, 0);
      const wr = J.wrL; wr.rotation.order = 'YXZ'; wr.rotation.y = pron * Math.PI / 180; wr.updateMatrixWorld(true);
      const e = wr.matrixWorld.elements;
      const f = (i) => [e[i], e[i + 1], e[i + 2]].map((v) => +v.toFixed(2));
      res.push([name, pron, 'x', f(0), 'y', f(4), 'z', f(8)].join(' '));
    }
    return res;
  }
  lightSuper(R);
  if (mode === 'push') {
    const S0 = +(Q.get('S') ?? 5.4);
    const s = PUSH(t);
    const shot = { x0: 0, S0, gy: +(Q.get('gy') ?? 1470) };
    const m = mapper(shot, { dx: s.X + 40, z: 1 });
    const out = disegnaSpinta(R, m, s, F2.sicuro);
    DBG.cur.ik = s.ik; DBG.cur.pron = s.pron;
    DBG.cur.L = out.L && { pen: out.L.pen, c: out.L.contatti }; DBG.cur.R = out.R && { pen: out.R.pen, c: out.R.contatti };
  } else {
    const prons = (Q.get('pron') ?? '-60,-30,0,30,60').split(',').map(Number);
    prons.forEach((p, i) => {
      const shot = { x0: 0, S0: 4.2, gy: 900 + (i % 2) * 900 };
      const m = mapper(shot, {});
      luca(R, { ...m, x: (X) => 120 + i * 200 + X * m.S }, 0, +(Q.get('yaw') ?? 20), PP({}), F2.neutra, { hands: maniLibere({}, { L: { pron: p }, R: { pron: p } }) });
      ctx.fillStyle = '#000'; ctx.font = '800 30px Nunito'; ctx.fillText(String(p), 100 + i * 200, shot.gy + 60);
    });
  }
  return DBG.cur;
}
