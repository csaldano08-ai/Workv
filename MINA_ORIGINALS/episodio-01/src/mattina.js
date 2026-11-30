/**
 * Atto 1 · Mattina: sveglia, letto, denti, acqua, zaino, uscita. Montaggio veloce sui tempi della musica.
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
  poly,
  pulse,
  ramp,
  rr,
  smooth,
  statusBar,
  track,
  vgrad,
} from './kit.js';
import { DOOR, buildIngresso, drawDoor, full } from '../../test-animazione/src/sets.js';

const YAWN = { browL: [1.8, 0.6], browR: [1.8, 0.6], lid: 1.12, gaze: [0, 0], mouth: { curve: -0.1, open: 1, w: 0.72, skew: 0 }, bags: 1, blush: 0, head: [0, 0, 0] };
const BRUSH = { ...FACE.stanca, lid: 0.42, mouth: { curve: 0, open: 0.3, w: 0.62, skew: 0.2 } };

let sets;
export function build() {
  // camera da letto all'alba
  const letto = { x0: 0, S0: 4.6, gy: 1010, cy: H * 0.5 };
  const lm = baseMap(letto);
  const bedroom = makeLayer((ctx) => {
    full(ctx, '#4E5878');
    ctx.fillStyle = vgrad(ctx, lm.y(260), lm.y(0), [[0, '#59648A'], [1, '#6E6E8A']]);
    ctx.fillRect(-300, -300, W + 600, lm.y(0) + 300);
    ctx.fillStyle = vgrad(ctx, lm.y(0), H + 200, [[0, '#6B5A55'], [1, '#4F423F']]);
    ctx.fillRect(-300, lm.y(0), W + 600, H);
    // finestra con l'alba
    const wx = -205;
    box(ctx, lm, wx - 5, 82, 110, 132, 2, '#9EA6BF');
    ctx.fillStyle = vgrad(ctx, lm.y(209), lm.y(87), [[0, '#5D6C9E'], [0.55, '#C9A7B8'], [1, '#F6C9A0']]);
    ctx.fillRect(lm.x(wx), lm.y(209), 100 * lm.S, 122 * lm.S);
    box(ctx, lm, wx + 47, 87, 5, 122, 0, '#9EA6BF');
    glow(ctx, lm.x(wx + 50), lm.y(120), 260 * lm.S, 'rgba(255,200,160,0.55)', 0.8);
    // poster e mensola
    box(ctx, lm, 92, 120, 46, 62, 1.5, '#D9B28A');
    box(ctx, lm, 96, 124, 38, 54, 1, '#C26E55');
    ctx.fillStyle = 'rgba(255,236,200,0.85)';
    ctx.beginPath();
    ctx.arc(lm.x(115), lm.y(158), 9 * lm.S, 0, Math.PI * 2);
    ctx.fill();
  }, 3);
  // bagno (dietro lo specchio)
  const bagno = makeLayer((ctx) => {
    full(ctx, '#BFD3CF');
    for (let y = -200; y < H + 200; y += 64)
      for (let x = -200; x < W + 200; x += 64) {
        ctx.fillStyle = (x / 64 + y / 64) % 2 ? '#C9DCD8' : '#B9CFCA';
        ctx.fillRect(x + 2, y + 2, 60, 60);
      }
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(1260, 120, 300, 500);
    glow(ctx, 1400, 260, 520, 'rgba(255,246,230,0.8)', 0.9);
  }, 6);
  const ingresso = buildIngresso('mattina');
  sets = { letto, bedroom, bagno, ingresso };
  return sets;
}

// ─────────────────────────────── 01 · sveglia ───────────────────────────────

function alarmScreen(on, t) {
  return (ctx, x, y, w, h) => {
    const g = vgrad(ctx, y, y + h, [[0, on ? '#2B3566' : '#0B0D14'], [1, on ? '#5B4D7E' : '#0B0D14']]);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    if (!on) return;
    statusBar(ctx, x, y, w, h, '07:00', false);
    const u = w / 390;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = `600 ${22 * u}px Nunito, sans-serif`;
    ctx.fillText('Sveglia', x + w / 2, y + 190 * u);
    ctx.font = `800 ${96 * u}px Nunito, sans-serif`;
    ctx.fillText('07:00', x + w / 2, y + 290 * u);
    const pulseR = 1 + 0.06 * Math.sin(t * Math.PI * 2 * 1.66);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 600 * u, 70 * u * pulseR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F29B4B';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 600 * u, 52 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${22 * u}px Nunito, sans-serif`;
    ctx.fillText('Stop', x + w / 2, y + 608 * u);
    ctx.font = `600 ${17 * u}px Nunito, sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('Posticipa', x + w / 2, y + 720 * u);
  };
}

function sveglia(R, u) {
  const { ctx } = R;
  // comodino visto dall'alto, alba fredda; la camera scende piano
  const z = lerp(1, 1.08, EASE.io(clamp(u / 2.4)));
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(z, z);
  ctx.translate(-W / 2, -H / 2);
  ctx.fillStyle = hgrad(ctx, 0, W, [[0, '#8A6A55'], [1, '#6F5444']]);
  ctx.fillRect(-100, -100, W + 200, H + 200);
  ctx.strokeStyle = 'rgba(60,40,30,0.25)';
  ctx.lineWidth = 3;
  for (let i = -2; i < 14; i++) {
    ctx.beginPath();
    ctx.moveTo(-100, i * 92 + 20 * Math.sin(i));
    ctx.bezierCurveTo(600, i * 92 + 40, 1200, i * 92 - 30, W + 100, i * 92 + 10);
    ctx.stroke();
  }
  // libro e bicchiere sul comodino
  ctx.save();
  ctx.translate(430, 300);
  ctx.rotate(-0.12);
  rr(ctx, -210, -150, 420, 300, 14);
  ctx.fillStyle = '#5B6E9C';
  ctx.fill();
  rr(ctx, -200, -140, 400, 280, 10);
  ctx.fillStyle = '#6F82B0';
  ctx.fill();
  ctx.fillStyle = '#E9E1D2';
  ctx.fillRect(-150, -40, 300, 14);
  ctx.fillRect(-120, -10, 240, 10);
  ctx.restore();
  ctx.fillStyle = 'rgba(210,230,240,0.55)';
  ctx.beginPath();
  ctx.arc(1520, 260, 110, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 6;
  ctx.stroke();
  // telefono che vibra
  const buzz = [0.15, 1.15, 2.15].some((b) => u > b && u < b + 0.42) && u < 1.89;
  const jx = buzz ? 3.2 * Math.sin(u * 190) : 0;
  const jr = buzz ? 0.012 * Math.sin(u * 160) : 0;
  const on = u < 1.95;
  ctx.save();
  if (on) glow(ctx, 960, 540, 520, 'rgba(170,150,230,0.55)', 0.7);
  ctx.restore();
  phone(ctx, 960 + jx, 560, 900, 0.08 + jr, alarmScreen(on, u));
  if (buzz) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      for (let k = 0; k < 2; k++) {
        ctx.beginPath();
        ctx.arc(960 + s * (270 + k * 36), 560, 70 + k * 26, s > 0 ? -0.5 : Math.PI - 0.5, s > 0 ? 0.5 : Math.PI + 0.5);
        ctx.stroke();
      }
    }
  }
  // la mano entra e tocca «Stop»
  const reach = EASE.o3(clamp((u - 1.35) / 0.5));
  const back = EASE.io(clamp((u - 2.05) / 0.35));
  if (reach > 0 && back < 1) {
    const tap = pulse(u, 1.82, 1.89, 1.95, 2.05);
    const hx = lerp(1700, 1004, reach) + back * 700;
    const hy = lerp(1250, 884, reach) + back * 300 + tap * 8;
    hand(ctx, hx, hy, 15 * (1 - 0.04 * tap), -0.55, 'indice', { sleeve: true });
  }
  ctx.restore();
  // luce dell'alba dalla finestra (striscia calda) e velatura
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = 'rgba(255,190,140,0.18)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(520, 0);
  ctx.lineTo(1300, H);
  ctx.lineTo(600, H);
  ctx.closePath();
  ctx.filter = 'blur(30px)';
  ctx.fill();
  ctx.restore();
  grade(ctx, 0.08, 0.5);
}

// ─────────────────────────────── 02 · letto ───────────────────────────────

const SEAT = { rootY: -44, rootZ: -40 };
const LETTO = (() => {
  const base = { ...SEAT, root: [-6, 0, 0], spine: [6, 0, 0], chest: [7, 0, 0], neck: [4, 0, 0], head: [9, 0, 0], armL: { flex: 22, abd: 6, elbow: 48, twist: -4 }, armR: { flex: 22, abd: 6, elbow: 48, twist: -4 } };
  const antic = P(base, { chest: [11, 0, 0], head: [13, 0, 0], armL: { flex: 14, abd: 8, elbow: 60 }, armR: { flex: 14, abd: 8, elbow: 60 } });
  const up = P(base, { root: [-10, 0, 0], spine: [-3, 0, 0], chest: [-9, 0, 0], neck: [-6, 0, 0], head: [-12, 0, 0], armL: { flex: 158, abd: 26, elbow: 24, twist: 10 }, armR: { flex: 158, abd: 26, elbow: 24, twist: 10 } });
  const hold = P(up, { chest: [-11, 0, 0], armL: { flex: 166, abd: 22, elbow: 16, twist: 10 }, armR: { flex: 166, abd: 22, elbow: 16, twist: 10 } });
  const down = P(base, { chest: [4, 0, 0], head: [4, 0, 0], armL: { flex: 26, abd: 9, elbow: 64 }, armR: { flex: 30, abd: 10, elbow: 70 } });
  const body = track([
    [0, P(base)],
    [0.22, antic],
    [0.7, up, 'o3'],
    [1.2, hold],
    [1.62, down, 'io'],
    [1.8, P(down, { head: [5, 0, 0] })],
  ]);
  const face = track([
    [0, FACE.stanca],
    [0.4, FACE.stanca],
    [0.72, YAWN],
    [1.25, YAWN],
    [1.55, FACE.stanca],
  ]);
  return { body, face };
})();

function drawBed(ctx, m, dip) {
  // letto visto di tre quarti: testiera, materasso, coperta stropicciata
  box(ctx, m, -140, 0, 300, 40, 5, '#3D3A4E');
  box(ctx, m, 150, 0, 14, 92, 4, '#6B5A70');
  ctx.beginPath();
  ctx.moveTo(m.x(-140), m.y(40));
  for (let X = -140; X <= 158; X += 4) ctx.lineTo(m.x(X), m.y(46 - dip * Math.exp(-Math.pow(X / 26, 2)) + 1.5 * Math.sin(X / 9)));
  ctx.lineTo(m.x(158), m.y(28));
  ctx.lineTo(m.x(-140), m.y(28));
  ctx.closePath();
  ctx.fillStyle = vgrad(ctx, m.y(48), m.y(20), [[0, '#9DB0D6'], [1, '#7487B3']]);
  ctx.fill();
  box(ctx, m, 92, 46, 54, 20, 8, '#E9E4F0');
}

function letto(R, u) {
  const { ctx } = R;
  const shot = sets.letto;
  const cam = { dx: 0, dy: 0, z: lerp(1.08, 1.16, EASE.io(clamp(u / 1.8))) };
  const m = mapper(shot, cam);
  R.lightDir = [0.8, -0.6];
  R.rimColor = '#FFC9A8';
  R.rimAlpha = 0.55;
  R.rimWidth = undefined;
  drawLayer(ctx, sets.bedroom, shot, cam);
  drawBed(ctx, m, 5);
  const pose0 = breathe(LETTO.body(u), u);
  const { pose, err } = constrain(pose0, { feet: { L: { ankle: [16, 8, 2], pitch: 0 }, R: { ankle: [-16, 8, 2], pitch: 0 } } });
  note({ ikFoot: Math.max(err.footL ?? 0, err.footR ?? 0), ...feetDbg(pose, 0, 22) });
  luca(R, m, 0, 22, { ...pose, pack: false }, blink(LETTO.face(u), u, [0.15]), { groundShadow: false });
  grade(ctx, 0.12, 0.45);
}

// ─────────────────────────────── 03 · denti ───────────────────────────────

function denti(R, u) {
  const { ctx } = R;
  const shot = { x0: 0, S0: 9.2, gy: 1640, cy: H * 0.5 };
  const cam = { dx: lerp(1.5, -1, EASE.io(clamp(u / 1.8))), z: lerp(1, 1.05, u / 1.8) };
  const m = mapper(shot, cam);
  ctx.drawImage(sets.bagno, -220, -220);
  R.lightDir = [0.5, -0.86];
  R.rimColor = '#FFFFFF';
  R.rimAlpha = 0.45;
  const base = P({ rootY: -0.5, root: [1, 0, 0], spine: [2, 0, 0], chest: [4, 0, 0], neck: [3, 0, 0], head: [5, 0, -2], armL: { flex: -2, abd: 7, elbow: 12 }, armR: { flex: 60, abd: 8, elbow: 120, twist: -20 } });
  const pose0 = breathe(base, u);
  const f0 = fk(pose0);
  const mouth = f0('head', [0, 4.6, 13.6]);
  const k = Math.sin(u * Math.PI * 2 * 3.3);
  const target = [mouth[0] - 6 + 2.6 * k, mouth[1] - 1.5, mouth[2] + 4.5];
  const { pose, err } = constrain(pose0, { hands: { R: { pos: target, w: 1, local: [0, -4.6, 1.5] } } });
  note({ ikMano: err.handR ?? 0 });
  const f = fk(pose);
  const palm = f('wrR', [0, -4.6, 1.5]);
  const face = blink(BRUSH, u, [1.2]);
  luca(R, m, 0, 0, { ...pose, pack: false }, { ...face, head: [0, 0, 0] }, {
    groundShadow: false,
    extras: ({ add }) =>
      add(400, () => {
        // spazzolino: dal pugno fino all'angolo della bocca, con la schiuma
        const a = [m.x(palm[0]), m.y(palm[1] + 1.2)];
        const b = [m.x(mouth[0] - 1.2 + 0.8 * k), m.y(mouth[1] - 0.6)];
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#4DA3C7';
        ctx.lineWidth = 1.9 * m.S;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        for (const [dx, dy, r] of [[-1.8, 0.4, 1.3], [-0.6, 1.4, 1.1], [0.9, 0.9, 0.9], [-2.6, -0.6, 0.8]]) {
          ctx.beginPath();
          ctx.arc(b[0] + dx * m.S, b[1] + dy * m.S, r * m.S * (0.85 + 0.15 * Math.sin(u * 20 + dx)), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }),
  });
  // cornice dello specchio in primo piano e riflesso sul vetro
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.beginPath();
  ctx.moveTo(1180, 0);
  ctx.lineTo(1420, 0);
  ctx.lineTo(820, H);
  ctx.lineTo(580, H);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 60;
  ctx.strokeStyle = '#E9E3D6';
  rr(ctx, 60, -40, W - 120, H + 80, 90);
  ctx.stroke();
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(150,140,120,0.35)';
  rr(ctx, 92, -8, W - 184, H + 16, 60);
  ctx.stroke();
  ctx.restore();
  grade(ctx, 0.06, 0.36);
}

// ─────────────────────────────── 04 · acqua ───────────────────────────────

function acqua(R, u) {
  const { ctx } = R;
  ctx.fillStyle = hgrad(ctx, 0, W, [[0, '#C9D8D6'], [1, '#B4C7C6']]);
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.filter = 'blur(10px)';
  for (let x = -40; x < W; x += 150) {
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(x, 0, 6, H);
  }
  glow(ctx, 1500, 200, 600, 'rgba(255,246,226,0.9)', 0.9);
  ctx.restore();
  // piano e rubinetto
  ctx.fillStyle = '#8F8A80';
  ctx.fillRect(0, 900, W, 180);
  ctx.fillStyle = '#A9A397';
  ctx.fillRect(0, 892, W, 14);
  const k = clamp(u / 1.1);
  const level = EASE.o(k);
  const gx = 960;
  const top = 300;
  const bot = 880;
  const wTop = 230;
  const wBot = 180;
  // getto
  const flow = u < 1.08 ? 1 : 1 - clamp((u - 1.08) / 0.08);
  ctx.fillStyle = '#9AA3A8';
  rr(ctx, gx - 70, -40, 140, 150, 30);
  ctx.fill();
  ctx.fillStyle = '#C9D0D4';
  rr(ctx, gx - 50, 70, 100, 70, 20);
  ctx.fill();
  if (flow > 0) {
    ctx.fillStyle = `rgba(190,226,245,${0.85 * flow})`;
    const sw = 22 + 3 * Math.sin(u * 70);
    ctx.fillRect(gx - sw / 2, 140, sw, lerp(bot - 20, top + 10, 0) - 140 - (bot - top) * level * 0.0);
  }
  // bicchiere con l'acqua che sale
  const yl = lerp(bot - 10, top + 90, level);
  const halfAt = (y) => lerp(wBot, wTop, (bot - y) / (bot - top)) / 2;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(gx - wTop / 2, top);
  ctx.lineTo(gx + wTop / 2, top);
  ctx.lineTo(gx + wBot / 2, bot);
  ctx.lineTo(gx - wBot / 2, bot);
  ctx.closePath();
  ctx.fillStyle = 'rgba(235,245,250,0.28)';
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = vgrad(ctx, yl, bot, [[0, 'rgba(160,210,236,0.75)'], [1, 'rgba(120,180,214,0.85)']]);
  ctx.beginPath();
  ctx.moveTo(gx - halfAt(yl) - 10, yl + 6 * Math.sin(u * 30));
  for (let x = -halfAt(yl); x <= halfAt(yl); x += 8) ctx.lineTo(gx + x, yl + 5 * Math.sin(u * 30 + x / 20) * flow);
  ctx.lineTo(gx + 200, bot + 10);
  ctx.lineTo(gx - 200, bot + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 14; i++) {
    const bx = gx + 70 * Math.sin(i * 7.1);
    const by = bot - ((u * 260 + i * 53) % (bot - yl + 1));
    if (by > yl + 8) {
      ctx.beginPath();
      ctx.arc(bx, by, 4 + (i % 3) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(gx - wTop / 2, top);
  ctx.lineTo(gx - wBot / 2, bot);
  ctx.lineTo(gx + wBot / 2, bot);
  ctx.lineTo(gx + wTop / 2, top);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(gx - wTop / 2 + 26, top + 30, 14, bot - top - 80);
  grade(ctx, 0.05, 0.4);
}

// ─────────────────────────────── 05 · zaino ───────────────────────────────

function zaino(R, u) {
  const { ctx } = R;
  ctx.fillStyle = hgrad(ctx, 0, W, [[0, '#9DB0D6'], [1, '#8497C2']]);
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 18;
  for (let i = -6; i < 16; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 160, 0);
    ctx.lineTo(i * 160 + 500, H);
    ctx.stroke();
  }
  const cx = 960;
  const cy = 560;
  // zaino aperto visto dall'alto
  ctx.save();
  ctx.shadowColor = 'rgba(20,20,40,0.35)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  rr(ctx, cx - 430, cy - 300, 860, 640, 150);
  ctx.fillStyle = PAL.pack;
  ctx.fill();
  ctx.restore();
  rr(ctx, cx - 400, cy - 270, 800, 580, 130);
  ctx.fillStyle = '#3E3E46';
  ctx.fill();
  // apertura
  const close = EASE.io(clamp((u - 0.55) / 0.5));
  ctx.save();
  rr(ctx, cx - 330, cy - 190, 660, 300, 120);
  ctx.fillStyle = '#17171B';
  ctx.fill();
  ctx.clip();
  // libro e portatile che entrano
  const book = EASE.o3(clamp(u / 0.32));
  const lap = EASE.o3(clamp((u - 0.22) / 0.32));
  ctx.save();
  ctx.translate(cx - 120, lerp(-260, cy - 30, book));
  ctx.rotate(lerp(-0.4, -0.06, book));
  rr(ctx, -190, -130, 380, 260, 14);
  ctx.fillStyle = '#C9785A';
  ctx.fill();
  ctx.fillStyle = '#F1E6D6';
  ctx.fillRect(-160, -40, 200, 18);
  ctx.restore();
  ctx.save();
  ctx.translate(cx + 90, lerp(-300, cy + 10, lap));
  ctx.rotate(lerp(0.3, 0.04, lap));
  rr(ctx, -230, -150, 460, 300, 18);
  ctx.fillStyle = '#B8BCC4';
  ctx.fill();
  ctx.fillStyle = '#D9DCE2';
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // i lembi si chiudono dietro la cerniera
  const zx = lerp(cx + 330, cx - 330, close);
  ctx.fillStyle = '#3E3E46';
  ctx.fillRect(zx, cy - 200, cx + 340 - zx, 320);
  ctx.restore();
  // cerniera
  ctx.strokeStyle = '#26262B';
  ctx.lineWidth = 16;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(cx - 330, cy - 40);
  ctx.lineTo(cx + 330, cy - 40);
  ctx.stroke();
  ctx.setLineDash([]);
  const px = lerp(cx + 340, cx - 330, close);
  rr(ctx, px - 34, cy - 66, 68, 52, 12);
  ctx.fillStyle = '#9A9AA6';
  ctx.fill();
  rr(ctx, px - 18, cy - 14, 36, 70, 12);
  ctx.fillStyle = '#7C7C88';
  ctx.fill();
  // mani: una spinge il portatile, poi tira la cerniera
  const handIn = EASE.o(clamp((u - 0.3) / 0.25));
  if (u < 0.6) hand(ctx, lerp(1500, cx + 160, handIn), lerp(-100, cy - 140, handIn), 16, Math.PI * 0.92, 'aperta');
  else hand(ctx, px + 20, cy + 70, 16, Math.PI * 1.1, 'presa');
  grade(ctx, 0.08, 0.42);
}

// ─────────────────────────────── 06 · uscita ───────────────────────────────

const USCITA = (() => {
  const YAW = -80;
  const walk = makeWalk({ V: 118, tStop: 9, dStop: 118 * 9, t0: -0.2 });
  const X0 = 165;
  return { YAW, walk, X0 };
})();

export function exitShot(R, u, set, opts) {
  const { ctx } = R;
  const { YAW, walk } = USCITA;
  const X0 = opts.X0;
  const tClose = opts.tClose;
  const cam = { dx: lerp(opts.dx0 ?? -6, opts.dx1 ?? -14, EASE.io(clamp(u / opts.dur))), z: opts.z ?? 1.12 };
  const m = mapper(set.shot, cam);
  R.lightDir = opts.light;
  R.rimColor = opts.rim;
  R.rimAlpha = 0.5;
  R.rimWidth = undefined;
  const w = walk.state(u);
  const X = X0 + Math.sin((YAW * Math.PI) / 180) * w.d;
  const door = u < tClose - 0.4 ? 88 : lerp(88, 0, EASE.i(clamp((u - (tClose - 0.4)) / 0.4)));
  const shake = u > tClose ? 1.8 * Math.exp(-(u - tClose) * 14) * Math.sin((u - tClose) * 70) : 0;
  drawLayer(ctx, set.bg, set.shot, { ...cam, dy: shake * 0.1 });
  const behind = DOOR.hinge + DOOR.width * Math.cos((door * Math.PI) / 180) < 70;
  if (behind) drawDoor(ctx, m, door);
  const { pose, err } = constrain(breathe(walk.body(u), u), { feet: w.feet });
  note({ ikFoot: Math.max(err.footL ?? 0, err.footR ?? 0), ...feetDbg(pose, X, YAW, w), visibile: X > -2 });
  if (X > -70) luca(R, m, X, YAW, pose, blink(opts.face, u, [0.5]));
  drawLayer(ctx, set.near, set.shot, cam);
  if (!behind) drawDoor(ctx, m, door);
  drawLayer(ctx, set.fg, set.shot, cam, 1.35);
  return { X, w };
}

function uscita(R, u) {
  exitShot(R, u, sets.ingresso, { X0: 165, tClose: 2.15, dur: 2.4, light: [0.85, -0.5], rim: '#FFF2DA', face: mix(FACE.neutra, FACE.interesse, 0.3) });
  grade(R.ctx, 0.05, 0.3);
}

export const SHOTS = { sveglia, letto, denti, acqua, zaino, uscita };
export { sets as mattinaSets, USCITA };
