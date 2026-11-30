/**
 * Scene 04–05: a casa tutto tranne la cena (borse, prodotti che escono, tavolo pieno di snack, frigo vuoto) e il
 * passaggio alla spesa successiva (la stessa borsa sollevata, il piano e la lista veri di Mina).
 * La cucina è quella dell'EP01 (stesse forme e colori di `test-animazione/src/sets.js`), ridipinta più alta per
 * il 9:16; il frigo e l'apertura dello sportello sono quelli approvati (`drawFridge`, `S2` del test).
 */
import { H, W, drawLayer, glow, grade, hand, luca, makeLayer, mapper, note, phone, rr, vgrad, rand, baseMap, statusBar } from './kit2.js';
import { box, poly } from '../../test-animazione/src/stage.js';
import { FRIDGE, drawFridge, fridgeLight, plant } from '../../test-animazione/src/sets.js';
import { S2 } from '../../test-animazione/src/film.js';
import { PROD, drawBag, drawProduct } from './super.js';
import { CART_FULL, F2, EASE, P, blink, breathe, clamp, closeup, constrain, fk, lerp, lightCasa, mix, ramp, toChar, toStage, track } from './common.js';

let L = {};
export const KIT = { x0: 0, S0: 6.4, gy: 1600 };
export const TABLE = { x0: -150, x1: -30, top: 76 };

/** Cucina dell'EP01 ridipinta per il formato verticale (pareti più alte, pavimento visibile). `mood` = sera|mattina. */
export function buildKitchenV(mood = 'sera') {
  // il mobile della cucina sta 26 cm dietro il piano dell'azione (Luca, tavolo, frigo)
  const m = baseMap({ ...KIT, gy: KIT.gy - 26 * KIT.S0 });
  const warm = mood === 'sera';
  return makeLayer((ctx) => {
    ctx.fillStyle = warm ? '#DCCDB4' : '#E3DDD2';
    ctx.fillRect(-1400, -260, W + 2800, H + 520);
    ctx.fillStyle = vgrad(ctx, m.y(300), m.y(40), warm ? [[0, '#D9C8AC'], [1, '#CDBA9C']] : [[0, '#E6DED0'], [1, '#D8CDBA']]);
    ctx.fillRect(-1400, -260, W + 2800, m.y(0) + 260);
    // finestra (sera: blu con luci; mattina: cielo chiaro) sopra il tavolo
    rr(ctx, m.x(-230), m.y(250), 150 * m.S, 110 * m.S, 4 * m.S);
    ctx.fillStyle = warm ? vgrad(ctx, m.y(250), m.y(140), [[0, '#3F4777'], [1, '#7B6A8E']]) : vgrad(ctx, m.y(250), m.y(140), [[0, '#A9CBE8'], [1, '#E3EEF4']]);
    ctx.fill();
    ctx.strokeStyle = '#F2EEE6';
    ctx.lineWidth = 3 * m.S;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(m.x(-155), m.y(250));
    ctx.lineTo(m.x(-155), m.y(140));
    ctx.stroke();
    if (warm) {
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = rand(i) < 0.5 ? '#FFD58A' : 'rgba(30,26,50,0.5)';
        ctx.fillRect(m.x(-222 + (i % 5) * 26), m.y(232 - Math.floor(i / 5) * 30), 12 * m.S, 14 * m.S);
      }
    }
    // piastrelle
    box(ctx, m, -20, 92, 330, 60, 0, '#EDE5D6');
    ctx.strokeStyle = 'rgba(160,140,112,0.35)';
    ctx.lineWidth = 2;
    for (let X = -20; X <= 310; X += 15) {
      ctx.beginPath();
      ctx.moveTo(m.x(X), m.y(152));
      ctx.lineTo(m.x(X), m.y(92));
      ctx.stroke();
    }
    for (const Y of [107, 122, 137]) {
      ctx.beginPath();
      ctx.moveTo(m.x(-20), m.y(Y));
      ctx.lineTo(m.x(310), m.y(Y));
      ctx.stroke();
    }
    // pensili
    box(ctx, m, -20, 152, 316, 90, 0, '#C9A97E');
    for (let X = -20; X < 290; X += 62) {
      box(ctx, m, X + 3, 156, 56, 84, 1.5, '#D8BB91');
      box(ctx, m, X + 50, 162, 2.4, 12, 1, '#8A6C4A');
    }
    if (warm) {
      ctx.fillStyle = vgrad(ctx, m.y(152), m.y(118), [[0, 'rgba(255,222,160,0.55)'], [1, 'rgba(255,222,160,0)']]);
      ctx.fillRect(m.x(-20), m.y(152), 316 * m.S, 34 * m.S);
    }
    // piano e basi
    box(ctx, m, -20, 0, 316, 88, 0, '#B7AF96');
    for (let X = -20; X < 290; X += 62) {
      box(ctx, m, X + 3, 4, 56, 80, 1.5, '#C5BDA4');
      box(ctx, m, X + 24, 74, 14, 2.4, 1, '#8D866F');
    }
    box(ctx, m, -24, 87, 322, 6, 1, '#7A5A40');
    // oggetti di sempre sul piano (bollitore, tagliere, utensili, pianta)
    box(ctx, m, 112, 93, 20, 22, 6, '#D9D4CC');
    box(ctx, m, 118, 115, 8, 4, 2, '#8D8A84');
    poly(ctx, m, [[156, 93], [188, 93], [184, 132], [152, 132]], '#C9925E');
    box(ctx, m, 206, 93, 16, 18, 2, '#E7DFD0');
    for (const [dx, hh, col] of [[210, 38, '#8A6244'], [214, 44, '#B7B2A8'], [218, 40, '#8A6244']]) box(ctx, m, dx, 108, 2, hh - 15, 1, col);
    plant(ctx, m, 72, 93, 0.9);
    // colonna della dispensa
    box(ctx, m, 366, 0, 200, 250, 0, '#C9A97E');
    box(ctx, m, 374, 4, 80, 236, 1.5, '#D8BB91');
    // pavimento in legno
    ctx.fillStyle = vgrad(ctx, m.y(0), H + 260, warm ? [[0, '#9C7A5C'], [1, '#7E6048']] : [[0, '#B0906E'], [1, '#937558']]);
    ctx.fillRect(-1400, m.y(0), W + 2800, H + 520);
    ctx.strokeStyle = 'rgba(60,40,25,0.18)';
    ctx.lineWidth = 3;
    for (let i = 1; i < 10; i++) {
      const y = m.y(0) + Math.pow(i / 10, 1.5) * 380;
      ctx.beginPath();
      ctx.moveTo(-1400, y);
      ctx.lineTo(W + 1400, y);
      ctx.stroke();
    }
    if (warm) glow(ctx, m.x(110), m.y(205), 240 * m.S, 'rgba(255,205,140,0.55)', 0.8);
    else glow(ctx, m.x(-150), m.y(200), 300 * m.S, 'rgba(255,255,245,0.6)', 0.8);
  }, 0, 1400, 1400);
}

