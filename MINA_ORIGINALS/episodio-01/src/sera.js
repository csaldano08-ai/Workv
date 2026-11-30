/**
 * Atto 2 e 4–5: la giornata (compressione del tempo), il ritorno in strada, la ricerca sul telefono, il primo piano,
 * la notifica vera di Mina e la ricetta pianificata nell'app.
 */
import {
  feetDbg,
  note,
  EASE,
  FACE,
  H,
  P,
  PAL,
  W,
  baseMap,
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
  makeWalk,
  mapper,
  mix,
  phone,
  pulse,
  ramp,
  rr,
  smooth,
  statusBar,
  toStage,
  vgrad,
  wrap,
} from './kit.js';
import { S3 } from '../../test-animazione/src/film.js';
import { SOFA, buildSoggiorno, drawSofa, frame } from '../../test-animazione/src/sets.js';

let env;
let sets;

// Testo vero della notifica (calcolato con le stringhe e la scelta delle varianti dell'app, pasto m_2026-12-01_cena)
export const NOTIFICA = {
  app: 'Mina',
  title: 'È quasi ora di preparare la cena',
  body: 'È quasi ora di cucinare: oggi ti aspetta pasta e broccoli. Preparazione 20 minuti, per 1 persona. Tocca per vedere la ricetta.',
};

export function build(e) {
  env = e;
  const sogg = buildSoggiorno();
  // sfondo del primo piano sul telefono: il soggiorno, scuro e molto sfocato
  const blurBg = makeLayer((ctx) => {
    ctx.drawImage(sogg.bg, -220, -220);
    ctx.fillStyle = 'rgba(30,26,40,0.42)';
    ctx.fillRect(-220, -220, W + 440, H + 440);
  }, 26);
  sets = { sogg, blurBg };
}

// ─────────────────────────────── 07 · giornata ───────────────────────────────

const SKY = [
  [0, ['#9CC4E8', '#DDEBF5']],
  [0.35, ['#73A9E0', '#CFE6F7']],
  [0.7, ['#E3A06E', '#F5D7A6']],
  [1, ['#4E5590', '#E4876A']],
];
const lerpHex = (a, b, k) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const c = [16, 8, 0].map((s) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, k)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};
const skyAt = (k) => {
  let i = 0;
  while (i + 1 < SKY.length && SKY[i + 1][0] < k) i++;
  const [k0, c0] = SKY[i];
  const [k1, c1] = SKY[Math.min(i + 1, SKY.length - 1)];
  const f = k1 > k0 ? clamp((k - k0) / (k1 - k0)) : 0;
  return [lerpHex(c0[0], c1[0], f), lerpHex(c0[1], c1[1], f)];
};

const AGENDA = [
  ['9:00', 'Lezione'],
  ['14:00', 'Laboratorio'],
  ['17:30', 'Biblioteca'],
  ['20:30', 'Gruppo di studio'],
];

