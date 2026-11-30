/**
 * Scena 03: il momento della verità. Nastro, un solo scanner, il display che completa il totale (somma vera dei
 * prezzi dei prodotti nel carrello), la reazione di Luca, lo scontrino che esce e Luca che lo guarda.
 * Il prezzo sta fisicamente sul display della cassa, mai in una grafica sopra il personaggio.
 */
import { H, W, glow, grade, hand, luca, makeLayer, mapper, note, rr, vgrad, rand, drawLayer } from './kit2.js';
import { PROD, SUP, drawProduct } from './super.js';
import { CART_FULL, F2, EASE, P, TOTALE, blink, breathe, clamp, closeup, constrain, euro, fk, lerp, lightSuper, mix, ramp, toChar, toStage, track } from './common.js';

let L = {};
export function build() {
  // fondo della zona casse, caldo e sfocato (per i primi piani)
  L.casse = makeLayer((ctx) => {
    ctx.fillStyle = vgrad(ctx, -260, H + 260, [[0, '#F3EAD9'], [0.6, '#E7D7BE'], [1, '#D6C2A2']]);
    ctx.fillRect(-260, -260, W + 520, H + 520);
    for (let i = 0; i < 5; i++) {
      const x = -120 + i * 300;
      ctx.fillStyle = '#C9785A';
      rr(ctx, x, 1080, 220, 600, 20);
      ctx.fill();
      ctx.fillStyle = '#2C2E35';
      rr(ctx, x + 60, 760, 110, 80, 10);
      ctx.fill();
      ctx.fillStyle = '#9BF0B8';
      rr(ctx, x + 70, 772, 90, 50, 6);
      ctx.fill();
      ctx.fillStyle = '#FFFBEF';
      rr(ctx, x + 40, 300, 140, 50, 12);
      ctx.fill();
      ctx.fillStyle = '#C9452E';
      ctx.font = '800 34px Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), x + 110, 338);
    }
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = 'rgba(255,252,240,0.95)';
      rr(ctx, -100 + i * 260, -40, 200, 26, 10);
      ctx.fill();
    }
  }, 34);
}

const BELT_ITEMS = ['cereali', 'biscotti', 'bibita', 'patatine', 'merendine', 'cioccolato', 'succo', 'cracker', 'bibita', 'biscotti'];

// ─────────────────────────────── nastro ───────────────────────────────

function nastro(R, u, d) {
  const { ctx } = R;
  const s = 11.5;
  const shift = u * 26; // cm al secondo, come un vero nastro
  ctx.fillStyle = vgrad(ctx, 0, H, [[0, '#EFE4D2'], [1, '#D9C7AA']]);
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.globalAlpha = 0.6;
  ctx.drawImage(L.casse, -260, -400);
  ctx.restore();
  const y = 1180;
  // mobile e nastro (di lato, leggermente dall'alto)
  ctx.fillStyle = vgrad(ctx, y, H, [[0, '#C9785A'], [1, '#9E553D']]);
  ctx.fillRect(0, y + 40, W, H);
  ctx.fillStyle = '#34363D';
  rr(ctx, -40, y - 10, W + 80, 60, 30);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 4;
  for (let i = -2; i < 16; i++) {
    const x = ((i * 9 + shift) % 144) * s - 60;
    ctx.beginPath();
    ctx.moveTo(x, y - 6);
    ctx.lineTo(x, y + 44);
    ctx.stroke();
  }
  // i prodotti scorrono verso destra (verso la cassiera), uno dopo l'altro, appoggiati al nastro
  let X = -12 + shift;
  for (let i = 0; i < BELT_ITEMS.length; i++) {
    const k = BELT_ITEMS[i];
    const p = PROD[k];
    const x = W - X * s;
    drawProduct(ctx, k, x, y, s, 0);
    X += p.w + 6;
  }
  // separatore di plastica
  ctx.fillStyle = '#E9E6E0';
  rr(ctx, W - (X + 4) * s, y - 70, 14, 70, 4);
  ctx.fill();
  grade(ctx, 0.14, 0.36);
}

// ─────────────────────────────── scanner (un solo bip) ───────────────────────────────