/** Tavolo della cucina (di lato): piano in legno a 76 cm, due gambe. */
export function drawTable(ctx, m, part = 'all') {
  const T = TABLE;
  if (part !== 'top') {
    box(ctx, m, T.x0 + 6, 0, 5, T.top - 4, 1.5, '#5B3F2C');
    box(ctx, m, T.x1 - 11, 0, 5, T.top - 4, 1.5, '#5B3F2C');
  }
  if (part !== 'legs') {
    box(ctx, m, T.x0, T.top - 4, T.x1 - T.x0, 4.5, 1.5, '#6B4A34');
    box(ctx, m, T.x0, T.top - 1, T.x1 - T.x0, 1.2, 0.6, '#8A6448');
  }
}

export function build() {
  L.sera = buildKitchenV('sera');
  L.mattina = buildKitchenV('mattina');
  L.seraBlur = makeLayer((ctx) => {
    ctx.drawImage(L.sera, -260 - L.sera.ox, -260);
    ctx.fillStyle = 'rgba(40,26,20,0.2)';
    ctx.fillRect(-260, -260, W + 520, H + 520);
  }, 28);
  L.mattinaBlur = makeLayer((ctx) => {
    ctx.drawImage(L.mattina, -260 - L.mattina.ox, -260);
  }, 28);
}

// ─────────────────────────────── borsa (passaggio dal supermercato alla casa) ───────────────────────────────

