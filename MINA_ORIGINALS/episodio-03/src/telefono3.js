/**
 * EP03 · il telefono. La ricerca di ricette è una pagina generica inventata (nessun servizio reale, nessun marchio),
 * come nell'EP01. Mina invece è SOLO l'interfaccia vera, catturata dall'app (`tools/ui-capture-ep03.cjs`, giovedì
 * 10 dicembre 2026 sera, 1 persona, spesa della settimana confermata): Oggi con la cena «Pasta funghi e salsiccia» e
 * «Hai tutto in casa (stima)», poi la ricetta aperta toccando la scheda, con gli ingredienti «in dispensa».
 */
import { H, W, glow, grade, hand, phone, rr, statusBar } from '../../episodio-02/src/kit2.js';
import { F2, EASE, P, breathe, clamp, closeup, lerp, ramp, track } from '../../episodio-02/src/common.js';
import { FACE, pulse } from '../../test-animazione/src/anim.js';
import { L } from './frigo3.js';
import { note } from '../../episodio-02/src/kit2.js';

let ENV;
const UI = {};

// ─────────────────────────────── pagina di ricette generica ───────────────────────────────

const REC1 = {
  t: 'Frittata di zucchine e menta', m: '★ 4,5 · 20 min', c: ['#F2C14E', '#5E9A44'],
  ing: [['Uova', '3'], ['Zucchine', '2'], ['Menta fresca', '1 mazzetto'], ['Pecorino', '40 g'], ['Olio, sale e pepe', 'q.b.']],
  manca: [2, 3],
};
const REC2 = {
  t: 'Insalata di pollo e avocado', m: '★ 4,3 · 15 min', c: ['#8FBF6A', '#E8D9B0'],
  ing: [['Petto di pollo', '150 g'], ['Avocado', '1'], ['Lattuga', '1 cespo'], ['Pomodori', '2'], ['Yogurt bianco', '2 cucchiai']],
  manca: [0, 1],
};
const RESULTS = [
  REC1,
  { t: 'Pasta veloce in 15 minuti: 7 idee', m: '★ 4,6 · 15 min', c: ['#E7B35A', '#C9483C'] },
  { t: 'Cosa cucinare stasera? 10 ricette facili', m: '12:47', c: ['#7FA36B', '#E2B45C'], video: true },
  REC2,
  { t: 'Risotto cremoso senza fatica', m: '★ 4,4 · 35 min', c: ['#EFE2C2', '#B88A4A'] },
  { t: 'Cena economica: 5 piatti sotto 3 €', m: '9:12', c: ['#D98C5F', '#6E9A62'], video: true },
  { t: 'Uova in 5 modi diversi', m: '★ 4,5 · 10 min', c: ['#F2D06B', '#FFFFFF'] },
  { t: 'Curry di ceci in padella', m: '★ 4,3 · 30 min', c: ['#E3A040', '#7FA36B'] },
  { t: 'Bowl proteica per chi studia', m: '★ 4,2 · 20 min', c: ['#8FBF8A', '#E07A5F'] },
];

