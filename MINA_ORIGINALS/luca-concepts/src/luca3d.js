/**
 * Concept C — Luca in 3D semplificato (three.js): forme geometriche morbide, materiali opachi, luci morbide.
 * Usa lo stesso scheletro, le stesse pose e le stesse espressioni dei concept 2D (`model.js`).
 */
import { RoundedBoxGeometry } from '/node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { EXPRESSIONS, PAL, POSES, THREE, applyPose, buildSkeleton, deg } from './model.js';

const mats = new Map();
const mat = (color, opts = {}) => {
  const key = color + JSON.stringify(opts);
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0, ...opts }));
  return mats.get(key);
};
const SPHERE = new THREE.SphereGeometry(1, 40, 28);

function ell(parent, c, r, color, rotZ = 0) {
  const m = new THREE.Mesh(SPHERE, mat(color));
  m.position.set(c[0], c[1], c[2]);
  m.scale.set(r[0], r[1], r[2]);
  m.rotation.z = rotZ;
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Segmento di arto verso −y, con estremità tonde. */
function limb(parent, len, r1, r2, color, y0 = 0) {
  const g = new THREE.Group();
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, 28, 1, true), mat(color));
  cyl.position.y = y0 - len / 2;
  const a = new THREE.Mesh(SPHERE, mat(color));
  a.scale.setScalar(r1);
  a.position.y = y0;
  const b = new THREE.Mesh(SPHERE, mat(color));
  b.scale.setScalar(r2);
  b.position.y = y0 - len;
  for (const m of [cyl, a, b]) {
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }
  parent.add(g);
  return g;
}

/** Tronco a sezioni ellittiche (y, mezza larghezza, mezza profondità), chiuso sopra e sotto. */
function loft(parent, rings, color) {
  const seg = 36;
  const pos = [];
  const idx = [];
  rings.forEach((r) => {
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      pos.push(Math.cos(a) * r[1], r[0], Math.sin(a) * r[2]);
    }
  });
  for (let j = 0; j < rings.length - 1; j++) {
    for (let i = 0; i < seg; i++) {
      const a = j * seg + i;
      const b = j * seg + ((i + 1) % seg);
      const c = (j + 1) * seg + i;
      const d = (j + 1) * seg + ((i + 1) % seg);
      idx.push(a, b, c, b, d, c);
    }
  }
  // Le chiusure hanno vertici propri: così le normali del bordo restano lisce e i pezzi sovrapposti non mostrano fasce.
  const cap = (ring, yDir) => {
    const base = pos.length / 3;
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      pos.push(Math.cos(a) * ring[1], ring[0], Math.sin(a) * ring[2]);
    }
    const c = pos.length / 3;
    pos.push(0, ring[0] + yDir * Math.min(ring[1], ring[2]) * 0.25, 0);
    for (let i = 0; i < seg; i++) idx.push(c, base + i, base + ((i + 1) % seg));
  };
  cap(rings[0], 1);
  cap(rings[rings.length - 1], -1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat(color, { side: THREE.DoubleSide }));
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function box(parent, c, size, radius, color) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(size[0], size[1], size[2], 5, radius), mat(color));
  m.position.set(c[0], c[1], c[2]);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Costruisce Luca in posa. Restituisce il gruppo radice (y = 0 a terra). */