function scanner(R, u, d) {
  const { ctx } = R;
  ctx.fillStyle = '#2B2D33';
  ctx.fillRect(0, 0, W, H);
  // piano dello scanner in acciaio con il vetro
  ctx.fillStyle = vgrad(ctx, 900, H, [[0, '#C8C6C0'], [1, '#8E8C86']]);
  ctx.fillRect(0, 1100, W, H);
  rr(ctx, 260, 1180, 560, 300, 20);
  ctx.fillStyle = '#1F2228';
  ctx.fill();
  rr(ctx, 300, 1210, 480, 240, 14);
  ctx.fillStyle = '#39424F';
  ctx.fill();
  // finestra verticale
  rr(ctx, 300, 420, 480, 640, 24);
  ctx.fillStyle = '#23262C';
  ctx.fill();
  rr(ctx, 340, 460, 400, 560, 16);
  ctx.fillStyle = '#3E4856';
  ctx.fill();
  // la confezione passa davanti al vetro (portata dalla mano della cassiera, manica bordeaux)
  const k = EASE.io(clamp(u / d));
  const px = lerp(-180, W + 160, k);
  const beep = Math.exp(-Math.pow((u - 0.28) / 0.06, 2));
  if (beep > 0.02) {
    ctx.save();
    ctx.globalAlpha = beep;
    ctx.fillStyle = '#FF4B3A';
    ctx.fillRect(340, 736, 400, 8);
    glow(ctx, 540, 740, 380, 'rgba(255,70,50,0.9)', beep * 0.8);
    ctx.restore();
  }
  drawProduct(ctx, 'patatine', px, 1150, 26, -0.08);
  // manica della cassiera (bordeaux) attaccata al polso, poi la mano che tiene la confezione
  ctx.save();
  ctx.translate(px + 120, 960);
  ctx.rotate(-1.5);
  ctx.scale(22, 22);
  ctx.fillStyle = '#8E3B46';
  rr(ctx, -5.8, 4.5, 11.6, 40, 3);
  ctx.fill();
  ctx.fillStyle = '#6E2C36';
  rr(ctx, -6.1, 4.2, 12.2, 4.2, 1.6);
  ctx.fill();
  ctx.restore();
  hand(ctx, px + 120, 960, 22, -1.5, 'presa', { sleeve: false });
  grade(ctx, 0.08, 0.42);
}

// ─────────────────────────────── display (il totale si completa) ───────────────────────────────

const LINES = CART_FULL.map((k) => [PROD[k].nome.toUpperCase(), PROD[k].prezzo]);
function display(R, u, d) {
  const { ctx } = R;
  ctx.fillStyle = vgrad(ctx, 0, H, [[0, '#EDE2CF'], [1, '#D8C6A8']]);
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.drawImage(L.casse, -260, -260);
  ctx.restore();
  const k = EASE.io(clamp(u / d));
  const z = lerp(1, 1.1, k);
  ctx.save();
  ctx.translate(W / 2, 880);
  ctx.scale(z, z);
  // supporto e cornice del display
  ctx.fillStyle = '#5A5C63';
  ctx.fillRect(-26, 300, 52, 700);
  rr(ctx, -400, -330, 800, 640, 40);
  ctx.fillStyle = '#25272D';
  ctx.fill();
  rr(ctx, -360, -290, 720, 560, 24);
  ctx.fillStyle = '#0F2A22';
  ctx.fill();
  // righe dello scontrino che scorrono (ultimi articoli), poi il totale che si completa cifra dopo cifra
  const n = Math.min(LINES.length, Math.floor(lerp(9, LINES.length + 0.999, clamp(u / 0.9))));
  let run = 0;
  for (let i = 0; i < n; i++) run += LINES[i][1];
  ctx.font = '700 44px Nunito, sans-serif';
  ctx.textBaseline = 'middle';
  for (let j = 0; j < 4; j++) {
    const i = n - 4 + j;
    if (i < 0) continue;
    ctx.fillStyle = `rgba(155,240,184,${0.45 + 0.15 * j})`;
    ctx.textAlign = 'left';
    ctx.fillText(LINES[i][0], -320, -220 + j * 62);
    ctx.textAlign = 'right';
    ctx.fillText(euro(LINES[i][1]), 320, -220 + j * 62);
  }
  ctx.fillStyle = 'rgba(155,240,184,0.4)';
  ctx.fillRect(-320, 40, 640, 4);
  ctx.fillStyle = '#9BF0B8';
  ctx.textAlign = 'left';
  ctx.font = '800 54px Nunito, sans-serif';
  ctx.fillText('TOTALE', -320, 130);
  ctx.textAlign = 'right';
  const done = u > 0.95;
  ctx.font = `800 ${done ? 104 : 96}px Nunito, sans-serif`;
  ctx.fillText(euro(done ? TOTALE : run), 320, 130);
  ctx.restore();
  grade(ctx, 0.12, 0.38);
}

