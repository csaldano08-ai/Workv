/**
 * Base comune della serie V2 (EP04–EP07): renderer, risorse (logo e mascotte ufficiali, schermate vere dell'app),
 * timeline a stacchi, sottotitoli V2, chiusura V2, controlli (note per fotogramma).
 * Stesso Luca, stesso stile, stesso formato (1080×1920, 30 FPS) degli episodi approvati.
 */
import { DBG, H, W, clamp, makeRenderer } from '../../episodio-02/src/kit2.js';
import { EASE } from '../../episodio-02/src/common.js';

export { W, H };
export const FPS = 30;
export const GREEN = '#1F6B4A';

const img = (src) =>
  new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => rej(new Error('immagine mancante: ' + src));
    im.src = src;
  });
const svgImg = (svg) => img('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));

/** Carica logo e mascotte ufficiali (gli stessi degli EP01–03) e le schermate vere elencate in `ui`. */
export async function loadEnv(ui = {}) {
  const data = await (await fetch('../../episodio-01/build/mina_frames.json')).json();
  const env = { mina: await Promise.all(data.finale.frames.map(svgImg)), logo: await svgImg(data.logo), ui: {} };
  for (const [k, src] of Object.entries(ui)) env.ui[k] = await img(src);
  return env;
}

/**
 * Timeline: elenco [id, durata (s), funzione (R, u, d, env, t)]. Stacchi netti; `u` = tempo locale (s), `d` durata.
 */
export function makeTimeline(list) {
  let t = 0;
  const shots = list.map(([id, dur, fn, extra = {}]) => {
    const s = { id, t0: t, t1: t + dur, d: dur, fn, ...extra };
    t += dur;
    return s;
  });
  const at = (tt) => {
    const s = shots.find((x) => tt >= x.t0 && tt < x.t1) ?? shots[shots.length - 1];
    return { ...s, u: tt - s.t0 };
  };
  return { shots, at, DUR: t };
}

/** Prepara il contesto per un fotogramma (stessi azzeramenti degli episodi approvati). */
export function frameStart(R, s) {
  const { ctx } = R;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.filter = 'none';
  ctx.clearRect(0, 0, W, H);
  R.lightDir = undefined;
  R.rimColor = undefined;
  R.rimAlpha = undefined;
  R.rimWidth = undefined;
  DBG.cur = { shot: s.id, u: +s.u.toFixed(4) };
}

export function renderer(canvas) {
  return makeRenderer(canvas, 'soft', W, H, 1);
}

// ─────────────────────────────── sottotitoli V2 ───────────────────────────────

/**
 * Sottotitoli V2: frasi brevi (al massimo due righe), testo bianco pulito con ombra morbida, nessun riquadro,
 * nessuna parola accesa a turno: solo le parole chiave scelte in regia sono in giallo caldo per tutta la frase.
 * Entrata morbida (0,12 s, salita di 10 px). `blocchi` = [{ t0, t1, testo, chiave: [parole] }]; `y` dalla regia.
 * Zone vietate (volti, schermo del telefono) registrate dalle inquadrature in DBG.cur.vietate: il rettangolo del
 * sottotitolo viene salvato per il controllo automatico delle sovrapposizioni.
 */
export function drawCaption(ctx, t, blocchi, yDefault = 1330) {
  const c = blocchi.find((b) => t >= b.t0 && t < b.t1);
  if (!c) return null;
  const y = DBG.cur.capY ?? c.y ?? yDefault;
  const kin = clamp((t - c.t0) / 0.12);
  const kout = clamp((c.t1 - t) / 0.1);
  const a = Math.min(EASE.o(kin), kout);
  ctx.save();
  ctx.font = '800 58px Nunito, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const sp = ctx.measureText(' ').width;
  const lines = c.righe ?? [c.testo];
  const lh = 70;
  const rect = [1e9, 1e9, -1e9, -1e9];
  const keys = new Set((c.chiave ?? []).map((w) => w.toLowerCase()));
  lines.forEach((line, i) => {
    const words = line.split(' ');
    const ws = words.map((w) => ({ w, ww: ctx.measureText(w).width }));
    const total = ws.reduce((s, p) => s + p.ww, 0) + sp * (ws.length - 1);
    const cx = W / 2 - 25; // un poco a sinistra: la colonna di icone dei social sta a destra
    const yy = y + (i - (lines.length - 1) / 2) * lh + (1 - EASE.o(kin)) * 10;
    let x = cx - total / 2;
    rect[0] = Math.min(rect[0], x - 8);
    rect[2] = Math.max(rect[2], x + total + 8);
    rect[1] = Math.min(rect[1], yy - 38);
    rect[3] = Math.max(rect[3], yy + 38);
    for (const p of ws) {
      const bare = p.w.toLowerCase().replace(/[^a-zàèéìòù0-9']/g, '');
      ctx.globalAlpha = a;
      ctx.lineJoin = 'round';
      ctx.lineWidth = 10;
      ctx.strokeStyle = 'rgba(26,20,16,0.62)';
      ctx.shadowColor = 'rgba(20,14,10,0.5)';
      ctx.shadowBlur = 16;
      ctx.strokeText(p.w, x, yy);
      ctx.shadowBlur = 0;
      ctx.fillStyle = keys.has(bare) ? '#FFD66B' : '#FFFFFF';
      ctx.fillText(p.w, x, yy);
      x += p.ww + sp;
    }
  });
  ctx.restore();
  DBG.cur.sottotitolo = rect.map((v) => Math.round(v));
  return rect;
}

/** Registra una zona da non coprire con i sottotitoli (volto, schermo): [x0, y0, x1, y1] in pixel. */
export function vieta(rect, tipo = 'volto') {
  (DBG.cur.vietate ??= []).push({ tipo, r: rect.map((v) => Math.round(v)) });
}

// ─────────────────────────────── chiusura V2 ───────────────────────────────

/**
 * Chiusura uguale per tutta la serie (≈1,8 s): fondo crema, mascotte e logo ufficiali, «Un pensiero in meno.».
 * Nessuna voce (il nome non si ripete a parole). `extra` = riga discreta facoltativa (lista d'attesa, EP07).
 */
export function outro(R, u, d, env, extra = null) {
  const { ctx } = R;
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.42, 80, W * 0.5, H * 0.5, H * 0.7);
  bg.addColorStop(0, '#FFF9EE');
  bg.addColorStop(1, '#F1E2C9');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const frames = env.mina;
  const fi = Math.min(frames.length - 1, Math.floor(u * 30));
  const pop = EASE.back(clamp(u / 0.32));
  const mh = 520 * pop;
  const mw = (mh * 212) / 218;
  const cx = W / 2;
  const by = 960;
  ctx.save();
  ctx.globalAlpha = clamp(u / 0.12);
  ctx.fillStyle = 'rgba(80,60,30,0.14)';
  ctx.filter = 'blur(12px)';
  ctx.beginPath();
  ctx.ellipse(cx, by, 190 * pop, 28 * pop, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (mh > 4) ctx.drawImage(frames[fi], cx - mw / 2, by - mh * 0.95, mw, mh);
  const l = EASE.o3(clamp((u - 0.16) / 0.36));
  const lw = 640;
  const lh = (lw * 294) / 1024;
  ctx.save();
  ctx.globalAlpha = l;
  ctx.drawImage(env.logo, cx - lw / 2, 1010 + (1 - l) * 34, lw, lh);
  ctx.restore();
  const sl = EASE.o3(clamp((u - 0.45) / 0.36));
  ctx.save();
  ctx.globalAlpha = sl;
  ctx.fillStyle = GREEN;
  ctx.font = '800 62px Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Un pensiero in meno.', cx, 1290 + (1 - sl) * 20);
  if (extra) {
    const ex = EASE.o3(clamp((u - 0.75) / 0.4));
    ctx.globalAlpha = ex * 0.9;
    ctx.fillStyle = '#6B5A48';
    ctx.font = '700 38px Nunito, sans-serif';
    extra.forEach((line, i) => ctx.fillText(line, cx, 1385 + i * 50));
  }
  ctx.restore();
}
