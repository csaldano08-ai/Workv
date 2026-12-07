/**
 * Alimenti del frigo (vista frontale, nessun marchio). Ogni funzione disegna l'oggetto con la base al centro in
 * (x, y) pixel e `s` pixel per centimetro. `o.back` = visto da dietro (dall'interno del frigo: niente etichette),
 * `o.dim` = 0..1 scurisce (fila di dietro). Stessa luce dell'EP02: dall'alto a sinistra, ombra morbida a destra.
 */
import { rr } from '../../test-animazione/src/stage.js';
import { drawProduct } from '../../episodio-02/src/super.js';

const ell = (ctx, x, y, rx, ry, r = 0) => {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), r, 0, Math.PI * 2);
};
function shadeBox(ctx, x, y, w, h, a = 0.18) {
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, 'rgba(255,255,255,0.18)');
  g.addColorStop(0.45, 'rgba(255,255,255,0)');
  g.addColorStop(1, `rgba(30,40,60,${a})`);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}
function base(ctx, x, y, w, s) {
  ctx.fillStyle = 'rgba(40,55,70,0.22)';
  ell(ctx, x + 0.6 * s, y, w * 0.55, 0.9 * s);
  ctx.fill();
}

/** Misure (cm) degli alimenti, usate anche per le prese. */
export const SIZE = {
  latte: [7, 19.5], yogurt: [6, 6.5], burro: [12, 4], marmellata: [7, 9], avanzi: [15, 7], salsiccia: [18, 5],
  funghi: [15, 8], parmigiano: [11, 6.5], mozzarella: [9, 8], prosciutto: [15, 4.6], uova: [21, 6.5], pomodoro: [6.6, 6.2],
  zucchina: [21, 4.4], peperone: [7.5, 8.6], lattuga: [15, 12], limone: [6.4, 5], salsa: [6.5, 11], succo: [9, 21],
  carote: [14, 22], acqua: [9, 31], broccolo: [16, 17],
};

