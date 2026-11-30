/**
 * Strumenti comuni dell'episodio: riusa il rig di Luca, l'animazione e gli ambienti del test (Fase 2) e aggiunge
 * camminata generica, mani in primo piano, telefono con schermo, testi.
 */
export * from '../../test-animazione/src/anim.js';
export * from '../../test-animazione/src/stage.js';
export { PAL } from '../../luca-concepts/src/model.js';
export { drawLuca, makeRenderer, paint } from '../../luca-concepts/src/draw2d.js';
import { drawLuca } from '../../luca-concepts/src/draw2d.js';
import { PAL } from '../../luca-concepts/src/model.js';
import { EASE, clamp, constrain, fk, fullPose, hermite, lerp, mix, ramp, smooth } from '../../test-animazione/src/anim.js';
import { rr } from '../../test-animazione/src/stage.js';

export const rad = (d) => (d * Math.PI) / 180;

/** Misure dei contatti del fotogramma corrente (le legge il controllo dopo la resa). */
export const DBG = { cur: {} };
export const note = (o) => Object.assign(DBG.cur, o);
/** Caviglie in scena (X, altezza) e appoggio: per misurare lo scivolamento dei piedi. */
export function feetDbg(pose, X, yaw, w) {
  const f = fk(pose);
  const toS = (p) => {
    const c = Math.cos((yaw * Math.PI) / 180);
    const s = Math.sin((yaw * Math.PI) / 180);
    return [X + p[0] * c + p[2] * s, p[1]];
  };
  const out = {};
  for (const k of ['L', 'R']) {
    const a = toS(f('an' + k));
    const st = w ? w['f' + k] : { stance: true, flat: true, plant: 0 };
    out['foot' + k] = { X: a[0], Y: a[1], stance: !!st.stance, flat: !!st.flat, plant: st.plant ?? 0 };
  }
  return out;
}
export const P = (base, over = {}) => fullPose({ ...base, ...over });
export const breathe = (pose, t, amp = 1) => ({ ...pose, chest: [pose.chest[0] + 0.8 * amp * Math.sin((t * Math.PI * 2) / 3.4), pose.chest[1], pose.chest[2]] });

/** Disegna Luca in scena: `X` in centimetri di scena, `m` la mappa della camera. */
export function luca(R, m, X, yaw, pose, face, extra = {}) {
  return drawLuca(R, { x: m.x(X), groundY: m.y(extra.Y ?? 0), yaw, pose, expr: face, scale: m.S, mark: false, shadowRx: 24, ...extra });
}

/**
 * Camminata con passi veri (tallone, piede piatto, punta, volo) lungo una retta, a velocità `V` (cm/s), che rallenta
 * fino a fermarsi a `dStop` cm all'istante `tStop`. Restituisce i vincoli dei piedi nello spazio del personaggio
 * e lo spostamento `d`. Direzione: la imposta lo yaw di chi la usa (±80 gradi).
 */
