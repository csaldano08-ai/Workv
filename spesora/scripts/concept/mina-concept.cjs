/*
 * CONCEPT della mascotte Mina (non nell'app): tre direzioni di stile sulle reference «Mina — Rig 2D» e
 * «Mina — mascotte raffinata», ognuna con rig, pose principali e sequenza del saluto.
 *   node scripts/concept/mina-concept.cjs <cartella> [url-base della demo web, per la prova nel banner della Home]
 *
 * Una sola Mina parametrica: corpo (borsa), manico, verdure, viso e uno scheletro 2D con
 * spalla → gomito → polso e anca → ginocchio → caviglia. Braccia e gambe si piegano con una cinematica inversa a due
 * segmenti: si sceglie dove va la mano (o il piede) e il gomito si calcola, sempre verso l'esterno e mai spezzato.
 * Le pose sono solo posizioni delle mani + espressione: cambiare stile non cambia il rig.
 *
 * Scrive:
 *   01_confronto_concept.png   i tre concept affiancati (riposo e saluto)
 *   02/03/04_concept_*_rig.png  per ogni concept: struttura con i punti di rig, pose principali, sequenza del saluto
 *   05_concept_nella_home.png  i tre concept nel banner vero della Home (se c'è l'url della demo)
 *   06_saluto_concept.mp4      il saluto animato dal rig: scheletro visibile + i tre concept
 */
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(path.dirname(process.argv[1]), '..', '..');
const font = (w) => fs.readFileSync(path.join(ROOT, 'assets', 'fonts', `Nunito_${w}.ttf`)).toString('base64');
const FONTS = `@font-face{font-family:N;font-weight:400;src:url(data:font/ttf;base64,${font('400Regular')})}
@font-face{font-family:N;font-weight:700;src:url(data:font/ttf;base64,${font('700Bold')})}
@font-face{font-family:N;font-weight:800;src:url(data:font/ttf;base64,${font('800ExtraBold')})}`;

// ---------------------------------------------------------------------------------------------------------------
// Palette (dalle reference)
const P = {
  green: '#2E8B47', greenDark: '#1F6B35', greenLight: '#5DB36A', outline: '#1E4A2B',
  creamHi: '#FFFBF1', cream: '#FBEBCB', creamLo: '#EFD5A3', creamFlat: '#FCEFD8', creamShade: '#F0DCB8', rim: '#E6CB97', edge: '#E0C287',
  carrotHi: '#FFB347', carrot: '#F59321', carrotLine: '#E07812',
  tomatoHi: '#FF7B5E', tomato: '#E2432A', tomatoLo: '#C7321D',
  lettuce: '#8DCB5C', lettuceLo: '#62AE43', vein: '#4D9638',
  eye: '#232A25', cheek: '#F4A096', mouth: '#8A2B1B', tongue: '#F06A5A', leaf: '#5DB548', leafVein: '#A6DB7E', spark: '#F59B0C',
};

/** Tre direzioni di stile. Lo scheletro (proporzioni, articolazioni) è lo stesso: cambiano forma, finitura e viso. */
const CONCEPTS = {
  A: {
    name: 'A · Morbida 3D', short: 'Morbida 3D',
    note: 'Come «mascotte raffinata»: volumi morbidi con luce e ombra, nessun contorno scuro, borsa leggermente svasata.',
    body: { top: 100, bot: 224, w0: 63, w1: 72, r0: 16, r1: 26, bulge: 3 },
    outline: false, shading: 'soft', eye: { y: 150, dx: 21, rx: 8, ry: 11.5 }, leg: 20, limb: 16,
  },
  B: {
    name: 'B · Cartoon con contorno', short: 'Cartoon con contorno',
    note: 'Come «Rig 2D»: contorno verde scuro uniforme, colori pieni con una sola ombra, borsa più dritta.',
    body: { top: 102, bot: 224, w0: 65, w1: 69, r0: 14, r1: 20, bulge: 1.5 },
    outline: true, shading: 'flat', eye: { y: 151, dx: 20, rx: 7.5, ry: 11 }, leg: 20, limb: 15,
  },
  C: {
    name: 'C · Tonda e compatta', short: 'Tonda e compatta',
    note: 'Più tenera: borsa a sacchetto più tonda in basso, occhi più grandi, gambe più corte. Volumi morbidi.',
    body: { top: 104, bot: 226, w0: 58, w1: 77, r0: 22, r1: 36, bulge: 6 },
    outline: false, shading: 'soft', eye: { y: 155, dx: 23, rx: 9, ry: 13.5 }, leg: 18, limb: 17,
  },
};

const CX = 120;
const f = (n) => Math.round(n * 10) / 10;
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const pol = (len, ang) => [len * Math.cos(ang), len * Math.sin(ang)];
const deg = (d) => (d * Math.PI) / 180;

/** Cinematica inversa a due segmenti: gomito (o ginocchio) verso l'esterno; la mano resta dove arriva il braccio. */
function ik(s, target, l1, l2, side) {
  let t = target;
  let dx = t[0] - s[0];
  let dy = t[1] - s[1];
  let d = Math.hypot(dx, dy);
  const max = l1 + l2 - 0.6;
  const min = Math.abs(l1 - l2) + 2;
  if (d > max || d < min) {
    const k = (d > max ? max : min) / (d || 1);
    t = [s[0] + dx * k, s[1] + dy * k];
    dx = t[0] - s[0];
    dy = t[1] - s[1];
    d = Math.hypot(dx, dy);
  }
  const a = Math.atan2(dy, dx);
  const b = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const e1 = add(s, pol(l1, a + b));
  const e2 = add(s, pol(l1, a - b));
  // esterno = lontano dal centro della borsa, e verso il basso a parità
  const score = (e) => (e[0] - CX) * side + 0.25 * e[1];
  return { s, e: score(e1) >= score(e2) ? e1 : e2, h: t };
}

/** Arto morbido (tubo) che passa esattamente per l'articolazione centrale. */
const limbPath = ({ s, e, h }) => {
  const c = [2 * e[0] - (s[0] + h[0]) / 2, 2 * e[1] - (s[1] + h[1]) / 2];
  return `M${f(s[0])},${f(s[1])} Q${f(c[0])},${f(c[1])} ${f(h[0])},${f(h[1])}`;
};