export const FOOD = {
  latte(ctx, x, y, s, o) {
    const w = 7 * s;
    const h = 16.5 * s;
    base(ctx, x, y, w, s);
    rr(ctx, x - w / 2, y - h, w, h, 0.6 * s);
    ctx.fillStyle = '#F7F8F6';
    ctx.fill();
    // tetto a capanna
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y - h);
    ctx.lineTo(x, y - h - 2.6 * s);
    ctx.lineTo(x + w / 2, y - h);
    ctx.closePath();
    ctx.fillStyle = '#E8EBE8';
    ctx.fill();
    ctx.fillStyle = '#ECEFEC';
    ctx.fillRect(x - 0.5 * s, y - h - 3.6 * s, 1 * s, 1.4 * s);
    if (!o.back) {
      ctx.fillStyle = '#3E7CC0';
      ctx.fillRect(x - w / 2, y - h * 0.62, w, h * 0.24);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ell(ctx, x, y - h * 0.5, w * 0.28, h * 0.07);
      ctx.fill();
    }
    shadeBox(ctx, x - w / 2, y - h, w, h);
  },
  yogurt(ctx, x, y, s, o) {
    const w = 6 * s;
    const h = 6.5 * s;
    base(ctx, x, y, w, s);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y - h);
    ctx.lineTo(x + w / 2, y - h);
    ctx.lineTo(x + w * 0.4, y);
    ctx.lineTo(x - w * 0.4, y);
    ctx.closePath();
    ctx.fillStyle = '#FBFBF7';
    ctx.fill();
    if (!o.back) {
      ctx.fillStyle = o.col ?? '#E98AA6';
      ctx.fillRect(x - w * 0.46, y - h * 0.68, w * 0.92, h * 0.3);
    }
    ctx.fillStyle = o.col ?? '#E98AA6';
    rr(ctx, x - w * 0.54, y - h - 0.7 * s, w * 1.08, 0.9 * s, 0.4 * s);
    ctx.fill();
    shadeBox(ctx, x - w / 2, y - h, w, h, 0.14);
  },
  burro(ctx, x, y, s) {
    const w = 12 * s;
    const h = 4 * s;
    base(ctx, x, y, w, s);
    rr(ctx, x - w / 2, y - h, w, h, 0.8 * s);
    ctx.fillStyle = '#F2D46E';
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x - w / 2, y - h, w, h * 0.3);
    shadeBox(ctx, x - w / 2, y - h, w, h);
  },
  marmellata(ctx, x, y, s, o) {
    const w = 7 * s;
    const h = 7.6 * s;
    base(ctx, x, y, w, s);
    rr(ctx, x - w / 2, y - h, w, h, 1.4 * s);
    ctx.fillStyle = 'rgba(160,40,50,0.92)';
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x - w * 0.36, y - h * 0.9, w * 0.12, h * 0.7);
    if (!o.back) {
      ctx.fillStyle = '#F3EBDC';
      ctx.fillRect(x - w / 2, y - h * 0.62, w, h * 0.3);
    }
    ctx.fillStyle = '#D9D2C2';
    rr(ctx, x - w * 0.52, y - h - 1.6 * s, w * 1.04, 1.8 * s, 0.4 * s);
    ctx.fill();
  },
  salsa(ctx, x, y, s, o) {
    const w = 6.5 * s;
    const h = 9.5 * s;
    base(ctx, x, y, w, s);
    rr(ctx, x - w / 2, y - h, w, h, 1.6 * s);
    ctx.fillStyle = 'rgba(196,58,36,0.95)';
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.32)';
    ctx.fillRect(x - w * 0.34, y - h * 0.9, w * 0.1, h * 0.75);
    if (!o.back) {
      ctx.fillStyle = '#F4E9CF';
      ctx.fillRect(x - w / 2, y - h * 0.6, w, h * 0.28);
    }
    ctx.fillStyle = '#C9A23A';
    rr(ctx, x - w * 0.42, y - h - 1.5 * s, w * 0.84, 1.6 * s, 0.4 * s);
    ctx.fill();
  },
  avanzi(ctx, x, y, s) {
    const w = 15 * s;
    const h = 5.6 * s;
    base(ctx, x, y, w, s);
    rr(ctx, x - w / 2, y - h, w, h, 1 * s);
    ctx.fillStyle = 'rgba(220,235,240,0.75)';
    ctx.fill();
    ctx.fillStyle = '#D98B3A';
    rr(ctx, x - w * 0.44, y - h * 0.72, w * 0.88, h * 0.64, 0.6 * s);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(x - w / 2, y - h, w, 0.6 * s);
    ctx.fillStyle = '#4F86B8';
    rr(ctx, x - w * 0.52, y - h - 1.4 * s, w * 1.04, 1.6 * s, 0.6 * s);
    ctx.fill();
  },
  /** Vaschetta di salsiccia: quattro rocchi sotto la pellicola. */
  salsiccia(ctx, x, y, s, o) {
    const w = 18 * s;
    const h = 3.4 * s;
    base(ctx, x, y, w, s);
    for (let i = 0; i < 4; i++) {
      const cx = x - w * 0.36 + i * w * 0.24;
      ctx.fillStyle = i % 2 ? '#B85F4E' : '#C46A57';
      ell(ctx, cx, y - h - 0.6 * s, w * 0.12, 2.1 * s, 0);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,220,200,0.35)';
      ell(ctx, cx - w * 0.03, y - h - 1.4 * s, w * 0.05, 0.6 * s, 0);
      ctx.fill();
    }
    rr(ctx, x - w / 2, y - h, w, h, 0.8 * s);
    ctx.fillStyle = '#2F3237';
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(x - w / 2, y - h, w, 0.7 * s);
    // pellicola lucida
    ctx.fillStyle = 'rgba(235,245,255,0.18)';
    rr(ctx, x - w / 2, y - h - 2.8 * s, w, 2.9 * s, 0.8 * s);
    ctx.fill();
    if (!o.back) {
      ctx.fillStyle = '#F4EFE3';
      rr(ctx, x + w * 0.12, y - h * 0.86, w * 0.3, h * 0.7, 0.3 * s);
      ctx.fill();
      ctx.fillStyle = '#B0463A';
      ctx.fillRect(x + w * 0.15, y - h * 0.66, w * 0.24, h * 0.12);
    }
  },
  /** Vaschetta di champignon: cappelli chiari sopra il bordo. */
  funghi(ctx, x, y, s, o) {
    const w = 15 * s;
    const h = 4.2 * s;
    base(ctx, x, y, w, s);
    const caps = [[-0.33, 0.9], [-0.05, 1.05], [0.25, 0.95], [-0.2, 0.7], [0.1, 0.75], [0.36, 0.7]];
    caps.forEach(([dx, k], i) => {
      const cx = x + dx * w;
      const cy = y - h - (i > 2 ? 2.4 : 1.4) * s;
      ctx.fillStyle = i > 2 ? '#D8C8AE' : '#E9DCC6';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 2.8 * s * k, 2.4 * s * k, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = 'rgba(120,90,60,0.22)';
      ctx.fillRect(cx - 2.8 * s * k, cy - 0.2 * s, 5.6 * s * k, 0.5 * s);
    });
    rr(ctx, x - w / 2, y - h, w, h, 0.7 * s);
    ctx.fillStyle = '#3F6FA8';
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(x - w / 2, y - h, w, 0.6 * s);
    if (!o.back) {
      ctx.fillStyle = '#F4EFE3';
      rr(ctx, x - w * 0.2, y - h * 0.8, w * 0.4, h * 0.56, 0.3 * s);
      ctx.fill();
    }
  },
  parmigiano(ctx, x, y, s) {
    const w = 11 * s;
    const h = 6.5 * s;
    base(ctx, x, y, w, s);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x + w / 2, y);
    ctx.lineTo(x + w / 2, y - h);
    ctx.lineTo(x - w * 0.1, y - h * 0.35);
    ctx.closePath();
    ctx.fillStyle = '#F1DC9C';
    ctx.fill();
    ctx.fillStyle = '#C89A4A';
    ctx.fillRect(x + w / 2 - 1.2 * s, y - h, 1.2 * s, h);
    ctx.fillStyle = 'rgba(200,160,80,0.35)';
    for (let i = 0; i < 6; i++) {
      ell(ctx, x + (i * 0.13 - 0.1) * w, y - (0.15 + (i % 3) * 0.12) * h, 0.35 * s, 0.25 * s);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(235,245,255,0.16)';
    ctx.fillRect(x - w / 2, y - h, w, h);
  },
  mozzarella(ctx, x, y, s, o) {
    const w = 9 * s;
    const h = 7.4 * s;
    base(ctx, x, y, w, s);
    ctx.fillStyle = 'rgba(232,240,246,0.95)';
    ell(ctx, x, y - h * 0.45, w / 2, h * 0.5);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ell(ctx, x - w * 0.05, y - h * 0.45, w * 0.32, h * 0.3);
    ctx.fill();
    ctx.fillStyle = 'rgba(232,240,246,0.95)';
    ctx.beginPath();
    ctx.moveTo(x - 1.2 * s, y - h * 0.9);
    ctx.lineTo(x + 1.2 * s, y - h * 0.9);
    ctx.lineTo(x + 0.6 * s, y - h - 1.6 * s);
    ctx.lineTo(x - 0.6 * s, y - h - 1.6 * s);
    ctx.fill();
    if (!o.back) {
      ctx.fillStyle = '#3E7CC0';
      ctx.fillRect(x - w * 0.3, y - h * 0.3, w * 0.6, h * 0.14);
    }
  },
  prosciutto(ctx, x, y, s, o) {
    for (let k = 0; k < 2; k++) {
      const yy = y - k * 2.3 * s;
      const w = 15 * s;
      const h = 2.2 * s;
      if (k === 0) base(ctx, x, y, w, s);
      rr(ctx, x - w / 2, yy - h, w, h, 0.5 * s);
      ctx.fillStyle = '#F0F2F0';
      ctx.fill();
      ctx.fillStyle = '#E79A96';
      rr(ctx, x - w * 0.46, yy - h * 0.92, w * 0.92, h * 0.6, 0.4 * s);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 0; i < 4; i++) ctx.fillRect(x - w * 0.4 + i * w * 0.22, yy - h * 0.8, w * 0.1, h * 0.12);
      if (!o.back && k === 1) {
        ctx.fillStyle = '#2E6A4E';
        ctx.fillRect(x - w * 0.12, yy - h * 0.98, w * 0.24, h * 0.22);
      }
    }
  },
  /** Confezione di uova aperta: sei gusci visibili dall'alto. */
  uova(ctx, x, y, s) {
    const w = 21 * s;
    const h = 4.2 * s;
    base(ctx, x, y, w, s);
    for (let i = 0; i < 6; i++) {
      const cx = x - w * 0.41 + i * w * 0.164;
      ctx.fillStyle = i % 2 ? '#E9CFA9' : '#F1DCBC';
      ell(ctx, cx, y - h - 0.9 * s, 1.75 * s, 2.3 * s);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ell(ctx, cx - 0.5 * s, y - h - 1.8 * s, 0.5 * s, 0.7 * s);
      ctx.fill();
    }
    rr(ctx, x - w / 2, y - h, w, h, 0.8 * s);
    ctx.fillStyle = '#B7B3A8';
    ctx.fill();
    ctx.strokeStyle = 'rgba(80,76,66,0.3)';
    ctx.lineWidth = 0.3 * s;
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(x - w / 2 + (i * w) / 6, y - h);
      ctx.lineTo(x - w / 2 + (i * w) / 6, y - h * 0.4);
      ctx.stroke();
    }
    shadeBox(ctx, x - w / 2, y - h, w, h);
  },
  pomodoro(ctx, x, y, s) {
    const r = 3.3 * s;
    base(ctx, x, y, r * 2, s);
    ctx.fillStyle = '#D9402F';
    ell(ctx, x, y - r * 0.95, r, r * 0.92);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ell(ctx, x - r * 0.35, y - r * 1.35, r * 0.25, r * 0.18);
    ctx.fill();
    ctx.fillStyle = '#4E8A3A';
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.5;
      ell(ctx, x + Math.cos(a) * r * 0.22, y - r * 1.8 + Math.sin(a) * r * 0.1, r * 0.22, r * 0.08, a);
      ctx.fill();
    }
  },
  zucchina(ctx, x, y, s) {
    const w = 21 * s;
    const h = 4.2 * s;
    base(ctx, x, y, w, s);
    rr(ctx, x - w / 2, y - h, w, h, h / 2);
    ctx.fillStyle = '#3F7A3A';
    ctx.fill();
    ctx.strokeStyle = 'rgba(190,220,150,0.45)';
    ctx.lineWidth = 0.35 * s;
    for (const k of [0.32, 0.55, 0.75]) {
      ctx.beginPath();
      ctx.moveTo(x - w * 0.42, y - h * k);
      ctx.lineTo(x + w * 0.42, y - h * k);
      ctx.stroke();
    }
    ctx.fillStyle = '#7A6A3A';
    rr(ctx, x + w / 2 - 0.6 * s, y - h * 0.68, 1.8 * s, h * 0.36, 0.4 * s);
    ctx.fill();
  },
  peperone(ctx, x, y, s, o) {
    const w = 7.5 * s;
    const h = 7.6 * s;
    base(ctx, x, y, w, s);
    ctx.fillStyle = o.col ?? '#D9362B';
    rr(ctx, x - w / 2, y - h, w, h, 2.6 * s);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(x - 0.3 * s, y - h * 0.9, 0.6 * s, h * 0.8);
    ctx.fillStyle = 'rgba(255,255,255,0.32)';
    ell(ctx, x - w * 0.25, y - h * 0.7, w * 0.08, h * 0.2);
    ctx.fill();
    ctx.fillStyle = '#4E7A33';
    rr(ctx, x - 0.7 * s, y - h - 1.4 * s, 1.4 * s, 1.8 * s, 0.4 * s);
    ctx.fill();
  },
  lattuga(ctx, x, y, s) {
    const w = 15 * s;
    const h = 11 * s;
    base(ctx, x, y, w, s);
    const cols = ['#6FA64A', '#8CBF5A', '#5D9440', '#A4CF6E'];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI;
      ctx.fillStyle = cols[i % 4];
      ell(ctx, x + Math.cos(a) * w * 0.28, y - h * 0.42 - Math.sin(a) * h * 0.18, w * 0.24, h * 0.36, a - Math.PI / 2);
      ctx.fill();
    }
    ctx.fillStyle = '#C6E09A';
    ell(ctx, x, y - h * 0.5, w * 0.16, h * 0.24);
    ctx.fill();
  },
  limone(ctx, x, y, s) {
    base(ctx, x, y, 6.4 * s, s);
    ctx.fillStyle = '#F2D24B';
    ell(ctx, x, y - 2.5 * s, 3.2 * s, 2.5 * s);
    ctx.fill();
    ell(ctx, x + 3.2 * s, y - 2.5 * s, 0.6 * s, 0.5 * s);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ell(ctx, x - 1.2 * s, y - 3.4 * s, 0.9 * s, 0.4 * s);
    ctx.fill();
  },
  succo(ctx, x, y, s) {
    drawProduct(ctx, 'succo', x, y, s);
  },
  carote(ctx, x, y, s) {
    drawProduct(ctx, 'carote', x, y, s);
  },
  acqua(ctx, x, y, s) {
    drawProduct(ctx, 'acqua', x, y, s);
  },
  broccolo(ctx, x, y, s) {
    drawProduct(ctx, 'broccolo', x, y, s);
  },
};

/** Disegna un alimento; `dim` 0..1 lo scurisce (fila di dietro, meno luce). */
export function food(ctx, kind, x, y, s, o = {}) {
  ctx.save();
  if (o.dim) ctx.filter = `brightness(${1 - 0.3 * o.dim}) saturate(${1 - 0.2 * o.dim})`;
  FOOD[kind](ctx, x, y, s, o);
  ctx.restore();
}
