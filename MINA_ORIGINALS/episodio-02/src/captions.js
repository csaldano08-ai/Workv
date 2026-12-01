/**
 * Sottotitoli dell'EP02: testo identico alla voce, tempi presi dalla traccia del narratore (audio/voce_tempi.json).
 * Le parole tra *asterischi* sono in evidenza (giallo caldo). `parti` = parole che compaiono al loro istante.
 * Bruciati nell'immagine a 1420 px (sopra la fascia bassa dei social, mai sul volto); esportati anche in .srt.
 */
export const CAPTIONS = [
  { t0: 0.3, t1: 4.4, text: 'Ti è mai capitato di entrare al supermercato per comprare *due cose*…' },
  { t0: 4.5, t1: 7.0, text: '…e uscire con *mezzo supermercato*?' },
  { t0: 8.6, t1: 11.2, text: 'Eh, ma questi sono *in offerta*!' },
  { t0: 12.8, t1: 13.95, text: '*Anche questi?*' },
  { t0: 14.0, t1: 16.6, text: 'Ah, beh… allora prendiamo pure quelli!' },
  { t0: 17.0, t1: 18.65, text: 'Tutto molto conveniente…' },
  { t0: 18.7, t1: 20.65, text: '…finché non arrivi *alla cassa*.' },
  { t0: 20.7, t1: 23.6, text: 'Ah! Conveniente, *insomma*.', parti: [[20.7, 'Ah!'], [22.0, 'Conveniente, *insomma*.']] },
  { t0: 23.7, t1: 24.85, text: 'E la cosa più bella?' },
  { t0: 24.9, t1: 26.75, text: 'Torni a casa, apri le borse…' },
  { t0: 26.8, t1: 30.6, text: '…e ti accorgi che non hai comprato niente di quello che ti serviva *per cena*!' },
  { t0: 32.6, t1: 35.0, text: 'E se invece sapessi già *cosa cucinare*,' },
  { t0: 35.1, t1: 37.3, text: 'prima ancora di andare a fare la spesa?' },
  { t0: 37.9, t1: 40.95, text: 'Sai cosa ti serve, sai quanto comprarne.' },
  { t0: 41.0, t1: 44.2, text: '*Prendi,* *spunti…* *fatto!*', parti: [[41.0, '*Prendi,*'], [42.0, '*spunti…*'], [43.3, '*fatto!*']] },
  { t0: 44.3, t1: 46.35, text: 'Senza dover improvvisare ogni volta.' },
  { t0: 46.4, t1: 50.85, text: 'E stavolta, quando torni a casa, hai persino *qualcosa da cucinare*.' },
  { t0: 50.9, t1: 52.15, text: 'Incredibile, vero?' },
];

const W = 1080;
/** Disegna il sottotitolo attivo al tempo t. */
export function drawCaption(ctx, t, y = 1420) {
  const c = CAPTIONS.find((c) => t >= c.t0 && t < c.t1);
  if (!c) return;
  const fadeIn = Math.min(1, (t - c.t0) / 0.12);
  const fadeOut = Math.min(1, (c.t1 - t) / 0.12);
  const a = Math.max(0, Math.min(fadeIn, fadeOut));
  let text = c.text;
  if (c.parti) text = c.parti.filter(([tt]) => t >= tt).map(([, s]) => s).join(' ');
  // parole con evidenza
  const words = text.split(' ').map((w) => ({ w: w.replace(/\*/g, ''), hi: /\*/.test(w) }));
  ctx.save();
  ctx.font = '800 54px Nunito, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const maxW = 840;
  const lines = [[]];
  let lw = 0;
  const sp = ctx.measureText(' ').width;
  for (const wd of words) {
    const ww = ctx.measureText(wd.w).width;
    if (lw + ww > maxW && lines[lines.length - 1].length) {
      lines.push([]);
      lw = 0;
    }
    lines[lines.length - 1].push({ ...wd, ww });
    lw += ww + sp;
  }
  const lh = 66;
  lines.forEach((ln, i) => {
    const total = ln.reduce((s, x) => s + x.ww, 0) + sp * (ln.length - 1);
    let x = W / 2 - 30 - total / 2;
    const yy = y + (i - (lines.length - 1)) * lh;
    for (const wd of ln) {
      ctx.globalAlpha = a;
      ctx.lineJoin = 'round';
      ctx.lineWidth = 10;
      ctx.strokeStyle = 'rgba(28,20,16,0.62)';
      ctx.shadowColor = 'rgba(20,14,10,0.45)';
      ctx.shadowBlur = 12;
      ctx.strokeText(wd.w, x, yy);
      ctx.shadowBlur = 0;
      ctx.fillStyle = wd.hi ? '#FFD35C' : '#FFFFFF';
      ctx.fillText(wd.w, x, yy);
      x += wd.ww + sp;
    }
  });
  ctx.restore();
}

/** Sottotitoli in formato .srt (senza asterischi). */
export function srt() {
  const f = (x) => {
    const ms = Math.round(x * 1000);
    return `${String(Math.floor(ms / 3600000)).padStart(2, '0')}:${String(Math.floor(ms / 60000) % 60).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
  };
  return CAPTIONS.map((c, i) => `${i + 1}\n${f(c.t0)} --> ${f(c.t1)}\n${c.text.replace(/\*/g, '')}\n`).join('\n');
}

/**
 * Sottotitoli a blocchi di 2–3 parole (una riga), sincronizzati parola per parola sulla voce. Dimensione media
 * (70 px su 1080 di larghezza): si leggono sul telefono senza coprire il video. Il blocco entra con un piccolo
 * ingrandimento (0,08 s), senza effetti.
 */
export function drawWords(ctx, t, blocchi, y = 1400) {
  let c = null;
  for (const b of blocchi) if (t >= b.t0 && t < b.t1) c = b;
  if (!c) return;
  const k = Math.min(1, (t - c.t0) / 0.08);
  const out = Math.min(1, (c.t1 - t) / 0.06);
  ctx.save();
  ctx.font = '800 70px Nunito, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const sp = ctx.measureText(' ').width;
  const ws = c.parole.map((p) => ({ ...p, ww: ctx.measureText(p.w).width }));
  const total = ws.reduce((s, p) => s + p.ww, 0) + sp * (ws.length - 1);
  const cx = W / 2 - 30;
  const sc = 0.92 + 0.08 * k;
  ctx.translate(cx, y);
  ctx.scale(sc, sc);
  ctx.globalAlpha = Math.max(0, Math.min(k * 1.5, out));
  let x = -total / 2;
  for (const p of ws) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(28,20,16,0.7)';
    ctx.shadowColor = 'rgba(20,14,10,0.45)';
    ctx.shadowBlur = 14;
    ctx.strokeText(p.w, x, 0);
    ctx.shadowBlur = 0;
    ctx.fillStyle = p.hi ? '#FFD35C' : '#FFFFFF';
    ctx.fillText(p.w, x, 0);
    x += p.ww + sp;
  }
  ctx.restore();
}