// ─────────────────────────────── reazione ───────────────────────────────

const CU = { x0: 0, S0: 13.2, gy: 3020, cy: H * 0.4 };
const BASE = P({ rootY: -1, root: [2, 0, 0], spine: [3, 0, 0], chest: [6, 0, 0], neck: [3, 0, 0], head: [0, 0, 0], armR: { flex: 6, abd: 9, elbow: 18 }, armL: { flex: 6, abd: 9, elbow: 18 } });
function reazione(R, u, d) {
  // calmo → sopracciglia che salgono piano → occhi che si allargano sull'«Ah!» → il sorriso sparisce, testa verso il display
  const face = track([
    [0, F2.sicuro],
    [0.35, F2.sicuro],
    [0.75, mix(F2.sicuro, { browL: [2.2, 1.6], browR: [2.2, 1.6], lid: 0.02 }, 1)],
    [0.95, F2.sorpresa, 'o'],
    [1.25, F2.sgomento],
    [d, F2.sgomento],
  ]);
  const pose = track([
    [0, P(BASE, { head: [0, -8, 0] })],
    [0.35, P(BASE, { head: [0, -8, 0] })],
    [0.95, P(BASE, { head: [-6, -16, -6], neck: [-3, -6, 0], chest: [2, -4, 0], rootY: -0.5 }), 'o'],
    [d, P(BASE, { head: [-4, -18, -8], neck: [-2, -8, 0], chest: [4, -4, 0] })],
  ]);
  closeup(R, u, {
    bg: L.casse, shot: CU, X: -4, yaw: 20,
    cam: (k) => ({ dx: 0, dy: lerp(0, -4, EASE.io(clamp(k / d))), z: lerp(1, 1.12, EASE.io(clamp((k - 0.3) / (d - 0.3)))) }),
    pose: (k) => breathe(pose(k), k), face, blinks: [0.2],
  });
  grade(R.ctx, 0.12, 0.4);
}

// ─────────────────────────────── scontrino ───────────────────────────────

function receiptStrip(ctx, x, y, w, len, curl = 0, rows = 18) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.lineTo(x + w / 2, y);
  ctx.quadraticCurveTo(x + w / 2 + curl, y + len * 0.6, x + w / 2 + curl * 1.6, y + len);
  ctx.lineTo(x - w / 2 + curl * 1.6, y + len);
  ctx.quadraticCurveTo(x - w / 2 + curl, y + len * 0.6, x - w / 2, y);
  ctx.closePath();
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = 'rgba(40,30,20,0.25)';
  ctx.shadowBlur = 14;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.clip();
  ctx.fillStyle = 'rgba(60,60,70,0.55)';
  for (let i = 0; i < rows; i++) {
    const yy = y + 30 + i * (len / rows);
    if (yy > y + len - 20) break;
    const f = yy / (y + len);
    const off = curl * 1.6 * ((yy - y) / len);
    ctx.fillRect(x - w / 2 + 16 + off, yy, w * (0.35 + 0.25 * rand(i)), w * 0.035);
    ctx.fillRect(x + w / 2 - 16 - w * 0.16 + off, yy, w * 0.16, w * 0.035);
  }
  ctx.restore();
}

function scontrino(R, u, d) {
  const { ctx } = R;
  ctx.fillStyle = vgrad(ctx, 0, H, [[0, '#EDE2CF'], [1, '#D2BE9C']]);
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.globalAlpha = 0.7;
  ctx.drawImage(L.casse, -460, -260);
  ctx.restore();
  // stampante vista di tre quarti dall'alto; la carta esce a velocità costante (stampante vera)
  rr(ctx, 260, 420, 560, 360, 50);
  ctx.fillStyle = '#E9E6E0';
  ctx.fill();
  rr(ctx, 300, 440, 480, 120, 30);
  ctx.fillStyle = '#D7D3CB';
  ctx.fill();
  ctx.fillStyle = '#2B2D33';
  rr(ctx, 330, 600, 420, 22, 11);
  ctx.fill();
  const len = 120 + u * 1500;
  receiptStrip(ctx, 540, 611, 360, len, Math.sin(u * 3) * 20, 26);
  grade(ctx, 0.1, 0.36);
}