export function makeWalk({ V = 125, tStop = 2, dStop = 284, t0 = 0 }) {
  const dCruise = V * (tStop - 0.7);
  const dist = (τ) => (τ <= tStop - 0.7 ? V * τ : hermite(τ, tStop - 0.7, tStop, dCruise, dStop, V, 0));
  const plants = { L: [], R: [] };
  for (let k = -2; k < 40; k++) {
    const tc = k * 0.5;
    if (tc > tStop + 0.6) break;
    const side = k % 2 === 0 ? 'L' : 'R';
    plants[side].push([tc, Math.min(dist(Math.max(0, tc)) + 30, dStop + (side === 'L' ? 0 : 4))]);
  }
  const foot = (side, τ) => {
    const list = plants[side];
    let i = 0;
    while (i + 1 < list.length && list[i + 1][0] <= τ) i++;
    const [tc, p] = list[i];
    let next = list[i + 1];
    if (next && Math.abs(next[1] - p) < 2) next = undefined;
    const s = Math.max(0, τ - tc);
    const heel = (th) => [p - 6 + 6 * Math.cos(th) + 8 * Math.sin(th), -6 * Math.sin(th) + 8 * Math.cos(th)];
    const ball = (th) => [p + 11 - 11 * Math.cos(th) + 8 * Math.sin(th), 11 * Math.sin(th) + 8 * Math.cos(th)];
    if (!next || s < 0.6) {
      if (s < 0.1 && τ >= tc) {
        const th = rad(lerp(-14, 0, smooth(s / 0.1)));
        const a = heel(th);
        return { z: a[0], y: a[1], pitch: (th * 180) / Math.PI, stance: true, plant: p };
      }
      if (next && s > 0.38) {
        const th = rad(38 * smooth((s - 0.38) / 0.22));
        const a = ball(th);
        return { z: a[0], y: a[1], pitch: (th * 180) / Math.PI, stance: true, plant: p, toe: true };
      }
      return { z: p, y: 8, pitch: 0, stance: true, plant: p, flat: true };
    }
    const k = clamp((s - 0.6) / (next[0] - tc - 0.6));
    const a = ball(rad(38));
    const th1 = rad(-14);
    const b = [next[1] - 6 + 6 * Math.cos(th1) + 8 * Math.sin(th1), -6 * Math.sin(th1) + 8 * Math.cos(th1)];
    const e = EASE.io(k);
    return { z: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e) + 5.5 * Math.sin(Math.PI * k), pitch: lerp(38, -14, smooth(k)), stance: false };
  };
  /** Posa di camminata (busto e braccia) a cui si possono sovrapporre altre tracce. */
  const body = (τ, base = {}) => {
    const ph = Math.PI * 2 * τ;
    const c = Math.cos(ph);
    const go = 1 - ramp(τ, tStop - 0.35, tStop + 0.2);
    return fullPose({
      ...base,
      rootY: (base.rootY ?? 0) - go * (4.5 + 1.6 * Math.cos(2 * ph)),
      root: [(base.root?.[0] ?? 0) + 4 * go, -5 * c * go, 1.5 * Math.sin(ph) * go],
      spine: base.spine ?? [3, 0, 0],
      chest: [base.chest?.[0] ?? 5, 10 * c * go, 0],
      neck: base.neck ?? [3, 0, 0],
      head: [(base.head?.[0] ?? 1), -4 * c * go, 0],
      armR: base.armR ?? { flex: -2 + 26 * c * go, abd: 7, elbow: 16 + 14 * Math.max(0, c) * go },
      armL: base.armL ?? { flex: -2 - 26 * c * go, abd: 7, elbow: 16 + 14 * Math.max(0, -c) * go },
    });
  };
  const state = (t) => {
    const τ = t - t0;
    const d = dist(Math.max(-1, τ));
    const fL = foot('L', τ);
    const fR = foot('R', τ);
    return { d, fL, fR, feet: { L: { ankle: [9.5, fL.y, fL.z - d], pitch: fL.pitch }, R: { ankle: [-9.5, fR.y, fR.z - d], pitch: fR.pitch } } };
  };
  return { state, body, dist };
}

/** Applica i piedi della camminata a una posa e restituisce la posa vincolata. */
export function walkPose(walk, t, pose, hands) {
  const w = walk.state(t);
  return { ...constrain(pose, { feet: w.feet, hands }), w };
}

// ─────────────────────────────── mani in primo piano ───────────────────────────────

/**
 * Mano stilizzata vista da vicino (stessa costruzione del rig: palmo a muffola + pollice), con un pezzo di manica.
 * `x, y` = centro del palmo in pixel, `s` = pixel per centimetro, `rot` in radianti (0 = dita verso l'alto).
 * `pose`: 'aperta', 'presa' (pugno morbido), 'indice' (dito che tocca), 'pollice' (pollice che scorre).
 */