function foodThumb(ctx, x, y, w, h, c, r = 14) {
  ctx.fillStyle = c[0];
  rr(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h / 2 + h * 0.04, w * 0.34, h * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c[1];
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.arc(x + w / 2 + Math.cos(i * 1.3) * w * 0.14, y + h / 2 + Math.sin(i * 1.7) * h * 0.1, w * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }
}

function text(ctx, s, x, y, size, weight = 700, col = '#1F2430', align = 'left') {
  ctx.fillStyle = col;
  ctx.font = `${weight} ${size}px Nunito, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

/** Risultati della ricerca (unità 390×844). `typed` = caratteri della ricerca già scritti, `list` 0..1 comparsa. */
function searchScreen({ query = 'ricetta veloce', typed = 99, list = 1, scroll = 0, time = '19:12', caret = false }) {
  return (ctx, x, y, w, h) => {
    const u = w / 390;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x, y, w, h);
    ctx.save();
    ctx.translate(0, -scroll * u);
    const top = y + 170 * u;
    for (let i = 0; i < 30; i++) {
      const r = RESULTS[i % RESULTS.length];
      const cy = top + i * 132 * u;
      const a = clamp(list * 4 - i * 0.6);
      if (a <= 0) continue;
      if (cy - scroll * u > y + h + 20 || cy + 130 * u - scroll * u < y) continue;
      ctx.globalAlpha = a;
      const dy = (1 - a) * 20 * u;
      foodThumb(ctx, x + 18 * u, cy + dy, 120 * u, 108 * u, r.c, 14 * u);
      if (r.video) {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.arc(x + 78 * u, cy + dy + 54 * u, 20 * u, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF';
        ctx.beginPath();
        ctx.moveTo(x + 72 * u, cy + dy + 43 * u);
        ctx.lineTo(x + 88 * u, cy + dy + 54 * u);
        ctx.lineTo(x + 72 * u, cy + dy + 65 * u);
        ctx.fill();
      }
      ctx.font = `700 ${17 * u}px Nunito, sans-serif`;
      ctx.fillStyle = '#1F2430';
      ctx.textAlign = 'left';
      const words = r.t.split(' ');
      let line = '';
      let ln = 0;
      for (const wd of words) {
        const t = line ? line + ' ' + wd : wd;
        if (ctx.measureText(t).width > 210 * u && line) {
          ctx.fillText(line, x + 152 * u, cy + dy + (28 + ln * 22) * u);
          line = wd;
          ln++;
        } else line = t;
      }
      ctx.fillText(line, x + 152 * u, cy + dy + (28 + ln * 22) * u);
      text(ctx, r.m, x + 152 * u, cy + dy + 90 * u, 14 * u, 600, '#7A808C');
      ctx.fillStyle = '#EEF0F3';
      ctx.fillRect(x + 18 * u, cy + dy + 122 * u, w - 36 * u, 1.5 * u);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    // testata fissa: ricerca e filtri
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x, y, w, 160 * u);
    statusBar(ctx, x, y, w, h, time, true);
    rr(ctx, x + 16 * u, y + 52 * u, w - 32 * u, 46 * u, 23 * u);
    ctx.fillStyle = '#F1F2F5';
    ctx.fill();
    const q = query.slice(0, typed);
    text(ctx, q, x + 52 * u, y + 81 * u, 17 * u, 700, '#1F2430');
    if (caret) {
      ctx.font = `700 ${17 * u}px Nunito, sans-serif`;
      const cw = ctx.measureText(q).width;
      ctx.fillStyle = '#3E7CC0';
      ctx.fillRect(x + 54 * u + cw, y + 64 * u, 2 * u, 22 * u);
    }
    ctx.strokeStyle = '#5E6470';
    ctx.lineWidth = 2.4 * u;
    ctx.beginPath();
    ctx.arc(x + 34 * u, y + 74 * u, 7 * u, 0, Math.PI * 2);
    ctx.moveTo(x + 39 * u, y + 79 * u);
    ctx.lineTo(x + 44 * u, y + 84 * u);
    ctx.stroke();
    ['Tutte', 'Veloci', 'Video', 'Economiche'].forEach((c, i) => {
      const cx = x + (16 + i * 88) * u;
      rr(ctx, cx, y + 112 * u, 80 * u, 32 * u, 16 * u);
      ctx.fillStyle = i === 1 ? '#1F2430' : '#F1F2F5';
      ctx.fill();
      text(ctx, c, cx + 40 * u, y + 133 * u, 13.5 * u, 700, i === 1 ? '#FFF' : '#4A505C', 'center');
    });
    ctx.fillStyle = '#E6E8EC';
    ctx.fillRect(x, y + 159 * u, w, 1.5 * u);
  };
}

/** Pagina di una ricetta (generica): foto, titolo, ingredienti. `marks` = [0..1] per ogni ingrediente che manca. */
const ROW0 = 392;
const ROWH = 54;
function recipeScreen(rec, { scroll = 0, time = '19:14', marks = [] }) {
  return (ctx, x, y, w, h) => {
    const u = w / 390;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x, y, w, h);
    ctx.save();
    ctx.translate(0, -scroll * u);
    foodThumb(ctx, x, y, w, 250 * u, rec.c, 0);
    text(ctx, rec.t, x + 20 * u, y + 292 * u, 23 * u, 800);
    text(ctx, rec.m + ' · 1 persona', x + 20 * u, y + 320 * u, 14.5 * u, 600, '#7A808C');
    text(ctx, 'Ingredienti', x + 20 * u, y + 368 * u, 18 * u, 800);
    rec.ing.forEach(([n, q], i) => {
      const ry = y + (ROW0 + i * ROWH) * u;
      ctx.fillStyle = '#C5CAD3';
      ctx.beginPath();
      ctx.arc(x + 28 * u, ry + 22 * u, 4 * u, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, n, x + 44 * u, ry + 28 * u, 17 * u, 700, '#1F2430');
      text(ctx, q, x + w - 20 * u, ry + 28 * u, 15.5 * u, 600, '#5E6470', 'right');
      ctx.fillStyle = '#EEF0F3';
      ctx.fillRect(x + 20 * u, ry + 50 * u, w - 40 * u, 1.5 * u);
      // segno grafico (non è l'interfaccia del sito): l'ingrediente che non c'è nel frigo
      const k = marks[i] ?? 0;
      if (k > 0) {
        const p = EASE.back(clamp(k));
        ctx.save();
        ctx.strokeStyle = '#E0412F';
        ctx.lineWidth = 3.2 * u;
        ctx.lineCap = 'round';
        // anello disegnato a mano attorno alla riga
        ctx.beginPath();
        const cx = x + w / 2;
        const cy = ry + 24 * u;
        const steps = 40;
        for (let j = 0; j <= steps * Math.min(1, k * 1.3); j++) {
          const a = -2.6 + (j / steps) * Math.PI * 2.1;
          const rx = (w / 2 - 8 * u) * (1 + 0.015 * Math.sin(j));
          const ry2 = 24 * u * (1 + 0.04 * Math.cos(j * 1.7));
          const px = cx + Math.cos(a) * rx;
          const py = cy + Math.sin(a) * ry2;
          j ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        ctx.stroke();
        // ✗ rossa
        const r = 13 * u * p;
        const bx = x + w - 104 * u;
        ctx.fillStyle = '#E0412F';
        ctx.beginPath();
        ctx.arc(bx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3 * u * p;
        ctx.beginPath();
        ctx.moveTo(bx - 5 * u * p, cy - 5 * u * p);
        ctx.lineTo(bx + 5 * u * p, cy + 5 * u * p);
        ctx.moveTo(bx + 5 * u * p, cy - 5 * u * p);
        ctx.lineTo(bx - 5 * u * p, cy + 5 * u * p);
        ctx.stroke();
        ctx.restore();
      }
    });
    ctx.restore();
    // barra in alto (indietro) sopra la foto
    statusBar(ctx, x, y, w, h, time, false);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(x + 34 * u, y + 72 * u, 18 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1F2430';
    ctx.lineWidth = 2.6 * u;
    ctx.beginPath();
    ctx.moveTo(x + 38 * u, y + 64 * u);
    ctx.lineTo(x + 30 * u, y + 72 * u);
    ctx.lineTo(x + 38 * u, y + 80 * u);
    ctx.stroke();
  };
}

/** Due schermate che scorrono una sull'altra (navigazione): `k` 0..1, la nuova entra da destra (dir 1) o esce (dir -1). */
function slide(a, b, k, dir = 1) {
  return (ctx, x, y, w, h) => {
    const e = EASE.io(clamp(k));
    if (dir > 0) {
      ctx.save();
      ctx.translate(-w * 0.25 * e, 0);
      a(ctx, x, y, w, h);
      ctx.restore();
      ctx.fillStyle = `rgba(0,0,0,${0.18 * e})`;
      ctx.fillRect(x, y, w, h);
      ctx.save();
      ctx.translate(w * (1 - e), 0);
      b(ctx, x, y, w, h);
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(-w * 0.25 * (1 - e), 0);
      b(ctx, x, y, w, h);
      ctx.restore();
      ctx.fillStyle = `rgba(0,0,0,${0.18 * (1 - e)})`;
      ctx.fillRect(x, y, w, h);
      ctx.save();
      ctx.translate(w * e, 0);
      a(ctx, x, y, w, h);
      ctx.restore();
    }
  };
}

// ─────────────────────────────── telefono in mano (verticale) ───────────────────────────────

/** Geometria del telefono: centro, altezza, rotazione → punto dello schermo (unità 390×844) in pixel. */
function screenPt(G, sx, sy) {
  const w = G.ph * 0.4855;
  const b = G.ph * 0.022;
  const u = (w - 2 * b) / 390;
  const lx = -w / 2 + b + sx * u;
  const ly = -G.ph / 2 + b + sy * u;
  return [G.cx + lx * Math.cos(G.rot) - ly * Math.sin(G.rot), G.cy + lx * Math.sin(G.rot) + ly * Math.cos(G.rot)];
}
/** Punta del pollice (posa 'pollice', mano specchiata) rispetto al centro del palmo, in pixel. */
function thumbTip(s, rot, th) {
  const a = -0.55 + th;
  const lx = -(-3.2 + 6.2 * Math.sin(a));
  const ly = 0.6 - 6.2 * Math.cos(a);
  return [(lx * Math.cos(rot) - ly * Math.sin(rot)) * s, (lx * Math.sin(rot) + ly * Math.cos(rot)) * s];
}

function phoneShot(R, screen, opts = {}) {
  const { ctx } = R;
  ctx.drawImage(L.seraBlur, -260, -260);
  // luce fredda del frigo aperto da sinistra, luce dello schermo sul davanti
  glow(ctx, -80, 700, 900, 'rgba(200,230,255,0.55)', opts.fridge ?? 0.7);
  const ph = opts.ph ?? 1480;
  // `focus` = { sy, y }: il punto dell'app (unità 390×844) che deve stare all'altezza y dello schermo (camera motivata)
  let cy = opts.cy ?? 900;
  if (opts.focus) {
    const b = ph * 0.022;
    const u = (ph * 0.4855 - 2 * b) / 390;
    cy = opts.focus.y + ph / 2 - b - opts.focus.sy * u;
  }
  const G = { cx: opts.cx ?? W / 2 + 20, cy, ph, rot: opts.rot ?? -0.03 };
  const s = (24 * ph) / 1480;
  // mano sinistra dietro il telefono
  hand(ctx, G.cx - 0.2 * ph, G.cy + 0.35 * ph, s, 0.32, 'presa', { sleeve: true });
  phone(ctx, G.cx, G.cy, G.ph, G.rot, screen);
  // pollice destro: tocco o scorrimento verso il punto dello schermo `opts.thumb` = { sx, sy, k (0 fuori → 1 sullo schermo), press }
  if (opts.thumb) {
    const T = opts.thumb;
    const [tx, ty] = screenPt(G, T.sx, T.sy);
    const rot = -0.42;
    const th = -0.35 * (T.press ?? 0);
    const tip = thumbTip(s, rot, th);
    const off = (1 - (T.k ?? 1)) * 0.35 * ph;
    const px = tx - tip[0] + off * 0.55;
    const py = ty - tip[1] + off;
    hand(ctx, px, py, s, rot, 'pollice', { thumb: th, sleeve: true, mirror: true });
    if ((T.k ?? 1) >= 1) note({ pollice_schermo_px: +Math.hypot(px + tip[0] - tx, py + tip[1] - ty).toFixed(2) });
  }
  return G;
}

const flash = (ctx, u, times, G) => {
  let f = 0;
  for (const t of times) f = Math.max(f, pulse(u, t, t + 0.05, t + 0.15, t + 0.4));
  if (f > 0) {
    const [x, y] = screenPt(G, 60, 24);
    glow(ctx, x, y, 140, 'rgba(255,215,140,0.95)', f * 0.7);
  }
};

// ─────────────────────────────── 4 · cerca ───────────────────────────────

function cerca(R, u, d) {
  const typed = Math.floor(clamp((u - 0.08) / 0.62) * 14.99);
  const list = clamp((u - 0.72) / 0.3);
  const tapT = 1.12;
  const k = EASE.o3(ramp(u, 0.78, tapT));
  const press = pulse(u, tapT - 0.02, tapT + 0.04, tapT + 0.12, tapT + 0.2);
  const page = ramp(u, 1.26, 1.56);
  const sA = searchScreen({ typed, list, caret: u < 0.75 && Math.floor(u * 4) % 2 === 0 ? true : u < 0.75, time: '19:12' });
  const sB = recipeScreen(REC1, { time: '19:12' });
  const scr = page > 0 ? slide(sA, sB, page, 1) : sA;
  const zb = EASE.io(ramp(u, 0.6, 1.0));
  phoneShot(R, scr, {
    thumb: u > 0.78 && u < 1.36 ? { sx: 250, sy: 214, k, press } : null,
    ph: lerp(2350, 1650, zb), focus: { sy: lerp(76, 330, zb), y: lerp(640, 860, zb) },
  });
  grade(R.ctx, 0.08, 0.46);
}

// ─────────────────────────────── 5 · mancano due ingredienti ───────────────────────────────

// sui tempi veri della voce: «due» a 6,58 s e «ingredienti» a 6,74 s (l'inquadratura inizia a 6,0 s)
let MARK_T = [0.56, 0.84];
export function setMarks(t) {
  MARK_T = t;
}
function mancano(R, u, d) {
  const sc = 150 * EASE.io(ramp(u, 0.05, 0.5));
  const marks = REC1.ing.map((_, i) => (REC1.manca.includes(i) ? ramp(u, MARK_T[REC1.manca.indexOf(i)], MARK_T[REC1.manca.indexOf(i)] + 0.32) : 0));
  const scr = recipeScreen(REC1, { scroll: sc, time: '19:14', marks });
  // la camera si avvicina alla lista degli ingredienti mentre il pollice scorre la pagina
  const zk = EASE.io(ramp(u, 0, 0.55));
  phoneShot(R, scr, {
    thumb: u < 0.62 ? { sx: 300, sy: lerp(640, 520, EASE.io(ramp(u, 0.05, 0.5))), k: EASE.o3(ramp(u, 0, 0.12)) * (1 - ramp(u, 0.5, 0.62)), press: 0.4 } : null,
    ph: lerp(1650, 1950, zk), focus: { sy: lerp(330, 330, zk), y: lerp(860, 800, zk) },
  });
  grade(R.ctx, 0.08, 0.46);
}

/** Telefono per la messa a fuoco di `guarda`: la ricetta con i due segni, tenuto basso a sinistra. */
export function phoneGuarda(ctx, u, d, f) {
  const scr = recipeScreen(REC1, { scroll: 150, time: '19:14', marks: [0, 0, 1, 1, 0] });
  const cx = lerp(330, 300, f);
  const cy = lerp(1300, 1340, f);
  hand(ctx, cx - 210, cy + 360, 20, 0.3, 'presa', { sleeve: true });
  phone(ctx, cx, cy, 1150, -0.12, scr);
}

// ─────────────────────────────── 7 · un'altra ───────────────────────────────

function altra(R, u, d) {
  const { ctx } = R;
  const time = u < 0.72 ? '19:21' : u < 1.42 ? '19:29' : '19:38';
  const back1 = ramp(u, 0.0, 0.22);
  // due colpi di pollice sui risultati, poi il tocco sulla seconda ricetta
  let scroll = 0;
  for (const [t0, dv] of [[0.24, 230], [0.46, 160]]) scroll += dv * EASE.o3(clamp((u - t0) / 0.24));
  const tapT = 0.74;
  const page = ramp(u, 0.8, 1.02);
  const marks = REC2.ing.map((_, i) => (REC2.manca.includes(i) ? ramp(u, [1.1, 1.26][REC2.manca.indexOf(i)], [1.1, 1.26][REC2.manca.indexOf(i)] + 0.26) : 0));
  const back2 = ramp(u, 1.48, 1.68);
  const res = searchScreen({ scroll, time });
  const r1 = recipeScreen(REC1, { scroll: 150, time, marks: [0, 0, 1, 1, 0] });
  const r2 = recipeScreen(REC2, { scroll: 150 * EASE.io(ramp(u, 1.0, 1.1)), time, marks });
  const res2 = searchScreen({ scroll: scroll + 260 * EASE.o3(ramp(u, 1.68, 1.8)), time });
  let scr;
  if (u < 0.22) scr = slide(r1, res, back1, -1);
  else if (u < 0.8) scr = res;
  else if (u < 1.48) scr = page < 1 ? slide(res, r2, page, 1) : r2;
  else scr = slide(r2, res2, back2, -1);
  // pollice: scorrimenti e tocco (la seconda ricetta è la 4ª riga dei risultati)
  let thumb = null;
  if (u >= 0.2 && u < 0.7) {
    const ph = ((u - 0.24) % 0.22) / 0.22;
    thumb = { sx: 300, sy: lerp(640, 420, EASE.io(clamp(ph))), k: 1, press: 0.4 };
  } else if (u >= 0.6 && u < 0.86) {
    const press = pulse(u, tapT - 0.02, tapT + 0.03, tapT + 0.1, tapT + 0.16);
    thumb = { sx: 250, sy: 170 + 3 * 132 + 50 - scroll, k: EASE.o3(ramp(u, 0.6, tapT)), press };
  }
  const G = phoneShot(R, scr, { thumb, ph: 1750, focus: { sy: 360, y: 860 } });
  flash(ctx, u, [0.72, 1.42], G);
  grade(ctx, 0.08, 0.5);
}

// ─────────────────────────────── 9 · idea ───────────────────────────────

const PH = { x0: 0, S0: 11.4, gy: 2700, cy: H * 0.42 };
function idea(R, u, d) {
  const { ctx } = R;
  const base = P({ root: [0, 0, 1.5], spine: [3, 0, -1.5], chest: [4, 0, -1], neck: [8, 0, 0], head: [10, -6, 0], armR: { flex: 14, abd: 4, elbow: 112, twist: -14, wrist: 0 }, armL: { flex: 6, abd: 9, elbow: 42, twist: -30 }, prop: 'phone' });
  const up = P(base, { neck: [0, 0, 0], head: [-2, -2, 3], chest: [6, 0, -1] });
  const pose = track([[0, P(base, { head: [14, -6, 0] })], [0.35, up, 'io'], [0.8, up], [1.05, base, 'io'], [d, base]]);
  // la domanda arriva: le sopracciglia si alzano, un mezzo sorriso, poi lo sguardo torna al telefono
  const face = track([
    [0, { ...FACE.stanca, gaze: [0, -0.8] }],
    [0.3, { ...FACE.interesse, gaze: [0.2, 0.1] }, 'io'],
    [0.62, { ...F2.sicuro, browL: [1.6, 1.2], browR: [1.2, 0.8], gaze: [0.3, 0.05] }, 'io'],
    [1.0, { ...F2.concentrato, gaze: [0.2, -0.8], mouth: { curve: 0.55, open: 0, w: 0.95, skew: 0.2 } }, 'io'],
    [d, { ...F2.concentrato, gaze: [0.2, -0.8], mouth: { curve: 0.6, open: 0, w: 0.95, skew: 0.2 } }],
  ]);
  closeup(R, u, {
    bg: L.seraBlur, shot: PH, X: 0, yaw: 20,
    cam: (k) => ({ dx: 0, dy: 10, z: lerp(1.4, 1.5, EASE.io(clamp(k / d))) }),
    pose: (k) => breathe(pose(k), k), face, blinks: [0.18],
    light: (R) => {
      R.lightDir = [0.35, -0.9];
      R.rimColor = '#E6F4FF';
      R.rimAlpha = 0.6;
      R.rimWidth = undefined;
    },
  });
  // luce dello schermo dal basso, che si scalda quando si apre Mina
  glow(ctx, W * 0.55, H * 0.95, 700, u > 1.0 ? 'rgba(255,236,200,0.9)' : 'rgba(170,205,255,0.9)', 0.4);
  grade(ctx, lerp(0.06, 0.14, ramp(u, 0.3, 1)), 0.42);
}

// ─────────────────────────────── 10 · Oggi (schermata vera) ───────────────────────────────

/** Schermata vera a tutto schermo nel telefono, con scorrimento `scroll` in unità dell'app (390×844). */
const realScreen = (img, scroll = 0) => (ctx, x, y, w, h) => {
  ctx.fillStyle = '#FBF7EF';
  ctx.fillRect(x, y, w, h);
  const sc = w / 780;
  ctx.drawImage(img, 0, scroll * 2, 780, 1688 - scroll * 2, x, y, w, (1688 - scroll * 2) * sc);
};

function oggi(R, u, d) {
  const { ctx } = R;
  // scheda della cena: titolo a (30..202, 521..575) nell'app (misurato nella cattura)
  // la scheda resta leggibile e scoperta mentre il narratore dice «Mina organizza» (13,9 s); il pollice entra dopo
  // e tocca la cena su «i tuoi pasti» (14,65 s)
  const tapT = 2.05;
  const k = EASE.o3(ramp(u, 1.72, tapT));
  const press = pulse(u, tapT - 0.03, tapT + 0.03, tapT + 0.14, tapT + 0.24);
  // prima tutta la schermata (il saluto e la cena), poi la camera va sulla scheda e su «Hai tutto in casa»
  const zk = EASE.io(ramp(u, 0.55, 1.2));
  const G = phoneShot(R, realScreen(UI.oggi), {
    ph: lerp(1560, 1950, zk), focus: { sy: lerp(430, 560, zk), y: lerp(880, 960, zk) }, fridge: 0.25,
    thumb: u > 1.72 ? { sx: 116, sy: 548, k, press } : null,
  });
  // la luce calda dello schermo di Mina
  glow(ctx, G.cx, G.cy, 900, 'rgba(255,240,210,0.5)', 0.25);
  grade(ctx, 0.12, 0.42);
}

// ─────────────────────────────── 11 · la ricetta (schermata vera) ───────────────────────────────

function ricetta(R, u, d) {
  const { ctx } = R;
  // la pagina della ricetta entra da destra (navigazione), poi scorre fino agli ingredienti «in dispensa»
  const page = ramp(u, 0, 0.3);
  // gli ingredienti «in dispensa» arrivano su «e la tua spesa» (15,1–15,7 s; l'inquadratura inizia a 15,0 s)
  const scroll = 300 * EASE.io(ramp(u, 0.4, 1.25));
  const body = (c, x, y, w, h) => {
    c.fillStyle = '#FBF7EF';
    c.fillRect(x, y, w, h);
    const sc = w / 780;
    const s2 = scroll * 2;
    c.drawImage(UI.ricettaLunga, 0, s2, 780, 1470, x, y, w, 1470 * sc);
    c.drawImage(UI.ricetta, 0, 1470, 780, 218, x, y + 1470 * sc, w, 218 * sc);
  };
  const scr = page < 1 ? slide(realScreen(UI.oggi), body, page, 1) : body;
  const thumb = u > 0.3 && u < 1.4 ? { sx: 300, sy: lerp(640, 420, EASE.io(ramp(u, 0.4, 1.25))), k: EASE.o3(ramp(u, 0.3, 0.42)) * (1 - ramp(u, 1.27, 1.4)), press: 0.4 } : null;
  const G = phoneShot(R, scr, { ph: 1950, focus: { sy: lerp(560, 400, EASE.io(ramp(u, 0.0, 0.5))), y: lerp(960, 880, EASE.io(ramp(u, 0, 0.5))) }, fridge: 0.25, thumb });
  glow(ctx, G.cx, G.cy, 900, 'rgba(255,240,210,0.5)', 0.25);
  grade(ctx, 0.12, 0.42);
}

export function build(env) {
  ENV = env;
  Object.assign(UI, env.ui3);
  // la ricetta come pagina lunga: la cattura iniziale (righe 0..1470, sopra la barra fissa «Inizia a cucinare») + la
  // cattura scorsa di 367 px (scarto misurato: 734 px a risoluzione doppia, differenza media 0,0)
  const c = document.createElement('canvas');
  c.width = 780;
  c.height = 1470 + 734;
  const g = c.getContext('2d');
  g.drawImage(UI.ricetta, 0, 0, 780, 1470, 0, 0, 780, 1470);
  g.drawImage(UI.ricetta_giu, 0, 736, 780, 734, 0, 1470, 780, 734);
  UI.ricettaLunga = c;
}

export const SHOTS = { cerca, mancano, altra, idea, oggi, ricetta };
