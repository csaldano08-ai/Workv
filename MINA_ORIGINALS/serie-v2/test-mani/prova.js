import { THREE } from '../../luca-concepts/src/model.js';
import { makeRenderer } from '../../luca-concepts/src/draw2d.js';
import { makeHand, place, setPose, copia, POSE, presa, misura, drawHand, projector, ikDito, oggetto, polpastrello, mira, libera, appoggia } from '../src/mani.js';
import { mat, mul, telefono, cyl3, box3, objTelefono } from '../src/oggetti3d.js';

let R;
const D = Math.PI / 180;
const Q = new URLSearchParams(location.search);
export async function init(c) { R = makeRenderer(c, 'soft', 1080, 1920, 1); }
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let out = {};

function cell(i, label) {
  const cx = 180 + (i % 3) * 360, cy = 240 + Math.floor(i / 3) * 480;
  const { ctx } = R;
  ctx.fillStyle = i % 2 ? '#EFE6DA' : '#E8DED0';
  ctx.fillRect(cx - 180, cy - 240, 360, 480);
  ctx.fillStyle = '#5a4a40'; ctx.font = '800 22px Nunito'; ctx.textAlign = 'center';
  ctx.fillText(label, cx, cy + 222);
  return { cx, cy };
}
function sleeve(P, M) {
  const a = P.p(V(0, 0.4, 0).applyMatrix4(M)), b = P.p(V(0, 12, 0).applyMatrix4(M));
  const { ctx } = R;
  ctx.save(); ctx.strokeStyle = '#5B6E9C'; ctx.lineCap = 'butt'; ctx.lineWidth = 9.2 * P.S;
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  ctx.strokeStyle = '#44547D'; ctx.lineWidth = 9.6 * P.S;
  const c = P.p(V(0, 0.4, 0).applyMatrix4(M)), d = P.p(V(0, 3.4, 0).applyMatrix4(M));
  ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.stroke(); ctx.restore();
}
const hands = { L: makeHand('L'), R: makeHand('R') };
const WRAP = (to) => [0, 1, 2, 3].map((i) => ({ da: POSE.aperta.f[i], a: to }));
const view = (M, yaw = 0, pitch = 0) => mul(mat([0, 0, 0], [pitch * D, yaw * D, 0], 'YXZ'), M);

