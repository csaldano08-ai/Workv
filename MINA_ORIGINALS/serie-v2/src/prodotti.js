/**
 * Prodotti della serie V2: quelli dell'EP02 (stesse forme e colori) più la verdura delle liste vere di Mina
 * (cavolo nero, spinaci, limoni, carciofi, peperoncino). Disegno 2D per i campi medi e i dettagli dall'alto; per le
 * prese in primo piano le confezioni diventano scatole 3D con la stessa grafica sulla faccia (`pacco3`).
 */
import { PROD, drawProduct, SUP } from '../../episodio-02/src/super.js';
import { rr, W, H } from '../../episodio-02/src/kit2.js';
import { box3 } from './oggetti3d.js';

export const PROD2 = {
  ...PROD,
  cavolo: { w: 13, h: 30, prezzo: 1.6, nome: 'Cavolo nero' },
  spinaci: { w: 16, h: 21, prezzo: 1.89, nome: 'Spinaci freschi' },
  limone: { w: 7.5, h: 8.5, prezzo: 0.4, nome: 'Limone' },
  carciofo: { w: 9.5, h: 12, prezzo: 0.9, nome: 'Carciofi' },
  peperoncino: { w: 4, h: 11, prezzo: 0.79, nome: 'Peperoncino' },
};

const ell = (ctx, x, y, rx, ry, r = 0) => {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), r, 0, Math.PI * 2);
};

