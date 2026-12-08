/**
 * Supermercato riutilizzabile (EP02 e successivi). Misure di scena in centimetri: X orizzontale, Y altezza da terra.
 * Tutto è disegnato in codice nello stile `mina-cinematic-slice-of-life`: forme morbide, una luce per forma,
 * nessun contorno nero, nessun marchio reale (confezioni di fantasia con nomi generici).
 *
 * Contenuto: prodotti (`PROD`, `drawProduct`), scaffali di fondo (`buildAisle`), testata delle offerte vista di lato
 * (`drawPromo`), banco della verdura (`drawProduce`), carrello (`drawCart`, ruote che girano per distanza / raggio),
 * porte automatiche (`drawDoors`), cassa (`drawCheckout`: nastro, scanner, display, stampante, scontrino), borse.
 */
import { rr, vgrad, glow, rand, makeLayer, baseMap, W, H, lerp, clamp } from './kit2.js';

export const SUP = {
  floor: '#E8E0D2',
  floorLine: 'rgba(150,130,105,0.22)',
  wall: '#EFE7DA',
  wallLow: '#E2D6C4',
  metal: '#CFCBC4',
  metalDark: '#A9A49C',
  metalLight: '#ECE9E4',
  lip: '#B9A88E',
  tag: '#FFFFFF',
  offer: '#F6C945',
  offerRed: '#D4483B',
  ceiling: '#F6F1E8',
};

// ─────────────────────────────── prodotti ───────────────────────────────

/**
 * Prodotti di fantasia: dimensioni (cm, vista di fronte) e prezzo plausibile (€). Il nome è generico, mai un marchio.
 */
export const PROD = {
  biscotti: { w: 22, h: 15, prezzo: 1.99, nome: 'Biscotti' },
  patatine: { w: 19, h: 27, prezzo: 1.49, nome: 'Patatine' },
  bibita: { w: 9, h: 32, prezzo: 1.09, nome: 'Bibita' },
  cioccolato: { w: 17, h: 8, prezzo: 1.79, nome: 'Cioccolato' },
  cereali: { w: 20, h: 29, prezzo: 2.89, nome: 'Cereali' },
  merendine: { w: 21, h: 14, prezzo: 2.49, nome: 'Merendine' },
  succo: { w: 9, h: 21, prezzo: 1.39, nome: 'Succo' },
  cracker: { w: 18, h: 12, prezzo: 1.29, nome: 'Cracker' },
  pasta: { w: 12, h: 20, prezzo: 0.99, nome: 'Pasta di semola' },
  broccolo: { w: 16, h: 17, prezzo: 1.32, nome: 'Broccolo' },
  carote: { w: 14, h: 22, prezzo: 0.89, nome: 'Carote' },
  acqua: { w: 9, h: 31, prezzo: 0.39, nome: 'Acqua' },
};

const ell = (ctx, x, y, rx, ry, r = 0) => {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), r, 0, Math.PI * 2);
};

/**
 * Disegna un prodotto con la base al centro in (x, y) pixel, `s` pixel per centimetro, ruotato di `rot` radianti
 * attorno al baricentro. `opts.side` = vista di lato (confezione più stretta), `opts.dim` = 0..1 scurisce (ombra).
 */