export function hand(ctx, x, y, s, rot, pose = 'aperta', opts = {}) {
  const skin = PAL.skin;
  const shade = PAL.skinShade;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s * (opts.mirror ? -1 : 1), s);
  // manica
  if (opts.sleeve !== false) {
    ctx.fillStyle = PAL.hoodie;
    rr(ctx, -5.6, 5.5, 11.2, 30, 3);
    ctx.fill();
    ctx.fillStyle = PAL.hoodieShade;
    rr(ctx, -5.9, 5.2, 11.8, 4.2, 1.6);
    ctx.fill();
  }
  const blob = (cx, cy, rx, ry, r = 0, fill = skin) => {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  };
  // ombra morbida sul lato lontano dalla luce
  ctx.save();
  ctx.filter = 'blur(1px)';
  blob(0.6, 0.6, 4.4, 5.6, 0, 'rgba(120,60,40,0.18)');
  ctx.restore();
  if (pose === 'presa') {
    blob(0, 0, 4.4, 4.6);
    blob(0, -3.4, 4.1, 2.6, 0, skin);
    ctx.strokeStyle = shade;
    ctx.lineWidth = 0.35;
    for (const k of [-1.6, 0, 1.6]) {
      ctx.beginPath();
      ctx.moveTo(k, -5.4);
      ctx.lineTo(k * 1.05, -3.2);
      ctx.stroke();
    }
    blob(-3.6, -0.6, 1.5, 2.8, 0.5);
  } else {
    blob(0, 0, 4, 5.2);
    if (pose === 'indice') {
      blob(0.9, -4.2, 3.2, 2.6);
      ctx.fillStyle = skin;
      rr(ctx, 1.2, -11.5, 2.2, 8.5, 1.1);
      ctx.fill();
      blob(2.3, -11.2, 1.1, 1.1);
    } else {
      blob(0, -5.6, 3.7, 3.2);
    }
    // pollice
    const th = pose === 'pollice' ? (opts.thumb ?? 0) : 0;
    ctx.save();
    ctx.translate(-3.2, 0.6);
    ctx.rotate(-0.55 + th);
    blob(0, -3, 1.6, 3.6, 0);
    blob(0, -6.2, 1.4, 1.3, 0, PAL.skinLight);
    ctx.restore();
  }
  ctx.restore();
}

// ─────────────────────────────── telefono ───────────────────────────────

/** Telefono visto di fronte, centro `cx, cy`, altezza `h` in pixel. Disegna lo schermo con `screen(ctx, x, y, w, h)`. */
export function phone(ctx, cx, cy, h, rot, screen) {
  const w = h * 0.4855; // schermo con le proporzioni dell'app (390×844)
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.save();
  ctx.shadowColor = 'rgba(20,14,10,0.35)';
  ctx.shadowBlur = h * 0.06;
  ctx.shadowOffsetY = h * 0.02;
  rr(ctx, -w / 2, -h / 2, w, h, h * 0.085);
  ctx.fillStyle = '#1D1F24';
  ctx.fill();
  ctx.restore();
  const b = h * 0.022;
  const sx = -w / 2 + b;
  const sy = -h / 2 + b;
  const sw = w - b * 2;
  const sh = h - b * 2;
  ctx.save();
  rr(ctx, sx, sy, sw, sh, h * 0.07);
  ctx.clip();
  screen(ctx, sx, sy, sw, sh);
  // isola della fotocamera
  ctx.fillStyle = '#0E0F12';
  rr(ctx, -sw * 0.14, sy + sh * 0.012, sw * 0.28, sh * 0.034, sh * 0.017);
  ctx.fill();
  ctx.restore();
  ctx.restore();
  return { w, h };
}

/** Barra di stato del telefono (ora a sinistra). */
export function statusBar(ctx, x, y, w, h, time, dark = true) {
  const u = w / 390;
  ctx.fillStyle = dark ? '#16181D' : '#FFFFFF';
  ctx.font = `700 ${15 * u}px Nunito, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(time, x + 30 * u, y + 24 * u);
  // segnale, wifi, batteria
  ctx.textAlign = 'right';
  rr(ctx, x + w - 52 * u, y + 18 * u, 24 * u, 12 * u, 3 * u);
  ctx.lineWidth = 1.2 * u;
  ctx.strokeStyle = dark ? '#16181D' : '#FFF';
  ctx.stroke();
  rr(ctx, x + w - 50 * u, y + 20 * u, 15 * u, 8 * u, 2 * u);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    rr(ctx, x + w - 90 * u + i * 5 * u, y + (27 - i * 2.6) * u, 3.2 * u, (3 + i * 2.6) * u, 1 * u);
    ctx.fill();
  }
}

/** Testo a capo entro una larghezza; restituisce l'altezza usata. */
export function wrap(ctx, text, x, y, maxW, lh, maxLines = 99) {
  const words = text.split(' ');
  let line = '';
  let n = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? line + ' ' + words[i] : words[i];
    if (ctx.measureText(test).width > maxW && line) {
      if (n === maxLines - 1) {
        let l = line;
        while (ctx.measureText(l + '…').width > maxW && l.length) l = l.slice(0, -1);
        ctx.fillText(l + '…', x, y + n * lh);
        return (n + 1) * lh;
      }
      ctx.fillText(line, x, y + n * lh);
      n++;
      line = words[i];
    } else line = test;
  }
  ctx.fillText(line, x, y + n * lh);
  return (n + 1) * lh;
}

export { EASE, clamp, lerp, mix, ramp, smooth };