/** Come `drawProduct` (base al centro in x, y; s px/cm; rotazione attorno al baricentro), con i prodotti nuovi. */
export function prodotto(ctx, kind, x, y, s, rot = 0, opts = {}) {
  const p = PROD2[kind];
  if (PROD[kind]) return drawProduct(ctx, kind, x, y, s, rot, opts);
  const w = p.w * s;
  const h = p.h * s;
  ctx.save();
  ctx.translate(x, y - h / 2);
  ctx.rotate(rot);
  ctx.translate(0, h / 2);
  switch (kind) {
    case 'cavolo': {
      // mazzo di foglie lunghe e bollose, verde scurissimo, legate con un elastico
      ctx.fillStyle = '#6E8A4E';
      for (let i = -1; i <= 1; i++) {
        rr(ctx, i * 1.1 * s - 0.5 * s, -h * 0.32, 1 * s, h * 0.32, 0.4 * s);
        ctx.fill();
      }
      const leaves = [[-0.28, -0.1], [0.26, 0.12], [-0.06, -0.02], [0.08, 0.05]];
      for (const [dx, a] of leaves) {
        ctx.save();
        ctx.translate(dx * w * 0.5, -h * 0.3);
        ctx.rotate(a);
        ell(ctx, 0, -h * 0.34, w * 0.27, h * 0.36);
        ctx.fillStyle = '#25402C';
        ctx.fill();
        ctx.strokeStyle = 'rgba(120,150,110,0.55)';
        ctx.lineWidth = 0.3 * s;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -h * 0.66);
        ctx.stroke();
        ctx.fillStyle = 'rgba(80,110,80,0.45)';
        for (let k = 0; k < 6; k++) {
          ell(ctx, ((k % 2) - 0.5) * w * 0.22, -h * (0.12 + k * 0.09), 0.9 * s, 0.6 * s);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.fillStyle = '#C9453A';
      rr(ctx, -w * 0.22, -h * 0.27, w * 0.44, 1 * s, 0.4 * s);
      ctx.fill();
      break;
    }
    case 'spinaci': {
      // vaschetta/busta trasparente con foglie, etichetta verde chiaro
      rr(ctx, -w / 2, -h, w, h, 1.6 * s);
      ctx.fillStyle = 'rgba(222,236,214,0.95)';
      ctx.fill();
      ctx.save();
      ctx.clip();
      for (let k = 0; k < 14; k++) {
        const fx = ((k * 37) % 13) / 13 - 0.5;
        const fy = ((k * 53) % 11) / 11;
        ell(ctx, fx * w * 0.9, -h * (0.12 + fy * 0.62), 2.4 * s, 1.5 * s, k * 0.7);
        ctx.fillStyle = k % 3 ? '#3F7A3A' : '#5E9A4C';
        ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = '#F4F1E6';
      rr(ctx, -w * 0.42, -h * 0.98, w * 0.84, h * 0.2, 0.8 * s);
      ctx.fill();
      if (w > 26) {
        ctx.fillStyle = '#2F6B3A';
        ctx.font = `800 ${1.8 * s}px Nunito, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('SPINACI', 0, -h * 0.88, w * 0.8);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(-w * 0.36, -h * 0.7, w * 0.08, h * 0.6);
      break;
    }
    case 'limone': {
      ell(ctx, 0, -h / 2, w / 2, h / 2, 0.15);
      ctx.fillStyle = '#F2C230';
      ctx.fill();
      ell(ctx, w * 0.47, -h * 0.55, 0.9 * s, 0.7 * s);
      ctx.fill();
      ell(ctx, -w * 0.12, -h * 0.66, w * 0.18, h * 0.12, -0.4);
      ctx.fillStyle = 'rgba(255,250,210,0.7)';
      ctx.fill();
      ell(ctx, w * 0.1, -h * 0.3, w * 0.34, h * 0.2);
      ctx.fillStyle = 'rgba(200,140,20,0.22)';
      ctx.fill();
      break;
    }
    case 'carciofo': {
      ctx.fillStyle = '#6F8B4A';
      rr(ctx, -0.6 * s, -h * 0.3, 1.2 * s, h * 0.3, 0.4 * s);
      ctx.fill();
      for (let r = 0; r < 4; r++) {
        for (let i = -2; i <= 2; i++) {
          if (Math.abs(i) > 2 - (r === 3 ? 1 : 0)) continue;
          ell(ctx, i * w * 0.15 * (1 - r * 0.14), -h * (0.36 + r * 0.15), w * 0.2, h * 0.14, i * 0.3);
          ctx.fillStyle = r % 2 ? '#7E9A55' : '#5E7D42';
          ctx.fill();
          ctx.fillStyle = 'rgba(120,70,110,0.35)';
          ell(ctx, i * w * 0.15 * (1 - r * 0.14), -h * (0.31 + r * 0.15), w * 0.08, h * 0.04);
          ctx.fill();
        }
      }
      break;
    }
    case 'peperoncino': {
      ctx.strokeStyle = '#4E7A3A';
      ctx.lineWidth = 0.7 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -h);
      ctx.quadraticCurveTo(0.8 * s, -h * 0.95, 0.4 * s, -h * 0.84);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-w * 0.45, -h * 0.84);
      ctx.quadraticCurveTo(w * 0.6, -h * 0.9, w * 0.3, -h * 0.45);
      ctx.quadraticCurveTo(0, 0, -w * 0.15, -h * 0.02);
      ctx.quadraticCurveTo(-w * 0.1, -h * 0.4, -w * 0.45, -h * 0.84);
      ctx.fillStyle = '#C8352B';
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ell(ctx, -w * 0.05, -h * 0.62, 0.35 * s, h * 0.12, 0.3);
      ctx.fill();
      break;
    }
  }
  if (opts.dim) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = `rgba(30,20,20,${opts.dim})`;
    ctx.fillRect(-w, -h - 3 * s, w * 2, h + 4 * s);
  }
  ctx.restore();
  return { w: p.w, h: p.h };
}

/**
 * Cestello del carrello dall'alto (come `topBasket` dell'EP02, stessa rete e stesso manico) con i prodotti V2.
 * `items` = [{ kind, x, y, rot, drop, alpha }] in 0..1 del cestello.
 */
export function cestello(ctx, cx, cy, s, items, opts = {}) {
  const w = 56 * s;
  const h = 86 * s;
  ctx.save();
  ctx.fillStyle = opts.floor ?? '#DCD2C1';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(150,130,105,0.25)';
  ctx.lineWidth = 3;
  for (let i = -4; i < 12; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 180 + (opts.floorShift ?? 0), 0);
    ctx.lineTo(i * 180 - 400 + (opts.floorShift ?? 0), H);
    ctx.stroke();
  }
  rr(ctx, cx - w / 2, cy - h / 2, w, h, 3 * s);
  ctx.fillStyle = 'rgba(120,116,110,0.18)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,146,140,0.7)';
  ctx.lineWidth = 0.5 * s;
  for (let i = 1; i < 10; i++) {
    ctx.beginPath();
    ctx.moveTo(cx - w / 2 + (w * i) / 10, cy - h / 2);
    ctx.lineTo(cx - w / 2 + (w * i) / 10, cy + h / 2);
    ctx.stroke();
  }
  for (let i = 1; i < 16; i++) {
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, cy - h / 2 + (h * i) / 16);
    ctx.lineTo(cx + w / 2, cy - h / 2 + (h * i) / 16);
    ctx.stroke();
  }
  const g = ctx.createRadialGradient(cx, cy, 10 * s, cx, cy, 60 * s);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(40,30,20,0.18)');
  ctx.fillStyle = g;
  rr(ctx, cx - w / 2, cy - h / 2, w, h, 3 * s);
  ctx.fill();
  for (const it of items) {
    const p = PROD2[it.kind];
    const d = it.drop ?? 0;
    const k = 1 + 0.35 * d;
    ctx.save();
    if (d > 0) ctx.filter = `blur(${(d * 6).toFixed(1)}px)`;
    ctx.globalAlpha = it.alpha ?? 1;
    const px = cx + (it.x - 0.5) * w;
    const py0 = cy + (it.y - 0.5) * h;
    if (d < 0.05) {
      ctx.save();
      ctx.filter = 'blur(6px)';
      ctx.fillStyle = 'rgba(30,20,10,0.22)';
      ctx.beginPath();
      ctx.ellipse(px + 4 * s, py0 + 4 * s, p.w * 0.5 * s, p.h * 0.45 * s, it.rot ?? 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    prodotto(ctx, it.kind, px, py0 + (p.h * s * k) / 2, s * k, it.rot ?? 0);
    ctx.restore();
  }
  ctx.strokeStyle = SUP.metalLight;
  ctx.lineWidth = 2.6 * s;
  rr(ctx, cx - w / 2 - 3 * s, cy - h / 2 - 3 * s, w + 6 * s, h + 6 * s, 4 * s);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120,116,110,0.5)';
  ctx.lineWidth = 0.6 * s;
  ctx.stroke();
  ctx.strokeStyle = '#D4483B';
  ctx.lineWidth = 4 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - w / 2 + 4 * s, cy + h / 2 + 9 * s);
  ctx.lineTo(cx + w / 2 - 4 * s, cy + h / 2 + 9 * s);
  ctx.stroke();
  ctx.restore();
}

/**
 * Confezione 3D (scatola) con la grafica del prodotto sulla faccia davanti: `half` in cm. Restituisce la funzione
 * di disegno; la forma per i contatti si fa con `oggetto({ forma: 'box', half, round }, M)`.
 */
export function pacco3(R, P, M, kind, half, colori = {}) {
  const [hx, hy] = half;
  const front = (ctx, w, h) => {
    ctx.save();
    // la grafica dell'EP02 è disegnata con la base in basso al centro: qui 1 unità = 1 cm della faccia
    const p = PROD2[kind];
    ctx.scale(w / p.w, h / p.h);
    prodotto(ctx, kind, p.w / 2, p.h, 1, 0);
    ctx.restore();
  };
  const c = colori.lato ?? '#2A5390';
  box3(R, P, M, half, { pz: front, nz: colori.retro ?? c, px: c, nx: c, py: colori.sopra ?? c, ny: c });
  void hx;
  void hy;
}
