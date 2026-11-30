/**
 * Scena 07 e chiusura. La ricetta è quella vera del piano di Mina per martedì 1 dicembre: «Pasta e broccoli»
 * (catalogo dell'app: pasta corta, broccolo, aglio, peperoncino, olio, sale). Si usano solo gli ingredienti comprati
 * (pasta e broccolo) e quelli che la lista segnava «verifica di averlo» (aglio, olio, peperoncino, sale: in dispensa).
 * Ordine vero dei passaggi: cimette → pasta e cimette nella stessa acqua → padella con aglio e olio → piatto.
 */
import { H, W, drawLayer, glow, grade, hand, luca, makeLayer, mapper, note, rr, vgrad } from './kit2.js';
import { PROD, drawProduct } from './super.js';
import { buildKitchenV, KIT } from './casa.js';
import { F2, EASE, P, blink, breathe, clamp, constrain, fk, lerp, lightCasa, mix, ramp, track } from './common.js';
import { pulse } from '../../test-animazione/src/anim.js';

const GREEN = '#1F6B4A';
let L = {};
export function build() {
  L.sera = buildKitchenV('sera');
  L.blur = makeLayer((ctx) => {
    ctx.drawImage(L.sera, -260 - L.sera.ox + 200, -260);
    ctx.fillStyle = 'rgba(255,190,120,0.12)';
    ctx.fillRect(-260, -260, W + 520, H + 520);
  }, 24);
}

const steam = (ctx, x, y, s, t, n = 4, a = 0.35) => {
  ctx.save();
  ctx.filter = `blur(${6 * s}px)`;
  ctx.strokeStyle = `rgba(255,255,255,${a})`;
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const ph = (t * 0.9 + i / n) % 1;
    ctx.lineWidth = (26 - 12 * ph) * s;
    ctx.globalAlpha = Math.sin(Math.PI * ph);
    const x0 = x + (i - n / 2) * 40 * s;
    const yy = y - ph * 300 * s;
    ctx.beginPath();
    ctx.moveTo(x0, yy);
    ctx.bezierCurveTo(x0 + 30 * s, yy - 60 * s, x0 - 30 * s, yy - 100 * s, x0 + 10 * Math.sin(t * 3 + i) * s, yy - 160 * s);
    ctx.stroke();
  }
  ctx.restore();
};

/** Piano di lavoro visto di fronte, da vicino (legno e piastrelle dell'EP01). */
function counter(ctx, y) {
  ctx.drawImage(L.blur, -260, -260 - 300);
  ctx.fillStyle = vgrad(ctx, y, H, [[0, '#B7AF96'], [0.04, '#8D866F'], [1, '#6E6856']]);
  ctx.fillRect(0, y, W, H - y);
  ctx.fillStyle = '#7A5A40';
  ctx.fillRect(0, y - 14, W, 22);
}

// ─────────────────────────────── piano: gli ingredienti ───────────────────────────────

function piano(R, u, d) {
  const { ctx } = R;
  const y = 1260;
  counter(ctx, y);
  const s = 12;
  // in dispensa da prima: olio, aglio, peperoncino (la lista diceva «verifica di averlo»)
  drawOil(ctx, 230, y, s);
  drawGarlic(ctx, 380, y, s);
  drawChili(ctx, 470, y - 6, s);
  // la pasta è già appoggiata; il broccolo scende nella mano e resta sul piano
  drawProduct(ctx, 'pasta', 640, y, s, 0);
  const k = EASE.io(clamp(u / 0.55));
  const by = lerp(y - 560, y, k);
  drawProduct(ctx, 'broccolo', 860, by, s * 1.05, lerp(0.3, 0, k));
  const away = ramp(u, 0.6, 1.0);
  hand(ctx, 880 + away * 200, by - 14 * s - away * 600, s * 1.1, Math.PI - 0.2, away > 0.05 ? 'aperta' : 'presa', {});
  grade(ctx, 0.24, 0.42);
}

