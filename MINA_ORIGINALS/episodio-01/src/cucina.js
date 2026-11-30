/**
 * Atto 6–7: Luca cucina la cena pianificata (montaggio che accelera sui tempi), mangia, esce in orario; chiusura con
 * la mascotte V3 e il logo veri dell'app.
 */
import {
  note,
  EASE,
  FACE,
  H,
  P,
  PAL,
  W,
  blink,
  box,
  breathe,
  clamp,
  constrain,
  drawLayer,
  fk,
  glow,
  grade,
  hand,
  hgrad,
  lerp,
  luca,
  makeLayer,
  mapper,
  mix,
  pulse,
  rr,
  track,
  vgrad,
} from './kit.js';
import { buildCucina, buildIngresso } from '../../test-animazione/src/sets.js';
import { exitShot } from './mattina.js';

const GREEN = '#1F6B4A';
let env;
let sets;

export function build(e) {
  env = e;
  const cucina = buildCucina();
  const warmBlur = makeLayer((ctx) => {
    ctx.drawImage(cucina.bg, -220, -220);
    ctx.fillStyle = 'rgba(255,190,120,0.12)';
    ctx.fillRect(-220, -220, W + 440, H + 440);
  }, 22);
  sets = { cucina, warmBlur, notte: buildIngresso('notte') };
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

/** Il telefono appoggiato al muro, in Modalità Cucina (schermata vera), fuori fuoco. */
function proppedPhone(ctx, x, y, h, img, blur = 3) {
  ctx.save();
  ctx.filter = `blur(${blur}px)`;
  ctx.translate(x, y);
  ctx.rotate(-0.06);
  const w = h * 0.4855;
  rr(ctx, -w / 2, -h / 2, w, h, h * 0.08);
  ctx.fillStyle = '#1D1F24';
  ctx.fill();
  const b = h * 0.022;
  ctx.save();
  rr(ctx, -w / 2 + b, -h / 2 + b, w - 2 * b, h - 2 * b, h * 0.065);
  ctx.clip();
  ctx.drawImage(img, -w / 2 + b, -h / 2 + b, w - 2 * b, h - 2 * b);
  ctx.restore();
  ctx.restore();
  glow(ctx, x, y, h * 0.8, 'rgba(255,250,235,0.6)', 0.35);
}

// ─────────────────────────────── 16 · pentola ───────────────────────────────

function pentola(R, u) {
  const { ctx } = R;
  const z = lerp(1, 1.06, u / 1.2);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(z, z);
  ctx.translate(-W / 2, -H / 2);
  ctx.drawImage(sets.warmBlur, -220, -220);
  proppedPhone(ctx, 1500, 430, 560, env.ui.cucina_ora, 2.5);
  // piano cottura
  ctx.fillStyle = '#2B2B30';
  ctx.fillRect(0, 820, W, 300);
  ctx.fillStyle = '#3A3A41';
  ctx.fillRect(0, 812, W, 16);
  // fiamma blu sotto la pentola
  for (let i = 0; i < 14; i++) {
    const x = 640 + i * 46;
    const fl = 26 + 8 * Math.sin(u * 40 + i * 1.7);
    ctx.fillStyle = 'rgba(80,140,255,0.85)';
    ctx.beginPath();
    ctx.ellipse(x, 806 - fl / 2, 9, fl / 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  glow(ctx, 960, 800, 360, 'rgba(90,150,255,0.6)', 0.5);
  // pentola d'acciaio
  ctx.fillStyle = hgrad(ctx, 560, 1360, [[0, '#8E949C'], [0.35, '#D6DADF'], [0.6, '#A7ADB5'], [1, '#6F757D']]);
  rr(ctx, 560, 420, 800, 390, 30);
  ctx.fill();
  ctx.fillStyle = '#5E636A';
  rr(ctx, 470, 470, 100, 34, 14);
  ctx.fill();
  rr(ctx, 1350, 470, 100, 34, 14);
  ctx.fill();
  // superficie dell'acqua che bolle, vista appena dall'alto
  ctx.fillStyle = '#C9D6DC';
  ctx.beginPath();
  ctx.ellipse(960, 424, 400, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9FB5BF';
  ctx.beginPath();
  ctx.ellipse(960, 430, 372, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 26; i++) {
    const ph = (u * 2.2 + i * 0.37) % 1;
    const bx = 960 + 330 * Math.sin(i * 12.9898);
    const by = 432 + 26 * Math.sin(i * 4.1);
    ctx.fillStyle = `rgba(255,255,255,${0.9 * (1 - ph)})`;
    ctx.beginPath();
    ctx.ellipse(bx, by, 8 + 16 * ph, 3 + 6 * ph, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  steam(ctx, 960, 380, 1.2, u, 5, 0.4);
  ctx.restore();
  grade(ctx, 0.22, 0.42);
}

// ─────────────────────────────── 17 · tagliere ───────────────────────────────

function broccoli(ctx, x, y, s, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = '#7DA85C';
  rr(ctx, -10 * s, 0, 20 * s, 46 * s, 8 * s);
  ctx.fill();
  const tops = [[0, -6, 22], [-18, 2, 16], [18, 2, 16], [-8, -20, 15], [10, -20, 15]];
  for (const [dx, dy, r] of tops) {
    ctx.fillStyle = '#3F7A3A';
    ctx.beginPath();
    ctx.arc(dx * s, dy * s, r * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5E9A4C';
    ctx.beginPath();
    ctx.arc(dx * s - r * 0.3 * s, dy * s - r * 0.3 * s, r * 0.55 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function tagliere(R, u) {
  const { ctx } = R;
  ctx.fillStyle = '#C9B79A';
  ctx.fillRect(0, 0, W, H);
  // tagliere di legno
  ctx.save();
  ctx.shadowColor = 'rgba(60,40,20,0.35)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 12;
  rr(ctx, 260, 140, 1400, 800, 40);
  ctx.fillStyle = '#D9A86E';
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(140,90,40,0.25)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(280, 200 + i * 85);
    ctx.bezierCurveTo(800, 180 + i * 85, 1200, 230 + i * 85, 1640, 200 + i * 85);
    ctx.stroke();
  }
  // cimette già tagliate (aumentano a ogni colpo)
  const chops = [0.05, 0.65].filter((c) => u > c).length;
  const done = 4 + chops * 3;
  for (let i = 0; i < done; i++) {
    const fresh = i >= done - 3 ? EASE.o3(clamp((u - [0.05, 0.65][Math.max(0, chops - 1)]) / 0.3)) : 1;
    const x = 1150 + (i % 4) * 110 + (1 - fresh) * -160;
    const y = 400 + Math.floor(i / 4) * 140 + 30 * Math.sin(i * 3.1);
    broccoli(ctx, x, y, 2.2, Math.sin(i * 2.3) * 0.6);
  }
  // testa di broccolo tenuta dalla mano
  broccoli(ctx, 720, 520, 6.2 - chops * 0.4, -0.2);
  hand(ctx, 520, 640, 22, 1.2, 'presa', { sleeve: true });
  // coltello: si alza e scende sui tempi
  const lift = Math.max(...[0.05, 0.65].map((c) => 1 - pulse(u, c - 0.18, c, c + 0.02, c + 0.2)));
  ctx.save();
  ctx.translate(980 + lift * 30, 520 - lift * 40);
  ctx.rotate(-0.08);
  ctx.fillStyle = 'rgba(40,30,20,0.25)';
  ctx.filter = `blur(${4 + lift * 10}px)`;
  ctx.fillRect(-30 + lift * 40, -260 + lift * 40, 120, 520);
  ctx.filter = 'none';
  ctx.fillStyle = hgrad(ctx, -40, 70, [[0, '#E6E9EC'], [1, '#AEB4BA']]);
  ctx.beginPath();
  ctx.moveTo(-40, -280);
  ctx.lineTo(60, -300);
  ctx.lineTo(70, 160);
  ctx.lineTo(-40, 160);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2B2B30';
  rr(ctx, -34, 160, 98, 260, 20);
  ctx.fill();
  ctx.restore();
  hand(ctx, 1010 + lift * 30, 820 - lift * 40, 22, -0.1, 'presa', { sleeve: true });
  grade(ctx, 0.18, 0.4);
}

// ─────────────────────────────── 18 · pasta ───────────────────────────────

function pastaShot(R, u) {
  const { ctx } = R;
  ctx.fillStyle = '#2B2B30';
  ctx.fillRect(0, 0, W, H);
  // pentola vista dall'alto
  ctx.fillStyle = hgrad(ctx, 460, 1460, [[0, '#8E949C'], [0.5, '#DADDE1'], [1, '#7A8088']]);
  ctx.beginPath();
  ctx.arc(960, 540, 500, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#AFC3CB';
  ctx.beginPath();
  ctx.arc(960, 540, 455, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 40; i++) {
    const ph = (u * 2.4 + i * 0.29) % 1;
    const a = i * 2.39;
    const r = 380 * Math.sqrt((i * 0.61803) % 1);
    ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - ph)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(960 + Math.cos(a) * r, 540 + Math.sin(a) * r, 8 + 30 * ph, 0, Math.PI * 2);
    ctx.stroke();
  }
  // pasta e cimette cadono dall'alto (si rimpiccioliscono avvicinandosi all'acqua)
  for (let i = 0; i < 46; i++) {
    const t0 = 0.08 + (i % 23) * 0.022 + (i >= 23 ? 0.18 : 0);
    const k = clamp((u - t0) / 0.32);
    if (k <= 0) continue;
    const a = i * 2.17;
    const r = 60 + 300 * ((i * 0.618) % 1);
    const x = 960 + Math.cos(a) * r;
    const y = 540 + Math.sin(a) * r;
    const sc = lerp(3.2, 1, EASE.i(k));
    if (i % 5 === 0) broccoli(ctx, x, y, 0.9 * sc, a);
    else {
      ctx.fillStyle = '#F0D9A0';
      ctx.beginPath();
      ctx.ellipse(x, y, 16 * sc, 13 * sc, a, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#D9BC7A';
      ctx.beginPath();
      ctx.ellipse(x + 2 * sc, y + 1 * sc, 8 * sc, 6 * sc, a, 0, Math.PI * 2);
      ctx.fill();
    }
    if (k > 0.95 && k < 1) {
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, 30, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  steam(ctx, 960, 700, 1.3, u, 6, 0.3);
  grade(ctx, 0.2, 0.45);
}

// ─────────────────────────────── 19 · fornello ───────────────────────────────

const FORNELLO = (() => {
  const face = track([
    [0, FACE.interesse],
    [1.2, mix(FACE.interesse, { mouth: { curve: 0.7, open: 0, w: 1, skew: 0 } }, 1)],
    [1.7, { ...FACE.interesse, browL: [1.4, 1.2], browR: [1.4, 1.2], lid: 0.05, mouth: { curve: 1, open: 0.5, w: 1.1, skew: 0 }, bags: 0.3, blush: 0.6, happyEyes: 0 }],
    [2.4, { ...FACE.interesse, browL: [1.4, 1.2], browR: [1.4, 1.2], lid: 0.05, mouth: { curve: 1, open: 0.5, w: 1.1, skew: 0 }, bags: 0.3, blush: 0.6 }],
  ]);
  return { face };
})();

function fornello(R, u) {
  const { ctx } = R;
  const set = sets.cucina;
  const shot = { x0: -120, S0: 7.6, gy: 1460, cy: H * 0.45 };
  const cam = { dx: lerp(-2, 2, u / 2.4), dy: 6, z: lerp(1.08, 1.14, EASE.io(clamp(u / 2.4))) };
  const m = mapper(shot, cam);
  R.lightDir = [-0.7, -0.7];
  R.rimColor = '#FFE0B0';
  R.rimAlpha = 0.6;
  R.rimWidth = undefined;
  drawLayer(ctx, set.bg, set.shot, { dx: cam.dx - 2, z: 1.15 }, 0.6);
  const X = -120;
  const YAW = 12;
  const base = P({ rootY: -0.5, root: [3, 0, 0], spine: [4, 0, 0], chest: [8, 0, 0], neck: [10, 0, 0], head: [16, 0, 0], armR: { flex: 50, abd: 10, elbow: 70, twist: -10 }, armL: { flex: 45, abd: 14, elbow: 60 } });
  const pose0 = breathe(base, u);
  const k = u * Math.PI * 2 * 1.1;
  const toC = (p) => {
    const c = Math.cos((YAW * Math.PI) / 180);
    const s = Math.sin((YAW * Math.PI) / 180);
    const dx = p[0] - X;
    return [dx * c - p[2] * s, p[1], dx * s + p[2] * c];
  };
  const spoon = [X - 8 + 5 * Math.cos(k), 104, 34 + 3 * Math.sin(k)];
  const handle = [X + 30, 99, 34];
  const { pose, err } = constrain(pose0, { hands: { R: { pos: toC(spoon), w: 1 }, L: { pos: toC(handle), w: 1 } } });
  note({ ikMano: Math.max(err.handL ?? 0, err.handR ?? 0) });
  const px = m.x(X - 4);
  const py = m.y(98);
  const sp = [m.x(spoon[0]), m.y(spoon[1])];
  // padella e cucchiaio entrano nell'ordine di profondità di Luca: dopo il busto, prima delle braccia
  const drawPan = () => {
    ctx.fillStyle = '#2E2E33';
    ctx.beginPath();
    ctx.ellipse(px, py, 30 * m.S, 7 * m.S, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3D3D44';
    ctx.fillRect(px + 26 * m.S, py - 2 * m.S, 28 * m.S, 4 * m.S);
    ctx.fillStyle = '#7FA65A';
    ctx.beginPath();
    ctx.ellipse(px, py - 1.2 * m.S, 26 * m.S, 5.2 * m.S, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4 + u * 1.5;
      ctx.fillStyle = i % 3 ? '#F0D9A0' : '#3F7A3A';
      ctx.beginPath();
      ctx.ellipse(px + Math.cos(a) * 18 * m.S * ((i % 5) / 5 + 0.2), py - 1.2 * m.S + Math.sin(a) * 3.5 * m.S, 2.2 * m.S, 1.4 * m.S, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#B07D4B';
    ctx.lineWidth = 2 * m.S;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sp[0], sp[1] + 3 * m.S);
    ctx.lineTo(px - 6 * m.S + 6 * Math.cos(k) * m.S, py - 1 * m.S);
    ctx.stroke();
  };
  luca(R, m, X, YAW, { ...pose, pack: false }, blink(FORNELLO.face(u), u, [0.6, 1.9]), { groundShadow: false, extras: ({ add, torsoZ }) => add(torsoZ + 6, drawPan) });
  // bancone in primo piano: copre Luca sotto la vita
  ctx.fillStyle = vgrad(ctx, m.y(96), H, [[0, '#B7AF96'], [0.05, '#8D866F'], [1, '#6E6856']]);
  ctx.fillRect(0, m.y(96), W, H);
  ctx.fillStyle = '#7A5A40';
  ctx.fillRect(0, m.y(96) - 10, W, 14);
  steam(ctx, px, py - 20, 1, u, 4, 0.35);
  // il telefono appoggiato, in Modalità Cucina (passaggio 4, schermata vera)
  proppedPhone(ctx, m.x(X + 58), m.y(112), 26 * m.S, env.ui.cucina_passo4, 0.6);
  grade(ctx, 0.24, 0.42);
}

// ─────────────────────────────── 20 · padella ───────────────────────────────

function padella(R, u) {
  const { ctx } = R;
  ctx.drawImage(sets.warmBlur, -220, -220);
  const toss = pulse(u, 0.15, 0.32, 0.36, 0.55);
  ctx.save();
  ctx.translate(900, 700);
  ctx.rotate(-0.12 * toss);
  // padella
  ctx.fillStyle = '#2B2B30';
  ctx.beginPath();
  ctx.ellipse(0, 0, 520, 120, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3B3B42';
  rr(ctx, 480, -26, 440, 52, 24);
  ctx.fill();
  ctx.fillStyle = '#7FA65A';
  ctx.beginPath();
  ctx.ellipse(0, -14, 470, 92, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // pezzi che volano in arco e ricadono
  for (let i = 0; i < 34; i++) {
    const t0 = 0.24 + (i % 7) * 0.012;
    const k = clamp((u - t0) / 0.55);
    const x0 = 900 + (((i * 97) % 700) - 350);
    let x = x0;
    let y = 690 + 40 * Math.sin(i);
    if (k > 0 && k < 1) {
      x = x0 - 180 * k;
      y = y - Math.sin(Math.PI * k) * (260 + (i % 5) * 50);
    } else if (k >= 1) x = x0 - 180;
    ctx.fillStyle = i % 4 ? '#F0D9A0' : '#3F7A3A';
    ctx.beginPath();
    ctx.ellipse(x, y, i % 4 ? 22 : 26, i % 4 ? 17 : 22, i, 0, Math.PI * 2);
    ctx.fill();
  }
  steam(ctx, 900, 560, 1.4, u, 6, 0.35);
  grade(ctx, 0.24, 0.44);
}

// ─────────────────────────────── 21 · piatto ───────────────────────────────

function piatto(R, u) {
  const { ctx } = R;
  ctx.fillStyle = hgrad(ctx, 0, W, [[0, '#9A6B4A'], [1, '#865B3E']]);
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(60,35,20,0.25)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.moveTo(0, i * 100);
    ctx.lineTo(W, i * 100 + 40);
    ctx.stroke();
  }
  const k = EASE.o3(clamp(u / 0.35));
  const cy = lerp(1500, 540, k);
  ctx.save();
  ctx.shadowColor = 'rgba(40,20,10,0.4)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 20;
  ctx.fillStyle = '#F4F1EA';
  ctx.beginPath();
  ctx.arc(960, cy, 420, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#E2DDD2';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(960, cy, 330, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 70; i++) {
    const a = i * 2.39;
    const r = 250 * Math.sqrt((i * 0.618) % 1);
    const x = 960 + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i % 4 === 0) broccoli(ctx, x, y, 1.4, a);
    else {
      ctx.fillStyle = '#E9CF8E';
      ctx.beginPath();
      ctx.ellipse(x, y, 22, 18, a, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9DBF72';
      ctx.beginPath();
      ctx.ellipse(x + 3, y + 2, 11, 8, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // filo d'olio e peperoncino
  const oil = clamp((u - 0.45) / 0.4);
  if (oil > 0) {
    ctx.strokeStyle = 'rgba(214,180,60,0.85)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (let a = 0; a < oil * Math.PI * 4; a += 0.1) {
      const r = 40 + a * 14;
      ctx.lineTo(960 + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.stroke();
  }
  ctx.fillStyle = '#C9483C';
  for (let i = 0; i < 14; i++) {
    if (u < 0.6 + i * 0.02) continue;
    ctx.fillRect(960 + 200 * Math.sin(i * 7.3), cy + 160 * Math.cos(i * 3.1), 10, 6);
  }
  // forchetta che arriva
  const f = EASE.o3(clamp((u - 0.55) / 0.35));
  ctx.save();
  ctx.translate(lerp(1900, 1480, f), cy + 20);
  ctx.rotate(1.45);
  ctx.fillStyle = '#C7CCD2';
  rr(ctx, -18, -40, 36, 420, 16);
  ctx.fill();
  for (let i = 0; i < 4; i++) ctx.fillRect(-28 + i * 17, -150, 9, 120);
  ctx.restore();
  steam(ctx, 960, cy - 120, 1.2, u, 5, 0.3);
  grade(ctx, 0.22, 0.42);
}

// ─────────────────────────────── 22 · tavola ───────────────────────────────

function tavola(R, u) {
  const { ctx } = R;
  const set = sets.cucina;
  const shot = { x0: -60, S0: 6.6, gy: 1300, cy: H * 0.45 };
  const cam = { dx: 0, z: lerp(1, 1.05, u / 2.4) };
  const m = mapper(shot, cam);
  R.lightDir = [-0.6, -0.8];
  R.rimColor = '#FFDDA8';
  R.rimAlpha = 0.6;
  R.rimWidth = undefined;
  drawLayer(ctx, set.bg, set.shot, { dx: -60, z: 1.1 }, 0.5);
  const X = -60;
  const YAW = 8;
  const base = P({ rootY: -40, root: [4, 0, 0], spine: [6, 0, 0], chest: [8, 0, 0], neck: [6, 0, 0], head: [10, 0, 0], armR: { flex: 40, abd: 10, elbow: 90, twist: -10 }, armL: { flex: 40, abd: 12, elbow: 80 } });
  const look = clamp((u - 1.35) / 0.25) * (1 - clamp((u - 2.15) / 0.2));
  const pose0 = breathe(P(base, { head: [10 + 8 * look, -18 * look, 0], neck: [6 + 4 * look, -6 * look, 0] }), u);
  const toC = (p) => {
    const c = Math.cos((YAW * Math.PI) / 180);
    const s = Math.sin((YAW * Math.PI) / 180);
    const dx = p[0] - X;
    return [dx * c - p[2] * s, p[1], dx * s + p[2] * c];
  };
  // la forchetta va dal piatto alla bocca due volte
  const f0 = fk(pose0);
  const mouth = f0('head', [0, 4.6, 16]);
  const mouthStage = [X + mouth[0], mouth[1] - 2, mouth[2] + 6];
  const plate = [X - 4, 80, 34];
  const bite = Math.max(pulse(u, 0.05, 0.4, 0.55, 0.85), pulse(u, 0.85, 1.15, 1.25, 1.5));
  const handR = plate.map((v, i) => lerp(v, i === 0 ? X - 6 : mouthStage[i], bite));
  const { pose, err } = constrain(pose0, { hands: { R: { pos: toC(handR), w: 1 }, L: { pos: toC([X + 22, 79, 30]), w: 1 } } });
  note({ ikMano: Math.max(err.handL ?? 0, err.handR ?? 0) });
  const chew = Math.max(pulse(u, 0.45, 0.5, 0.75, 0.85), pulse(u, 1.2, 1.25, 1.45, 1.55));
  const face = look > 0.5 && u > 1.8 ? { ...FACE.neutra, browL: [1.4, 1.2], browR: [1.4, 1.2], lid: 0.05, gaze: [0.6, -0.6], mouth: { curve: 1, open: 0.25, w: 1.05, skew: 0 }, blush: 0.5 } : { ...FACE.interesse, gaze: look > 0.5 ? [0.6, -0.7] : [0, -0.7], mouth: { curve: 0.5, open: 0.25 * chew, w: 0.8, skew: 0 }, bags: 0.2 };
  luca(R, m, X, YAW, { ...pose, pack: false }, blink(face, u, [1.0]), { groundShadow: false });
  // forchetta in mano
  const fh = [m.x(handR[0]), m.y(handR[1])];
  ctx.strokeStyle = '#C7CCD2';
  ctx.lineWidth = 1.1 * m.S;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fh[0], fh[1]);
  ctx.lineTo(fh[0] - 8 * m.S, fh[1] - 3 * m.S);
  ctx.stroke();
  // tavolo in primo piano con il piatto e il telefono
  ctx.fillStyle = vgrad(ctx, m.y(78), H, [[0, '#9A6B4A'], [1, '#7A5238']]);
  ctx.fillRect(0, m.y(78), W, H);
  const pp = [m.x(plate[0]), m.y(79)];
  ctx.fillStyle = '#F4F1EA';
  ctx.beginPath();
  ctx.ellipse(pp[0], pp[1] + 2 * m.S, 20 * m.S, 5 * m.S, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9DBF72';
  ctx.beginPath();
  ctx.ellipse(pp[0], pp[1] + 1 * m.S, 12 * m.S * lerp(1, 0.6, clamp(u / 2.4)), 2.6 * m.S, 0, 0, Math.PI * 2);
  ctx.fill();
  // telefono sul tavolo: si illumina con l'ora
  const tx = m.x(X + 34);
  const ty = m.y(78) + 3 * m.S;
  ctx.save();
  ctx.translate(tx, ty);
  ctx.scale(1, 0.32);
  rr(ctx, -9 * m.S, -18 * m.S, 18 * m.S, 36 * m.S, 3 * m.S);
  ctx.fillStyle = '#1D1F24';
  ctx.fill();
  const lit = clamp((u - 1.3) / 0.15);
  if (lit > 0) {
    rr(ctx, -8 * m.S, -17 * m.S, 16 * m.S, 34 * m.S, 2.5 * m.S);
    ctx.fillStyle = `rgba(52,62,110,${lit})`;
    ctx.fill();
  }
  ctx.restore();
  if (lit > 0) {
    ctx.save();
    ctx.globalAlpha = lit;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${5.5 * m.S}px Nunito, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('20:14', tx, ty + 1.8 * m.S);
    ctx.restore();
    glow(ctx, tx, ty, 30 * m.S, 'rgba(170,190,255,0.8)', 0.4 * lit);
  }
  grade(ctx, 0.24, 0.42);
}

// ─────────────────────────────── 23 · esce ───────────────────────────────

function esce(R, u) {
  exitShot(R, u, sets.notte, { X0: 120, tClose: 1.3, dur: 1.8, dx0: -10, dx1: -16, light: [0.7, -0.7], rim: '#FFD9A0', face: { ...FACE.interesse, mouth: { curve: 0.8, open: 0, w: 1, skew: 0 } } });
  grade(R.ctx, 0.26, 0.5);
}

// ─────────────────────────────── 24 · finale ───────────────────────────────

function finale(R, u, d) {
  const { ctx } = R;
  const bg = ctx.createRadialGradient(W * 0.42, H * 0.5, 80, W * 0.5, H * 0.5, W * 0.75);
  bg.addColorStop(0, '#FFF9EE');
  bg.addColorStop(1, '#F1E2C9');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  // la cucina di Luca resta appena visibile ai bordi (chiusura nella storia, non uno stacco pubblicitario)
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.drawImage(sets.warmBlur, -220, -220);
  ctx.restore();
  const frames = env.mina;
  const fi = Math.min(frames.length - 1, Math.floor(u * 30));
  const pop = EASE.back(clamp(u / 0.4));
  const mh = 560 * pop;
  const mw = (mh * 212) / 218;
  ctx.save();
  ctx.globalAlpha = clamp(u / 0.15);
  ctx.fillStyle = 'rgba(80,60,30,0.14)';
  ctx.filter = 'blur(12px)';
  ctx.beginPath();
  ctx.ellipse(560, 820, 200 * pop, 30 * pop, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (mh > 4) ctx.drawImage(frames[fi], 560 - mw / 2, 820 - mh * 0.95, mw, mh);
  // logo vero e slogan dell'app
  const l = EASE.o3(clamp((u - 0.25) / 0.45));
  const lw = 640;
  const lh = (lw * 294) / 1024;
  ctx.save();
  ctx.globalAlpha = l;
  ctx.drawImage(env.logo, 980, 330 + (1 - l) * 40, lw, lh);
  ctx.restore();
  const sl = EASE.o3(clamp((u - 0.55) / 0.45));
  ctx.save();
  ctx.globalAlpha = sl;
  ctx.fillStyle = GREEN;
  ctx.font = '800 58px Nunito, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('La tua settimana,', 992, 610 + (1 - sl) * 24);
  ctx.fillText('già in tavola.', 992, 680 + (1 - sl) * 24);
  ctx.restore();
  // dissolvenza in nero solo nell'ultimo mezzo secondo
  const out = clamp((u - (d - 0.45)) / 0.45);
  if (out > 0) {
    ctx.fillStyle = `rgba(0,0,0,${out})`;
    ctx.fillRect(0, 0, W, H);
  }
}

export const SHOTS = { pentola, tagliere, pasta: pastaShot, fornello, padella, piatto, tavola, esce, finale };
