/**
 * EP03 · più tempo per te. Il piatto è la ricetta vera del piano (`pasta_funghi_salsiccia`: pasta corta, salsiccia,
 * champignon, parmigiano, prezzemolo), disegnato come la foto dell'app: rigatoni, funghi a fette, salsiccia
 * sbriciolata, prezzemolo. La tavola riusa l'inquadratura e la recitazione dell'EP02 (`tavola`: forchetta al palmo,
 * cinematica inversa della mano); la chiusura è la stessa dell'EP02 (mascotte V3, logo e slogan veri).
 */
import { H, W, drawLayer, grade, luca, mapper, note, rr, vgrad } from '../../episodio-02/src/kit2.js';
import { F2, EASE, P, blink, breathe, clamp, constrain, fk, lerp, lightCasa, ramp } from '../../episodio-02/src/common.js';
import { pulse } from '../../test-animazione/src/anim.js';
import { SHOTS as C2, build as buildC2 } from '../../episodio-02/src/cucina2.js';
import { L as LF } from './frigo3.js';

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
const rnd = (i) => {
  const x = Math.sin(i * 91.7 + 13.3) * 43758.5453;
  return x - Math.floor(x);
};

/** Ciotola di pasta funghi e salsiccia vista dall'alto, centro (x, y), `s` = scala (1 ≈ 1 px per unità). */
export function bowl(ctx, x, y, s) {
  ctx.fillStyle = 'rgba(40,20,10,0.25)';
  ctx.beginPath();
  ctx.ellipse(x + 10 * s, y + 12 * s, 150 * s, 150 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F4EEE4';
  ctx.beginPath();
  ctx.arc(x, y, 150 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E3DACB';
  ctx.beginPath();
  ctx.arc(x, y, 118 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E9C98C';
  ctx.beginPath();
  ctx.arc(x, y, 100 * s, 0, Math.PI * 2);
  ctx.fill();
  // rigatoni: tubi corti con le righe e il foro scuro alle estremità
  for (let i = 0; i < 46; i++) {
    const a = i * 2.39996;
    const r = Math.sqrt(i / 46) * 88 * s;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    const ang = rnd(i) * Math.PI;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(ang);
    ctx.fillStyle = i % 3 ? '#EED29A' : '#E4C283';
    rr(ctx, -15 * s, -6.5 * s, 30 * s, 13 * s, 5 * s);
    ctx.fill();
    ctx.strokeStyle = 'rgba(170,125,60,0.45)';
    ctx.lineWidth = 1.2 * s;
    for (const k of [-8, -3, 2, 7]) {
      ctx.beginPath();
      ctx.moveTo(k * s, -5.5 * s);
      ctx.lineTo(k * s, 5.5 * s);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(150,100,45,0.55)';
    ctx.beginPath();
    ctx.ellipse(14 * s, 0, 2.2 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // salsiccia sbriciolata
  for (let i = 0; i < 18; i++) {
    const a = i * 1.83 + 0.4;
    const r = (18 + ((i * 29) % 66)) * s;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    ctx.fillStyle = i % 2 ? '#8E4A35' : '#A35A40';
    ctx.beginPath();
    for (let j = 0; j < 7; j++) {
      const aa = (j / 7) * Math.PI * 2;
      const rr2 = (7 + 3 * rnd(i * 7 + j)) * s;
      const qx = px + Math.cos(aa) * rr2;
      const qy = py + Math.sin(aa) * rr2;
      j ? ctx.lineTo(qx, qy) : ctx.moveTo(qx, qy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,200,170,0.25)';
    ctx.beginPath();
    ctx.arc(px - 2 * s, py - 2 * s, 2.4 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // champignon a fette: cappello e gambo in sezione
  for (let i = 0; i < 12; i++) {
    const a = i * 2.1 + 1.1;
    const r = (14 + ((i * 37) % 70)) * s;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rnd(i + 50) * Math.PI * 2);
    ctx.fillStyle = '#C9A57E';
    ctx.beginPath();
    ctx.ellipse(0, 0, 13 * s, 9 * s, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#E8D6B8';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10.5 * s, 6.5 * s, 0, Math.PI, 0);
    ctx.fill();
    rr(ctx, -3.5 * s, -1 * s, 7 * s, 9 * s, 2 * s);
    ctx.fill();
    ctx.restore();
  }
  // prezzemolo e parmigiano
  for (let i = 0; i < 40; i++) {
    const a = i * 2.7 + 0.2;
    const r = ((i * 53) % 96) * s;
    ctx.fillStyle = i % 4 === 0 ? '#F6EBCF' : '#4F8A35';
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, (i % 4 === 0 ? 2.6 : 1.7) * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ─────────────────────────────── 13 · il piatto ───────────────────────────────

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
  const z = lerp(1.0, 1.07, EASE.io(clamp(u / d)));
  bowl(ctx, W / 2, 880, 2.9 * z);
  ctx.save();
  ctx.translate(W / 2 + 470 * z, 940);
  ctx.rotate(0.05);
  ctx.fillStyle = '#C7CCD2';
  rr(ctx, -12, -220, 24, 480, 12);
  ctx.fill();
  ctx.restore();
  steam(ctx, W / 2, 740, 1.5, u, 4, 0.32);
  grade(ctx, 0.26, 0.44);
}

// ─────────────────────────────── 14 · mangia tranquillo ───────────────────────────────

const TAV = { x0: 0, S0: 9.2, gy: 1980, cy: H * 0.45 };
function mangia(R, u, d) {
  const { ctx } = R;
  const k = EASE.io(clamp(u / d));
  const cam = { dx: 0, dy: 0, z: lerp(1, 1.05, k) };
  drawLayer(ctx, LF.tavBlur, TAV, { dx: 0, z: 1 }, 0.4);
  const m = mapper(TAV, cam);
  lightCasa(R);
  const X = 0;
  const YAW = 8;
  const base = P({ rootY: -40, root: [2, 0, 0], spine: [4, 0, 0], chest: [6, 0, 0], neck: [6, 0, 0], head: [10, 0, 0], armR: { flex: 40, abd: 10, elbow: 90, twist: -10 }, armL: { flex: 40, abd: 12, elbow: 80 } });
  // «Più tempo per te»: dopo il boccone si appoggia allo schienale e alza lo sguardo, rilassato
  const relax = ramp(u, 1.15, 1.7);
  const pose0 = breathe(P(base, { head: [10 - 13 * relax, 0, 3 * relax], neck: [6 - 4 * relax, 0, 0], chest: [6 - 4 * relax, 0, 0] }), u, 1.3);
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
  const bite = pulse(u, 0.05, 0.42, 0.58, 0.9);
  const handR = plateP.map((v, i) => lerp(v, i === 0 ? X - 6 : mouthStage[i], bite));
  const { pose, err } = constrain(pose0, { hands: { R: { pos: toC(handR), w: 1 }, L: { pos: toC([X + 22, 79, 30]), w: 1 } } });
  note({ ikMano: Math.max(err.handL ?? 0, err.handR ?? 0) });
  const chew = pulse(u, 0.5, 0.56, 1.0, 1.15);
  const face =
    relax > 0.5
      ? { ...F2.soddisfatto, gaze: [0.35, 0.1], lid: 0.32, mouth: { curve: 0.8, open: 0.05, w: 1.05, skew: 0.15 }, blush: 0.35 }
      : { ...F2.interesse, gaze: [0, -0.7], mouth: { curve: 0.5, open: 0.25 * chew, w: 0.8, skew: 0 }, bags: 0 };
  luca(R, m, X, YAW, { ...pose, pack: false }, blink(face, u, [1.0, 2.05]), { groundShadow: false });
  const fh = [m.x(handR[0]), m.y(handR[1])];
  ctx.strokeStyle = '#C7CCD2';
  ctx.lineWidth = 1.1 * m.S;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fh[0], fh[1]);
  ctx.lineTo(fh[0] - 8 * m.S, fh[1] + 3 * m.S);
  ctx.stroke();
  // tavolo in primo piano, la ciotola e il telefono a faccia in giù (non serve più)
  ctx.fillStyle = vgrad(ctx, m.y(77), H, [[0, '#7A563D'], [1, '#5B3F2C']]);
  ctx.fillRect(0, m.y(77), W, H);
  ctx.fillStyle = '#8A6448';
  ctx.fillRect(0, m.y(77) - 6, W, 10);
  ctx.save();
  ctx.translate(m.x(X - 4), m.y(70));
  ctx.scale(1, 0.38);
  bowl(ctx, 0, 0, 0.2 * m.S);
  ctx.restore();
  ctx.save();
  ctx.translate(m.x(X + 30), m.y(73));
  ctx.scale(1, 0.38);
  ctx.rotate(0.35);
  rr(ctx, -4 * m.S, -8 * m.S, 8 * m.S, 16 * m.S, 1.4 * m.S);
  ctx.fillStyle = '#1D1F24';
  ctx.fill();
  ctx.fillStyle = '#4A4D57';
  ctx.beginPath();
  ctx.arc(-1.8 * m.S, -5.6 * m.S, 0.9 * m.S, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  steam(ctx, m.x(X - 4), m.y(84), 0.9, u, 3, 0.22);
  grade(ctx, 0.26, 0.42);
}

export function build(env) {
  buildC2(env);
}
const finale = (R, u, d, env) => C2.finale(R, u, d, env);

export const SHOTS = { piatto, mangia, finale };