function drawOil(ctx, x, y, s) {
  ctx.save();
  ctx.fillStyle = 'rgba(190,170,60,0.9)';
  rr(ctx, x - 3.5 * s, y - 26 * s, 7 * s, 26 * s, 1.5 * s);
  ctx.fill();
  ctx.fillStyle = '#5E7A3A';
  ctx.fillRect(x - 3.5 * s, y - 16 * s, 7 * s, 7 * s);
  ctx.fillStyle = '#E9E3D6';
  ctx.fillRect(x - 1.5 * s, y - 31 * s, 3 * s, 5 * s);
  ctx.restore();
}
function drawGarlic(ctx, x, y, s) {
  ctx.fillStyle = '#F4EEE4';
  ctx.beginPath();
  ctx.ellipse(x, y - 3 * s, 4.4 * s, 3.4 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(180,160,140,0.6)';
  ctx.lineWidth = 0.3 * s;
  for (const dx of [-1.5, 0, 1.5]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * s, y - 6.2 * s);
    ctx.quadraticCurveTo(x + dx * 1.6 * s, y - 3 * s, x + dx * s, y);
    ctx.stroke();
  }
}
function drawChili(ctx, x, y, s) {
  ctx.strokeStyle = '#C9452E';
  ctx.lineWidth = 1.6 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 4 * s, y - 1 * s, x + 7 * s, y - 3.5 * s);
  ctx.stroke();
  ctx.strokeStyle = '#5E8F45';
  ctx.lineWidth = 0.8 * s;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - 1.2 * s, y + 0.6 * s);
  ctx.stroke();
}

// ─────────────────────────────── cuoce: montaggio breve ───────────────────────────────