export function drawProduct(ctx, kind, x, y, s, rot = 0, opts = {}) {
  const p = PROD[kind];
  const w = (opts.side ? Math.max(5, p.w * 0.45) : p.w) * s;
  const h = p.h * s;
  ctx.save();
  ctx.translate(x, y - h / 2);
  ctx.rotate(rot);
  ctx.translate(0, h / 2);
  const box = (fill, r = 1.2) => {
    rr(ctx, -w / 2, -h, w, h, r * s);
    ctx.fillStyle = fill;
    ctx.fill();
  };
  const shade = () => {
    // una luce per forma: lato in luce a sinistra in alto, ombra morbida a destra
    const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    g.addColorStop(0, 'rgba(255,255,255,0.16)');
    g.addColorStop(0.55, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(40,20,10,0.16)');
    ctx.fillStyle = g;
    ctx.fill();
  };
  const label = (text, cy, size, color, bold = 800) => {
    if (opts.side || w < 26) return;
    ctx.fillStyle = color;
    ctx.font = `${bold} ${size * s}px Nunito, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, cy, w * 0.86);
  };
  switch (kind) {
    case 'biscotti': {
      box('#E9A23B', 1.4);
      shade();
      if (!opts.side) {
        ctx.fillStyle = '#F7E3B8';
        rr(ctx, -w * 0.42, -h * 0.62, w * 0.84, h * 0.4, 1.6 * s);
        ctx.fill();
        for (let i = 0; i < 3; i++) {
          ell(ctx, (-0.24 + i * 0.24) * w, -h * 0.42, 2.6 * s, 2.6 * s);
          ctx.fillStyle = '#B9762E';
          ctx.fill();
          ctx.fillStyle = '#7A4A22';
          for (let k = 0; k < 3; k++) {
            ell(ctx, (-0.24 + i * 0.24) * w + (k - 1) * 0.9 * s, -h * 0.42 + ((k % 2) - 0.4) * 0.9 * s, 0.35 * s, 0.35 * s);
            ctx.fill();
          }
        }
        label('BISCOTTI', -h * 0.82, 2.4, '#5A2E12');
      }
      break;
    }
    case 'patatine': {
      // busta a cuscino
      ctx.beginPath();
      ctx.moveTo(-w / 2, -h + 1.2 * s);
      ctx.quadraticCurveTo(0, -h - 0.8 * s, w / 2, -h + 1.2 * s);
      ctx.quadraticCurveTo(w / 2 + 1.4 * s, -h / 2, w / 2, -0.6 * s);
      ctx.quadraticCurveTo(0, 0.8 * s, -w / 2, -0.6 * s);
      ctx.quadraticCurveTo(-w / 2 - 1.4 * s, -h / 2, -w / 2, -h + 1.2 * s);
      ctx.fillStyle = '#D9443A';
      ctx.fill();
      shade();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (const yy of [-h + 1.6 * s, -1.6 * s]) {
        ctx.fillRect(-w / 2 + 0.6 * s, yy - 0.3 * s, w - 1.2 * s, 0.4 * s);
      }
      if (!opts.side) {
        ctx.fillStyle = '#F6C945';
        ell(ctx, 0, -h * 0.42, w * 0.32, h * 0.16);
        ctx.fill();
        for (let i = 0; i < 4; i++) {
          ell(ctx, (i - 1.5) * 2.6 * s, -h * 0.42 + ((i % 2) - 0.5) * 1.6 * s, 1.6 * s, 1.1 * s, 0.4 * i);
          ctx.fillStyle = '#F2D27A';
          ctx.fill();
        }
        label('PATATINE', -h * 0.74, 2.3, '#FFF4DC');
      }
      break;
    }
    case 'bibita':
    case 'acqua': {
      const liquid = kind === 'bibita' ? '#F08A24' : 'rgba(190,225,240,0.9)';
      ctx.beginPath();
      ctx.moveTo(-w * 0.18, -h);
      ctx.lineTo(w * 0.18, -h);
      ctx.lineTo(w * 0.2, -h * 0.86);
      ctx.quadraticCurveTo(w / 2, -h * 0.74, w / 2, -h * 0.6);
      ctx.lineTo(w / 2, -0.8 * s);
      ctx.quadraticCurveTo(w / 2, 0, w * 0.3, 0);
      ctx.lineTo(-w * 0.3, 0);
      ctx.quadraticCurveTo(-w / 2, 0, -w / 2, -0.8 * s);
      ctx.lineTo(-w / 2, -h * 0.6);
      ctx.quadraticCurveTo(-w / 2, -h * 0.74, -w * 0.2, -h * 0.86);
      ctx.closePath();
      ctx.fillStyle = liquid;
      ctx.fill();
      shade();
      ctx.fillStyle = kind === 'bibita' ? '#2E6FB0' : '#5FA8C9';
      ctx.fillRect(-w / 2, -h * 0.5, w, h * 0.2);
      ctx.fillStyle = kind === 'bibita' ? '#C9452E' : '#2F7EA4';
      rr(ctx, -w * 0.2, -h - 1.4 * s, w * 0.4, 1.6 * s, 0.4 * s);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(-w * 0.34, -h * 0.82, w * 0.08, h * 0.7);
      break;
    }
    case 'cioccolato': {
      box('#6B3E2E', 0.8);
      shade();
      if (!opts.side) {
        ctx.fillStyle = '#E8C9A0';
        ctx.fillRect(-w / 2, -h * 0.62, w, h * 0.24);
        label('CIOCCOLATO', -h * 0.5, 1.6, '#5A2E12');
      }
      break;
    }
    case 'cereali': {
      box('#4E7FC1', 1.2);
      shade();
      if (!opts.side) {
        ell(ctx, 0, -h * 0.36, w * 0.32, h * 0.13);
        ctx.fillStyle = '#F4F1EA';
        ctx.fill();
        for (let i = 0; i < 6; i++) {
          ell(ctx, (i - 2.5) * 1.8 * s, -h * 0.4 - (i % 2) * 0.8 * s, 1.1 * s, 0.8 * s);
          ctx.fillStyle = '#E3A64A';
          ctx.fill();
        }
        label('CEREALI', -h * 0.78, 2.6, '#FFFFFF');
      }
      break;
    }
    case 'merendine': {
      box('#F2B9C6', 1.2);
      shade();
      if (!opts.side) {
        for (let i = 0; i < 2; i++) {
          rr(ctx, (-0.38 + i * 0.4) * w, -h * 0.5, w * 0.36, h * 0.28, 1.2 * s);
          ctx.fillStyle = '#C98A4E';
          ctx.fill();
          ctx.fillStyle = '#FFF3E6';
          ctx.fillRect((-0.38 + i * 0.4) * w, -h * 0.4, w * 0.36, h * 0.06);
        }
        label('MERENDINE', -h * 0.8, 2.2, '#7A2E44');
      }
      break;
    }
    case 'succo': {
      box('#F5B13D', 0.8);
      shade();
      ctx.fillStyle = '#E2803A';
      ctx.beginPath();
      ctx.moveTo(-w / 2, -h);
      ctx.lineTo(0, -h - 2 * s);
      ctx.lineTo(w / 2, -h);
      ctx.closePath();
      ctx.fill();
      ell(ctx, 0, -h * 0.45, w * 0.26, w * 0.26);
      ctx.fillStyle = '#FBE3A8';
      ctx.fill();
      break;
    }
    case 'cracker': {
      box('#D7A954', 1);
      shade();
      if (!opts.side) {
        ctx.fillStyle = '#F2D38C';
        for (let i = 0; i < 3; i++) {
          rr(ctx, (-0.4 + i * 0.28) * w, -h * 0.55, w * 0.22, h * 0.3, 0.6 * s);
          ctx.fill();
        }
        label('CRACKER', -h * 0.8, 2, '#6B3E14');
      }
      break;
    }
    case 'pasta': {
      box('#2F5C9E', 1);
      shade();
      // finestrella con la pasta corta
      rr(ctx, -w * 0.34, -h * 0.6, w * 0.68, h * 0.32, 1 * s);
      ctx.fillStyle = '#F3D990';
      ctx.fill();
      ctx.strokeStyle = '#D8B45E';
      ctx.lineWidth = 0.35 * s;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc((-0.24 + i * 0.12) * w, -h * 0.44 + ((i % 2) - 0.5) * 1.2 * s, 0.9 * s, 0.4, 2.6);
        ctx.stroke();
      }
      if (!opts.side) {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 ${1.6 * s}px Nunito, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('PASTA', 0, -h * 0.8, w * 0.86);
        ctx.font = `700 ${1.1 * s}px Nunito, sans-serif`;
        ctx.fillText('di semola · 500 g', 0, -h * 0.17, w * 0.9);
      }
      break;
    }
    case 'broccolo': {
      ctx.fillStyle = '#5E8F45';
      rr(ctx, -w * 0.1, -h * 0.45, w * 0.2, h * 0.45, 1 * s);
      ctx.fill();
      const florets = [[0, -0.72, 0.34], [-0.26, -0.6, 0.27], [0.26, -0.6, 0.27], [-0.14, -0.84, 0.25], [0.15, -0.86, 0.24], [0, -0.5, 0.25]];
      for (const [fx, fy, fr] of florets) {
        ell(ctx, fx * w, fy * h, fr * w, fr * w * 0.9);
        ctx.fillStyle = '#3F7A3A';
        ctx.fill();
        ell(ctx, fx * w - fr * w * 0.25, fy * h - fr * w * 0.25, fr * w * 0.55, fr * w * 0.45);
        ctx.fillStyle = '#5E9A4C';
        ctx.fill();
      }
      break;
    }
    case 'carote': {
      // retina di carote
      ctx.beginPath();
      ctx.moveTo(-w * 0.35, -h * 0.88);
      ctx.quadraticCurveTo(-w * 0.62, -h * 0.4, -w * 0.4, 0);
      ctx.lineTo(w * 0.4, 0);
      ctx.quadraticCurveTo(w * 0.62, -h * 0.4, w * 0.35, -h * 0.88);
      ctx.closePath();
      ctx.fillStyle = '#E8792E';
      ctx.fill();
      shade();
      ctx.strokeStyle = 'rgba(200,90,30,0.6)';
      ctx.lineWidth = 0.3 * s;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 2 * s, -h * 0.86);
        ctx.lineTo(i * 2.4 * s + 2 * s, 0);
        ctx.stroke();
      }
      ctx.fillStyle = '#5E9A4C';
      for (let i = -1; i <= 1; i++) {
        ell(ctx, i * 2 * s, -h * 0.95, 1 * s, 2.4 * s, i * 0.4);
        ctx.fill();
      }
      ctx.fillStyle = '#F4EAD8';
      rr(ctx, -w * 0.38, -h * 0.94, w * 0.76, 1.4 * s, 0.6 * s);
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
  return { w: w / s, h: p.h };
}

// ─────────────────────────────── cartellini ───────────────────────────────

/** Cartellino del prezzo (bianco) o dell'offerta (giallo con il prezzo vecchio barrato). Centro in alto (x, y). */
export function priceTag(ctx, x, y, s, prezzo, offer = false, vecchio = null) {
  const w = (offer ? 13 : 8) * s;
  const h = (offer ? 7.5 : 4) * s;
  ctx.save();
  rr(ctx, x - w / 2, y, w, h, 0.8 * s);
  ctx.fillStyle = offer ? SUP.offer : SUP.tag;
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const txt = prezzo.toFixed(2).replace('.', ',') + ' €';
  if (offer) {
    ctx.fillStyle = SUP.offerRed;
    ctx.font = `800 ${1.6 * s}px Nunito, sans-serif`;
    ctx.fillText('OFFERTA', x, y + 1.7 * s);
    ctx.font = `800 ${2.5 * s}px Nunito, sans-serif`;
    ctx.fillText(txt, x, y + 4.4 * s);
    if (vecchio) {
      ctx.fillStyle = '#7A6A52';
      ctx.font = `700 ${1.1 * s}px Nunito, sans-serif`;
      const vt = vecchio.toFixed(2).replace('.', ',') + ' €';
      ctx.fillText(vt, x, y + 6.5 * s);
      const tw = ctx.measureText(vt).width;
      ctx.fillRect(x - tw / 2, y + 6.5 * s, tw, 0.18 * s);
    }
  } else {
    ctx.fillStyle = '#3B3E47';
    ctx.font = `800 ${1.7 * s}px Nunito, sans-serif`;
    ctx.fillText(txt, x, y + h / 2);
  }
  ctx.restore();
}

// ─────────────────────────────── scaffali di fondo ───────────────────────────────

const SHELF_Y = [12, 48, 84, 120, 156];
const ROW_KINDS = [
  ['acqua', 'bibita', 'succo'],
  ['pasta', 'cereali', 'cracker'],
  ['biscotti', 'merendine', 'cioccolato'],
  ['patatine', 'cracker', 'cereali'],
  ['biscotti', 'succo', 'merendine'],
];

/** Riempie una campata di scaffale (larghezza `bw` cm a partire da `X0`) con prodotti deterministici. */
function fillBay(ctx, m, X0, bw, seed, opts = {}) {
  for (let r = 0; r < SHELF_Y.length; r++) {
    const kinds = ROW_KINDS[(r + seed) % ROW_KINDS.length];
    const kind = kinds[Math.floor(rand(seed * 13 + r) * kinds.length)];
    const p = PROD[kind];
    const gap = 1.2;
    const n = Math.floor((bw - 4) / (p.w + gap));
    const pad = (bw - n * (p.w + gap)) / 2;
    for (let i = 0; i < n; i++) {
      if (opts.gaps && rand(seed * 97 + r * 7 + i) < 0.08) continue;
      const X = X0 + pad + i * (p.w + gap) + p.w / 2;
      drawProduct(ctx, kind, m.x(X), m.y(SHELF_Y[r]), m.S, 0, { dim: 0.06 + 0.04 * (r === 4) });
    }
    priceTag(ctx, m.x(X0 + bw / 2), m.y(SHELF_Y[r]) + 0.6 * m.S, m.S, p.prezzo);
  }
}

/**
 * Corsia: parete di fondo con scaffali a campate, soffitto con plafoniere, pavimento a piastrelle. Dipinta una volta
 * su un livello (con margini per la camera). `from..to` in cm, `shot` = inquadratura base del livello.
 */
export function buildAisle(shot0, from = -400, to = 400, opts = {}) {
  // gli scaffali stanno 30 cm dietro il piano dell'azione: la loro base è più alta sullo schermo del piano di Luca
  const shot = { ...shot0, gy: shot0.gy - (opts.back ?? 30) * shot0.S0 };
  const m0 = baseMap(shot);
  const extraL = Math.max(0, Math.ceil(-m0.x(from - 60)));
  const extraR = Math.max(0, Math.ceil(m0.x(to + 60) - W));
  return makeLayer((ctx) => {
    const m = baseMap(shot);
    const top = -260;
    const L0 = -260 - extraL;
    const LW = W + 520 + extraL + extraR;
    ctx.fillStyle = vgrad(ctx, top, m.y(0), [[0, SUP.ceiling], [0.25, SUP.wall], [1, SUP.wallLow]]);
    ctx.fillRect(L0, top, LW, m.y(0) + 260);
    // plafoniere
    for (let X = from; X <= to; X += 160) {
      const x = m.x(X);
      const y = m.y(300);
      rr(ctx, x - 60 * m.S, y, 120 * m.S, 6 * m.S, 2 * m.S);
      ctx.fillStyle = '#FFFDF6';
      ctx.fill();
      glow(ctx, x, y + 4 * m.S, 120 * m.S, 'rgba(255,248,225,0.7)', 0.5);
    }
    // insegna di reparto
    if (opts.sign) {
      const x = m.x(opts.signX ?? 0);
      const y = m.y(236);
      rr(ctx, x - 50 * m.S, y, 100 * m.S, 18 * m.S, 4 * m.S);
      ctx.fillStyle = opts.signColor ?? '#C9785A';
      ctx.fill();
      ctx.fillStyle = '#FFF8EE';
      ctx.font = `800 ${8 * m.S}px Nunito, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(opts.sign, x, y + 9.5 * m.S);
    }
    // scaffali
    const bw = 100;
    for (let X = from; X < to; X += bw) {
      const k = Math.round((X - from) / bw);
      // fondo dello scaffale
      ctx.fillStyle = '#DCD6CC';
      ctx.fillRect(m.x(X), m.y(196), bw * m.S, 196 * m.S);
      ctx.fillStyle = 'rgba(0,0,0,0.05)';
      ctx.fillRect(m.x(X), m.y(196), bw * m.S, 8 * m.S);
      fillBay(ctx, m, X, bw, k + (opts.seed ?? 0), { gaps: true });
      for (const y of SHELF_Y) {
        ctx.fillStyle = SUP.lip;
        ctx.fillRect(m.x(X), m.y(y), bw * m.S, 2.4 * m.S);
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        ctx.fillRect(m.x(X), m.y(y) + 2.4 * m.S, bw * m.S, 1.2 * m.S);
      }
      // montanti
      ctx.fillStyle = SUP.metal;
      ctx.fillRect(m.x(X) - 1.5 * m.S, m.y(200), 3 * m.S, 200 * m.S);
      ctx.fillStyle = SUP.metalDark;
      ctx.fillRect(m.x(X) + 0.6 * m.S, m.y(200), 0.9 * m.S, 200 * m.S);
    }
    ctx.fillStyle = SUP.metal;
    ctx.fillRect(m.x(from), m.y(200), (to - from) * m.S, 4 * m.S);
    floorTiles(ctx, m, 0, 140, L0, LW);
  }, 0, extraL, extraR);
}

