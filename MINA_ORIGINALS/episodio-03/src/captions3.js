/**
 * Sottotitoli dell'EP03: blocchi di 2–3 parole su una riga, sincronizzati parola per parola sulla voce
 * (`blocchi3.js`, generato da `tools/parole3.py` dai tempi di Whisper sul narratore posato). Stile dell'EP02
 * (Nunito 800, 70 px, contorno scuro), più dinamico: il blocco entra con un piccolo rimbalzo e la parola detta in
 * quell'istante si accende in giallo caldo. A 1400 px: sopra la fascia bassa dei social e sotto i volti.
 */
import { BLOCCHI } from './blocchi3.js';

const W = 1080;
export function drawWords(ctx, t, blocchi = BLOCCHI, y = 1400) {
  let c = null;
  for (const b of blocchi) if (t >= b.t0 && t < b.t1) c = b;
  if (!c) return;
  const k = Math.min(1, (t - c.t0) / 0.1);
  const out = Math.min(1, (c.t1 - t) / 0.06);
  ctx.save();
  ctx.font = '800 70px Nunito, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const sp = ctx.measureText(' ').width;
  const ws = c.parole.map((p) => ({ ...p, ww: ctx.measureText(p.w).width }));
  const total = ws.reduce((s, p) => s + p.ww, 0) + sp * (ws.length - 1);
  const cx = W / 2 - 30;
  // rimbalzo d'ingresso: 0,9 → 1,04 → 1
  const sc = k < 1 ? 0.9 + 0.14 * Math.sin(k * Math.PI * 0.75) / Math.sin(Math.PI * 0.75) * (k < 0.75 ? 1 : 1) - (k > 0.75 ? 0.04 * (k - 0.75) / 0.25 : 0) : 1;
  ctx.translate(cx, y);
  ctx.scale(sc, sc);
  ctx.globalAlpha = Math.max(0, Math.min(k * 1.6, out));
  let x = -total / 2;
  for (const p of ws) {
    const on = t >= p.a && t < (p.b ?? c.t1) + 0.12;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(28,20,16,0.72)';
    ctx.shadowColor = 'rgba(20,14,10,0.45)';
    ctx.shadowBlur = 14;
    ctx.strokeText(p.w, x, 0);
    ctx.shadowBlur = 0;
    ctx.fillStyle = on ? '#FFD35C' : '#FFFFFF';
    ctx.fillText(p.w, x, 0);
    x += p.ww + sp;
  }
  ctx.restore();
}