function floret(ctx, x, y, s, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = '#7FA65A';
  rr(ctx, -0.8 * s, -1 * s, 1.6 * s, 4 * s, 0.6 * s);
  ctx.fill();
  for (const [dx, dy, r] of [[0, -2.4, 1.8], [-1.4, -1.6, 1.4], [1.4, -1.6, 1.4]]) {
    ctx.fillStyle = '#3F7A3A';
    ctx.beginPath();
    ctx.arc(dx * s, dy * s, r * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function cuoce(R, u, d) {
  const { ctx } = R;
  if (u < 0.6) {
    // 1 · cimette sul tagliere: il coltello scende due volte (l'ordine della ricetta: prima le cimette)
    ctx.fillStyle = '#8D866F';
    ctx.fillRect(0, 0, W, H);
    ctx.drawImage(L.blur, -260, -560);
    rr(ctx, 120, 900, 840, 640, 40);
    ctx.fillStyle = '#C9925E';
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,70,40,0.25)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(150, 960 + i * 100);
      ctx.lineTo(930, 940 + i * 100);
      ctx.stroke();
    }
    const cuts = Math.floor(u / 0.22);
    drawProduct(ctx, 'broccolo', 420, 1320, 20, 0);
    for (let i = 0; i < 2 + cuts * 2; i++) floret(ctx, 640 + (i % 3) * 90, 1200 + Math.floor(i / 3) * 110, 18, (i - 2) * 0.3);
    const ph = (u % 0.22) / 0.22;
    const kx = 560;
    const ky = lerp(860, 1180, Math.sin(Math.PI * ph));
    ctx.save();
    ctx.translate(kx, ky);
    ctx.rotate(-0.2);
    ctx.fillStyle = '#C7CCD2';
    rr(ctx, -20, -10, 260, 60, 12);
    ctx.fill();
    ctx.fillStyle = '#3A3C44';
    rr(ctx, 230, -6, 170, 48, 18);
    ctx.fill();
    ctx.restore();
    hand(ctx, kx + 330, ky + 10, 15, -1.75, 'presa', {});
    grade(ctx, 0.24, 0.4);
    return;
  }
  // 2 · pasta e cimette nella stessa acqua che bolle (dall'alto)
  const v = (u - 0.6) / 0.6;
  ctx.fillStyle = '#2E2E33';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#3D3D44';
  ctx.beginPath();
  ctx.arc(W / 2, 960, 470, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9FC3CF';
  ctx.beginPath();
  ctx.arc(W / 2, 960, 420, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 26; i++) {
    const a = i * 2.3 + u * 2;
    const r = 60 + ((i * 53) % 330);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.arc(W / 2 + Math.cos(a) * r, 960 + Math.sin(a) * r, 8 + 6 * Math.abs(Math.sin(u * 9 + i)), 0, Math.PI * 2);
    ctx.fill();
  }
  const fall = EASE.i(clamp(v / 0.6));
  for (let i = 0; i < 14; i++) {
    const a = i * 1.9;
    const r = 70 + ((i * 41) % 260);
    const x = W / 2 + Math.cos(a) * r;
    const y = 960 + Math.sin(a) * r - (1 - fall) * 700;
    if (i % 2) floret(ctx, x, y, 16 * (1 + 0.5 * (1 - fall)), a);
    else {
      ctx.fillStyle = '#F0D9A0';
      ctx.beginPath();
      ctx.ellipse(x, y, 26 * (1 + 0.5 * (1 - fall)), 12, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  steam(ctx, W / 2, 760, 1.6, u, 4, 0.3);
  grade(ctx, 0.24, 0.42);
}

// ─────────────────────────────── piatto ───────────────────────────────

function plate(ctx, x, y, s, u) {
  ctx.fillStyle = 'rgba(40,20,10,0.25)';
  ctx.beginPath();
  ctx.ellipse(x + 8 * s, y + 10 * s, 140 * s, 140 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F4EEE4';
  ctx.beginPath();
  ctx.arc(x, y, 140 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E7DFD0';
  ctx.beginPath();
  ctx.arc(x, y, 100 * s, 0, Math.PI * 2);
  ctx.fill();
  // crema verde, pasta corta e cimette (come la foto della ricetta)
  ctx.fillStyle = '#8DB060';
  ctx.beginPath();
  ctx.arc(x, y, 82 * s, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 30; i++) {
    const a = i * 2.4;
    const r = ((i * 37) % 70) * s;
    ctx.fillStyle = '#F0D9A0';
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, 12 * s, 6 * s, a, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + 0.3;
    floret(ctx, x + Math.cos(a) * ((i * 23) % 60) * s, y + Math.sin(a) * ((i * 23) % 60) * s, 7 * s, a);
  }
  ctx.fillStyle = '#C9452E';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(x + Math.cos(i * 1.3) * 40 * s, y + Math.sin(i * 1.7) * 36 * s, 2.5 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function piatto(R, u, d) {
  const { ctx } = R;
  ctx.fillStyle = '#6B4A34';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(40,25,15,0.25)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 120 + i * 120);
    ctx.bezierCurveTo(300, 110 + i * 120, 700, 140 + i * 120, W, 120 + i * 120);
    ctx.stroke();
  }
  const z = lerp(1.0, 1.08, EASE.io(clamp(u / d)));
  plate(ctx, W / 2, 920, 3.2 * z, u);
  // forchetta accanto
  ctx.save();
  ctx.translate(W / 2 + 470 * z, 960);
  ctx.rotate(0.05);
  ctx.fillStyle = '#C7CCD2';
  rr(ctx, -12, -220, 24, 480, 12);
  ctx.fill();
  ctx.restore();
  steam(ctx, W / 2, 760, 1.5, u, 4, 0.32);
  grade(ctx, 0.26, 0.44);
}

// ─────────────────────────────── tavola: soddisfatto ───────────────────────────────

const TAV = { x0: 0, S0: 9.2, gy: 1980, cy: H * 0.45 };
function tavola(R, u, d) {
  const { ctx } = R;
  const k = EASE.io(clamp(u / d));
  const cam = { dx: 0, dy: 0, z: lerp(1, 1.05, k) };
  drawLayer(ctx, L.blur, TAV, { dx: 0, z: 1 }, 0.4);
  const m = mapper(TAV, cam);
  lightCasa(R);
  const X = 0;
  const YAW = 8;
  const base = P({ rootY: -40, root: [4, 0, 0], spine: [6, 0, 0], chest: [8, 0, 0], neck: [6, 0, 0], head: [10, 0, 0], armR: { flex: 40, abd: 10, elbow: 90, twist: -10 }, armL: { flex: 40, abd: 12, elbow: 80 } });
  // «Incredibile, vero?» (50,9 s = 1,4 s nell'inquadratura): alza lo sguardo in camera, complice
  const look = ramp(u, 1.25, 1.5);
  const pose0 = breathe(P(base, { head: [10 - 12 * look, 0, 3 * look], neck: [6 - 4 * look, 0, 0] }), u);
  const toC = (p) => {
    const c = Math.cos((YAW * Math.PI) / 180);
    const s = Math.sin((YAW * Math.PI) / 180);
    const dx = p[0] - X;
    return [dx * c - p[2] * s, p[1], dx * s + p[2] * c];
  };
  const f0 = fk(pose0);
  const mouth = f0('head', [0, 4.6, 16]);
  const mouthStage = [X + mouth[0], mouth[1] - 2, mouth[2] + 6];
  const plateP = [X - 4, 80, 34];
  const bite = pulse(u, 0.05, 0.4, 0.55, 0.85);
  const handR = plateP.map((v, i) => lerp(v, i === 0 ? X - 6 : mouthStage[i], bite));
  const { pose, err } = constrain(pose0, { hands: { R: { pos: toC(handR), w: 1 }, L: { pos: toC([X + 22, 79, 30]), w: 1 } } });
  note({ ikMano: Math.max(err.handL ?? 0, err.handR ?? 0) });
  const chew = pulse(u, 0.45, 0.5, 0.95, 1.1);
  const face =
    look > 0.5
      ? { ...F2.soddisfatto, gaze: [0, 0], mouth: { curve: 0.9, open: 0.1, w: 1.1, skew: 0.35 }, browL: [1.6, 1.4], browR: [0.4, 0.2], blush: 0.5 }
      : { ...F2.interesse, gaze: [0, -0.7], mouth: { curve: 0.5, open: 0.25 * chew, w: 0.8, skew: 0 }, bags: 0 };
  luca(R, m, X, YAW, { ...pose, pack: false }, blink(face, u, [0.9, 2.2]), { groundShadow: false });
  // forchetta in mano
  const fh = [m.x(handR[0]), m.y(handR[1])];
  ctx.strokeStyle = '#C7CCD2';
  ctx.lineWidth = 1.1 * m.S;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fh[0], fh[1]);
  ctx.lineTo(fh[0] - 8 * m.S, fh[1] + 3 * m.S);
  ctx.stroke();
  // tavolo in primo piano e il piatto
  ctx.fillStyle = vgrad(ctx, m.y(77), H, [[0, '#7A563D'], [1, '#5B3F2C']]);
  ctx.fillRect(0, m.y(77), W, H);
  ctx.fillStyle = '#8A6448';
  ctx.fillRect(0, m.y(77) - 6, W, 10);
  ctx.save();
  ctx.translate(m.x(X - 4), m.y(70));
  ctx.scale(1, 0.38);
  plate(ctx, 0, 0, 0.22 * m.S, u);
  ctx.restore();
  steam(ctx, m.x(X - 4), m.y(84), 0.9, u, 3, 0.22);
  grade(ctx, 0.26, 0.42);
}

// ─────────────────────────────── chiusura ───────────────────────────────

function finale(R, u, d, env) {
  const { ctx } = R;
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.42, 80, W * 0.5, H * 0.5, H * 0.7);
  bg.addColorStop(0, '#FFF9EE');
  bg.addColorStop(1, '#F1E2C9');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  // la cucina di Luca resta appena visibile ai bordi (stessa chiusura dell'EP01)
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.drawImage(L.blur, -260, -260);
  ctx.restore();
  const frames = env.mina;
  const fi = Math.min(frames.length - 1, Math.floor(u * 30));
  const pop = EASE.back(clamp(u / 0.4));
  const mh = 600 * pop;
  const mw = (mh * 212) / 218;
  const cx = W / 2;
  const by = 1000;
  ctx.save();
  ctx.globalAlpha = clamp(u / 0.15);
  ctx.fillStyle = 'rgba(80,60,30,0.14)';
  ctx.filter = 'blur(12px)';
  ctx.beginPath();
  ctx.ellipse(cx, by, 210 * pop, 32 * pop, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (mh > 4) ctx.drawImage(frames[fi], cx - mw / 2, by - mh * 0.95, mw, mh);
  // logo vero; il nome «Mina» cade sulla voce (52,6 s = 0,4 s), poi lo slogan detto dal narratore
  const l = EASE.o3(clamp((u - 0.3) / 0.45));
  const lw = 700;
  const lh = (lw * 294) / 1024;
  ctx.save();
  ctx.globalAlpha = l;
  ctx.drawImage(env.logo, cx - lw / 2, 1060 + (1 - l) * 40, lw, lh);
  ctx.restore();
  const sl = EASE.o3(clamp((u - 1.15) / 0.45));
  ctx.save();
  ctx.globalAlpha = sl;
  ctx.fillStyle = GREEN;
  ctx.font = '800 66px Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Un pensiero in meno.', cx, 1360 + (1 - sl) * 24);
  ctx.restore();
  const out = clamp((u - (d - 0.45)) / 0.45);
  if (out > 0) {
    ctx.fillStyle = `rgba(0,0,0,${out})`;
    ctx.fillRect(0, 0, W, H);
  }
}

export const SHOTS = { piano, cuoce, piatto, tavola, finale };