/** Profilo della borsa: angoli arrotondati, fianchi appena bombati, svasata verso il basso. */
function bodyPath(b) {
  const { top: y0, bot: y1, w0, w1, r0, r1, bulge } = b;
  const H = y1 - y0;
  const xr = (y) => CX + w0 + ((w1 - w0) * (y - y0)) / H;
  const xl = (y) => 2 * CX - xr(y);
  return [
    `M${CX - w0 + r0},${y0}`,
    `C${CX - w0 / 3},${y0 - 3} ${CX + w0 / 3},${y0 - 3} ${CX + w0 - r0},${y0}`,
    `Q${CX + w0},${y0} ${f(xr(y0 + r0))},${y0 + r0}`,
    `C${f(xr(y0 + r0) + bulge)},${f(y0 + r0 + H / 3)} ${f(xr(y1 - r1) + bulge)},${f(y1 - r1 - H / 4)} ${f(xr(y1 - r1))},${y1 - r1}`,
    `Q${CX + w1},${y1} ${CX + w1 - r1},${y1}`,
    `C${CX + w1 / 3},${y1 + 4} ${CX - w1 / 3},${y1 + 4} ${CX - w1 + r1},${y1}`,
    `Q${CX - w1},${y1} ${f(xl(y1 - r1))},${y1 - r1}`,
    `C${f(xl(y1 - r1) - bulge)},${f(y1 - r1 - H / 4)} ${f(xl(y0 + r0) - bulge)},${f(y0 + r0 + H / 3)} ${f(xl(y0 + r0))},${y0 + r0}`,
    `Q${CX - w0},${y0} ${CX - w0 + r0},${y0} Z`,
  ].join(' ');
}