export function buildLuca3D({ pose = 'stand', expr = 'neutra', yaw = 0, pack = true } = {}) {
  const J = buildSkeleton();
  const P = typeof pose === 'string' ? POSES[pose] : pose;
  const ex = typeof expr === 'string' ? EXPRESSIONS[expr] : expr;
  const withHead = ex.head ? { ...P, head: (P.head ?? [0, 0, 0]).map((v, i) => v + ex.head[i]) } : P;
  applyPose(J, withHead, yaw);

  // busto: tre pezzi che si sovrappongono (seguono colonna e bacino)
  loft(J.chest, [[19, 6.5, 6], [16.5, 13.5, 7.8], [12, 18.6, 9.4], [1, 18.4, 11.4], [-5, 17.8, 11.2]], PAL.hoodie);
  loft(J.spine, [[15, 18.2, 11.3], [2, 17.3, 11.1], [-6, 17.8, 11.6]], PAL.hoodie);
  loft(J.root, [[9, 17.8, 11.7], [2, 18.2, 12], [-4.5, 17.8, 11.8], [-6.5, 16.6, 11]], PAL.hoodie);
  loft(J.root, [[2, 16.2, 10.8], [-6, 16.4, 10.9], [-11, 14.2, 10], [-14.5, 8, 7.5]], PAL.pants);
  // bordo a costine e tasca a marsupio
  loft(J.root, [[-3.6, 18.05, 12], [-6.9, 17.3, 11.5]], PAL.hoodieShade);
  box(J.spine, [0, -1.5, 10.3], [21, 11.5, 2.6], 1.2, PAL.hoodie);
  // cappuccio, maglietta, collo
  ell(J.chest, [0, 19, -6.5], [10.5, 6.6, 6.2], PAL.hoodie);
  ell(J.chest, [8.6, 17.6, -1.5], [4.6, 5, 5.6], PAL.hoodie);
  ell(J.chest, [-8.6, 17.6, -1.5], [4.6, 5, 5.6], PAL.hoodie);
  ell(J.chest, [0, 16.6, 5.6], [6, 3.2, 3], PAL.tee);
  limb(J.neck, 9, 4.6, 4.6, PAL.skin, 7);
  for (const k of [-1, 1]) {
    const s = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 8, 4, 10), mat('#E9E5DC'));
    s.position.set(k * 4.4, 8.6, 11.9);
    s.rotation.x = deg(-10);
    J.chest.add(s);
  }
  // zaino
  if (pack && P.pack !== false) {
    box(J.chest, [0, -1, -17.4], [26.4, 37, 12.6], 4.4, PAL.pack);
    box(J.chest, [0, -8, -23.4], [19, 15, 4], 1.8, PAL.packLight);
    for (const k of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(k * 11.5, 17, -2), new THREE.Vector3(k * 12.6, 15.8, 6), new THREE.Vector3(k * 13.6, 6, 10.9), new THREE.Vector3(k * 16.4, -7, 6), new THREE.Vector3(k * 14, -12, -8)]);
      const strap = new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 1.7, 10), mat(PAL.pack));
      strap.castShadow = true;
      J.chest.add(strap);
    }
  }

  for (const s of ['L', 'R']) {
    const k = s === 'L' ? 1 : -1;
    // braccio
    ell(J['sh' + s], [0, 0, 0], [6, 6, 6], PAL.hoodie);
    limb(J['sh' + s], 28, 5.7, 5.1, PAL.hoodie);
    limb(J['el' + s], 21, 5.1, 4.6, PAL.hoodie);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(4.85, 4.75, 3.2, 28), mat(PAL.hoodieShade));
    cuff.position.y = -23.2;
    cuff.castShadow = true;
    J['el' + s].add(cuff);
    if (!P['pocket' + s]) {
      ell(J['wr' + s], [0, -4.6, 0.4], [3.9, 5.4, 2.9], PAL.skin);
      ell(J['wr' + s], [k * -1.2, -3.2, 3.1], [1.9, 3.3, 1.9], PAL.skin);
    }
    // gamba
    limb(J['hip' + s], 42, 8, 6.4, PAL.pants);
    limb(J['kn' + s], 34, 6.4, 5.6, PAL.pants);
    const hem = new THREE.Mesh(new THREE.CylinderGeometry(5.95, 6.05, 3.4, 28), mat(PAL.pantsLight));
    hem.position.y = -38.8;
    hem.castShadow = true;
    J['kn' + s].add(hem);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.7, 6, 28), mat(PAL.pants));
    leg.position.y = -36;
    J['kn' + s].add(leg);
    // scarpa: tomaia, pannello grigio, suola
    const an = J['an' + s];
    ell(an, [0, -3.2, -2.8], [5.6, 4.6, 6], PAL.shoe);
    ell(an, [0, -3.6, 5], [6, 4.2, 8.4], PAL.shoe);
    ell(an, [0, -4.4, 13], [5.9, 3.5, 6.4], PAL.shoe);
    ell(an, [0, -3.2, 3.5], [6.2, 2, 5.6], PAL.shoeGrey);
    const sole = box(an, [0, -7.1, 5], [11.6, 1.8, 26.5], 0.85, PAL.sole);
    sole.castShadow = false;
  }
  if (P.prop === 'phone') {
    const ph = box(J.wrR, [0, -7.4, 3.3], [7.6, 15.2, 0.95], 0.45, PAL.phone);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 13.6), new THREE.MeshBasicMaterial({ color: PAL.screen }));
    scr.position.set(0, 0, 0.5);
    ph.add(scr);
    ell(J.wrR, [3, -3.6, 4.5], [1.7, 3.3, 1.6], PAL.skin);
  }

  // testa
  const H = J.head;
  // Testa in un pezzo unico: sfera che si restringe verso il mento (nessuna giunzione visibile sulle guance).
  const hg = new THREE.SphereGeometry(1, 56, 40);
  const hp = hg.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    const y = hp.getY(i);
    const t = Math.pow(Math.max(0, -y), 1.5);
    hp.setXYZ(i, hp.getX(i) * (1 - 0.12 * t) * 12.6, y * (y < 0 ? 13.4 : 15.4), hp.getZ(i) * (1 - 0.1 * t) * 13.4);
  }
  hg.computeVertexNormals();
  const skull = new THREE.Mesh(hg, mat(PAL.skin));
  skull.position.set(0, 11.2, 1);
  skull.castShadow = true;
  H.add(skull);
  const face = [skull, ell(H, [0, 9, 13.1], [1.55, 1.9, 2.1], PAL.skin)];
  for (const k of [-1, 1]) face.push(ell(H, [k * 12.4, 11.6, -0.6], [1.9, 3.5, 2.7], PAL.skin));
  // Il volto non riceve le ombre delle proprie parti: resta pulito e leggibile come nei concept 2D.
  for (const m of face) m.receiveShadow = false;
  for (const b of [
    { c: [0, 20.6, -1.4], r: [13.7, 9.6, 14.6] },
    { c: [0, 14.5, -7.6], r: [12.9, 11.2, 9] },
    { c: [11.6, 19.2, -3], r: [3, 8, 10.6] },
    { c: [-11.6, 19.2, -3], r: [3, 8, 10.6] },
    { c: [4.8, 23.6, 10.2], r: [9.4, 5, 6], rot: -0.2 },
    { c: [-6.4, 23.4, 9.8], r: [6.6, 4.3, 5.6], rot: 0.34 },
    { c: [1.5, 27.6, 4.5], r: [9.5, 4.2, 8], rot: -0.1 },
    { c: [5.5, 28.6, 1], r: [5, 3.4, 8], rot: -0.4 },
    { c: [-4.5, 28.2, -1], r: [4.6, 3.2, 8], rot: 0.3 },
  ])
    ell(H, b.c, b.r, PAL.hair, b.rot ?? 0);

  // volto: elementi poco sporgenti appoggiati alla superficie
  const flat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
  for (const k of [1, -1]) {
    const eye = new THREE.Group();
    eye.position.set(k * 5.1, 11.6, 12.7);
    eye.rotation.y = deg(k * 16);
    H.add(eye);
    if (ex.happyEyes) {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.5, 10, 24, Math.PI * 0.9), flat(PAL.eye));
      arc.rotation.z = Math.PI * 0.05;
      arc.position.set(0, -0.9, 0.9);
      eye.add(arc);
    } else {
      const w = new THREE.Mesh(SPHERE, flat(PAL.white));
      w.scale.set(2.3, 2.75, 0.9);
      eye.add(w);
      const iris = new THREE.Mesh(SPHERE, flat(PAL.eye));
      iris.scale.set(1.6, 1.95, 0.5);
      iris.position.set(ex.gaze[0] * 0.7, ex.gaze[1] * 0.7 - 0.2, 0.62);
      eye.add(iris);
      const hl = new THREE.Mesh(SPHERE, new THREE.MeshBasicMaterial({ color: '#FFFFFF' }));
      hl.scale.setScalar(0.45);
      hl.position.set(ex.gaze[0] * 0.7 - 0.5, ex.gaze[1] * 0.7 + 0.5, 1.02);
      eye.add(hl);
      // palpebra: calotta color pelle che scende dall'alto
      const cover = Math.max(0.16, ex.lid) * 1.9 + 0.35;
      const lid = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, cover), mat(PAL.skin));
      lid.scale.set(2.5, 2.95, 1.12);
      eye.add(lid);
    }
    if (ex.bags) {
      const bag = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.28, 8, 16, Math.PI * 0.7), mat(PAL.skinShade));
      bag.rotation.z = Math.PI * 1.15;
      bag.position.set(0, -1.6, 0.6);
      eye.add(bag);
    }
    // sopracciglio
    const b = k === 1 ? ex.browL : ex.browR;
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.72, 5.2, 4, 12), mat(PAL.hairDark));
    brow.position.set(k * 5.4, 16.1 + (b[0] + b[1]) / 2, 12.9);
    brow.rotation.set(0, deg(k * 18), Math.PI / 2 + k * Math.atan2(b[1] - b[0], 6.3));
    H.add(brow);
    if (ex.blush) {
      const bl = new THREE.Mesh(SPHERE, new THREE.MeshStandardMaterial({ color: PAL.blush, transparent: true, opacity: 0.55, roughness: 1 }));
      bl.scale.set(2.6, 1.7, 0.4);
      bl.position.set(k * 8.2, 7.4, 10.9);
      bl.rotation.y = deg(k * 34);
      H.add(bl);
    }
  }
  // bocca
  const mo = ex.mouth;
  const mouth = new THREE.Group();
  mouth.position.set(mo.skew * 0.6, 4.6, 11.9);
  mouth.rotation.z = deg(mo.skew * -9);
  H.add(mouth);
  if (mo.open > 0.12) {
    const inner = new THREE.Mesh(SPHERE, flat(PAL.mouth));
    inner.scale.set(3.4 * mo.w, 2.6 * mo.open + 0.5, 0.7);
    inner.position.y = -1.6 * mo.open;
    mouth.add(inner);
    const tongue = new THREE.Mesh(SPHERE, flat(PAL.tongue));
    tongue.scale.set(2 * mo.w, 1.1 * mo.open, 0.5);
    tongue.position.set(0, -2.9 * mo.open, 0.42);
    mouth.add(tongue);
    if (mo.curve > 0.5) {
      const teeth = box(mouth, [0, 0.05, 0.5], [4.6 * mo.w, 1.1, 0.5], 0.2, '#FFFFFF');
      teeth.castShadow = false;
    }
  } else {
    const r = 5.2 / Math.max(0.2, Math.abs(mo.curve));
    const arcLen = Math.min(Math.PI * 0.9, (6.6 * mo.w) / r);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(r, 0.42, 8, 24, arcLen), flat(PAL.mouth));
    const up = mo.curve >= 0;
    lip.rotation.z = up ? -Math.PI / 2 - arcLen / 2 : Math.PI / 2 - arcLen / 2;
    lip.position.set(0, up ? r - 0.6 : -r + 0.6, 0.3);
    mouth.add(lip);
  }
  return J.view;
}

/** Divano e pavimento per le pose (stesse misure dei concept 2D: seduta a 38 cm). */
export function buildSofa3D(hw = 70) {
  const g = new THREE.Group();
  const col = '#C9A58A';
  const dark = '#B58E73';
  box(g, [0, 22, -22], [hw * 2 + 6, 32, 76], 7, col);
  box(g, [0, 58, -56], [hw * 2 + 10, 62, 22], 9, col);
  box(g, [-hw - 8, 36, -22], [18, 52, 80], 7, dark);
  box(g, [hw + 8, 36, -22], [18, 52, 80], 7, dark);
  box(g, [hw - 18, 52, -40], [30, 28, 12], 5, '#E8D9B8');
  return g;
}