function giornata(R, u) {
  const { ctx } = R;
  const k = clamp(u / 2.4);
  const shot = { x0: 30, S0: 5.4, gy: 1000, cy: H * 0.5 };
  const cam = { dx: lerp(-4, 4, EASE.io(k)), z: 1.04 };
  const m = mapper(shot, cam);
  const [s0, s1] = skyAt(k);
  const warm = clamp((k - 0.45) * 2);
  // parete, finestrone con il cielo che cambia, sole che attraversa
  ctx.fillStyle = lerpHex('#E2DDD2', '#D9BFA6', warm);
  ctx.fillRect(0, 0, W, H);
  const wx0 = m.x(-120);
  const wx1 = m.x(170);
  const wy0 = m.y(250);
  const wy1 = m.y(95);
  ctx.save();
  rr(ctx, wx0, wy0, wx1 - wx0, wy1 - wy0, 10);
  ctx.clip();
  ctx.fillStyle = vgrad(ctx, wy0, wy1, [[0, s0], [1, s1]]);
  ctx.fillRect(wx0, wy0, wx1 - wx0, wy1 - wy0);
  const sunX = lerp(wx0 - 60, wx1 + 40, k);
  const sunY = wy1 - Math.sin(k * Math.PI) * (wy1 - wy0) * 0.85 + 40;
  glow(ctx, sunX, sunY, 260, lerpHex('#FFF6D8', '#FFB070', warm), 0.95);
  ctx.fillStyle = lerpHex('#FFF4D0', '#FFB27A', warm);
  ctx.beginPath();
  ctx.arc(sunX, sunY, 38, 0, Math.PI * 2);
  ctx.fill();
  // nuvole veloci (tempo compresso)
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 5; i++) {
    const cx = wx0 + (((i * 380 + u * 900) % 1700) - 200);
    const cy = wy0 + 70 + i * 55;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 120, 26, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 70, cy - 14, 70, 24, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // edifici dell'università dietro
  ctx.fillStyle = lerpHex('#B9C3CF', '#7C6E86', warm);
  for (let i = 0; i < 6; i++) ctx.fillRect(wx0 + i * 300 + 20, wy1 - 120 - (i % 3) * 50, 220, 200);
  ctx.restore();
  // telaio
  ctx.strokeStyle = '#F2EEE6';
  ctx.lineWidth = 16;
  rr(ctx, wx0, wy0, wx1 - wx0, wy1 - wy0, 10);
  ctx.stroke();
  for (const f of [1 / 3, 2 / 3]) {
    ctx.beginPath();
    ctx.moveTo(lerp(wx0, wx1, f), wy0);
    ctx.lineTo(lerp(wx0, wx1, f), wy1);
    ctx.stroke();
  }
  // macchia di luce che scorre sulla parete e sul tavolo
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = `rgba(255,${Math.round(lerp(240, 180, warm))},${Math.round(lerp(200, 120, warm))},0.32)`;
  const lx = lerp(W + 200, -300, k);
  ctx.beginPath();
  ctx.moveTo(lx, m.y(95));
  ctx.lineTo(lx + 500, m.y(95));
  ctx.lineTo(lx + 300, H);
  ctx.lineTo(lx - 260, H);
  ctx.closePath();
  ctx.filter = 'blur(20px)';
  ctx.fill();
  ctx.restore();
  // orologio a muro: le lancette corrono dalle 9 alle 19
  const ox = m.x(215);
  const oy = m.y(205);
  ctx.fillStyle = '#F7F3EA';
  ctx.beginPath();
  ctx.arc(ox, oy, 70, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3B3E47';
  ctx.lineWidth = 7;
  ctx.stroke();
  const hours = lerp(9, 19, k);
  for (const [len, ang, wdt] of [[34, (hours / 12) * Math.PI * 2, 8], [52, hours * Math.PI * 2, 5]]) {
    ctx.lineWidth = wdt;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + Math.sin(ang) * len, oy - Math.cos(ang) * len);
    ctx.stroke();
  }
  // pavimento
  ctx.fillStyle = lerpHex('#B89A7A', '#9A7A62', warm);
  ctx.fillRect(0, m.y(0), W, H - m.y(0));
  // tavolo e sedia
  box(ctx, m, 18, 0, 6, 72, 2, '#6E5240');
  box(ctx, m, 118, 0, 6, 72, 2, '#6E5240');
  box(ctx, m, -46, 0, 5, 44, 2, '#5B4636');
  box(ctx, m, -12, 0, 5, 44, 2, '#5B4636');
  box(ctx, m, -50, 42, 44, 6, 2, '#7A5A44');
  box(ctx, m, -54, 42, 6, 50, 2, '#7A5A44');
  // Luca seduto che scrive
  const YAW = 72;
  const X = -28;
  const base = P({ rootY: -36, rootZ: -2, root: [8, 0, 0], spine: [10, 0, 0], chest: [13, 0, 0], neck: [8, 0, 0], head: [16, 0, 0], armL: { flex: 52, abd: 10, elbow: 70 }, armR: { flex: 58, abd: 8, elbow: 72, twist: -8 }, legL: { flex: 90, knee: 90 }, legR: { flex: 90, knee: 90 } });
  const pose0 = breathe(base, u);
  const write = [Math.sin(u * 22) * 1.6, 0, Math.cos(u * 11) * 2.4];
  const target = (p) => toCharLocal([p[0], p[1], p[2]], X, YAW);
  const { pose, err } = constrain(pose0, {
    feet: { L: { ankle: target([X + 44, 8, 9]), pitch: 0 }, R: { ankle: target([X + 40, 8, -9]), pitch: 0 } },
    hands: { R: { pos: target([X + 45 + write[0], 77, -6 + write[2]]), w: 1, local: [0, -4.6, 1.5] }, L: { pos: target([X + 39, 76, 12]), w: 1 } },
  });
  note({ ikFoot: Math.max(err.footL ?? 0, err.footR ?? 0), ikMano: Math.max(err.handL ?? 0, err.handR ?? 0), ...feetDbg(pose, X, YAW) });
  R.lightDir = [-0.8, -0.6];
  R.rimColor = lerpHex('#FFF4DA', '#FFB27A', warm);
  R.rimAlpha = 0.6;
  R.rimWidth = undefined;
  const face = blink({ ...FACE.cerca, lid: 0.3, gaze: [0, -0.8], mouth: { curve: 0, open: 0, w: 0.7, skew: 0 } }, u, [0.9, 2.0]);
  // piano del tavolo, quaderno e libri: sotto le mani
  box(ctx, m, 10, 72, 120, 5, 1.5, '#8A6A50');
  box(ctx, m, 38, 77, 30, 1.6, 0.5, '#F4EFE4');
  box(ctx, m, 86, 77, 26, 8, 1, '#5B6E9C');
  box(ctx, m, 88, 85, 22, 6, 1, '#C9785A');
  luca(R, m, X, YAW, { ...pose, pack: false }, face, { groundShadow: true });
  // agenda: le voci appaiono sui tempi
  ctx.save();
  AGENDA.forEach(([ora, cosa], i) => {
    const a = EASE.back(clamp((u - i * 0.6) / 0.28));
    if (a <= 0) return;
    const last = i === AGENDA.length - 1;
    const x = 96;
    const y = 96 + i * 108;
    ctx.globalAlpha = clamp(a);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(0.8 + 0.2 * a, 0.8 + 0.2 * a);
    rr(ctx, 0, 0, last ? 520 : 430, 84, 42);
    ctx.fillStyle = last ? '#F2A33A' : 'rgba(255,255,255,0.9)';
    ctx.shadowColor = 'rgba(40,30,20,0.25)';
    ctx.shadowBlur = 18;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = last ? '#FFFFFF' : '#2E3A59';
    ctx.font = '800 38px Nunito, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(ora, 32, 44);
    ctx.font = '700 34px Nunito, sans-serif';
    ctx.fillText(cosa, last ? 168 : 152, 44);
    ctx.restore();
  });
  ctx.restore();
  grade(ctx, lerp(0.08, 0.26, warm), 0.36);
}