/** Foglia d'insalata con il bordo arricciato (contorno modulato, chiuso e liscio). */
function ruffle(cx, cy, rx, ry, rot, n = 9, amp = 0.09) {
  const pts = [];
  for (let i = 0; i < 72; i++) {
    const th = (i / 72) * Math.PI * 2;
    const k = 1 + amp * Math.sin(n * th) * (th > Math.PI ? 1 : 0.55);
    const x = Math.cos(th) * rx * k;
    const y = Math.sin(th) * ry * k;
    const r = deg(rot);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return `M${pts.map((p) => `${f(p[0])},${f(p[1])}`).join(' L')} Z`;
}

/**
 * Pose: posizione delle mani (e forma), occhi, bocca, extra. Le articolazioni le calcola il rig.
 * `'rest'` = braccio a riposo: la mano scende lungo il fianco, poco staccata dalla borsa (calcolata dalla spalla di
 * ciascun concept, così il braccio è quasi disteso e non si richiude verso il corpo).
 */
const REST_L = 'rest';
const REST_R = 'rest';
const restOf = (s, side) => [s[0] + side * 17, s[1] + 47];
const POSES = {
  idle: { L: REST_L, R: REST_R, eyes: 'open', mouth: 'smile' },
  salutoR: { L: REST_L, R: [214, 104], Rh: 'open', eyes: 'open', mouth: 'open', spark: 'R' },
  salutoL: { L: [26, 104], Lh: 'open', R: REST_R, eyes: 'open', mouth: 'open', spark: 'L' },
  felice: { L: [26, 102], Lh: 'open', R: [214, 102], Rh: 'open', eyes: 'happy', mouth: 'open', spark: 'LR' },
  pensierosa: { L: REST_L, R: [137, 190], Rh: 'chin', eyes: 'up', mouth: 'smile', question: true },
  indica: { L: REST_L, R: [233, 138], Rh: 'point', eyes: 'wink', mouth: 'open' },
  // pose extra: preoccupata (mani giunte davanti, sopracciglia in su, goccia) e Mina Chef (cappello e mestolo)
  preoccupata: { L: [106, 208], R: [134, 208], eyes: 'open', brows: 'worried', mouth: 'wavy', sweat: true },
  chef: { L: REST_L, R: [212, 116], prop: 'spoon', eyes: 'open', mouth: 'open', chef: true },
  sorpresa: { L: [40, 168], Lh: 'open', R: [200, 168], Rh: 'open', eyes: 'open', brows: 'raised', mouth: 'o' },
  // sequenza del saluto (fotogrammi chiave)
  alza: { L: REST_L, R: [228, 140], Rh: 'open', eyes: 'open', mouth: 'open' },
  abbassa: { L: REST_L, R: [224, 118], Rh: 'open', handTilt: 22, eyes: 'open', mouth: 'smile', spark: 'R' },
};

let uid = 0;

/**
 * SVG di Mina. `opt.rig` disegna lo scheletro (ossa e punti colorati) sopra la figura attenuata.
 * `opt.pose` può essere un nome o un oggetto posa (per l'animazione: mani interpolate, `breath` per il respiro).
 */
function mina(conceptKey, opt = {}) {
  const C = CONCEPTS[conceptKey];
  const pose = typeof opt.pose === 'object' ? opt.pose : POSES[opt.pose ?? 'idle'];
  const id = `m${++uid}`;
  const b = C.body;
  const ol = C.outline;
  const OW = 3.2; // spessore del contorno (concept B)
  const stroke = ol ? ` stroke="${P.outline}" stroke-width="${OW}" stroke-linejoin="round"` : '';
  const H = b.bot - b.top;
  const sideX = (y) => CX + b.w0 + ((b.w1 - b.w0) * (y - b.top)) / H + b.bulge * 0.6;
  const shoulderY = b.top + H * 0.42;
  // vista 3/4: la faccia anteriore si stringe e scivola a sinistra, il fianco destro della borsa diventa visibile
  const tq = opt.view === 'tq';
  const TQ = { k: 0.86, dx: -8, side: 15 };
  const mx = (x) => (tq ? CX + TQ.dx + (x - CX) * TQ.k : x);
  const sh = tq
    ? { L: [mx(2 * CX - sideX(shoulderY)) + 4, shoulderY], R: [mx(sideX(shoulderY)) + TQ.side - 5, shoulderY - 3] }
    : { L: [2 * CX - sideX(shoulderY) + 4, shoulderY], R: [sideX(shoulderY) - 4, shoulderY] };
  const l1 = 27;
  const l2 = 25;
  const breath = pose.breath ?? 0;
  const target = (v, s, side) => (v === 'rest' ? restOf(s, side) : typeof v === 'function' ? v(restOf(s, side)) : v);
  const arms = {
    L: ik(sh.L, target(pose.L, sh.L, -1), l1, l2, -1),
    R: ik(sh.R, target(pose.R, sh.R, 1), l1, l2, 1),
  };
  const hip = { L: [mx(CX - 21), b.bot - 4], R: [mx(CX + 21) + (tq ? 6 : 0), b.bot - 4] };
  const ankleY = b.bot + C.leg;
  const legs = {
    L: ik(hip.L, [mx(CX - 23), ankleY], C.leg * 0.56, C.leg * 0.56, -1),
    R: ik(hip.R, [mx(CX + 23) + (tq ? 6 : 0), ankleY - (tq ? 2 : 0)], C.leg * 0.56, C.leg * 0.56, 1),
  };
  const W = C.limb;

  const defs = [];
  let bodyFill = P.creamFlat;
  if (C.shading === 'soft') {
    defs.push(`<radialGradient id="${id}b" cx="0.36" cy="0.3" r="0.86"><stop offset="0" stop-color="${P.creamHi}"/><stop offset="0.58" stop-color="${P.cream}"/><stop offset="1" stop-color="${P.creamLo}"/></radialGradient>`);
    bodyFill = `url(#${id}b)`;
  }
  defs.push(`<clipPath id="${id}c"><path d="${bodyPath(b)}"/></clipPath>`);
  defs.push(`<radialGradient id="${id}t" cx="0.36" cy="0.32" r="0.8"><stop offset="0" stop-color="${P.tomatoHi}"/><stop offset="0.6" stop-color="${P.tomato}"/><stop offset="1" stop-color="${P.tomatoLo}"/></radialGradient>`);
  defs.push(`<linearGradient id="${id}k" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${P.carrotHi}"/><stop offset="1" stop-color="${P.carrot}"/></linearGradient>`);
  const tomatoFill = C.shading === 'soft' ? `url(#${id}t)` : P.tomato;
  const carrotFill = C.shading === 'soft' ? `url(#${id}k)` : P.carrot;

  /** Tubo verde (arto o manico): contorno scuro sotto se serve, riflesso chiaro sopra. */
  const tube = (d, w, color = P.green, hi = true) =>
    (ol ? `<path d="${d}" stroke="${P.outline}" stroke-width="${w + 2 * OW}" stroke-linecap="round" fill="none"/>` : '') +
    `<path d="${d}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" fill="none"/>` +
    (hi ? `<path d="${d}" stroke="${P.greenLight}" stroke-width="${f(w * 0.28)}" stroke-linecap="round" fill="none" opacity="${ol ? 0.5 : 0.65}" transform="translate(-1.6,-1.8)"/>` : '');

  /** Mano: muffola con pollice, aperta (saluto), al mento o con l'indice teso. */
  function hand(limb, kind = 'mitten', tilt = 0) {
    const { e, h } = limb;
    const th = Math.atan2(h[1] - e[1], h[0] - e[0]) + deg(tilt);
    const perpA = th + Math.PI / 2;
    const perpB = th - Math.PI / 2;
    const toward = (a) => Math.cos(a) * (CX - h[0]) + Math.sin(a) * (130 - h[1]);
    const inner = toward(perpA) > toward(perpB) ? perpA : perpB;
    const sk = ol ? ` stroke="${P.outline}" stroke-width="${OW}"` : '';
    const g = [];
    const finger = (ang, from, to, w) => {
      const a = add(h, pol(from, ang));
      const z = add(h, pol(to, ang));
      return `<path d="M${f(a[0])},${f(a[1])} L${f(z[0])},${f(z[1])}" stroke="${P.green}" stroke-width="${w}" stroke-linecap="round"/>`;
    };
    const fingerOl = (ang, from, to, w) => {
      const a = add(h, pol(from, ang));
      const z = add(h, pol(to, ang));
      return `<path d="M${f(a[0])},${f(a[1])} L${f(z[0])},${f(z[1])}" stroke="${P.outline}" stroke-width="${w + 2 * OW}" stroke-linecap="round"/>`;
    };
    if (kind === 'open') {
      const angs = [-38, -12, 14, 40].map((x) => th + deg(x));
      const th2 = inner + (inner > th ? -deg(18) : deg(18));
      if (ol) g.push(...angs.map((a) => fingerOl(a, 6, 15, 6.4)), fingerOl(th2, 5, 13, 6.4));
      g.push(`<circle cx="${f(h[0])}" cy="${f(h[1])}" r="10"${sk} fill="${P.green}"/>`);
      g.push(...angs.map((a) => finger(a, 6, 15, 6.4)), finger(th2, 5, 13, 6.4));
    } else if (kind === 'point') {
      // pugno avanti al polso, indice teso lungo l'avambraccio, pollice sopra
      const c = add(h, pol(6, th));
      const up = Math.sin(perpA) < Math.sin(perpB) ? perpA : perpB;
      const tip0 = add(c, pol(4, th));
      const tip1 = add(c, pol(22, th));
      if (ol) g.push(`<path d="M${f(tip0[0])},${f(tip0[1])} L${f(tip1[0])},${f(tip1[1])}" stroke="${P.outline}" stroke-width="${6.4 + 2 * OW}" stroke-linecap="round"/>`);
      g.push(`<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="11" ry="10" transform="rotate(${f((th * 180) / Math.PI)} ${f(c[0])} ${f(c[1])})"${sk} fill="${P.green}"/>`);
      g.push(`<path d="M${f(tip0[0])},${f(tip0[1])} L${f(tip1[0])},${f(tip1[1])}" stroke="${P.green}" stroke-width="6.4" stroke-linecap="round"/>`);
      const t = add(c, pol(8.5, up));
      g.push(`<circle cx="${f(t[0])}" cy="${f(t[1])}" r="4.6"${sk} fill="${P.green}"/>`);
    } else {
      if (pose.prop === 'spoon' && limb === arms.R) {
        // mestolo di legno stretto nel pugno, verso l'alto
        const up = deg(-96);
        const a0 = add(h, pol(-6, up));
        const a1 = add(h, pol(28, up));
        const bowl = add(h, pol(36, up));
        g.push(`<path d="M${f(a0[0])},${f(a0[1])} L${f(a1[0])},${f(a1[1])}" stroke="#B9783F" stroke-width="5.4" stroke-linecap="round"/>`);
        g.push(`<ellipse cx="${f(bowl[0])}" cy="${f(bowl[1])}" rx="7" ry="10" transform="rotate(-6 ${f(bowl[0])} ${f(bowl[1])})" fill="#D99A58"/><ellipse cx="${f(bowl[0] - 1.5)}" cy="${f(bowl[1] - 2)}" rx="3.6" ry="5.4" fill="#E9B97F"/>`);
      }
      // muffola: palmo ovale lungo l'avambraccio, pollice verso l'interno
      const c = add(h, pol(2.5, th));
      g.push(`<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="11.5" ry="9.6" transform="rotate(${f((th * 180) / Math.PI)} ${f(c[0])} ${f(c[1])})"${sk} fill="${P.green}"/>`);
      const t = add(h, pol(8, inner + (inner > th ? -deg(25) : deg(25))));
      g.push(`<circle cx="${f(t[0])}" cy="${f(t[1])}" r="4.8"${sk} fill="${P.green}"/>`);
      if (!ol) g.push(`<ellipse cx="${f(c[0] - 2)}" cy="${f(c[1] - 3)}" rx="4" ry="2.6" fill="${P.greenLight}" opacity=".55"/>`);
    }
    return g.join('');
  }

  // --- verdure -------------------------------------------------------------------------------------------------
  const vegScale = conceptKey === 'C' ? 1.06 : 1;
  const sk = stroke;
  const lettuceR = [
    ruffle(163, 74, 13, 24, 22),
    ruffle(178, 88, 12, 21, 48),
    ruffle(150, 68, 11, 20, 4),
  ];
  const lettuce =
    lettuceR.map((d, i) => `<path d="${d}" fill="${i === 1 ? P.lettuceLo : P.lettuce}"${sk}/>`).join('') +
    `<path d="M156,100 Q160,78 163,56 M166,102 Q174,90 186,74 M150,98 Q150,82 150,52" stroke="${P.vein}" stroke-width="2" stroke-linecap="round" fill="none" opacity=".75"/>`;
  const tuftL = `<path d="${ruffle(66, 98, 9, 16, -48, 7)}" fill="${P.lettuceLo}"${sk}/><path d="${ruffle(58, 104, 8, 13, -70, 7)}" fill="${P.lettuce}"${sk}/>`;
  const ridge = (y, w) => `<path d="M${-w},${y} Q0,${y + 3} ${w},${y - 1}" stroke="${P.carrotLine}" stroke-width="2.2" stroke-linecap="round" fill="none"/>`;
  const carrot = `<g transform="translate(84,110) rotate(-25) scale(${vegScale})">
    <path d="M-5,-74 Q-12,-90 -4,-96 Q0,-86 0,-76 Q2,-92 12,-94 Q10,-82 4,-74 Z" fill="${P.leaf}"${sk}/>
    <path d="M-9,0 C-12,-24 -17,-46 -16,-60 C-15,-78 15,-78 16,-60 C17,-46 12,-24 9,0 Z" fill="${carrotFill}"${sk}/>
    ${ridge(-58, 7)}${ridge(-44, 8)}${ridge(-30, 6)}
    ${ol ? '' : `<path d="M-9,-64 C-10,-50 -9,-36 -6,-22" stroke="#FFE0A3" stroke-width="3" stroke-linecap="round" fill="none" opacity=".6"/>`}
  </g>`;
  const tomato = `<g transform="translate(120,82) scale(${vegScale}) translate(-120,-82)">
    <circle cx="120" cy="84" r="24" fill="${tomatoFill}"${sk}/>
    ${ol ? `<path d="M100,92 Q108,104 124,104" stroke="${P.tomatoLo}" stroke-width="5" stroke-linecap="round" fill="none" opacity=".5"/>` : ''}
    <ellipse cx="110" cy="74" rx="7.5" ry="4.6" fill="#FFB09C" opacity=".75" transform="rotate(-28 110 74)"/>
    <path d="M120,63 l5,-7 l2.6,7.6 l8.6,-1.6 l-6,6.4 l-10.2,2.4 l-10.2,-2.4 l-6,-6.4 l8.6,1.6 l2.6,-7.6 z" fill="${P.green}"${ol ? ` stroke="${P.outline}" stroke-width="2.2" stroke-linejoin="round"` : ''}/>
    <path d="M120,62 Q121,56 124,53" stroke="${P.greenDark}" stroke-width="3" stroke-linecap="round" fill="none"/>
  </g>`;
  const handleD = `M${CX - 37},${b.top + 12} C${CX - 44},20 ${CX + 44},20 ${CX + 37},${b.top + 12}`;
  const backRim = `<path d="M${CX - b.w0 + 7},${b.top + 6} C${CX - b.w0 + 9},${b.top - 9} ${CX + b.w0 - 9},${b.top - 9} ${CX + b.w0 - 7},${b.top + 6} Z" fill="${P.rim}"${sk}/>`;

  // --- corpo -----------------------------------------------------------------------------------------------------
  const shade =
    C.shading === 'soft'
      ? `<ellipse cx="${CX + b.w1 + 14}" cy="${b.top + H * 0.62}" rx="${b.w1 * 0.5}" ry="${H * 0.75}" fill="${P.creamLo}" opacity=".55" clip-path="url(#${id}c)"/>` +
        `<ellipse cx="${CX}" cy="${b.bot + 14}" rx="${b.w1 + 10}" ry="22" fill="${P.creamLo}" opacity=".5" clip-path="url(#${id}c)"/>` +
        `<path d="M${CX - b.w0 + 12},${b.top + 9} C${CX - 20},${b.top + 4} ${CX + 20},${b.top + 4} ${CX + b.w0 - 12},${b.top + 9}" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" fill="none" opacity=".55"/>`
      : `<path d="M${CX + b.w0 - 8},${b.top} C${CX + b.w1 - 4},${b.top + H * 0.4} ${CX + b.w1 - 2},${b.top + H * 0.8} ${CX + b.w1 - 22},${b.bot + 6} L${CX + b.w1 + 20},${b.bot + 6} L${CX + b.w1 + 20},${b.top} Z" fill="${P.creamShade}" clip-path="url(#${id}c)"/>` +
        `<rect x="${CX - b.w1 - 5}" y="${b.bot - 11}" width="${2 * b.w1 + 10}" height="20" fill="${P.creamShade}" clip-path="url(#${id}c)"/>`;
  const body =
    `<path d="${bodyPath(b)}" fill="${bodyFill}"/>` +
    shade +
    `<path d="M${CX - b.w0 + 4},${b.top + 7} C${CX - 30},${b.top + 2} ${CX + 30},${b.top + 2} ${CX + b.w0 - 4},${b.top + 7}" stroke="${P.rim}" stroke-width="2.4" stroke-linecap="round" fill="none" opacity="${ol ? 0.9 : 0.8}"/>` +
    `<path d="${bodyPath(b)}" fill="none" stroke="${ol ? P.outline : P.edge}" stroke-width="${ol ? OW : 1.6}" stroke-linejoin="round"${ol ? '' : ` opacity="${opt.view === 'tq' ? 0.3 : 0.7}"`}/>`;

  // --- viso ------------------------------------------------------------------------------------------------------
  const E = C.eye;
  const ex = [CX - E.dx, CX + E.dx];
  let eyes = '';
  const openEye = (x, dy = 0, lx = 0) =>
    `<ellipse cx="${x}" cy="${E.y + dy}" rx="${E.rx}" ry="${E.ry}" fill="${P.eye}"/><circle cx="${f(x + E.rx * 0.32 + lx)}" cy="${f(E.y + dy - E.ry * 0.38)}" r="${f(E.rx * 0.4)}" fill="#fff"/><circle cx="${f(x - E.rx * 0.3 + lx)}" cy="${f(E.y + dy + E.ry * 0.36)}" r="${f(E.rx * 0.17)}" fill="#fff" opacity=".85"/>`;
  const arcEye = (x) => `<path d="M${x - E.rx - 1},${E.y + 2} Q${x},${E.y - E.ry} ${x + E.rx + 1},${E.y + 2}" stroke="${P.eye}" stroke-width="4.2" stroke-linecap="round" fill="none"/>`;
  if (pose.eyes === 'happy') eyes = arcEye(ex[0]) + arcEye(ex[1]);
  else if (pose.eyes === 'wink') eyes = openEye(ex[0]) + arcEye(ex[1]);
  else if (pose.eyes === 'up') eyes = openEye(ex[0], -1.5, 1.5) + openEye(ex[1], -1.5, 1.5);
  else eyes = openEye(ex[0]) + openEye(ex[1]);
  const my = E.y + E.ry + 6;
  const by = E.y - E.ry - 7;
  if (pose.brows === 'worried')
    eyes += [-1, 1].map((sd) => { const x = CX + sd * E.dx; return `<path d="M${x - sd * 9},${by - 6} Q${x},${by - 2} ${x + sd * 8},${by + 1}" stroke="${P.eye}" stroke-width="3.4" stroke-linecap="round" fill="none"/>`; }).join('');
  if (pose.brows === 'raised')
    eyes += [-1, 1].map((sd) => { const x = CX + sd * E.dx; return `<path d="M${x - 8},${by - 2} Q${x},${by - 8} ${x + 8},${by - 2}" stroke="${P.eye}" stroke-width="3.4" stroke-linecap="round" fill="none"/>`; }).join('');
  const mouths = {
    smile: `<path d="M${CX - 10},${my} Q${CX},${my + 9} ${CX + 10},${my}" stroke="${P.mouth}" stroke-width="3.6" stroke-linecap="round" fill="none"/>`,
    open: `<path d="M${CX - 12},${my - 1} Q${CX},${my + 3} ${CX + 12},${my - 1} Q${CX + 11},${my + 17} ${CX},${my + 17} Q${CX - 11},${my + 17} ${CX - 12},${my - 1} Z" fill="${P.mouth}"/><path d="M${CX - 6.5},${my + 13} Q${CX},${my + 6.5} ${CX + 6.5},${my + 13} Q${CX},${my + 17.5} ${CX - 6.5},${my + 13} Z" fill="${P.tongue}"/>`,
    hmm: `<path d="M${CX - 7},${my + 4} Q${CX + 1},${my + 1} ${CX + 8},${my + 5}" stroke="${P.mouth}" stroke-width="3.6" stroke-linecap="round" fill="none"/>`,
    wavy: `<path d="M${CX - 10},${my + 5} q2.5,-3.5 5,0 t5,0 t5,0 t5,0" stroke="${P.mouth}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
    o: `<ellipse cx="${CX}" cy="${my + 6}" rx="6" ry="7.5" fill="${P.mouth}"/><ellipse cx="${CX}" cy="${my + 9.5}" rx="3.6" ry="2.6" fill="${P.tongue}"/>`,
  };
  const cheeks = `<ellipse cx="${CX - E.dx - 16}" cy="${E.y + E.ry + 5}" rx="10.5" ry="6.6" fill="${P.cheek}" opacity=".72"/><ellipse cx="${CX + E.dx + 16}" cy="${E.y + E.ry + 5}" rx="10.5" ry="6.6" fill="${P.cheek}" opacity=".72"/>`;
  const leaf = `<g transform="translate(${CX + b.w1 * 0.42},${b.bot - 25}) rotate(38)"><path d="M0,-16 Q13,0 0,16 Q-13,0 0,-16 Z" fill="${P.leaf}"${ol ? ` stroke="${P.outline}" stroke-width="2.4" stroke-linejoin="round"` : ''}/><path d="M0,-11 L0,12" stroke="${P.leafVein}" stroke-width="2.2" stroke-linecap="round"/></g>`;

  // --- gambe -----------------------------------------------------------------------------------------------------
  const foot = (lg, side) => {
    const a = lg.h;
    const cx = a[0] + side * 4;
    const cy = a[1] + 4;
    return `<path d="M${cx - 15},${cy + 5} Q${cx - 16},${cy - 9} ${cx},${cy - 9} Q${cx + 16},${cy - 9} ${cx + 15},${cy + 5} Q${cx},${cy + 9} ${cx - 15},${cy + 5} Z" fill="${P.greenDark}"${ol ? ` stroke="${P.outline}" stroke-width="${OW}" stroke-linejoin="round"` : ''}/>` +
      (ol ? '' : `<ellipse cx="${cx - 4}" cy="${cy - 4}" rx="5" ry="2.4" fill="${P.greenLight}" opacity=".5"/>`);
  };

  // --- extra ------------------------------------------------------------------------------------------------------
  const spark = (x, y, flip) => `<g transform="translate(${x},${y}) scale(${flip ? -1 : 1},1)"><path d="M0,-6 L-3,-20 M9,-2 L21,-12 M11,9 L26,9" stroke="${P.spark}" stroke-width="4.2" stroke-linecap="round"/></g>`;
  let extra = '';
  if (pose.spark?.includes('R')) extra += spark(arms.R.h[0] + 10, arms.R.h[1] - 14);
  if (pose.spark?.includes('L')) extra += spark(arms.L.h[0] - 10, arms.L.h[1] - 14, true);
  if (pose.sweat) extra += `<path d="M${mx(CX + b.w0 + 4)},${b.top + 14} q-7,11 0,15 q7,-4 0,-15 Z" fill="#8FD0F2"/><ellipse cx="${mx(CX + b.w0 + 2)}" cy="${b.top + 24}" rx="1.6" ry="2.6" fill="#fff" opacity=".8"/>`;
  if (pose.question) extra += `<text x="196" y="74" font-family="N" font-weight="800" font-size="46" fill="#8CC63F"${ol ? ` stroke="${P.outline}" stroke-width="2.5"` : ''}>?</text>`;

  const shadow = `<ellipse cx="${mx(CX) + (tq ? 6 : 0)}" cy="${ankleY + 12}" rx="${b.w1 - 4}" ry="7" fill="#3B2A10" opacity=".1"/>`;
  // cappello da chef grande, a toque: fascia leggermente svasata e sbuffo largo che sporge sopra la fascia.
  // Un solo contorno esterno (sagome più grandi color crema scuro sotto), ombra morbida in basso a destra di ogni
  // sbuffo (cerchi spostati sotto quelli bianchi), nessun id SVG.
  const t0 = b.top;
  const LINE = '#DCD2C0';
  const puffs = [[CX - 44, t0 - 44, 22], [CX - 19, t0 - 62, 27], [CX + 12, t0 - 67, 28], [CX + 42, t0 - 50, 24], [CX + 1, t0 - 44, 28]];
  const bandD = `M${CX - 37},${t0 + 4} L${CX - 42},${t0 - 30} Q${CX},${t0 - 37} ${CX + 42},${t0 - 30} L${CX + 37},${t0 + 4} Q${CX},${t0 + 9} ${CX - 37},${t0 + 4} Z`;
  const chefHat =
    `<path d="${bandD}" fill="#fff" stroke="${LINE}" stroke-width="4.4" stroke-linejoin="round"/>` +
    `<path d="M${CX - 20},${t0 - 26} L${CX - 18},${t0 + 4} M${CX},${t0 - 28} L${CX},${t0 + 6} M${CX + 20},${t0 - 26} L${CX + 18},${t0 + 4}" stroke="#EFE9DE" stroke-width="3" stroke-linecap="round"/>` +
    `<path d="M${CX - 33},${t0 - 1} Q${CX},${t0 + 4} ${CX + 33},${t0 - 1}" stroke="#ECE5D8" stroke-width="5" stroke-linecap="round" fill="none"/>` +
    puffs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + 2.2}" fill="${LINE}"/>`).join('') +
    puffs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#EDE7DB"/>`).join('') +
    puffs.map(([x, y, r]) => `<circle cx="${x - 2.4}" cy="${y - 3}" r="${r - 3}" fill="#fff"/>`).join('') +
    `<ellipse cx="${CX - 22}" cy="${t0 - 70}" rx="9" ry="5.5" fill="#fff" opacity=".95"/>` +
    `<path d="M${CX - 52},${t0 - 30} Q${CX},${t0 - 18} ${CX + 52},${t0 - 33}" stroke="#E6DFD1" stroke-width="3" stroke-linecap="round" fill="none" opacity=".9"/>`;
  // Mina Chef: il cappello sta nell'apertura della borsa al posto delle verdure (manico nascosto sotto)
  const veg = pose.chef ? [chefHat] : [lettuce, tube(handleD, 15), tuftL, carrot, tomato];
  // fianco della borsa in 3/4: la stessa sagoma della borsa (stessi angoli arrotondati), spostata verso il retro e
  // disegnata dietro la faccia anteriore. Si vede solo la striscia a destra: i bordi in alto e in basso proseguono
  // dritti da quelli della faccia anteriore, quindi niente punte, gradini o pannelli staccati. Colore più scuro verso
  // il retro (faccia in ombra), contorno chiaro.
  const sidePanel = tq
    ? (() => {
        defs.push(`<linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#F1DCB0"/><stop offset="0.84" stop-color="#ECD3A3"/><stop offset="1" stop-color="#DCBD86"/></linearGradient>`);
        const tr = `translate(${TQ.side},0) translate(${CX + TQ.dx},0) scale(${TQ.k},1) translate(${-CX},0)`;
        return (
          `<g transform="${tr}"><path d="${bodyPath(b)}" fill="url(#${id}s)"/>` +
          `<path d="${bodyPath(b)}" fill="none" stroke="${P.edge}" stroke-width="1.8" stroke-linejoin="round" opacity=".55"/></g>`
        );
      })()
    : '';
  const front = `${backRim}${veg.join('')}<g transform="translate(0,${f(-breath)}) translate(${CX},${b.bot}) scale(1,${f(1 + breath / 240)}) translate(${-CX},${-b.bot})">${body}<g transform="translate(${tq ? -5 : 0},0)">${cheeks}${eyes}${mouths[pose.mouth] ?? mouths.smile}</g>${leaf}</g>`;
  const figure = [
    shadow,
    tube(limbPath(legs.R), W + 1, P.green, false),
    foot(legs.R, 1),
    tube(limbPath(legs.L), W + 1, P.green, false),
    foot(legs.L, -1),
    sidePanel,
    tq ? `<g transform="translate(${CX + TQ.dx},0) scale(${TQ.k},1) translate(${-CX},0)">${front}</g>` : front,
  ];
  // braccia: tubo + mano (la mano dopo il contorno, il tubo pieno sopra la giunzione del polso)
  for (const k of ['L', 'R']) {
    const limb = arms[k];
    const kind = pose[`${k}h`] ?? 'mitten';
    const tilt = k === 'R' ? (pose.handTilt ?? 0) : -(pose.handTiltL ?? 0);
    const d = limbPath(limb);
    const parts = [];
    if (ol) parts.push(`<path d="${d}" stroke="${P.outline}" stroke-width="${W + 2 * OW}" stroke-linecap="round" fill="none"/>`);
    parts.push(hand(limb, kind === 'chin' ? 'mitten' : kind, tilt));
    parts.push(`<path d="${d}" stroke="${P.green}" stroke-width="${W}" stroke-linecap="round" fill="none"/>`);
    parts.push(`<path d="${d}" stroke="${P.greenLight}" stroke-width="${f(W * 0.28)}" stroke-linecap="round" fill="none" opacity="${ol ? 0.5 : 0.65}" transform="translate(-1.6,-1.8)"/>`);
    // in 3/4 il braccio lontano (destro) passa dietro la borsa, un po' più scuro
    if (tq && k === 'R') figure.splice(figure.indexOf(sidePanel), 0, `<g opacity=".92">${parts.join('')}</g>`);
    else figure.push(...parts);
  }
  figure.push(extra);

  // --- rig -------------------------------------------------------------------------------------------------------
  let rig = '';
  if (opt.rig) {
    const J = { spalla: '#9B6BD3', gomito: '#3C8CE7', mano: '#2FC0CE', anca: '#F06AA0', ginocchio: '#F08A3C', piede: '#F2C230' };
    const bone = (a, z) => `<path d="M${f(a[0])},${f(a[1])} L${f(z[0])},${f(z[1])}" stroke="#7A5BC7" stroke-width="2" stroke-linecap="round" opacity=".85"/>`;
    const dot = (p, c) => `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="5.6" fill="${c}" stroke="#fff" stroke-width="2"/>`;
    const neck = [mx(CX), b.top + 16];
    const pelvis = [mx(CX), b.bot - 4];
    for (const k of ['L', 'R']) {
      rig += bone(arms[k].s, arms[k].e) + bone(arms[k].e, arms[k].h) + bone(legs[k].s, legs[k].e) + bone(legs[k].e, legs[k].h);
      rig += bone(neck, arms[k].s) + bone(pelvis, legs[k].s);
    }
    rig += bone(neck, pelvis);
    for (const k of ['L', 'R']) {
      rig += dot(arms[k].s, J.spalla) + dot(arms[k].e, J.gomito) + dot(arms[k].h, J.mano) + dot(legs[k].s, J.anca) + dot(legs[k].e, J.ginocchio) + dot(legs[k].h, J.piede);
    }
  }
  const size = opt.size ?? 240;
  // inquadratura più larga della borsa: mani alzate, dito teso e trattini non vengono mai tagliati
  const vb = opt.badge ? (pose.chef ? '22 8 196 196' : '28 44 184 184') : '-24 0 288 285';
  const hgt = opt.badge ? size : f((size * 285) / 288);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${hgt}" viewBox="${vb}"><defs>${defs.join('')}</defs><g opacity="${opt.rig ? 0.45 : 1}">${figure.join('')}</g>${rig}</svg>`;
}

// ---------------------------------------------------------------------------------------------------------------
// Pagine
const CSS = `${FONTS}
body{margin:0;background:#FDF8F0;font-family:N,sans-serif;color:#174F37}
.wrap{padding:34px 38px 38px}
h1{font-size:32px;font-weight:800;margin:0}
.lead{font-size:17px;color:#5F6B64;margin:6px 0 22px}
.tag{display:inline-block;background:#1F6B4A;color:#fff;font-weight:800;font-size:21px;padding:9px 22px;border-radius:16px;margin:22px 0 14px}
.card{background:#F3F4E4;border-radius:26px;padding:14px;text-align:center}
.label{font-weight:800;font-size:18px;margin-top:4px}.sub{font-size:14px;color:#5F6B64}
.row{display:flex;gap:16px;align-items:stretch}
.legend{background:#ECF0DC;border-radius:22px;padding:18px 22px;font-size:17px;line-height:2.05;min-width:230px}
.legend b{font-size:19px;display:block;margin-bottom:4px}
.dot{display:inline-block;width:15px;height:15px;border-radius:50%;border:2.5px solid;margin-right:10px;vertical-align:-2px}
.seq{display:flex;align-items:center;gap:8px}.arrow{font-size:30px;color:#2E8B47;font-weight:800}
.num{display:inline-block;width:26px;height:26px;border-radius:50%;background:#1F6B4A;color:#fff;font-weight:800;font-size:15px;line-height:26px;margin-right:6px}
`;

function rigSheet(k) {
  const C = CONCEPTS[k];
  const poses = [
    ['idle', 'Idle', 'neutra'],
    ['salutoR', 'Saluto', 'braccio destro'],
    ['salutoL', 'Saluto', 'braccio sinistro'],
    ['felice', 'Felice', 'entrambe le braccia'],
    ['pensierosa', 'Pensierosa', 'mano al mento'],
  ];
  const seq = [
    ['idle', 'Inizio', '0 s'],
    ['alza', 'Alza il braccio', '0,2 s'],
    ['salutoR', 'Saluto', '0,4 s'],
    ['abbassa', 'Abbassa', '0,6 s'],
    ['idle', 'Torna neutra', '0,8 s'],
  ];
  const leg = [['#9B6BD3', 'Spalla'], ['#3C8CE7', 'Gomito'], ['#2FC0CE', 'Polso / mano'], ['#F06AA0', 'Anca'], ['#F08A3C', 'Ginocchio'], ['#F2C230', 'Caviglia / piede']];
  return `<html><head><style>${CSS}</style></head><body><div class="wrap">
    <h1>Mina — concept ${C.name}</h1><div class="lead">${C.note}</div>
    <span class="tag">Rig 2D (struttura)</span>
    <div class="row">
      <div class="card" style="flex:1">${mina(k, { size: 250 })}<div class="label">Figura</div></div>
      <div class="card" style="flex:1">${mina(k, { size: 250, rig: true })}<div class="label">Scheletro e punti di rig</div></div>
      <div class="card" style="flex:1">${mina(k, { size: 250, pose: 'indica' })}<div class="label">Indica</div></div>
      <div class="legend"><b>Punti di rig</b>${leg.map(([c, n]) => `<div><span class="dot" style="border-color:${c};background:${c}33"></span>${n} (×2)</div>`).join('')}
        <div class="sub" style="line-height:1.4;margin-top:8px">Gomito e ginocchio calcolati dal rig: sempre verso l'esterno, mai spezzati.</div></div>
    </div>
    <span class="tag">Pose principali</span>
    <div class="row">${poses.map(([p, n, s]) => `<div class="card" style="flex:1">${mina(k, { size: 190, pose: p })}<div class="label">${n}</div><div class="sub">(${s})</div></div>`).join('')}</div>
    <span class="tag">Sequenza saluto</span>
    <div class="seq">${seq.map(([p, n, s], i) => `${i ? '<span class="arrow">→</span>' : ''}<div class="card" style="flex:1">${mina(k, { size: 160, pose: p })}<div class="label"><span class="num">${i + 1}</span>${n}</div><div class="sub">(${s})</div></div>`).join('')}</div>
  </div></body></html>`;
}

function compareSheet() {
  return `<html><head><style>${CSS}</style></head><body><div class="wrap">
    <h1>Mina — tre concept a confronto</h1><div class="lead">Stesso rig e stesse proporzioni di base; cambiano forma della borsa, finitura e viso. Scegli una direzione (o cosa prendere da ciascuna).</div>
    <div class="row">${Object.keys(CONCEPTS)
      .map((k) => `<div class="card" style="flex:1;padding:18px 10px">
        <div style="display:flex;justify-content:center;align-items:flex-end">${mina(k, { size: 260 })}${mina(k, { size: 180, pose: 'salutoR' })}</div>
        <div class="label" style="font-size:22px">${CONCEPTS[k].name}</div><div class="sub" style="padding:4px 14px 0;font-size:15px">${CONCEPTS[k].note}</div>
        <div style="display:flex;justify-content:center;gap:12px;margin-top:12px;align-items:flex-end">${[96, 64, 44].map((s) => `<div class="sub">${mina(k, { size: s })}<br>${s} pt</div>`).join('')}</div>
      </div>`)
      .join('')}</div>
  </div></body></html>`;
}

// animazione del saluto: mano interpolata, piccola oscillazione, respiro
const ease = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));
const lerp = (a, z, t) => [a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t];
function wavePose(t) {
  const up = [212, 104];
  let R = 'rest';
  let Rh = 'mitten';
  let tilt = 0;
  let mouth = 'smile';
  let spark = '';
  if (t < 0.45) {
    const k = ease(t / 0.45);
    R = (rest) => lerp(rest, up, k);
    Rh = t > 0.15 ? 'open' : 'mitten';
    mouth = t > 0.2 ? 'open' : 'smile';
  } else if (t < 1.75) {
    const w = Math.sin(((t - 0.45) / 0.433) * Math.PI * 2);
    R = [up[0] + 5 * w, up[1] + 2 * Math.abs(w)];
    tilt = 20 * w;
    Rh = 'open';
    mouth = 'open';
    spark = 'R';
  } else if (t < 2.25) {
    const k = ease((t - 1.75) / 0.5);
    R = (rest) => lerp(up, rest, k);
    Rh = t < 2.05 ? 'open' : 'mitten';
  }
  const breath = 1.2 * Math.sin((t / 1.6) * Math.PI * 2);
  return { L: REST_L, R, Rh, handTilt: tilt, eyes: 'open', mouth, spark, breath };
}