function borsa(R, u, d) {
  const { ctx } = R;
  // prima metà: l'uscita del supermercato; la borsa attraversa l'inquadratura e svela la cucina della sera
  const k = EASE.io(clamp(u / d));
  const bx = lerp(W + 520, -560, k);
  const reveal = clamp((W + 260 - bx) / (W + 260));
  ctx.fillStyle = vgrad(ctx, 0, H, [[0, '#EDE4D5'], [1, '#D8CDB9']]);
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.filter = 'blur(10px)';
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = ['#E9A23B', '#D9443A', '#4E7FC1', '#F2B9C6'][i % 4];
    rr(ctx, i * 150 - 40, 600 + (i % 3) * 40, 110, 160, 10);
    ctx.fill();
  }
  ctx.restore();
  // la cucina compare dietro il bordo della borsa (tendina fatta dall'oggetto, non un effetto)
  ctx.save();
  ctx.beginPath();
  ctx.rect(bx + 300, 0, W, H);
  ctx.clip();
  drawLayer(ctx, L.sera, KIT, { dx: -60, z: 1.05 });
  ctx.restore();
  ctx.save();
  ctx.filter = 'blur(4px)';
  drawBag(ctx, bx + 300, H + 260, 38, 1, { peek: ['patatine', 'bibita', 'biscotti'] });
  ctx.restore();
  grade(ctx, 0.18, 0.4);
}

// ─────────────────────────────── tavolo: appoggia le borse ───────────────────────────────

const TAV = (() => {
  const X = -10;
  const YAW = -80; // guarda verso sinistra, il tavolo
  const base = P({ rootY: -1, root: [3, 0, 0], spine: [3, 0, 0], chest: [5, 0, 0], neck: [3, 0, 0], head: [4, 0, 0], armR: { flex: 30, abd: 16, elbow: 40 }, armL: { flex: 30, abd: 16, elbow: 40 } });
  const set = P(base, { rootY: -3, root: [10, 0, 0], spine: [6, 0, 0], chest: [6, 0, 0], head: [10, 0, 0] });
  const rel = P(base, { rootY: -1, root: [4, 0, 0], chest: [3, 0, 0], head: [6, 0, 0], armR: { flex: 8, abd: 9, elbow: 22 }, armL: { flex: 8, abd: 9, elbow: 22 } });
  const body = track([[0, base], [0.55, set, 'io'], [0.75, set], [1.1, rel, 'io'], [1.2, rel]]);
  const DOWN = 0.62;
  const REL = 0.72;
  const FEET = { L: [X + 2, 8, -9.5], R: [X + 10, 8, 9.5] };
  const state = (u) => {
    const pose0 = breathe(body(u), u);
    // le maniglie delle due borse scendono sul tavolo; poi le mani le lasciano
    const yBag = lerp(118, TABLE.top + 44, EASE.io(clamp(u / DOWN)));
    const handlesL = [X - 44, yBag, -14];
    const handlesR = [X - 44, yBag, 14];
    const w = 1 - ramp(u, REL, REL + 0.2);
    const feet = { L: { ankle: toChar(FEET.L, X, YAW), pitch: 0 }, R: { ankle: toChar(FEET.R, X, YAW), pitch: 0 } };
    const { pose, err } = constrain(pose0, { feet, hands: { L: { pos: toChar(handlesL, X, YAW), w }, R: { pos: toChar(handlesR, X, YAW), w } } });
    return { X, YAW, pose, err, yBag, onTable: u >= DOWN };
  };
  return { state };
})();

function tavolo(R, u, d) {
  const { ctx } = R;
  const s = TAV.state(u);
  const cam = { dx: -70, dy: 0, z: lerp(1.08, 1.12, u / d) };
  drawLayer(ctx, L.sera, KIT, cam);
  const m = mapper(KIT, cam);
  lightCasa(R);
  note({ ikFoot: Math.max(s.err.footL ?? 0, s.err.footR ?? 0) });
  drawTable(ctx, m);
  luca(R, m, s.X, s.YAW, { ...s.pose, pack: false }, blink(F2.soddisfatto, u, [0.9]), { shadowRx: 22 });
  // due borse piene: la base scende fino al piano e ci resta
  const yb = s.onTable ? TABLE.top : s.yBag - 44;
  drawBag(ctx, m.x(s.X - 54), m.y(yb), m.S, 1, { peek: ['patatine', 'biscotti'] });
  drawBag(ctx, m.x(s.X - 36), m.y(yb), m.S, 1, { peek: ['bibita', 'cereali'], color: '#CFAE80' });
  grade(ctx, 0.22, 0.4);
}