/** Pavimento a piastrelle visto in leggera plongée (le righe si stringono verso il fondo). */
export function floorTiles(ctx, m, Yback = 0, depth = 140, L0 = -300, LW = W + 600) {
  const y0 = m.y(Yback);
  ctx.fillStyle = vgrad(ctx, y0, H + 300, [[0, '#DCD2C1'], [1, SUP.floor]]);
  ctx.fillRect(L0, y0, LW, H + 600);
  ctx.strokeStyle = SUP.floorLine;
  ctx.lineWidth = 2;
  for (let i = 1; i < 14; i++) {
    const y = y0 + Math.pow(i / 14, 1.6) * depth * m.S * 1.6;
    ctx.beginPath();
    ctx.moveTo(L0, y);
    ctx.lineTo(L0 + LW, y);
    ctx.stroke();
  }
  for (let i = Math.floor((L0 - W / 2) / (40 * m.S)) - 2; i <= Math.ceil((L0 + LW - W / 2) / (40 * m.S)) + 2; i++) {
    const x = W / 2 + i * 40 * m.S;
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(W / 2 + i * 40 * m.S * 1.9, y0 + depth * m.S * 1.6);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(L0, y0 - 2, LW, 6);
}

// ─────────────────────────────── testata delle offerte (di lato) ───────────────────────────────

/**
 * Testata di gondola con le offerte, vista di lato: la faccia guarda verso −X (verso Luca che arriva da sinistra).
 * `X` = faccia anteriore. `stock[ripiano]` = numero di confezioni ancora sullo scaffale (le prese spariscono qui).
 * Restituisce i punti di presa (cm) delle confezioni più vicine, per la cinematica inversa.
 */
export const PROMO = { depth: 46, shelves: [30, 70, 110, 150] };
export function drawPromo(ctx, m, X, stock, kinds = ['bibita', 'patatine', 'biscotti', 'cereali']) {
  const d = PROMO.depth;
  // fianco
  ctx.fillStyle = vgrad(ctx, m.y(190), m.y(0), [[0, '#E9E2D6'], [1, '#D8CFC0']]);
  ctx.fillRect(m.x(X), m.y(190), d * m.S, 190 * m.S);
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  ctx.fillRect(m.x(X) + (d - 4) * m.S, m.y(190), 4 * m.S, 190 * m.S);
  // cartello OFFERTE in alto
  rr(ctx, m.x(X - 6), m.y(214), (d + 12) * m.S, 22 * m.S, 3 * m.S);
  ctx.fillStyle = SUP.offer;
  ctx.fill();
  ctx.fillStyle = SUP.offerRed;
  ctx.font = `800 ${8.4 * m.S}px Nunito, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('OFFERTE', m.x(X + d / 2), m.y(203));
  const grabs = {};
  PROMO.shelves.forEach((y, r) => {
    const kind = kinds[r];
    const p = PROD[kind];
    const n = stock?.[r] ?? 3;
    // confezioni viste di lato, una dietro l'altra
    for (let i = n - 1; i >= 0; i--) {
      const Xp = X + 4 + i * (p.w * 0.45 + 1.4);
      drawProduct(ctx, kind, m.x(Xp + p.w * 0.22), m.y(y), m.S, 0, { side: true, dim: 0.04 * i });
    }
    grabs[r] = [X + 4 + (p.w * 0.45) / 2, y + p.h * 0.55];
    // ripiano e bordo con il cartellino
    ctx.fillStyle = SUP.lip;
    ctx.fillRect(m.x(X - 1.5), m.y(y), (d + 1.5) * m.S, 2.6 * m.S);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(m.x(X - 1.5), m.y(y) + 2.6 * m.S, (d + 1.5) * m.S, 1.2 * m.S);
    rr(ctx, m.x(X - 4), m.y(y) - 0.4 * m.S, 4 * m.S, 8 * m.S, 0.8 * m.S);
    ctx.fillStyle = SUP.offer;
    ctx.fill();
  });
  ctx.fillStyle = SUP.metal;
  ctx.fillRect(m.x(X) - 1.5 * m.S, m.y(192), 3 * m.S, 192 * m.S);
  return grabs;
}

// ─────────────────────────────── banco della verdura ───────────────────────────────

/** Banco della verdura (di fronte): cassette inclinate con broccoli e carote. Restituisce le prese. */
export function drawProduce(ctx, m, X, taken = {}) {
  const crates = [
    { kind: 'broccolo', X: X - 34, n: 6 },
    { kind: 'carote', X: X + 34, n: 5 },
  ];
  // mobile
  rr(ctx, m.x(X - 74), m.y(84), 148 * m.S, 84 * m.S, 3 * m.S);
  ctx.fillStyle = '#B98C62';
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.1)';
  for (let i = 0; i < 6; i++) ctx.fillRect(m.x(X - 74), m.y(78 - i * 13), 148 * m.S, 1.2 * m.S);
  const grabs = {};
  for (const c of crates) {
    const p = PROD[c.kind];
    rr(ctx, m.x(c.X - 32), m.y(104), 64 * m.S, 22 * m.S, 2 * m.S);
    ctx.fillStyle = '#D6B48A';
    ctx.fill();
    const n = c.n - (taken[c.kind] ?? 0);
    for (let i = 0; i < n; i++) {
      const row = i < 3 ? 0 : 1;
      const col = row ? i - 3 : i;
      const Xp = c.X - 20 + col * 20 + row * 10;
      drawProduct(ctx, c.kind, m.x(Xp), m.y(92 + row * 6), m.S, (rand(i + c.X) - 0.5) * 0.3);
    }
    grabs[c.kind] = [c.X - 20 + 10 + 10 * ((n - 1) % 3 === 0 ? 0 : 1), 100];
    rr(ctx, m.x(c.X - 32), m.y(84), 64 * m.S, 8 * m.S, 1.4 * m.S);
    ctx.fillStyle = '#C79D6E';
    ctx.fill();
    priceTag(ctx, m.x(c.X), m.y(82), m.S, p.prezzo);
  }
  return grabs;
}

// ─────────────────────────────── carrello ───────────────────────────────

/** Misure del carrello (cm). Il manico è all'origine; il cestello si allunga verso `dir`. */
export const CART = { handleY: 100, basketTop: 92, basketBot: 50, len: 86, lenBot: 66, wheelR: 6, wheelA: 10, wheelB: 76 };

/**
 * Carrello visto di lato. `X` = manico, `dir` = ±1 verso dove punta, `dist` = strada percorsa (cm) → rotazione delle
 * ruote = dist / raggio. `contents` = [{ kind, slot }]: i prodotti dentro, disegnati tra la rete posteriore e quella
 * anteriore. Le parti si disegnano in due tempi: `part: 'back'` (rete di fondo e prodotti) e `part: 'front'`.
 */
export function drawCart(ctx, m, X, dir, dist, contents = [], part = 'all', opts = {}) {
  const C = CART;
  const x = (dx) => m.x(X + dir * dx);
  const y = (Y) => m.y(Y);
  const S = m.S;
  const back = part === 'all' || part === 'back';
  const front = part === 'all' || part === 'front';
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (back) {
    // ombra a terra
    ctx.save();
    ctx.filter = 'blur(6px)';
    ctx.fillStyle = 'rgba(30,34,51,0.16)';
    ell(ctx, x(C.len / 2), y(0), (C.len / 2 + 6) * S, 3.4 * S);
    ctx.fill();
    ctx.restore();
    // ruote (con raggi che girano: la rotazione segue la strada fatta)
    const rot = (dist / C.wheelR) * dir;
    for (const wx of [C.wheelA, C.wheelB]) {
      const cx = x(wx);
      const cy = y(C.wheelR);
      ctx.fillStyle = '#3A3C44';
      ell(ctx, cx, cy, C.wheelR * S, C.wheelR * S);
      ctx.fill();
      ctx.fillStyle = '#8C8F98';
      ell(ctx, cx, cy, C.wheelR * 0.45 * S, C.wheelR * 0.45 * S);
      ctx.fill();
      ctx.strokeStyle = '#5B5E66';
      ctx.lineWidth = 0.8 * S;
      for (let k = 0; k < 3; k++) {
        const a = rot + (k * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * C.wheelR * 0.8 * S, cy + Math.sin(a) * C.wheelR * 0.8 * S);
        ctx.stroke();
      }
      // forcella
      ctx.strokeStyle = SUP.metalDark;
      ctx.lineWidth = 1.6 * S;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx, y(16));
      ctx.stroke();
    }
    // telaio inferiore e ripiano basso
    ctx.strokeStyle = SUP.metalDark;
    ctx.lineWidth = 2 * S;
    ctx.beginPath();
    ctx.moveTo(x(2), y(16));
    ctx.lineTo(x(C.wheelB + 6), y(16));
    ctx.stroke();
    ctx.lineWidth = 1.6 * S;
    ctx.beginPath();
    ctx.moveTo(x(4), y(16));
    ctx.lineTo(x(8), y(C.basketBot));
    ctx.moveTo(x(C.wheelB), y(16));
    ctx.lineTo(x(C.lenBot), y(C.basketBot));
    ctx.stroke();
    // rete di fondo (più chiara, dietro i prodotti)
    basketNet(ctx, x, y, S, 'rgba(150,146,140,0.55)', 0.5);
    // prodotti dentro: slot ordinati, i più bassi prima
    for (const it of contents) {
      const s = SLOTS[it.slot % SLOTS.length];
      const lift = it.lift ?? 0;
      const Xp = it.at ? it.at[0] : X + dir * s[0];
      const Yp = it.at ? it.at[1] : C.basketBot + 2 + s[1] + lift;
      drawProduct(ctx, it.kind, m.x(Xp), m.y(Yp), S, (it.rot ?? s[2]) * dir, { dim: 0.04 });
    }
  }
  if (front) {
    basketNet(ctx, x, y, S, 'rgba(206,202,196,0.95)', 1);
  }
  // serie V2: `opts.manico === false` lascia il manico a chi disegna le mani (presa a cinque dita attorno alla barra)
  if (front && opts.manico !== false) {
    // manico
    ctx.strokeStyle = SUP.metalDark;
    ctx.lineWidth = 2.2 * S;
    ctx.beginPath();
    ctx.moveTo(x(0), y(C.handleY));
    ctx.lineTo(x(6), y(C.basketTop));
    ctx.stroke();
    ctx.strokeStyle = '#D4483B';
    ctx.lineWidth = 3.6 * S;
    ctx.beginPath();
    ctx.moveTo(x(-1), y(C.handleY + 0.6));
    ctx.lineTo(x(1.5), y(C.handleY - 0.6));
    ctx.stroke();
  }
  ctx.restore();
}

/** Slot dei prodotti nel cestello: [distanza dal manico, altezza sul fondo, rotazione]. */
const SLOTS = [
  [22, 0, -0.05], [44, 0, 0.04], [64, 0, -0.08], [32, 14, 0.12], [54, 12, -0.1], [74, 6, 0.06],
  [18, 26, 0.18], [40, 24, -0.15], [62, 22, 0.1], [28, 36, -0.2], [50, 34, 0.14], [70, 30, -0.06],
  [36, 44, 0.22], [58, 42, -0.18], [46, 50, 0.08], [24, 46, -0.1],
];

function basketNet(ctx, x, y, S, color, w) {
  const C = CART;
  ctx.strokeStyle = color;
  ctx.lineWidth = w * S;
  // contorno trapezio
  ctx.beginPath();
  ctx.moveTo(x(6), y(C.basketTop));
  ctx.lineTo(x(C.len), y(C.basketTop));
  ctx.lineTo(x(C.lenBot), y(C.basketBot));
  ctx.lineTo(x(8), y(C.basketBot));
  ctx.closePath();
  ctx.stroke();
  ctx.lineWidth = w * 0.55 * S;
  for (let k = 1; k < 14; k++) {
    const f = k / 14;
    ctx.beginPath();
    ctx.moveTo(x(lerp(6, C.len, f)), y(C.basketTop));
    ctx.lineTo(x(lerp(8, C.lenBot, f)), y(C.basketBot));
    ctx.stroke();
  }
  for (let k = 1; k < 5; k++) {
    const f = k / 5;
    const Y = lerp(C.basketBot, C.basketTop, f);
    ctx.beginPath();
    ctx.moveTo(x(lerp(8, 6, f)), y(Y));
    ctx.lineTo(x(lerp(C.lenBot, C.len, f)), y(Y));
    ctx.stroke();
  }
  ctx.lineWidth = w * 1.6 * S;
  ctx.beginPath();
  ctx.moveTo(x(6), y(C.basketTop));
  ctx.lineTo(x(C.len), y(C.basketTop));
  ctx.stroke();
}

/** Punto della maniglia (cm) per le mani di Luca. */
export const cartHandle = (X, dir) => [X - dir * 0.5, CART.handleY];

// ─────────────────────────────── porte automatiche ───────────────────────────────

/**
 * Ingresso con porte scorrevoli di vetro, visto di fronte. `open` 0..1 (le ante scorrono ai lati). `X` = centro.
 * `inside` = vista dall'interno (luce calda), altrimenti dall'esterno (sera fredda fuori, dentro caldo).
 */
export function drawDoors(ctx, m, X, open, opts = {}) {
  const hw = 90;
  const top = 230;
  // vano: dietro le ante si vede l'altro lato
  rr(ctx, m.x(X - hw), m.y(top), hw * 2 * m.S, top * m.S, 2 * m.S);
  ctx.fillStyle = opts.beyond ?? vgrad(ctx, m.y(top), m.y(0), [[0, '#F6EEDC'], [1, '#E6D6BC']]);
  ctx.fill();
  if (opts.drawBeyond) {
    ctx.save();
    rr(ctx, m.x(X - hw), m.y(top), hw * 2 * m.S, top * m.S, 2 * m.S);
    ctx.clip();
    opts.drawBeyond(ctx);
    ctx.restore();
  }
  // ante
  const pw = hw;
  const slide = open * (pw - 8);
  for (const side of [-1, 1]) {
    const x0 = X + (side < 0 ? -hw - slide : slide);
    ctx.save();
    rr(ctx, m.x(x0), m.y(top - 4), pw * m.S, (top - 4) * m.S, 1.5 * m.S);
    ctx.fillStyle = 'rgba(200,225,235,0.28)';
    ctx.fill();
    ctx.lineWidth = 3 * m.S;
    ctx.strokeStyle = '#8E918F';
    ctx.stroke();
    // riflesso diagonale
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.moveTo(m.x(x0 + 10), m.y(top));
    ctx.lineTo(m.x(x0 + 34), m.y(top));
    ctx.lineTo(m.x(x0 + 4), m.y(60));
    ctx.lineTo(m.x(x0 - 20), m.y(60));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // maniglia verticale a filo
    ctx.fillStyle = '#9A9C9A';
    ctx.fillRect(m.x(x0 + (side < 0 ? pw - 6 : 4)), m.y(130), 2 * m.S, 40 * m.S);
  }
  // cassonetto con il sensore
  ctx.fillStyle = '#9A9C9A';
  ctx.fillRect(m.x(X - hw - 8), m.y(top + 16), (hw * 2 + 16) * m.S, 18 * m.S);
  ctx.fillStyle = '#3A3C44';
  rr(ctx, m.x(X - 8), m.y(top + 10), 16 * m.S, 5 * m.S, 2 * m.S);
  ctx.fill();
  ctx.fillStyle = open > 0.02 ? '#7CD08B' : '#C9452E';
  ell(ctx, m.x(X + 5), m.y(top + 7.5), 1.1 * m.S, 1.1 * m.S);
  ctx.fill();
  // stipiti
  ctx.fillStyle = '#B9B6AF';
  ctx.fillRect(m.x(X - hw - 8), m.y(top), 8 * m.S, top * m.S);
  ctx.fillRect(m.x(X + hw), m.y(top), 8 * m.S, top * m.S);
}

// ─────────────────────────────── cassa ───────────────────────────────

/**
 * Cassa vista di lato: nastro (si muove di `belt` cm), scanner con la finestra, display del cliente, stampante.
 * `X` = inizio del nastro (lato cliente, a sinistra). Restituisce i punti utili (scanner, display, stampante).
 */
export const TILL = { beltLen: 120, top: 88, scanX: 140, dispX: 175, printX: 196 };
export function drawCheckout(ctx, m, X, belt, opts = {}) {
  const T = TILL;
  // mobile
  rr(ctx, m.x(X - 4), m.y(T.top), (T.beltLen + 110) * m.S, T.top * m.S, 3 * m.S);
  ctx.fillStyle = vgrad(ctx, m.y(T.top), m.y(0), [[0, '#C9785A'], [1, '#A95E44']]);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(m.x(X - 4), m.y(14), (T.beltLen + 110) * m.S, 14 * m.S);
  // nastro: fascia scura con le giunture che scorrono
  ctx.fillStyle = '#34363D';
  rr(ctx, m.x(X), m.y(T.top + 3), T.beltLen * m.S, 5 * m.S, 2.5 * m.S);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 0.6 * m.S;
  for (let k = 0; k < 30; k++) {
    const Xs = X + ((k * 9 + belt) % T.beltLen);
    ctx.beginPath();
    ctx.moveTo(m.x(Xs), m.y(T.top + 7.6));
    ctx.lineTo(m.x(Xs), m.y(T.top + 3.4));
    ctx.stroke();
  }
  // piano dello scanner
  ctx.fillStyle = '#D9D6CF';
  ctx.fillRect(m.x(X + T.beltLen + 2), m.y(T.top + 2), 60 * m.S, 3 * m.S);
  // finestra dello scanner (verticale) con la riga rossa quando legge
  const sx = m.x(X + T.scanX);
  rr(ctx, sx - 9 * m.S, m.y(T.top + 26), 18 * m.S, 24 * m.S, 2 * m.S);
  ctx.fillStyle = '#2C2E35';
  ctx.fill();
  rr(ctx, sx - 6 * m.S, m.y(T.top + 23), 12 * m.S, 17 * m.S, 1.5 * m.S);
  ctx.fillStyle = '#4A5360';
  ctx.fill();
  if (opts.beep) {
    ctx.save();
    ctx.globalAlpha = opts.beep;
    ctx.fillStyle = '#FF4B3A';
    ctx.fillRect(sx - 6 * m.S, m.y(T.top + 14), 12 * m.S, 0.8 * m.S);
    glow(ctx, sx, m.y(T.top + 14), 30 * m.S, 'rgba(255,80,60,0.9)', opts.beep * 0.7);
    ctx.restore();
  }
  // display rivolto al cliente
  const dx = m.x(X + T.dispX);
  ctx.fillStyle = '#6E7078';
  ctx.fillRect(dx - 1 * m.S, m.y(T.top + 40), 2 * m.S, 40 * m.S);
  rr(ctx, dx - 16 * m.S, m.y(T.top + 58), 32 * m.S, 20 * m.S, 2 * m.S);
  ctx.fillStyle = '#25272D';
  ctx.fill();
  rr(ctx, dx - 14 * m.S, m.y(T.top + 56), 28 * m.S, 16 * m.S, 1.2 * m.S);
  ctx.fillStyle = '#0F2A22';
  ctx.fill();
  if (opts.total != null) {
    ctx.fillStyle = '#9BF0B8';
    ctx.font = `800 ${3 * m.S}px Nunito, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TOTALE', dx, m.y(T.top + 52));
    ctx.font = `800 ${5 * m.S}px Nunito, sans-serif`;
    ctx.fillText(opts.total, dx, m.y(T.top + 46));
  }
  // stampante con lo scontrino che esce (lunghezza in cm)
  const px = m.x(X + T.printX);
  rr(ctx, px - 9 * m.S, m.y(T.top + 14), 18 * m.S, 12 * m.S, 2 * m.S);
  ctx.fillStyle = '#E9E6E0';
  ctx.fill();
  ctx.fillStyle = '#3A3C44';
  ctx.fillRect(px - 6 * m.S, m.y(T.top + 14), 12 * m.S, 1.2 * m.S);
  if (opts.receipt > 0) {
    const L = opts.receipt;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(px - 5 * m.S, m.y(T.top + 14));
    ctx.lineTo(px + 5 * m.S, m.y(T.top + 14));
    ctx.quadraticCurveTo(px + 5 * m.S, m.y(T.top + 14 + L), px + 2 * m.S + Math.min(L, 10) * 0.3 * m.S, m.y(T.top + 14 + L));
    ctx.lineTo(px - 5 * m.S + Math.min(L, 10) * 0.3 * m.S, m.y(T.top + 14 + L));
    ctx.closePath();
    ctx.fill();
  }
  return { scan: [X + T.scanX, T.top + 10], display: [X + T.dispX, T.top + 50], printer: [X + T.printX, T.top + 14] };
}