module.exports = { mina, CONCEPTS, POSES, CSS, wavePose, ease, lerp };

if (require.main === module) (async () => {
  const [outDir, appUrl] = process.argv.slice(2);
  if (!outDir) throw new Error('uso: node scripts/concept/mina-concept.cjs <cartella> [url-base]');
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });
  const shot = async (html, file) => {
    await page.setContent(html);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(outDir, file), fullPage: true });
    process.stdout.write(`${file}\n`);
  };
  await page.setViewportSize({ width: 1400, height: 700 });
  await shot(compareSheet(), '01_confronto_concept.png');
  let n = 2;
  for (const k of Object.keys(CONCEPTS)) {
    await shot(rigSheet(k), `0${n++}_concept_${k}_rig.png`);
  }

  // prova nel banner vero della Home: la mascotte attuale nascosta, il concept nello stesso posto
  if (appUrl) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'it-IT', reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    const delta = new Date('2026-11-23T12:15:00').getTime() - Date.now();
    await p.addInitScript((d) => {
      const R = Date;
      class D extends R {
        constructor(...a) {
          if (a.length === 0) super(R.now() + d);
          else super(...a);
        }
        static now() {
          return R.now() + d;
        }
      }
      Date = D;
    }, delta);
    await p.goto(appUrl + '/onboarding');
    await p.waitForTimeout(2000);
    for (let i = 0; i < 45; i++) {
      if (p.url().includes('/abbonamento')) break;
      const next = p.getByRole('button', { name: /^(Avanti|Salta|Continua|Procedi)/ }).filter({ visible: true }).first();
      if (!(await next.count())) {
        await p.waitForTimeout(800);
        continue;
      }
      await next.click().catch(() => {});
      await p.waitForTimeout(500);
      if (await p.getByText(/Preparo la tua settimana/).count()) await p.waitForTimeout(4000);
    }
    await p.goto(appUrl + '/');
    await p.waitForTimeout(2600);
    const sel = '[aria-label="Mina, la tua borsetta della spesa"]';
    const box = await p.locator(sel).first().boundingBox();
    const crops = [];
    const clip = { x: 0, y: 0, width: 390, height: Math.round(box.y + box.height + 14) };
    crops.push(['Attuale', await p.screenshot({ clip })]);
    for (const k of Object.keys(CONCEPTS)) {
      await p.evaluate(
        ({ sel, svg, box }) => {
          document.querySelector(sel).style.visibility = 'hidden';
          document.getElementById('concept')?.remove();
          const d = document.createElement('div');
          d.id = 'concept';
          const h = box.height * 1.12;
          const w = (h * 288) / 285;
          d.style.cssText = `position:fixed;left:${box.x + box.width / 2 - w / 2}px;top:${box.y + box.height - h + 4}px;width:${w}px;height:${h}px;pointer-events:none;z-index:9`;
          d.innerHTML = svg.replace(/width="[^"]+" height="[^"]+"/, 'width="100%" height="100%"');
          document.body.appendChild(d);
        },
        { sel, svg: mina(k, { pose: 'salutoR' }), box },
      );
      crops.push([CONCEPTS[k].name, await p.screenshot({ clip })]);
    }
    await ctx.close();
    await page.setViewportSize({ width: 1400, height: 400 });
    await shot(
      `<html><head><style>${CSS}</style></head><body><div class="wrap"><h1>I concept nel banner della Home</h1><div class="lead">App reale (demo web, 390 pt): la mascotte attuale e, al suo posto, ciascun concept nella posa del saluto.</div>
      <div class="row">${crops.map(([n, png]) => `<div style="flex:1"><div class="label" style="margin-bottom:8px">${n}</div><img style="width:100%;border-radius:18px" src="data:image/png;base64,${png.toString('base64')}"></div>`).join('')}</div></div></body></html>`,
      '05_concept_nella_home.png',
    );
  }

  // video del saluto: scheletro visibile + i tre concept, 30 fps, 3 s ripetuti due volte
  const frames = path.join(outDir, '_frames');
  fs.mkdirSync(frames, { recursive: true });
  const vp = await b.newPage({ viewport: { width: 1280, height: 520 }, deviceScaleFactor: 1 });
  await vp.setContent(`<html><head><style>${CSS} .p{flex:1;text-align:center}</style></head><body><div class="wrap" style="padding:22px 26px"><div class="row" id="r"></div></div></body></html>`);
  await vp.evaluate(() => document.fonts.ready);
  const FPS = 30;
  const DUR = 3;
  for (let i = 0; i < FPS * DUR; i++) {
    const pose = wavePose(i / FPS);
    const html = [
      `<div class="card p">${mina('A', { size: 270, pose, rig: true })}<div class="label">Rig (concept A)</div></div>`,
      ...Object.keys(CONCEPTS).map((k) => `<div class="card p">${mina(k, { size: 270, pose })}<div class="label">${CONCEPTS[k].name}</div></div>`),
    ].join('');
    await vp.evaluate((h) => (document.getElementById('r').innerHTML = h), html);
    await vp.screenshot({ path: path.join(frames, `f${String(i).padStart(3, '0')}.png`) });
  }
  const list = path.join(frames, 'list.txt');
  fs.writeFileSync(list, ['', ''].map(() => fs.readdirSync(frames).filter((x) => x.endsWith('.png')).sort().map((x) => `file '${path.join(frames, x)}'\nduration ${1 / FPS}`).join('\n')).join('\n'));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-vf', `fps=${FPS},format=yuv420p`, '-c:v', 'libx264', '-crf', '20', path.join(outDir, '06_saluto_concept.mp4')]);
  fs.rmSync(frames, { recursive: true, force: true });
  process.stdout.write('06_saluto_concept.mp4\n');
  await b.close();
})();