// ─────────────────────────────── estrae (montaggio delle mani) ───────────────────────────────

function estrae(R, u, d) {
  const { ctx } = R;
  // tre estrazioni da 0,4 s ciascuna, ognuna con il suo prodotto (stessa borsa, stesso tavolo)
  const seq = ['biscotti', 'patatine', 'bibita'];
  const i = Math.min(2, Math.floor(u / 0.4));
  const v = (u - i * 0.4) / 0.4;
  ctx.drawImage(L.seraBlur, -260, -260 - 200);
  // piano del tavolo
  ctx.fillStyle = vgrad(ctx, 1260, H, [[0, '#7A563D'], [1, '#5B3F2C']]);
  ctx.fillRect(0, 1260, W, H);
  ctx.fillStyle = '#8A6448';
  ctx.fillRect(0, 1250, W, 16);
  const s = 16;
  drawBag(ctx, 470 + i * 30, 1320, s, 1);
  const lift = EASE.o3(clamp(v / 0.7));
  const px = 470 + i * 30 + lerp(0, 230, lift);
  const py = 1320 - 34 * s + lerp(120, -260, lift);
  // la confezione sale fuori dalla borsa, poi va sul tavolo a destra (fuori campo)
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, 1320 - 37 * s + (lift > 0.25 ? -2000 : 0) + 2000 * 0);
  ctx.restore();
  drawProduct(ctx, seq[i], px, py + 20 * s, s * 0.9, lerp(0.2, -0.15, lift));
  hand(ctx, px + 8 * s * 0.4, py + 10 * s, s * 0.8, 0.5, 'presa', {});
  // bordo anteriore della borsa sopra il prodotto finché è dentro
  if (lift < 0.35) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(470 + i * 30 - 17 * s, 1320 - 38 * s, 34 * s, 38 * s);
    ctx.clip();
    drawBag(ctx, 470 + i * 30, 1320, s, 0);
    ctx.restore();
  }
  grade(ctx, 0.22, 0.42);
}

// ─────────────────────────────── alto: il tavolo pieno di snack ───────────────────────────────

function alto(R, u, d) {
  const { ctx } = R;
  const k = EASE.io(clamp(u / d));
  ctx.fillStyle = '#7E6048';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(lerp(-0.03, 0.02, k));
  ctx.scale(lerp(1.06, 1.0, k), lerp(1.06, 1.0, k));
  ctx.translate(-W / 2, -H / 2);
  // piano del tavolo visto dall'alto, con le venature
  rr(ctx, 70, 260, 940, 1400, 30);
  ctx.fillStyle = '#7A563D';
  ctx.fill();
  ctx.strokeStyle = 'rgba(50,30,20,0.2)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.moveTo(90, 300 + i * 115);
    ctx.bezierCurveTo(400, 290 + i * 115 + 20, 700, 320 + i * 115 - 20, 990, 300 + i * 115);
    ctx.stroke();
  }
  // tutti i prodotti della prima spesa (gli stessi del carrello) e le due borse vuote
  const pos = [
    [260, 520, 0.2], [540, 470, -0.4], [800, 560, 1.4], [330, 760, -0.1], [640, 730, 0.3], [860, 860, -0.2], [250, 1000, 1.5], [520, 980, 0.1],
    [770, 1110, -0.5], [330, 1260, 0.4], [600, 1250, -0.1], [860, 1360, 1.2], [420, 1460, -0.3], [690, 1480, 0.2], [230, 1460, 0.5], [880, 420, -0.8],
  ];
  CART_FULL.forEach((kk, i) => {
    const [x, y, r] = pos[i];
    ctx.save();
    ctx.filter = 'blur(3px)';
    ctx.fillStyle = 'rgba(30,15,5,0.3)';
    ctx.beginPath();
    ctx.ellipse(x + 10, y - 40, PROD[kk].w * 5, PROD[kk].h * 4.5, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawProduct(ctx, kk, x, y + PROD[kk].h * 4.6, 9.2, r);
  });
  ctx.restore();
  grade(ctx, 0.24, 0.48);
}

// ─────────────────────────────── frigo (lo sportello del test) ───────────────────────────────