// ─────────────────────────────── borse ───────────────────────────────

/** Borsa di carta riutilizzabile (di fronte), base al centro in (x, y) px. `fill` 0..1 = quanto è piena. */
export function drawBag(ctx, x, y, s, fill = 1, opts = {}) {
  const w = 34 * s;
  const h = 38 * s;
  ctx.save();
  ctx.translate(x, y);
  if (opts.rot) ctx.rotate(opts.rot);
  // prodotti che spuntano
  if (fill > 0.2 && opts.peek) {
    opts.peek.forEach((k, i) => drawProduct(ctx, k, (i - (opts.peek.length - 1) / 2) * 9 * s, -h + 10 * s * fill, s * 0.9, (i - 1) * 0.12));
  }
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h);
  ctx.lineTo(w / 2, -h);
  ctx.lineTo(w / 2 + 1 * s, 0);
  ctx.lineTo(-w / 2 - 1 * s, 0);
  ctx.closePath();
  ctx.fillStyle = opts.color ?? '#D9B88A';
  ctx.fill();
  const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  g.addColorStop(0, 'rgba(255,255,255,0.14)');
  g.addColorStop(1, 'rgba(60,30,10,0.16)');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.fillStyle = 'rgba(120,80,40,0.25)';
  ctx.fillRect(-w / 2, -h, w, 3 * s);
  // manici
  ctx.strokeStyle = opts.handle ?? '#B48A58';
  ctx.lineWidth = 1.6 * s;
  ctx.beginPath();
  ctx.moveTo(-w * 0.25, -h);
  ctx.bezierCurveTo(-w * 0.25, -h - 14 * s, w * 0.25, -h - 14 * s, w * 0.25, -h);
  ctx.stroke();
  ctx.restore();
}