// ─────────────────────────────── incredulo (con lo scontrino in mano) ───────────────────────────────

const MED = { x0: 0, S0: 8.4, gy: 2210, cy: H * 0.45 };
const INC = (() => {
  const X = 0;
  const YAW = 14;
  const base = P({ rootY: -1, root: [2, 0, 0], spine: [3, 0, 0], chest: [6, 0, 0], neck: [10, 0, 0], head: [14, 0, 0], armR: { flex: 52, abd: 12, elbow: 70, twist: -20 }, armL: { flex: 52, abd: 12, elbow: 70, twist: -20 } });
  const pose = track([
    [0, base],
    [0.5, P(base, { head: [18, -4, 6], neck: [12, 0, 0] })],
    [0.95, P(base, { head: [6, 4, -6], neck: [4, 0, 0], chest: [3, 0, 0], rootY: -1.6 }), 'o'],
    [1.5, P(base, { head: [10, 2, -4], neck: [8, 0, 0] })],
  ]);
  const face = track([
    [0, { ...F2.sgomento, gaze: [0, -0.9] }],
    [0.5, { ...F2.sgomento, gaze: [0, -0.9], lid: 0.1 }],
    [0.95, { ...F2.sorpresa, gaze: [0, 0.2] }],
    [1.5, { ...F2.sgomento, mouth: { curve: -0.4, open: 0.08, w: 0.75, skew: 0.5 }, gaze: [0.2, -0.2] }],
  ]);
  // le mani tengono i due angoli in alto dello scontrino, davanti al petto
  const TOP_Y = 118;
  const state = (u) => {
    const pose0 = breathe(pose(u), u);
    const lift = 4 * EASE.back(clamp((u - 0.55) / 0.4));
    const hands = { L: { pos: [12, TOP_Y + lift, 34], w: 1 }, R: { pos: [-12, TOP_Y + lift, 34], w: 1 } };
    const { pose: p, err } = constrain(pose0, { hands });
    const f = fk(p);
    return { X, YAW, pose: p, err, face: blink(face(u), u, [1.25]), pL: toStage(f('wrL', [0, -4.6, 1.5]), X, YAW), pR: toStage(f('wrR', [0, -4.6, 1.5]), X, YAW) };
  };
  return { state };
})();

function incredulo(R, u, d) {
  const { ctx } = R;
  const s = INC.state(u);
  const k = EASE.io(clamp(u / d));
  const cam = { dx: 0, dy: 0, z: lerp(1.0, 1.08, k) };
  drawLayer(ctx, L.casse, MED, { dx: 0, z: 1 + (cam.z - 1) * 0.5 }, 0.5);
  const m = mapper(MED, cam);
  lightSuper(R);
  note({ ikMano: Math.max(s.err.handL ?? 0, s.err.handR ?? 0) });
  // lo scontrino è tenuto davanti al corpo: si disegna sopra Luca, tra i due palmi; le dita restano davanti alla carta
  const out = luca(R, m, s.X, s.YAW, { ...s.pose, pack: false }, s.face, { groundShadow: false });
  const xa = m.x(s.pR[0]);
  const xb = m.x(s.pL[0]);
  const yt = m.y((s.pR[1] + s.pL[1]) / 2) - 2 * m.S;
  const w = Math.abs(xb - xa) + 6 * m.S;
  receiptStrip(ctx, (xa + xb) / 2, yt, w, 160 * m.S, 8 * m.S, 30);
  hand(ctx, xa, yt + 1.5 * m.S, m.S * 0.95, 0.15, 'presa', { sleeve: false });
  hand(ctx, xb, yt + 1.5 * m.S, m.S * 0.95, -0.15, 'presa', { sleeve: false, mirror: true });
  grade(ctx, 0.12, 0.38);
}

export const SHOTS = { nastro, scanner, display, reazione, scontrino, incredulo };