const FR_SHOT = { x0: 24, S0: 6.8, gy: 1640 };
function frigo(R, u, d) {
  const { ctx } = R;
  // lo stesso movimento approvato del test (apre, guarda): tempo locale del test
  const tt = 4.8 + 0.1 + u;
  const s = S2.state(tt);
  const cam = { dx: lerp(-2, 2, u / d), z: lerp(1.0, 1.05, EASE.io(u / d)) };
  // la cucina dipinta più alta: il frigo sta a destra del piano di lavoro
  drawLayer(ctx, L.sera, KIT, { dx: cam.dx + 260, z: cam.z }, 1);
  const m = mapper(FR_SHOT, cam);
  const open = clamp(s.door / 30);
  R.lightDir = mix([-0.45, -0.9], [1, -0.12], open);
  R.rimColor = open > 0.5 ? '#E6F4FF' : '#FFE0B4';
  R.rimAlpha = lerp(0.5, 0.62, open);
  R.rimWidth = lerp(4.8, 5.6, open);
  note({ ...s.dbg, visibile: true });
  drawFridge(ctx, m, s.door, s.shake);
  luca(R, m, s.X, s.yaw, { ...s.pose, pack: false }, blink(mix(F2.neutra, F2.cerca, ramp(u, 0.6, 1.0)), u, [0.95]), { groundShadow: false });
  fridgeLight(ctx, m, s.door);
  R.rimWidth = undefined;
  grade(ctx, 0.18, 0.4);
}

// ─────────────────────────────── interno del frigo ───────────────────────────────