export { clamp, lerp };

// ─────────────────────────────── banco della verdura (di lato) ───────────────────────────────

/**
 * Banco della verdura visto di lato: la faccia guarda verso −X (Luca arriva da sinistra), cassetta inclinata.
 * `X` = bordo anteriore. `n` = broccoli rimasti. Restituisce il punto di presa del broccolo più vicino.
 */
export function drawProduceSide(ctx, m, X, n = 4, kind = 'broccolo') {
  const d = 60;
  // mobile in legno
  rr(ctx, m.x(X), m.y(82), d * m.S, 82 * m.S, 2 * m.S);
  ctx.fillStyle = '#B98C62';
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.1)';
  for (let i = 0; i < 5; i++) ctx.fillRect(m.x(X), m.y(70 - i * 14), d * m.S, 1.2 * m.S);
  // cassetta inclinata (più alta dietro)
  ctx.beginPath();
  ctx.moveTo(m.x(X - 2), m.y(84));
  ctx.lineTo(m.x(X + d), m.y(104));
  ctx.lineTo(m.x(X + d), m.y(88));
  ctx.lineTo(m.x(X - 2), m.y(82));
  ctx.closePath();
  ctx.fillStyle = '#D6B48A';
  ctx.fill();
  for (let i = n - 1; i >= 0; i--) {
    const Xp = X + 8 + i * 13;
    drawProduct(ctx, kind, m.x(Xp), m.y(86 + (Xp - X) * 0.32), m.S, -0.32 + (rand(i) - 0.5) * 0.2);
  }
  // bordo anteriore della cassetta e cartellino
  rr(ctx, m.x(X - 3), m.y(92), 5 * m.S, 10 * m.S, 1 * m.S);
  ctx.fillStyle = '#C79D6E';
  ctx.fill();
  priceTag(ctx, m.x(X - 1), m.y(80), m.S, PROD[kind].prezzo);
  // cartello del reparto
  return [X + 8, 86 + 8 * 0.32 + PROD[kind].h * 0.55];
}