function toCharLocal(Pst, originX, yaw) {
  const c = Math.cos((yaw * Math.PI) / 180);
  const s = Math.sin((yaw * Math.PI) / 180);
  const dx = Pst[0] - originX;
  return [dx * c - Pst[2] * s, Pst[1], dx * s + Pst[2] * c];
}

// ─────────────────────────────── 08 · strada ───────────────────────────────

const STRADA = { walk: makeWalk({ V: 125, tStop: 9, dStop: 125 * 9, t0: -0.3 }), YAW: 80 };
const rand = (i) => {
  const x = Math.sin(i * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

function strada(R, u) {
  const { ctx } = R;
  const { walk, YAW } = STRADA;
  const w = walk.state(u);
  const X = -60 + Math.sin((YAW * Math.PI) / 180) * w.d;
  const shot = { x0: 0, S0: 4.2, gy: 900, cy: H * 0.5 };
  const camX = X + 40;
  const cam = { dx: camX, z: 1 };
  const m = mapper(shot, cam);
  // cielo al tramonto
  ctx.fillStyle = vgrad(ctx, 0, 700, [[0, '#3F4777'], [0.6, '#C77B78'], [1, '#F2B07E']]);
  ctx.fillRect(0, 0, W, H);
  // skyline lontano (parallasse 0,25)
  const far = (Xs) => W / 2 + (Xs - camX * 0.25) * shot.S0 * 0.6;
  ctx.fillStyle = '#4A4466';
  for (let i = -10; i < 40; i++) {
    const x = far(i * 70);
    if (x < -300 || x > W + 300) continue;
    const h = 120 + rand(i) * 220;
    ctx.fillRect(x, 640 - h, 70 * shot.S0 * 0.6 - 6, h + 100);
  }
  // palazzi vicini (parallasse 0,6) con le finestre che si accendono
  const mid = (Xs) => W / 2 + (Xs - camX * 0.6) * shot.S0 * 0.8;
  for (let i = -8; i < 30; i++) {
    const x = mid(i * 120);
    const bw = 120 * shot.S0 * 0.8 - 14;
    if (x < -bw || x > W) continue;
    const h = 380 + rand(i + 50) * 200;
    ctx.fillStyle = ['#7A5C6A', '#6B5872', '#835F5E'][((i % 3) + 3) % 3];
    ctx.fillRect(x, 760 - h, bw, h + 40);
    for (let r = 0; r < 6; r++)
      for (let c = 0; c < 4; c++) {
        const on = rand(i * 31 + r * 7 + c) < 0.2 + u * 0.22;
        ctx.fillStyle = on ? '#FFD58A' : 'rgba(40,30,50,0.45)';
        ctx.fillRect(x + 26 + c * (bw - 52) / 3.4, 760 - h + 40 + r * 60, 34, 40);
      }
  }
  // marciapiede e strada
  ctx.fillStyle = '#8F8590';
  ctx.fillRect(0, m.y(0), W, 40);
  ctx.fillStyle = '#5C5664';
  ctx.fillRect(0, m.y(0) + 40, W, H);
  ctx.fillStyle = '#A79BA4';
  ctx.fillRect(0, m.y(0) - 6, W, 8);
  // lampioni che si accendono uno dopo l'altro (sui tempi)
  for (let i = -3; i < 12; i++) {
    const Xl = i * 160 + 40;
    const x = m.x(Xl);
    if (x < -200 || x > W + 200) continue;
    const on = clamp((u - 0.15 - i * 0.6) / 0.12);
    ctx.fillStyle = '#3A3644';
    ctx.fillRect(x - 5, m.y(330), 10, 330 * m.S);
    ctx.fillRect(x - 5, m.y(330), 60, 10);
    ctx.fillStyle = on > 0.5 ? '#FFE3A6' : '#6D6878';
    rr(ctx, x + 36, m.y(330) + 6, 40, 22, 8);
    ctx.fill();
    if (on > 0) {
      glow(ctx, x + 56, m.y(320), 260, 'rgba(255,210,140,0.85)', on);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.25 * on;
      ctx.fillStyle = '#FFD28C';
      ctx.beginPath();
      ctx.moveTo(x + 40, m.y(318));
      ctx.lineTo(x + 72, m.y(318));
      ctx.lineTo(x + 180, m.y(0));
      ctx.lineTo(x - 68, m.y(0));
      ctx.closePath();
      ctx.filter = 'blur(10px)';
      ctx.fill();
      ctx.restore();
    }
  }
  R.lightDir = [0.7, -0.7];
  R.rimColor = '#FFC48E';
  R.rimAlpha = 0.65;
  R.rimWidth = undefined;
  const { pose, err } = constrain(breathe(walk.body(u, { chest: [6, 0, 0], head: [4, 0, 0] }), u), { feet: w.feet });
  note({ ikFoot: Math.max(err.footL ?? 0, err.footR ?? 0), ...feetDbg(pose, X, YAW, w), visibile: true });
  luca(R, m, X, YAW, pose, blink(mix(FACE.stanca, FACE.neutra, 0.4), u, [1.1]));
  // primo piano: un albero sfocato che passa
  ctx.save();
  ctx.filter = 'blur(14px)';
  const fx = W / 2 + (300 - camX * 1.5) * shot.S0;
  ctx.fillStyle = '#2E2A36';
  ctx.fillRect(fx, 0, 70, H);
  ctx.fillStyle = 'rgba(50,60,50,0.9)';
  ctx.beginPath();
  ctx.ellipse(fx + 30, 120, 260, 200, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  grade(ctx, 0.28, 0.45);
}

// ─────────────────────────────── telefono in mano ───────────────────────────────

const RESULTS = [
  { t: 'Pasta veloce in 15 minuti: 7 idee', m: '★ 4,6 · 15 min', c: ['#E7B35A', '#C9483C'], video: false },
  { t: 'Cosa cucinare stasera? 10 ricette facili', m: '12:47', c: ['#7FA36B', '#E2B45C'], video: true },
  { t: 'Risotto cremoso senza fatica', m: '★ 4,4 · 35 min', c: ['#EFE2C2', '#B88A4A'], video: false },
  { t: 'Bowl proteica per chi studia', m: '★ 4,2 · 20 min', c: ['#8FBF8A', '#E07A5F'], video: false },
  { t: 'Cena economica: 5 piatti sotto 3 €', m: '9:12', c: ['#D98C5F', '#6E9A62'], video: true },
  { t: 'Uova in 5 modi diversi', m: '★ 4,5 · 10 min', c: ['#F2D06B', '#FFFFFF'], video: false },
  { t: 'Curry di ceci in padella', m: '★ 4,3 · 30 min', c: ['#E3A040', '#7FA36B'], video: false },
  { t: 'La pasta perfetta (spiegata bene)', m: '18:05', c: ['#C9785A', '#F3EBDD'], video: true },
  { t: 'Zuppa di verdure per tutta la settimana', m: '★ 4,1 · 50 min', c: ['#9BC07A', '#D9763E'], video: false },
  { t: 'Panino gourmet in 8 minuti', m: '★ 4,0 · 8 min', c: ['#D9A65A', '#8A5A3C'], video: false },
];

function foodThumb(ctx, x, y, w, h, c) {
  ctx.fillStyle = c[0];
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h / 2 + 4, w * 0.34, h * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c[1];
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(x + w / 2 + Math.cos(i * 1.3) * w * 0.14, y + h / 2 + Math.sin(i * 1.7) * h * 0.1, w * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Pagina di ricerca generica (non è un servizio reale): campo di ricerca, filtri, risultati infiniti. */
function searchScreen(scroll, time) {
  return (ctx, x, y, w, h) => {
    const u = w / 390;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x, y, w, h);
    ctx.save();
    ctx.translate(0, -scroll * u);
    const top = y + 120 * u;
    for (let i = 0; i < 40; i++) {
      const r = RESULTS[i % RESULTS.length];
      const cy = top + i * 132 * u;
      if (cy - scroll * u > y + h + 20 || cy + 130 * u - scroll * u < y) continue;
      foodThumb(ctx, x + 18 * u, cy, 120 * u, 108 * u, r.c);
      if (r.video) {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.arc(x + 78 * u, cy + 54 * u, 20 * u, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF';
        ctx.beginPath();
        ctx.moveTo(x + 72 * u, cy + 43 * u);
        ctx.lineTo(x + 88 * u, cy + 54 * u);
        ctx.lineTo(x + 72 * u, cy + 65 * u);
        ctx.fill();
      }
      ctx.fillStyle = '#1F2430';
      ctx.font = `700 ${17 * u}px Nunito, sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      wrap(ctx, r.t, x + 152 * u, cy + 26 * u, 220 * u, 22 * u, 2);
      ctx.fillStyle = '#7A808C';
      ctx.font = `600 ${14 * u}px Nunito, sans-serif`;
      ctx.fillText(r.m, x + 152 * u, cy + 88 * u);
      ctx.fillStyle = '#EEF0F3';
      ctx.fillRect(x + 18 * u, cy + 120 * u, w - 36 * u, 1.5 * u);
    }
    ctx.restore();
    // testata fissa con la ricerca
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x, y, w, 112 * u);
    statusBar(ctx, x, y, w, h, time, true);
    rr(ctx, x + 16 * u, y + 52 * u, w - 32 * u, 44 * u, 22 * u);
    ctx.fillStyle = '#F1F2F5';
    ctx.fill();
    ctx.fillStyle = '#5E6470';
    ctx.font = `600 ${16 * u}px Nunito, sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.fillText('cosa cucino stasera', x + 50 * u, y + 75 * u);
    ctx.strokeStyle = '#5E6470';
    ctx.lineWidth = 2.4 * u;
    ctx.beginPath();
    ctx.arc(x + 34 * u, y + 73 * u, 7 * u, 0, Math.PI * 2);
    ctx.moveTo(x + 39 * u, y + 78 * u);
    ctx.lineTo(x + 44 * u, y + 83 * u);
    ctx.stroke();
    ctx.fillStyle = '#E6E8EC';
    ctx.fillRect(x, y + 111 * u, w, 1.5 * u);
  };
}

/** Banner della notifica (stile di sistema), con l'icona vera dell'app e il testo vero. */
function banner(ctx, x, y, w, u, k) {
  const h = 118 * u;
  ctx.save();
  ctx.globalAlpha = clamp(k * 1.4);
  ctx.shadowColor = 'rgba(0,0,0,0.25)';
  ctx.shadowBlur = 24 * u;
  ctx.shadowOffsetY = 6 * u;
  rr(ctx, x, y, w, h, 24 * u);
  ctx.fillStyle = 'rgba(246,246,248,0.97)';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.save();
  rr(ctx, x + 14 * u, y + 16 * u, 40 * u, 40 * u, 10 * u);
  ctx.clip();
  ctx.drawImage(env.ui['app-icon'], x + 14 * u, y + 16 * u, 40 * u, 40 * u);
  ctx.restore();
  ctx.fillStyle = '#6B6F78';
  ctx.font = `700 ${13 * u}px Nunito, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(NOTIFICA.app.toUpperCase(), x + 66 * u, y + 30 * u);
  ctx.textAlign = 'right';
  ctx.fillText('ora', x + w - 16 * u, y + 30 * u);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#16181D';
  ctx.font = `800 ${15.5 * u}px Nunito, sans-serif`;
  ctx.fillText(NOTIFICA.title, x + 66 * u, y + 52 * u);
  ctx.font = `600 ${14.5 * u}px Nunito, sans-serif`;
  ctx.fillStyle = '#2A2D35';
  wrap(ctx, NOTIFICA.body, x + 66 * u, y + 74 * u, w - 82 * u, 19 * u, 2);
  ctx.restore();
  return h;
}

/** Inquadratura del telefono in mano: sfondo sfocato, mano sinistra che lo tiene, pollice destro. */
function phoneShot(R, u, screen, thumb, opts = {}) {
  const { ctx } = R;
  const zc = opts.camZ ?? 1;
  ctx.save();
  if (zc !== 1) {
    ctx.translate(opts.camAt[0], opts.camAt[1]);
    ctx.scale(zc, zc);
    ctx.translate(-opts.camAt[0] + (opts.camShift?.[0] ?? 0), -opts.camAt[1] + (opts.camShift?.[1] ?? 0));
  }
  ctx.drawImage(sets.blurBg, -220, -220);
  // luce fredda dello schermo nella stanza
  glow(ctx, 960, 560, 900, 'rgba(160,190,255,0.5)', 0.55);
  const ph = 1020 * (opts.z ?? 1);
  const cx = 960 + (opts.dx ?? 0);
  const cy = 548 + (opts.dy ?? 0);
  const rot = opts.rot ?? -0.035;
  // mano sinistra dietro (dita sul bordo sinistro)
  hand(ctx, cx - 250, cy + 300, 21, 0.35, 'presa', { sleeve: true });
  phone(ctx, cx, cy, ph, rot, screen);
  // pollice destro che scorre, oppure l'indice che tocca
  if (thumb && thumb.tap) {
    // l'indice punta in alto a sinistra: il braccio resta in basso a destra, fuori dallo schermo
    hand(ctx, thumb.x + 97, thumb.y + 232, 22, -0.6, 'indice', { sleeve: true });
  } else if (thumb) hand(ctx, thumb.x, thumb.y, 22, thumb.rot ?? -0.4, 'pollice', { thumb: thumb.th ?? 0, sleeve: true, mirror: true });
  ctx.restore();
  grade(ctx, 0.14, 0.5);
  return { cx, cy, ph, rot };
}

/** Coordinate dello schermo (in unità 390×844) → pixel, tenendo conto della rotazione del telefono. */
function screenPt(L, sx, sy) {
  const w = L.ph * 0.4855;
  const b = L.ph * 0.022;
  const scw = w - 2 * b;
  const u = scw / 390;
  const lx = -w / 2 + b + sx * u;
  const ly = -L.ph / 2 + b + sy * u;
  return [L.cx + lx * Math.cos(L.rot) - ly * Math.sin(L.rot), L.cy + lx * Math.sin(L.rot) + ly * Math.cos(L.rot)];
}

/** Scorrimento a colpi di pollice, un colpo per tempo (0,6 s). */
function flickScroll(u, start = 0, n = 6, each = 520) {
  let s = 0;
  for (let i = 0; i < n; i++) s += each * EASE.o3(clamp((u - start - i * 0.6 - 0.05) / 0.5));
  return s;
}

function thumbAt(u, start, n) {
  // il pollice sale sullo schermo a ogni colpo e torna giù
  let th = 0;
  let lift = 0;
  for (let i = 0; i < n; i++) {
    const t0 = start + i * 0.6;
    th = Math.max(th, pulse(u, t0, t0 + 0.12, t0 + 0.2, t0 + 0.42));
    lift = Math.max(lift, pulse(u, t0 - 0.06, t0 + 0.02, t0 + 0.16, t0 + 0.32));
  }
  return { x: 1180, y: 920 - th * 120 + lift * 12, rot: -0.35, th: -th * 0.5 };
}

const TIMES = (u) => (u < 1.2 ? '19:12' : u < 2.4 ? '19:21' : '19:33');

function ricerca(R, u) {
  const scroll = flickScroll(u, 0, 6);
  phoneShot(R, u, searchScreen(scroll, TIMES(u)), thumbAt(u, 0, 6), { z: lerp(1, 1.04, u / 3.6) });
  // ritmo del tempo che passa: l'ora in alto lampeggia quando cambia
  const flash = pulse(u, 1.2, 1.25, 1.35, 1.6) + pulse(u, 2.4, 2.45, 2.55, 2.8);
  if (flash > 0) glow(R.ctx, 700, 150, 120, 'rgba(255,220,150,0.9)', flash * 0.6);
}

// ─────────────────────────────── 13 · volto ───────────────────────────────

function volto(R, u) {
  const { ctx } = R;
  const s = S3.state(10 + 4.45);
  const set = sets.sogg;
  const shot = set.shot;
  const cam = { dx: 1.5, dy: 25, z: lerp(2.35, 2.5, u / 1.8) };
  const m = mapper(shot, cam);
  R.lightDir = [0.72, -0.7];
  R.rimColor = '#BFD6FF';
  R.rimAlpha = 0.7;
  R.rimWidth = undefined;
  drawLayer(ctx, set.bg, shot, cam);
  // orologio a muro dietro Luca: 19:38
  const ox = m.x(48);
  const oy = m.y(150);
  const rad = 9 * m.S;
  ctx.fillStyle = '#F7F3EA';
  ctx.beginPath();
  ctx.arc(ox, oy, rad, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4A3B33';
  ctx.lineWidth = 0.9 * m.S;
  ctx.stroke();
  const hh = 7 + 38 / 60;
  for (const [len, ang, wd] of [[0.5, (hh / 12) * Math.PI * 2, 0.9], [0.78, (38 / 60) * Math.PI * 2, 0.6], [0.85, ((20 + u) / 60) * Math.PI * 2, 0.25]]) {
    ctx.lineWidth = wd * m.S;
    ctx.strokeStyle = wd < 0.3 ? '#C9483C' : '#2E2A28';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + Math.sin(ang) * rad * len, oy - Math.cos(ang) * rad * len);
    ctx.stroke();
  }
  drawSofa(ctx, m, s.dip, s.dipX);
  // lo sguardo scorre come chi legge e scorre, sempre più stanco
  const read = Math.sin(u * 9) > 0 ? 0.55 : -0.45;
  const face = blink({ ...FACE.stanca, lid: lerp(0.46, 0.6, u / 1.8), gaze: [read, -0.85], mouth: { curve: -0.3, open: 0, w: 0.75, skew: 0.1 } }, u, [0.95]);
  luca(R, m, s.X, s.yaw, s.pose, face, { groundShadow: false });
  // luce dello schermo dal basso sul viso
  glow(ctx, W * 0.5, H * 0.95, 700, 'rgba(170,205,255,0.9)', 0.5);
  grade(ctx, 0.12, 0.55);
}

// ─────────────────────────────── 14 · notifica ───────────────────────────────

const T_BANNER = 0.6;
const T_TAP = 3.3;

function notifica(R, u, d) {
  const before = flickScroll(3.6, 0, 6);
  const scroll = before + flickScroll(u, 0, 2, 380);
  const reach = EASE.io(clamp((u - 2.3) / 0.8));
  const tap = pulse(u, T_TAP - 0.08, T_TAP, T_TAP + 0.06, T_TAP + 0.16);
  const open = EASE.io(clamp((u - T_TAP) / 0.3));
  const scr = searchScreen(scroll, '19:40');
  let L;
  const draw = (ctx, x, y, w, h) => {
    scr(ctx, x, y, w, h);
    const uu = w / 390;
    const k = EASE.back(clamp((u - T_BANNER) / 0.35));
    if (k > 0) {
      const by = y + lerp(-140, 52, k) * uu;
      const bx = x + 10 * uu;
      const bw = w - 20 * uu;
      if (open > 0) {
        // la notifica si allarga nella ricetta
        ctx.save();
        const ex = lerp(bx, x, open);
        const ey = lerp(by, y, open);
        const ew = lerp(bw, w, open);
        const eh = lerp(118 * uu, h, open);
        rr(ctx, ex, ey, ew, eh, lerp(24, 0, open) * uu);
        ctx.clip();
        ctx.globalAlpha = open;
        ctx.drawImage(env.ui.ricetta, x, y, w, h);
        ctx.restore();
        if (open < 1) banner(ctx, bx, by, bw, uu, 1 - open);
      } else {
        banner(ctx, bx, by, bw, uu, k);
        if (tap > 0) {
          ctx.fillStyle = `rgba(0,0,0,${0.08 * tap})`;
          rr(ctx, bx, by, bw, 118 * uu, 24 * uu);
          ctx.fill();
        }
      }
    }
  };
  L = { cx: 960, cy: 548, ph: 1020 * 1.04, rot: -0.035 };
  const target = screenPt(L, 230, 112);
  const scrolling = thumbAt(u, 0, 2);
  const away = EASE.io(clamp((u - 1.0) / 0.4));
  const thumb =
    u < 2.2
      ? { ...scrolling, x: scrolling.x + away * 400, y: scrolling.y + away * 300 }
      : { tap: true, x: lerp(target[0] + 420, target[0], reach), y: lerp(target[1] + 500, target[1], reach) + tap * 6 };
  // la camera si avvicina al banner per farlo leggere, poi torna indietro mentre si apre
  const push = EASE.io(clamp((u - 0.95) / 0.6)) * (1 - EASE.io(clamp((u - T_TAP) / 0.3)));
  const bannerAt = screenPt(L, 195, 110);
  phoneShot(R, u, draw, open < 0.6 ? thumb : null, { z: 1.04, camZ: 1 + 1.05 * push, camAt: [960, 540], camShift: [(960 - bannerAt[0]) * push, (430 - bannerAt[1]) * push] });
  // un piccolo bagliore verde quando arriva: l'unica luce di Mina nella stanza
  const pop = pulse(u, T_BANNER, T_BANNER + 0.1, T_BANNER + 0.3, T_BANNER + 0.9);
  if (pop > 0) glow(R.ctx, 960, 200, 420, 'rgba(120,200,130,0.7)', pop * 0.45);
}

// ─────────────────────────────── 15 · app ───────────────────────────────

function app(R, u) {
  const T_START = 2.55;
  const tap = pulse(u, T_START - 0.08, T_START, T_START + 0.06, T_START + 0.18);
  const slide = EASE.io(clamp((u - T_START - 0.08) / 0.3));
  const draw = (ctx, x, y, w, h) => {
    ctx.drawImage(env.ui.ricetta, x - slide * w, y, w, h);
    if (slide > 0) ctx.drawImage(env.ui.cucina_ora, x + w - slide * w, y, w, h);
    if (tap > 0) {
      ctx.fillStyle = `rgba(255,255,255,${0.25 * tap})`;
      rr(ctx, x + 16 * (w / 390), y + 774 * (w / 390), w - 32 * (w / 390), 56 * (w / 390), 28 * (w / 390));
      ctx.fill();
    }
  };
  const z = lerp(1.06, 1.1, EASE.io(clamp(u / 3)));
  const L = { cx: 960, cy: 548, ph: 1020 * z, rot: -0.035 };
  const btn = screenPt(L, 195, 800);
  const reach = EASE.io(clamp((u - 1.6) / 0.8));
  const thumb = { tap: true, x: lerp(btn[0] + 420, btn[0], reach), y: lerp(btn[1] + 400, btn[1], reach) + tap * 6 };
  phoneShot(R, u, draw, u < 3 ? thumb : null, { z });
}

export const SHOTS = { giornata, strada, ricerca, volto, notifica, app };