const IN = { x0: 0, S0: 12.5, gy: 2840, cy: H * 0.45 };
const IN_BASE = P({ rootY: -3, root: [10, 0, 0], spine: [6, 0, 0], chest: [8, 0, 0], neck: [-4, 0, 0], head: [-2, 0, 0], armR: { flex: 70, abd: 20, elbow: 40 }, armL: { flex: 8, abd: 9, elbow: 22 } });
function interno(R, u, d) {
  const { ctx } = R;
  // dentro il frigo: luce fredda, ripiani quasi vuoti (acqua, mezzo limone, un vasetto). Luca guarda dentro,
  // poi si volta verso il tavolo pieno di snack e torna al frigo (alternanza dello sguardo)
  ctx.fillStyle = '#F3F7F8';
  ctx.fillRect(0, 0, W, H);
  const glowA = 0.9;
  ctx.drawImage(L.seraBlur, -260, -260);
  ctx.fillStyle = 'rgba(225,240,250,0.35)';
  ctx.fillRect(0, 0, W, H);
  const look = track([[0, 0], [0.5, 0], [0.75, 1, 'io'], [1.0, 1], [1.2, 0, 'io'], [d, 0]]);
  const lk = look(u);
  const face = track([
    [0, F2.cerca],
    [0.5, { ...F2.cerca, gaze: [0, -0.4] }],
    [0.75, { ...F2.dubbio, gaze: [0.9, 0] }],
    [1.2, { ...F2.sconsolato, gaze: [0, -0.3] }],
    [d, F2.sconsolato],
  ]);
  closeup(R, u, {
    shot: IN, X: 0, yaw: lerp(4, 50, lk),
    cam: (k) => ({ dx: 0, dy: 0, z: lerp(1, 1.04, k / d) }),
    pose: (k) => breathe(P(IN_BASE, { head: [-2 + 4 * lk, 0, 0] }), k), face, blinks: [0.35],
    light: (R) => {
      R.lightDir = [0.2, -0.95];
      R.rimColor = '#E6F4FF';
      R.rimAlpha = 0.7;
      R.rimWidth = 5.6;
    },
  });
  R.rimWidth = undefined;
  // la cornice interna del frigo in primo piano: ripiani di vetro e pochi oggetti, fuori fuoco davanti
  ctx.save();
  ctx.filter = 'blur(5px)';
  ctx.fillStyle = 'rgba(240,248,252,0.96)';
  ctx.fillRect(0, 0, 150, H);
  ctx.fillRect(W - 150, 0, 150, H);
  ctx.fillRect(0, 0, W, 120);
  ctx.fillStyle = 'rgba(210,228,238,0.85)';
  ctx.fillRect(0, 1460, W, 36);
  ctx.fillRect(0, 380, W, 30);
  drawProduct(ctx, 'acqua', 230, 1462, 16, 0);
  ctx.fillStyle = '#F2D06B';
  ctx.beginPath();
  ctx.arc(850, 1430, 44, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#FFF3B0';
  ctx.beginPath();
  ctx.arc(850, 1430, 34, Math.PI, 0);
  ctx.fill();
  rr(ctx, 600, 1330, 120, 130, 14);
  ctx.fillStyle = 'rgba(200,90,60,0.85)';
  ctx.fill();
  ctx.restore();
  glow(ctx, W / 2, 120, 900, 'rgba(230,245,255,0.6)', glowA);
  grade(ctx, 0.04, 0.38);
}

// ─────────────────────────────── sconsolato ───────────────────────────────

const SC = { x0: 0, S0: 12.2, gy: 2840, cy: H * 0.42 };
function sconsolato(R, u, d) {
  // pausa sulla sua espressione: guarda in camera, le spalle scendono, un sospiro visivo (senza voce)
  const base = P({ rootY: -1, root: [2, 0, 0], spine: [3, 0, 0], chest: [6, 0, 0], neck: [3, 0, 0], head: [0, 0, 0], armR: { flex: 6, abd: 9, elbow: 18 }, armL: { flex: 6, abd: 9, elbow: 18 } });
  const sigh = P(base, { rootY: -3, spine: [5, 0, 0], chest: [9, 0, 0], neck: [-2, 0, 0], head: [-3, 0, 6], armR: { flex: 2, abd: 6, elbow: 10 }, armL: { flex: 2, abd: 6, elbow: 10 } });
  const pose = track([[0, base], [0.6, P(base, { chest: [3, 0, 0], rootY: 0.5 }), 'io'], [1.3, sigh, 'io'], [d, sigh]]);
  const face = track([[0, F2.dubbio], [0.6, { ...F2.sconsolato, lid: 0.25 }], [1.3, { ...F2.sconsolato, mouth: { curve: -0.55, open: 0.2, w: 0.7, skew: 0.2 } }], [1.7, F2.sconsolato], [d, F2.sconsolato]]);
  closeup(R, u, {
    bg: L.seraBlur, shot: SC, X: 0, yaw: 2,
    cam: (k) => ({ dx: 0, dy: 0, z: lerp(1, 1.1, EASE.io(clamp(k / d))) }),
    pose: (k) => breathe(pose(k), k, 1.6), face, blinks: [0.4, 1.9], light: lightCasa,
  });
  grade(R.ctx, 0.2, 0.44);
}

// ─────────────────────────────── 05 · la spesa successiva ───────────────────────────────

function solleva(R, u, d) {
  const { ctx } = R;
  // stessa inquadratura della borsa appoggiata (match cut), ma è un altro giorno: luce del mattino, tavolo in ordine
  // (gli snack sono stati sistemati sul ripiano in fondo, non sono spariti)
  const cam = { dx: -70, dy: 0, z: 1.12 };
  drawLayer(ctx, L.mattina, KIT, cam);
  const m = mapper(KIT, cam);
  lightCasa(R);
  R.rimColor = '#FFFFF4';
  drawTable(ctx, m);
  // snack sistemati sulla mensola della finestra
  ['biscotti', 'patatine', 'cereali', 'merendine'].forEach((k, i) => drawProduct(ctx, k, m.x(-215 + i * 20), m.y(140), m.S * 0.8, 0));
  const k = EASE.io(ramp(u, 0.2, d));
  const yb = TABLE.top + k * 40;
  const bx = m.x(-64);
  drawBag(ctx, bx, m.y(yb), m.S, 0, { color: '#D9B88A' });
  // la mano entra dall'alto e solleva la borsa vuota per i manici
  hand(ctx, bx, m.y(yb + 50) - lerp(260, 0, ramp(u, 0, 0.25)), m.S * 1.0, Math.PI, 'presa', {});
  grade(ctx, 0.06, 0.3);
}

/** Telefono in mano con la schermata vera dell'app (immagine 780×1688), scorrimento `scroll` in pixel dell'app. */
function phoneUI(ctx, cx, cy, h, img, scroll = 0, rot = 0) {
  phone(ctx, cx, cy, h, rot, (c, x, y, w, hh) => {
    c.fillStyle = '#FBF7EF';
    c.fillRect(x, y, w, hh);
    const sc = w / 780;
    c.drawImage(img, 0, scroll, 780, 1688 - scroll, x, y, w, (1688 - scroll) * sc);
  });
}

const PH = { x0: 0, S0: 11.4, gy: 2700, cy: H * 0.42 };
function consulta(R, u, d) {
  const { ctx } = R;
  // mezzo primo piano: Luca guarda il telefono (il telefono sta sul palmo, come nel rig dell'EP01)
  const base = P({ root: [0, 0, 1.5], spine: [3, 0, -1.5], chest: [4, 0, -1], neck: [10, 0, 0], head: [14, -6, 0], armR: { flex: 14, abd: 4, elbow: 112, twist: -14, wrist: 0 }, armL: { flex: 6, abd: 9, elbow: 42, twist: -30 }, prop: 'phone' });
  const pose = track([[0, P(base, { head: [6, -2, 0] })], [0.4, base, 'io'], [d, P(base, { head: [16, -6, 0] })]]);
  closeup(R, u, {
    bg: L.mattinaBlur, shot: PH, X: 0, yaw: 24,
    cam: (k) => ({ dx: 0, dy: 0, z: lerp(1, 1.06, EASE.io(clamp(k / d))) }),
    pose: (k) => breathe(pose(k), k), face: (k) => ({ ...F2.concentrato, gaze: [0.2, -0.8] }), blinks: [0.6],
    light: (R) => {
      lightCasa(R);
      R.rimColor = '#FFFFF4';
    },
  });
  grade(ctx, 0.06, 0.3);
}

function settimana(R, u, d, env) {
  const { ctx } = R;
  ctx.drawImage(L.mattinaBlur, -260, -260);
  const k = EASE.io(clamp(u / d));
  const h = lerp(1500, 1560, k);
  // la settimana vera: Mar 1, «Pasta e broccoli · Cena 20:00» e «Giorno di spesa», poi un piccolo scorrimento
  const scroll = lerp(0, 120, EASE.io(ramp(u, 0.6, 1.3)));
  phoneUI(ctx, W / 2 + 10, 940, h, env.ui.settimana, scroll, -0.03);
  // il pollice entra per toccare «Giorno di spesa» alla fine
  const tap = ramp(u, 1.1, 1.4);
  if (tap > 0) hand(ctx, W / 2 + 230, 1640 - 380 * tap, 13, -0.4, 'pollice', { thumb: 0.3 * tap });
  grade(ctx, 0.06, 0.34);
}

function lista(R, u, d, env) {
  const { ctx } = R;
  ctx.drawImage(L.mattinaBlur, -260, -260);
  // la lista vera si apre (scorrimento d'ingresso dal basso, come nell'app)
  const k = EASE.o3(clamp(u / 0.35));
  phoneUI(ctx, W / 2 + 10, 940, 1540, env.ui.spesa, 0, -0.02);
  ctx.save();
  ctx.globalAlpha = 1 - k;
  phoneUI(ctx, W / 2 + 10, 940, 1540, env.ui.settimana, 120, -0.02);
  ctx.restore();
  grade(ctx, 0.06, 0.34);
}

function soddisfatto(R, u, d) {
  const base = P({ root: [0, 0, 1.5], spine: [3, 0, -1.5], chest: [4, 0, -1], neck: [4, 0, 0], head: [2, -2, 4], armR: { flex: 14, abd: 4, elbow: 112, twist: -14, wrist: 0 }, armL: { flex: 6, abd: 9, elbow: 42, twist: -30 }, prop: 'phone' });
  closeup(R, u, {
    bg: L.mattinaBlur, shot: PH, X: 0, yaw: 10,
    cam: (k) => ({ dx: 0, dy: 0, z: lerp(1.06, 1.1, k / d) }),
    pose: (k) => breathe(base, k), face: (k) => track([[0, F2.concentrato], [0.3, F2.soddisfatto, 'o']])(k), blinks: [0.5],
    light: (R) => {
      lightCasa(R);
      R.rimColor = '#FFFFF4';
    },
  });
  grade(R.ctx, 0.06, 0.3);
}

export const SHOTS = { borsa, tavolo, estrae, alto, frigo, interno, sconsolato, solleva, consulta, settimana, lista, soddisfatto };
