import { THREE, POSES } from '../../luca-concepts/src/model.js';
import { makeRenderer, drawLuca } from '../../luca-concepts/src/draw2d.js';
import { aggancio, ikBraccio, frameCorpo, POSE, copia, makeHand, place, setPose, polpastrello } from '../src/mani.js';
import { mat, mul, basis, telefono, objTelefono } from '../src/oggetti3d.js';

let R;
const D = Math.PI / 180;
const Q = new URLSearchParams(location.search);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export async function init(c) { R = makeRenderer(c, 'soft', 1080, 1920, 1); }

// presa a culla (mano sinistra → telefono), la stessa della tavola delle prese
export const CULLA = mat([4.6, -6.5, 1.98], [0, 0, -90 * D]);
const CULLA_INV = CULLA.clone().invert();
const WRAP = (to) => [0, 1, 2, 3].map((i) => ({ da: POSE.aperta.f[i], a: to }));
const SPEC_CULLA = { f: WRAP([0, 70, 105, 70]), t: { da: [26, 80, -62, 0, 0], a: [26, 40, -62, 40, 50] } };
/** Punto dello schermo (px dell'app 390×844) → coordinate locali del telefono, appena sopra il vetro. */
export const schermo = (u, v, h = 0.02) => {
  const w = 6.64, hh = w * (844 / 390);
  return V(-w / 2 + (u / 390) * w, hh / 2 - (v / 844) * hh, 0.42 + h);
};

export function render(t) {
  const { ctx } = R;
  const out = {};
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#EDE3D6';
  ctx.fillRect(0, 0, 1080, 1920);
  const yaw = +(Q.get('yaw') ?? 25);
  const S = +(Q.get('S') ?? 9.5);
  const base = { ...POSES.phone, prop: undefined, pocketL: false, head: [24, -4, 0], neck: [12, 0, 0] };
  // telefono davanti al petto, verticale, schermo inclinato verso il viso
  // schermo verso il viso (in alto e indietro), parte alta del telefono lontana da Luca
  const Mphone = frameCorpo(base, 'chest', [-2, 6, 30]).multiply(basis([0, 0.8, 0.6], [0, 0.6, -0.8]));
  const Mroot = Mphone.clone().multiply(CULLA_INV);
  const ikL = ikBraccio({ ...base, armL: { flex: 30, abd: 10, elbow: 100, twist: 0 } }, 'L', Mroot);
  // mano destra: indice sul punto (u, v) dello schermo, avvicinata dal basso a destra
  const tgtC = schermo(195, 520).applyMatrix4(Mphone);
  const hR = makeHand('R');
  // dito verso l'alto a sinistra e dentro lo schermo; palmo verso lo schermo
  const fdir = [-0.3, 0.55, -0.78];
  const rot = Mphone.clone().multiply(basis(fdir.map((v) => -v), [0.2, -0.4, -1]));
  rot.setPosition(0, 0, 0);
  place(hR, rot); setPose(hR, copia(POSE.indica));
  const pp = polpastrello(hR, 0);
  rot.setPosition(tgtC.x - pp.x, tgtC.y - pp.y, tgtC.z - pp.z);
  const ikR = ikBraccio({ ...base, armL: ikL.arm, armR: { flex: 30, abd: 10, elbow: 100, twist: 0 } }, 'R', rot);
  const pose = { ...base, armL: ikL.arm, armR: ikR.arm };
  out.ikL = ikL.err; out.ikR = ikR.err;
  let phoneObj = null;
  const hands = {
    L: aggancio('L', {
      pron: ikL.pron, pose: POSE.aperta,
      oggetti: ({ hand }) => {
        const M = hand.root.matrixWorld.clone().multiply(CULLA);
        phoneObj = objTelefono(M);
        return [{ ob: phoneObj, draw: (P) => telefono(R, P, M, (c, w, h) => { c.fillStyle = '#F7F4EE'; c.fillRect(0, 0, w, h); c.fillStyle = '#2E7D5B'; c.fillRect(0, 0, w, 90); c.fillStyle = '#E9E2D6'; for (let i = 0; i < 6; i++) c.fillRect(24, 130 + i * 110, w - 48, 86); }) }];
      },
      presa: SPEC_CULLA,
    }, out),
    R: aggancio('R', {
      pron: ikR.pron, pose: POSE.indica,
      ik: { dito: 0, target: () => schermo(195, 520).applyMatrix4(phoneObj.M) },
      contro: () => [phoneObj],
      // il braccio che tocca sta davanti al telefono se lo schermo guarda la camera, altrimenti dietro
      z: ({ hand }) => {
        const n = V(0, 0, 1).transformDirection(phoneObj.M);
        return phoneObj.M.elements[14] + (n.z > 0 ? 5 : -5);
      },
    }, out),
  };
  const gy = +(Q.get('gy') ?? 2050);
  drawLuca(R, { x: 540, groundY: gy, yaw, pose, expr: 'neutra', scale: S, mark: false, hands });
  for (const s of ['L', 'R']) delete out[s + '_hand'];
  return out;
}