const CELLS = [
  ['riposo · palmo', (P) => { const h = hands.L; const M = mat([0, -7, 0], [-15 * D, 0, 180 * D], 'YXZ'); place(h, M); setPose(h, copia(POSE.riposo)); drawHand(R, P, h); sleeve(P, M); }],
  ['riposo · dorso', (P) => { const h = hands.L; const M = mat([0, -7, 0], [-15 * D, 180 * D, 180 * D], 'YXZ'); place(h, M); setPose(h, copia(POSE.riposo)); drawHand(R, P, h); sleeve(P, M); }],
  ['aperta', (P) => { const h = hands.R; const M = mat([0, -7, 0], [0, 0, 180 * D]); place(h, M); setPose(h, copia(POSE.aperta)); drawHand(R, P, h); sleeve(P, M); }],
  ['pugno', (P) => { const h = hands.L; const M = mat([0, -6, 0], [0, -50 * D, 180 * D], 'YXZ'); place(h, M); setPose(h, copia(POSE.pugno)); drawHand(R, P, h); sleeve(P, M); }],
  ['indica', (P) => { const h = hands.R; const M = mat([0, -7, 0], [0, 40 * D, 160 * D], 'YXZ'); place(h, M); setPose(h, copia(POSE.indica)); drawHand(R, P, h); sleeve(P, M); }],
  ['telefono · culla', (P) => {
    const h = hands.L;
    const M = mul(mat([-3, -4, 0], [0, 0, 90 * D]), mat([0, 0, 0], [0, -18 * D, 0]));
    place(h, M); setPose(h, copia(POSE.aperta));
    const Mp = mul(M, mat([4.6, -6.5, 1.98], [0, 0, -90 * D]));
    const ph = objTelefono(Mp);
    presa(h, ph, { f: WRAP([0, 70, 105, 70]) });
    presa(h, ph, { f: [], t: { da: [26, 78, -62, 0, 0], a: [26, 40, -62, 40, 50] } });
    out.culla = misura(h, ph);
    drawHand(R, P, h, { objs: [{ z: Mp.elements[14], ob: ph, draw: () => telefono(R, P, Mp) }] });
    sleeve(P, M);
  }, 0.75],
  ['manico · fronte', (P, side) => {
    const h = hands.R;
    const M = view(mat([0, -5, 0], [-30 * D, 0, 180 * D], 'YXZ'), side ?? 0);
    place(h, M); setPose(h, copia(POSE.aperta));
    const Mc = mul(M, mat([0, -7.7, 2.25], [0, 0, 90 * D]));
    const ob = oggetto({ forma: 'cil', r: 1.4, h: 9 }, Mc);
    presa(h, ob, { f: WRAP([0, 90, 110, 80]), t: { da: [50, 20, -40, 0, 0], a: [6, 60, -80, 40, 40] } });
    out['manico' + (side ?? '')] = misura(h, ob);
    if (!side) { const F = h.f[1]; const w = (o, c=[0,0,0]) => o.localToWorld(V(...c)); out.dbg = { bar: [Mc.elements[12], Mc.elements[13], Mc.elements[14]].map((v) => +v.toFixed(2)), pose: h.pose.f[1].map((v) => +v.toFixed(1)), pts: [F.mcp, F.pip, F.dip, F.tip].map((o) => { const q = w(o); return [q.x, q.y, q.z].map((v) => +v.toFixed(2)); }) }; }
    drawHand(R, P, h, { objs: [{ z: Mc.elements[14], ob, draw: () => cyl3(R, P, Mc, { r: 1.4, h: 9, side: '#B9BEC8', cap: '#D9DDE4' }) }] });
    sleeve(P, M);
  }],
  ['manico · lato', (P) => CELLS[6][1](P, 80)],
  ['indice → schermo', (P) => {
    const Mp = mat([0, 4, 0], [0, 0, 0]);
    const ph = objTelefono(Mp);
    const h = hands.R;
    const tgt = V(-1.2, 3.0, 0.42 + 0.02).applyMatrix4(Mp);
    out.tap_ik = +mira(h, 0, POSE.indica, mat([0, 0, 0], [40 * D, 0, 150 * D], 'YXZ'), tgt).toFixed(3);
    out.tap_appoggia = +appoggia(h, ph).toFixed(3);
    const M = h.root.matrix.clone();
    out.tap_vetro = +ph.dist(polpastrello(h, 0)).toFixed(3);
    out.tap = misura(h, ph);
    telefono(R, P, Mp);
    drawHand(R, P, h);
    sleeve(P, M);
  }, 0.7],
  ['pacco · presa', (P) => {
    const h = hands.R;
    const half = [3.4, 7.2, 2.2];
    const M = mul(mat([3.5, -3, 0], [0, 0, -100 * D]), mat([0, 0, 0], [0, 22 * D, 0]));
    place(h, M); setPose(h, copia(POSE.aperta));
    // pacco appoggiato su palmo e dita (come il telefono, ma più spesso): le dita girano attorno allo spigolo lontano
    const Mb = mul(M, mat([-4.4, -6.2, 1.55 + half[2]], [0, 0, 90 * D]));
    const ob = oggetto({ forma: 'box', half, round: 0.25 }, Mb);
    presa(h, ob, { f: WRAP([0, 70, 105, 70]), t: { da: [26, 80, -62, 0, 0], a: [26, 40, -62, 40, 50] } });
    out.pacco = misura(h, ob);
    drawHand(R, P, h, { objs: [{ z: Mb.elements[14], ob, draw: () => box3(R, P, Mb, half, { pz: (c, w, hh) => { c.fillStyle = '#F4C04A'; c.fillRect(0, 0, w, hh); c.fillStyle = '#1F5FA8'; c.fillRect(0, hh * 0.3, w, hh * 0.28); c.fillStyle = '#fff'; c.font = '800 1.6px Nunito'; c.textAlign = 'center'; c.fillText('PASTA', w / 2, hh * 0.48); }, nz: '#C9952A', py: '#F2C36B', ny: '#C9852A', px: '#D9A02F', nx: '#D9A02F' }) }] });
    sleeve(P, M);
  }, 0.8],
  ['pinza · biscotto', (P) => {
    const h = hands.R;
    const M = mat([1, -6, 0], [10 * D, 50 * D, 170 * D], 'YXZ');
    place(h, M); setPose(h, copia(POSE.pinza));
    const a = polpastrello(h, 0), b = polpastrello(h, 4);
    const c0 = a.clone().add(b).multiplyScalar(0.5);
    const n = b.clone().sub(a).normalize();
    // il biscotto sporge fuori dalla mano: centro spostato lontano dal palmo (perpendicolare alla presa)
    const away = c0.clone().sub(h.root.localToWorld(V(0, -4, 0)));
    away.sub(n.clone().multiplyScalar(away.dot(n))).normalize();
    const c = c0.clone().add(away.multiplyScalar(2.4 * 0.8));
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n);
    const Mc = new THREE.Matrix4().compose(c, q, V(1, 1, 1));
    const ob = oggetto({ forma: 'cil', r: 2.4, h: 0.32 }, Mc);
    // i due polpastrelli sulle due facce, poi il centro del biscotto un poco fuori dalle dita
    const shift = V(0, 0, 0);
    out.pinza_i = +ikDito(h, 0, c0.clone().sub(n.clone().multiplyScalar(0.32 + 0.03))).toFixed(3);
    out.pinza_t = +ikDito(h, 4, c0.clone().add(n.clone().multiplyScalar(0.32 + 0.03))).toFixed(3);
    for (const i of [1, 2, 3]) libera(h, i, ob);
    out.pinza = misura(h, ob);
    void shift;
    drawHand(R, P, h, { objs: [{ z: c.z, ob, draw: () => cyl3(R, P, Mc, { r: 2.4, h: 0.32, side: '#C98A4B', cap: '#E2A866' }) }] });
    sleeve(P, M);
  }],
  ['gancio · busta', (P) => {
    const h = hands.L;
    const M = mat([0, 3, 0], [0, 25 * D, 0], 'YXZ');
    place(h, M); setPose(h, copia(POSE.aperta));
    const Mc = mul(M, mat([0, -8.6, 1.7], [0, 0, 90 * D]));
    const ob = oggetto({ forma: 'capsula', r: 0.45, h: 5 }, Mc);
    presa(h, ob, { f: WRAP([0, 30, 100, 70]) });
    h.pose.t = [...POSE.riposo.t]; setPose(h, h.pose);
    libera(h, 4, ob);
    out.gancio = misura(h, ob);
    drawHand(R, P, h, { objs: [{ z: Mc.elements[14], ob, draw: () => cyl3(R, P, Mc, { r: 0.45, h: 5, side: '#F4F1EA', cap: '#fff' }) }] });
    sleeve(P, M);
  }],
];

export function render(t) {
  const { ctx } = R;
  out = {};
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, 1080, 1920);
  const S = +(Q.get('S') ?? 19);
  CELLS.forEach(([lab, fn, sc], i) => {
    const { cx, cy } = cell(i, lab);
    fn(projector(cx, cy, S * (sc ?? 1)));
  });
  return out;
}
