/**
 * Disegno 2D di Luca dallo scheletro condiviso (concept A e B).
 *
 * Ogni parte è un insieme di forme semplici (ellissoidi proiettati, capsule, sezioni del busto) ordinate per
 * profondità: girando lo scheletro si ottengono fronte, tre quarti e profilo dalle stesse parti (rig 2.5D).
 *  - stile `cel` (A): tinte piatte, ombra a bordo netto, contorno sottile colorato;
 *  - stile `soft` (B): senza contorno, ombra morbida, luce di taglio e ombre di contatto tra le parti.
 */
import { DIM, EXPRESSIONS, PAL, POSES, THREE, applyPose, buildSkeleton } from './model.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const STYLES = {
  cel: { outline: 2.1, shadowBlur: 0, shadowShift: [5, 6], shadowAlpha: 1, rim: 0, contact: 0, light: [-1, -1] },
  soft: { outline: 0, shadowBlur: 5, shadowShift: [8, 9], shadowAlpha: 0.9, rim: 0.55, contact: 0.22, light: [-1, -1] },
};

function darker(hex, k = 0.62) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v * k));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// ─────────────────────────────── forme ───────────────────────────────

function trace(ctx, s) {
  if (s.t === 'ell') {
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, Math.max(0.1, s.rx), Math.max(0.1, s.ry), s.rot || 0, 0, Math.PI * 2);
  } else if (s.t === 'cap') {
    const a = Math.atan2(s.y2 - s.y1, s.x2 - s.x1);
    const px = Math.cos(a + Math.PI / 2);
    const py = Math.sin(a + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(s.x1 + px * s.r1, s.y1 + py * s.r1);
    ctx.lineTo(s.x2 + px * s.r2, s.y2 + py * s.r2);
    ctx.arc(s.x2, s.y2, s.r2, a + Math.PI / 2, a - Math.PI / 2, true);
    ctx.lineTo(s.x1 - px * s.r1, s.y1 - py * s.r1);
    ctx.arc(s.x1, s.y1, s.r1, a - Math.PI / 2, a + Math.PI / 2, true);
    ctx.closePath();
  } else if (s.t === 'poly') {
    smooth(ctx, s.pts, s.tension ?? 1);
  } else if (s.t === 'quad') {
    ctx.beginPath();
    ctx.moveTo(s.pts[0][0], s.pts[0][1]);
    for (let i = 1; i < 4; i++) ctx.lineTo(s.pts[i][0], s.pts[i][1]);
    ctx.closePath();
  } else if (s.t === 'mesh') {
    // più tasselli con lo stesso verso in un solo tracciato: riempiti insieme non lasciano fessure tra loro
    ctx.beginPath();
    for (const q of s.polys) {
      ctx.moveTo(q[0][0], q[0][1]);
      for (let i = 1; i < q.length; i++) ctx.lineTo(q[i][0], q[i][1]);
      ctx.closePath();
    }
  } else if (s.t === 'rr') {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot || 0);
    ctx.beginPath();
    ctx.roundRect(-s.w / 2, -s.h / 2, s.w, s.h, s.r);
    ctx.restore();
  }
}

/** Sagoma unica e liscia che avvolge più ellissi (inviluppo convesso): niente rientranze tra cranio e mandibola. */
function hullOf(ells, n = 40) {
  const pts = [];
  for (const e of ells) {
    const c = Math.cos(e.rot || 0);
    const s = Math.sin(e.rot || 0);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const x = Math.cos(a) * e.rx;
      const y = Math.sin(a) * e.ry;
      pts.push([e.x + x * c - y * s, e.y + x * s + y * c]);
    }
  }
  return hullPts(pts);
}

function hullPts(pts) {
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [];
  for (const q of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
    lower.push(q);
  }
  const upper = [];
  for (const q of pts.reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
    upper.push(q);
  }
  return { t: 'poly', pts: [...lower.slice(0, -1), ...upper.slice(0, -1)], tension: 1 };
}

function smooth(ctx, pts, tension = 1) {
  const n = pts.length;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  const k = tension / 6;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k, p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k, p2[0], p2[1]);
  }
  ctx.closePath();
}

// ─────────────────────────────── pittore ───────────────────────────────

/** Riquadro (in pixel logici) che contiene le forme, con margine: il lavoro sulle tele d'appoggio resta lì dentro. */
function bounds(shapes, pad, w, h) {
  let x0 = 1e9;
  let y0 = 1e9;
  let x1 = -1e9;
  let y1 = -1e9;
  const add = (x, y, r = 0) => {
    x0 = Math.min(x0, x - r);
    y0 = Math.min(y0, y - r);
    x1 = Math.max(x1, x + r);
    y1 = Math.max(y1, y + r);
  };
  for (const s of shapes) {
    if (s.t === 'ell') add(s.x, s.y, Math.max(s.rx, s.ry));
    else if (s.t === 'cap') {
      add(s.x1, s.y1, s.r1);
      add(s.x2, s.y2, s.r2);
    } else if (s.t === 'rr') add(s.x, s.y, (s.w + s.h) / 2);
    else for (const q of s.pts) add(q[0], q[1], 6);
  }
  x0 = Math.max(0, Math.floor(x0 - pad));
  y0 = Math.max(0, Math.floor(y0 - pad));
  x1 = Math.min(w, Math.ceil(x1 + pad));
  y1 = Math.min(h, Math.ceil(y1 + pad));
  return x1 > x0 && y1 > y0 ? [x0, y0, x1 - x0, y1 - y0] : null;
}

/** Disegna un gruppo di forme come una sola sagoma: contorno dell'unione, tinta, ombra e luce secondo lo stile. */
function paintGroup(R, g) {
  const { ctx, style, tmpA, tmpB, w, h, dpr } = R;
  const shapes = g.shapes;
  if (!shapes.length) return;
  const bb = bounds(shapes, 30, w / dpr, h / dpr);
  if (!bb) return;
  const [bx, by, bw, bh] = bb;
  /** Copia il riquadro di lavoro da una tela d'appoggio a una destinazione (coordinate in pixel fisici). */
  const blit = (dst, src, dx = 0, dy = 0) => dst.drawImage(src, bx * dpr, by * dpr, bw * dpr, bh * dpr, (bx + dx) * dpr, (by + dy) * dpr, bw * dpr, bh * dpr);
  const light = R.lightDir ?? style.light;
  const ln = Math.hypot(light[0], light[1]) || 1;
  const lx = light[0] / ln;
  const ly = light[1] / ln;
  const sh = Math.hypot(style.shadowShift[0], style.shadowShift[1]);
  const fillAll = (c, color) => {
    c.fillStyle = color;
    for (const s of shapes) {
      trace(c, s);
      c.fill();
    }
  };
  // ombra di contatto sulle parti sotto (solo stile morbido): stacca braccia, testa e zaino dal busto
  if (style.contact && g.contact !== false) {
    const a = tmpA.getContext('2d');
    a.setTransform(dpr, 0, 0, dpr, 0, 0);
    a.clearRect(bx, by, bw, bh);
    fillAll(a, '#1E2233');
    ctx.save();
    ctx.globalAlpha = style.contact;
    ctx.filter = 'blur(7px)';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    blit(ctx, tmpA, -lx * 4, -ly * 6);
    ctx.restore();
  }
  if (style.outline && g.outline !== false) {
    ctx.save();
    ctx.strokeStyle = g.line ?? darker(g.fill, 0.5);
    ctx.lineWidth = style.outline * 2;
    ctx.lineJoin = 'round';
    for (const s of shapes) {
      trace(ctx, s);
      ctx.stroke();
    }
    ctx.restore();
  }
  // tinta + ombra (mezzaluna dal lato opposto alla luce) + luce di taglio
  const a = tmpA.getContext('2d');
  a.setTransform(dpr, 0, 0, dpr, 0, 0);
  a.clearRect(bx, by, bw, bh);
  a.globalCompositeOperation = 'source-over';
  fillAll(a, g.fill);
  if (g.shade !== false) {
    const b = tmpB.getContext('2d');
    const crescent = (color, dx, dy) => {
      b.setTransform(dpr, 0, 0, dpr, 0, 0);
      b.globalCompositeOperation = 'source-over';
      b.clearRect(bx, by, bw, bh);
      fillAll(b, color);
      b.globalCompositeOperation = 'destination-out';
      b.translate(dx, dy);
      fillAll(b, '#000');
      b.globalCompositeOperation = 'source-over';
    };
    const k = g.shadeScale ?? 1;
    crescent(g.shadeColor ?? darker(g.fill, 0.74), lx * sh * k, ly * sh * k);
    a.save();
    a.setTransform(1, 0, 0, 1, 0, 0);
    a.globalCompositeOperation = 'source-atop';
    a.globalAlpha = style.shadowAlpha;
    if (style.shadowBlur) a.filter = `blur(${style.shadowBlur * k}px)`;
    blit(a, tmpB);
    a.restore();
    if (style.rim && g.lightColor) {
      const rk = R.rimWidth ?? 4.8;
      crescent(R.rimColor ?? g.lightColor, -lx * rk * k, -ly * rk * k);
      a.save();
      a.setTransform(1, 0, 0, 1, 0, 0);
      a.globalCompositeOperation = 'source-atop';
      a.globalAlpha = R.rimAlpha ?? style.rim;
      a.filter = 'blur(1.6px)';
      blit(a, tmpB);
      a.restore();
    }
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  blit(ctx, tmpA);
  ctx.restore();
}

/** Per gli oggetti di scena: stessa pittura del personaggio. */
export function paint(R, shapes, fill, extra = {}) {
  paintGroup(R, { shapes, fill, ...extra });
}

// ─────────────────────────────── proiezione ───────────────────────────────

function makeProjector(cx, groundY, S) {
  const p = (v) => [cx + v.x * S, groundY - v.y * S, v.z];
  /** Ellissoide (raggi locali, eventuale rotazione locale attorno a z) → ellisse sullo schermo. */
  const ell = (obj, c, r, rotZ = 0) => {
    const m = obj.matrixWorld;
    const e = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)].map((a) => {
      if (rotZ) a.applyAxisAngle(V(0, 0, 1), rotZ);
      return a.transformDirection(m);
    });
    let qxx = 0;
    let qxy = 0;
    let qyy = 0;
    for (let i = 0; i < 3; i++) {
      const rr = r[i] * r[i];
      qxx += rr * e[i].x * e[i].x;
      qxy += rr * e[i].x * e[i].y;
      qyy += rr * e[i].y * e[i].y;
    }
    const tr = qxx + qyy;
    const det = qxx * qyy - qxy * qxy;
    const d = Math.sqrt(Math.max(0, (tr * tr) / 4 - det));
    const l1 = tr / 2 + d;
    const l2 = tr / 2 - d;
    const ang = Math.abs(qxy) < 1e-9 ? (qxx >= qyy ? 0 : Math.PI / 2) : Math.atan2(l1 - qxx, qxy);
    const w = obj.localToWorld(V(c[0], c[1], c[2]));
    const s = p(w);
    return { t: 'ell', x: s[0], y: s[1], rx: Math.sqrt(l1) * S, ry: Math.sqrt(Math.max(l2, 0.0001)) * S, rot: -ang, z: w.z };
  };
  const pt = (obj, c) => p(obj.localToWorld(V(c[0], c[1], c[2])));
  return { p, ell, pt, S };
}

// ─────────────────────────────── personaggio ───────────────────────────────

/**
 * Disegna Luca. `opts`: posa, espressione, yaw (gradi: 0 fronte, 40 tre quarti, 90 profilo), stile, centro, scala.
 */
/**
 * Variante per i personaggi secondari: stesso corpo e stesso sistema di disegno, capelli (ellissoidi nel sistema della
 * testa) e accessori del viso diversi. Tutto null = Luca, invariato. Si imposta solo per la durata di un disegno.
 */
export const VARIANTE = { capelli: null, viso: null };

export function drawLuca(R, opts) {
  const { ctx, style } = R;
  const J = R.J ?? (R.J = buildSkeleton());
  const pose = typeof opts.pose === 'string' ? POSES[opts.pose] : opts.pose ?? POSES.stand;
  const ex = typeof opts.expr === 'string' ? EXPRESSIONS[opts.expr] : opts.expr ?? EXPRESSIONS.neutra;
  const withHead = ex.head ? { ...pose, head: (pose.head ?? [0, 0, 0]).map((v, i) => v + ex.head[i]) } : pose;
  applyPose(J, withHead, opts.yaw ?? 0);
  const S = opts.scale ?? 3.4;
  const P = makeProjector(opts.x, opts.groundY, S);
  const wz = (o, c = [0, 0, 0]) => o.localToWorld(V(c[0], c[1], c[2])).z;
  const items = [];
  const add = (z, draw) => items.push({ z, draw });
  const G = (shapes, fill, extra = {}) => paintGroup(R, { shapes, fill, ...extra });
  const cap = (a, ra, b, rb) => ({ t: 'cap', x1: a[0], y1: a[1], r1: ra * S, x2: b[0], y2: b[1], r2: rb * S });
  /** Fascia a estremità piatte tra due punti (polsini, risvolti). */
  const band = (a, ra, b, rb) => {
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2;
    const px = Math.cos(ang);
    const py = Math.sin(ang);
    return {
      t: 'quad',
      pts: [
        [a[0] + px * ra * S, a[1] + py * ra * S],
        [b[0] + px * rb * S, b[1] + py * rb * S],
        [b[0] - px * rb * S, b[1] - py * rb * S],
        [a[0] - px * ra * S, a[1] - py * ra * S],
      ],
    };
  };

  // ombra a terra
  if (opts.groundShadow !== false) {
    ctx.save();
    ctx.fillStyle = 'rgba(30,34,51,0.16)';
    ctx.filter = style.outline ? 'none' : 'blur(6px)';
    ctx.beginPath();
    ctx.ellipse(opts.x + (opts.shadowDx ?? 0) * S, opts.groundY + 1.5 * S, (opts.shadowRx ?? 27) * S, 4.2 * S, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // sezioni del busto → sagoma
  const loft = (levels) => {
    const C = levels.map((l) => P.pt(l.o, [0, l.y, l.z ?? 0]));
    const Lp = [];
    const Rp = [];
    levels.forEach((l, i) => {
      const a = C[Math.max(0, i - 1)];
      const b = C[Math.min(C.length - 1, i + 1)];
      let dx = b[0] - a[0];
      let dy = b[1] - a[1];
      const len = Math.hypot(dx, dy) || 1;
      dx /= len;
      dy /= len;
      const nx = -dy;
      const ny = dx;
      const m = l.o.matrixWorld;
      const u = V(1, 0, 0).transformDirection(m).multiplyScalar(l.hw);
      const v = V(0, 0, 1).transformDirection(m).multiplyScalar(l.hd);
      const un = u.x * nx - u.y * ny;
      const vn = v.x * nx - v.y * ny;
      const e = Math.sqrt(un * un + vn * vn) * S;
      Lp.push([C[i][0] + nx * e, C[i][1] + ny * e]);
      Rp.push([C[i][0] - nx * e, C[i][1] - ny * e]);
    });
    return { t: 'poly', pts: [...Lp, ...Rp.reverse()], tension: 0.9 };
  };

  // ── zaino ──
  const hasPack = opts.pack !== false && pose.pack !== false;
  if (hasPack) {
    const o = J.chest;
    const m = o.matrixWorld;
    const exv = V(1, 0, 0).transformDirection(m);
    const ezv = V(0, 0, 1).transformDirection(m);
    const eyv = V(0, 1, 0).transformDirection(m);
    const c = P.pt(o, [0, -1, -17]);
    const wHalf = Math.abs(13.2 * exv.x) + Math.abs(6.8 * ezv.x);
    const rot = Math.atan2(eyv.x, eyv.y);
    const z = wz(o, [0, -1, -17]);
    add(z - 1, () => {
      G([{ t: 'rr', x: c[0], y: c[1], w: wHalf * 2 * S, h: 37 * S, r: 6.5 * S, rot }, P.ell(o, [0, 16.5, -15], [5, 2.6, 3])], PAL.pack, { lightColor: PAL.packLight });
      // tasca davanti (si vede di lato e da dietro)
      if (z > wz(o) - 4 || Math.abs(ezv.x) > 0.3) {
        const pc = P.pt(o, [0, -8, -22.5]);
        const pw = Math.abs(9.5 * exv.x) + Math.abs(2.6 * ezv.x);
        G([{ t: 'rr', x: pc[0], y: pc[1], w: pw * 2 * S, h: 15 * S, r: 3.2 * S, rot }], PAL.packLight, { shadeScale: 0.5, contact: false });
      }
    });
  }

  // ── gambe e scarpe ──
  for (const s of ['L', 'R']) {
    const hip = J['hip' + s];
    const kn = J['kn' + s];
    const an = J['an' + s];
    const z = (wz(hip) + wz(kn) + wz(an)) / 3 - 12;
    add(z, () => {
      const h = P.pt(hip, [0, 0, 0]);
      const k = P.pt(kn, [0, 0, 0]);
      const a = P.pt(an, [0, 9, 0]);
      // scarpa
      const shoe = [P.ell(an, [0, -3.2, -2.8], [5.6, 4.8, 6], 0), P.ell(an, [0, -3.6, 5], [6, 4.4, 8.4]), P.ell(an, [0, -4.3, 13], [5.9, 3.7, 6.4])];
      G(shoe, PAL.shoe, { shadeColor: '#CFCBC3' });
      // pannello grigio e suola
      ctx.save();
      for (const sh of shoe) {
        trace(ctx, sh);
      }
      const mid = P.ell(an, [0, -3.2, 3.5], [6.1, 2, 5.6]);
      ctx.fillStyle = PAL.shoeGrey;
      trace(ctx, mid);
      ctx.fill();
      ctx.restore();
      ctx.save();
      const footY = P.pt(an, [0, -DIM.ankleY, 0])[1];
      ctx.beginPath();
      ctx.rect(0, footY - 1.7 * S, R.w, 3 * S);
      ctx.clip();
      ctx.fillStyle = PAL.sole;
      for (const sh of shoe) {
        trace(ctx, sh);
        ctx.fill();
      }
      ctx.restore();
      const a1 = P.pt(an, [0, 1.6, 0]);
      G([cap(h, 8, k, 6.4), cap(k, 6.4, a, 5.6), band(a, 5.6, a1, 5.7)], PAL.pants, { lightColor: PAL.pantsLight });
      // risvolto
      const a2 = P.pt(an, [0, 4.6, 0]);
      G([band(a2, 5.95, a1, 6.05)], PAL.pantsLight, { shadeScale: 0.5, contact: false });
    });
  }

  // ── bacino ──
  add(wz(J.root) - 14, () => {
    G([loft([{ o: J.root, y: 3, hw: 16.4, hd: 11 }, { o: J.root, y: -5, hw: 16.6, hd: 11 }, { o: J.root, y: -11, hw: 14.4, hd: 10.2 }])], PAL.pants, { contact: false });
  });

  // ── busto (felpa) ──
  const torsoZ = wz(J.chest);
  add(torsoZ, () => {
    const body = loft([
      { o: J.chest, y: 18.5, hw: 7.5, hd: 6.5 },
      { o: J.chest, y: 15.8, hw: 14.5, hd: 8 },
      { o: J.chest, y: 11.5, hw: 19.2, hd: 9.6 },
      { o: J.chest, y: 1, hw: 18.6, hd: 11.6 },
      { o: J.spine, y: 2, hw: 17.4, hd: 11.2 },
      { o: J.root, y: 2, hw: 18.2, hd: 12 },
      { o: J.root, y: -5.5, hw: 17.6, hd: 11.6 },
    ]);
    G([body], PAL.hoodie, { lightColor: PAL.hoodieLight });
    // bordo in fondo, tasca a marsupio e cordini: solo dove il petto è verso la camera
    const facing = V(0, 0, 1).transformDirection(J.chest.matrixWorld).z;
    ctx.save();
    trace(ctx, body);
    ctx.clip();
    ctx.strokeStyle = PAL.hoodieShade;
    ctx.lineWidth = 1.5 * S * 0.5;
    ctx.lineCap = 'round';
    const hemLine = [P.pt(J.root, [-18, -1.5, 4]), P.pt(J.root, [0, -2.2, 12]), P.pt(J.root, [18, -1.5, 4])];
    if (facing > 0.2) {
      ctx.beginPath();
      ctx.moveTo(hemLine[0][0], hemLine[0][1]);
      ctx.quadraticCurveTo(hemLine[1][0], hemLine[1][1] + 2, hemLine[2][0], hemLine[2][1]);
      ctx.stroke();
      const pk = [P.pt(J.spine, [-11, -1, 11.6]), P.pt(J.spine, [-8, 9, 12]), P.pt(J.spine, [8, 9, 12]), P.pt(J.spine, [11, -1, 11.6])];
      ctx.beginPath();
      ctx.moveTo(pk[0][0], pk[0][1]);
      ctx.lineTo(pk[1][0], pk[1][1]);
      ctx.lineTo(pk[2][0], pk[2][1]);
      ctx.lineTo(pk[3][0], pk[3][1]);
      ctx.stroke();
    }
    ctx.restore();
  });

  // zaino: spallacci davanti al busto
  for (const s of ['L', 'R']) {
    const k = s === 'L' ? 1 : -1;
    const z0 = wz(J.chest, [k * 12, 6, 9]);
    add(Math.max(torsoZ + 0.6, z0 - 6), () => {
      if (!hasPack || z0 < torsoZ - 3) return;
      const a = P.pt(J.chest, [k * 11.5, 16.2, 0.5]);
      const b = P.pt(J.chest, [k * 13.2, 6, 9.8]);
      const c = P.pt(J.chest, [k * 15.5, -7, 5]);
      ctx.save();
      ctx.lineCap = 'round';
      const path = () => {
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.quadraticCurveTo(b[0], b[1], c[0], c[1]);
      };
      if (style.outline) {
        ctx.strokeStyle = darker(PAL.pack, 0.5);
        ctx.lineWidth = 3.4 * S + style.outline * 2;
        path();
        ctx.stroke();
      }
      ctx.strokeStyle = PAL.pack;
      ctx.lineWidth = 3.4 * S;
      path();
      ctx.stroke();
      ctx.restore();
    });
  }

  // ── cappuccio, collo, maglietta ──
  add(torsoZ + 0.2, () => {
    const hood = [P.ell(J.chest, [0, 19, -6.5], [10.5, 6.6, 6.2]), P.ell(J.chest, [8.6, 17.6, -1.5], [4.6, 5, 5.6]), P.ell(J.chest, [-8.6, 17.6, -1.5], [4.6, 5, 5.6])];
    G(hood, PAL.hoodie, { lightColor: PAL.hoodieLight, shadeScale: 0.7 });
  });
  add(torsoZ + 0.4, () => {
    const n0 = P.pt(J.neck, [0, -2, 0.5]);
    const n1 = P.pt(J.head, [0, 3.5, 0.5]);
    G([cap(n0, 4.7, n1, 4.5)], PAL.skin, { shadeColor: PAL.skinShade, shadeScale: 0.7, contact: false });
    const facing = V(0, 0, 1).transformDirection(J.chest.matrixWorld).z;
    if (facing > -0.2) {
      G([P.ell(J.chest, [0, 15.4, 7.2], [6.2, 3.4, 2.4])], PAL.tee, { shadeColor: PAL.teeShade, shadeScale: 0.5, contact: false });
      // cordini
      ctx.save();
      ctx.strokeStyle = '#E9E5DC';
      ctx.lineWidth = 0.75 * S;
      ctx.lineCap = 'round';
      for (const k of [-1, 1]) {
        const a = P.pt(J.chest, [k * 4.2, 12.6, 10.6]);
        const b = P.pt(J.chest, [k * 4.6, 4.5, 12.6]);
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
      ctx.restore();
    }
  });

  // ── braccia e mani ──
  for (const s of ['L', 'R']) {
    const k = s === 'L' ? 1 : -1;
    const sh = J['sh' + s];
    const el = J['el' + s];
    const wr = J['wr' + s];
    const zm = (wz(sh) + wz(el) + wz(wr)) / 3;
    const z = zm >= torsoZ - 5 ? zm + 3 : zm;
    const pocket = pose['pocket' + s];
    // Aggancio facoltativo per mani e oggetti in mano (serie V2): senza `opts.hands` il disegno resta quello di sempre.
    const hk = !pocket && opts.hands?.[s];
    const hres = hk ? hk({ s, k, J, sh, el, wr, P, S, R, add, z, wz, torsoZ }) : null;
    add(hres?.z ?? z, () => {
      const a = P.pt(sh, [0, 0, 0]);
      const b = P.pt(el, [0, 0, 0]);
      const c = P.pt(wr, [0, 4.4, 0]);
      const c1 = P.pt(wr, [0, 0.4, 0]);
      const hand = [P.ell(wr, [0, -4.6, 0.4], [3.9, 5.4, 2.9]), P.ell(wr, [k * -1.2, -3.2, 3.1], [1.9, 3.3, 1.9])];
      const hasPhone = !hres && pose.prop === 'phone' && s === 'R';
      if (hres) hres.draw?.();
      else if (!pocket && !hasPhone) G(hand, PAL.skin, { shadeColor: PAL.skinShade, lightColor: PAL.skinLight, shadeScale: 0.6 });
      if (hasPhone) {
        // Il telefono sta sul palmo: si disegna prima ciò che è più lontano dalla camera (mai sospeso in aria).
        const q = [
          [-3.8, -15],
          [3.8, -15],
          [3.8, 0.2],
          [-3.8, 0.2],
        ].map(([x, y]) => P.pt(wr, [x, y, 3.3]));
        const quad = { t: 'poly', pts: q.map((v) => [v[0], v[1]]), tension: 0.2 };
        const front = V(0, 0, 1).transformDirection(wr.matrixWorld).z;
        const drawPhone = () => {
          G([quad], PAL.phone, { shadeScale: 0.4, contact: false });
          ctx.save();
          if (front > 0.05) {
            const q2 = [
              [-3.1, -14.1],
              [3.1, -14.1],
              [3.1, -0.8],
              [-3.1, -0.8],
            ].map(([x, y]) => P.pt(wr, [x, y, 3.8]));
            ctx.fillStyle = PAL.screen;
            smooth(ctx, q2.map((v) => [v[0], v[1]]), 0.15);
            ctx.fill();
          } else {
            const lens = P.pt(wr, [-1.9, -12.6, 3]);
            ctx.fillStyle = '#4A4D57';
            ctx.beginPath();
            ctx.arc(lens[0], lens[1], 0.9 * S, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        };
        const palm = () => G([hand[0]], PAL.skin, { shadeColor: PAL.skinShade, shadeScale: 0.6, contact: false });
        const thumb = () => G([P.ell(wr, [k * -3, -3.6, 4.4], [1.7, 3.3, 1.6])], PAL.skin, { shadeColor: PAL.skinShade, shadeScale: 0.5, contact: false });
        if (front > 0) {
          palm();
          drawPhone();
          thumb();
        } else {
          thumb();
          drawPhone();
          palm();
        }
      }
      G([{ t: 'ell', x: a[0], y: a[1], rx: 6 * S, ry: 6 * S }, cap(a, 5.7, b, 5.1), cap(b, 5.1, c, 4.6), band(c, 4.6, c1, 4.5)], PAL.hoodie, { lightColor: PAL.hoodieLight });
      const c2 = P.pt(wr, [0, 3.4, 0]);
      G([band(c2, 4.85, c1, 4.75)], PAL.hoodieShade, { shadeScale: 0.5, contact: false });
      hres?.after?.();
    });
  }

  // ── testa ──
  const H = J.head;
  const headZ = wz(H, [0, 13.5, 0.5]);
  const hair = (VARIANTE.capelli ?? [
    { c: [0, 20.6, -1.4], r: [13.7, 9.6, 14.6] },
    { c: [0, 14.5, -7.6], r: [12.9, 11.2, 9] },
    { c: [11.6, 19.2, -3], r: [3, 8, 10.6] },
    { c: [-11.6, 19.2, -3], r: [3, 8, 10.6] },
    { c: [4.8, 23.6, 10.2], r: [9.4, 5, 6], rot: -0.2 },
    { c: [-6.4, 23.4, 9.8], r: [6.6, 4.3, 5.6], rot: 0.34 },
    { c: [1.5, 27.6, 4.5], r: [9.5, 4.2, 8], rot: -0.1 },
    { c: [5.5, 28.6, 1], r: [5, 3.4, 8], rot: -0.4 },
    { c: [-4.5, 28.2, -1], r: [4.6, 3.2, 8], rot: 0.3 },
  ]).map((b) => P.ell(H, b.c, b.r, b.rot ?? 0));
  const hairBack = hair.filter((b) => b.z < headZ + 2);
  const hairFront = hair.filter((b) => b.z >= headZ + 2);
  const ears = [P.ell(H, [12.4, 11.6, -0.6], [1.9, 3.5, 2.7]), P.ell(H, [-12.4, 11.6, -0.6], [1.9, 3.5, 2.7])];
  const skull = P.ell(H, [0, 13.5, 0.5], [12.6, 13.2, 13.6]);
  // Testa a uovo in un pezzo unico (la stessa forma del concept 3D): sfera che si restringe piano verso il mento.
  const headPts = [];
  for (let i = 1; i < 22; i++) {
    const v = (i / 22) * Math.PI;
    const sy = Math.cos(v);
    const t = Math.pow(Math.max(0, -sy), 1.5);
    for (let j = 0; j < 36; j++) {
      const u = (j / 36) * Math.PI * 2;
      const sx = Math.sin(v) * Math.cos(u);
      const sz = Math.sin(v) * Math.sin(u);
      headPts.push(P.pt(H, [sx * (1 - 0.12 * t) * 12.6, 11.2 + sy * (sy < 0 ? 13.4 : 15.4), 1 + sz * (1 - 0.1 * t) * 13.4]).slice(0, 2));
    }
  }
  const headShape = hullPts(headPts);
  // Calotta di capelli: la superficie della testa sopra l'attaccatura (piano inclinato, più bassa dietro), un poco
  // più grande del cranio. Se ne disegnano solo i tasselli rivolti verso la camera, uniti in un'unica forma: copre il
  // cuoio capelluto da qualunque angolo (a testa china restava una «pelata») senza mai coprire il viso.
  const egg = (v, u, k = 1.06) => {
    const sy = Math.cos(v);
    const t = Math.pow(Math.max(0, -sy), 1.5);
    return [Math.sin(v) * Math.cos(u) * (1 - 0.12 * t) * 12.6 * k, 11.2 + sy * (sy < 0 ? 13.4 : 15.4) * k, 1 + Math.sin(v) * Math.sin(u) * (1 - 0.1 * t) * 13.4 * k];
  };
  const above = (q) => q[1] - (13.5 + 0.43 * q[2]);
  const NU = 48;
  const NW = 10;
  const edge = [];
  for (let j = 0; j <= NU; j++) {
    const u = (j / NU) * Math.PI * 2;
    let lo = 0;
    let hi = Math.PI;
    for (let it = 0; it < 18; it++) {
      const mid = (lo + hi) / 2;
      if (above(egg(mid, u)) > 0) lo = mid;
      else hi = mid;
    }
    edge.push(lo);
  }
  const grid = [];
  for (let j = 0; j <= NU; j++) {
    const u = (j / NU) * Math.PI * 2;
    const col = [];
    for (let i = 0; i <= NW; i++) col.push(egg((i / NW) * edge[j], u));
    grid.push(col);
  }
  const mw = H.matrixWorld;
  const polys = [];
  const capPts = [];
  for (let j = 0; j < NU; j++) {
    for (let i = 0; i < NW; i++) {
      const q = [grid[j][i], grid[j + 1][i], grid[j + 1][i + 1], grid[j][i + 1]];
      const c = [0, 1, 2].map((k) => (q[0][k] + q[1][k] + q[2][k] + q[3][k]) / 4);
      const n = V(c[0] / (12.6 * 12.6), (c[1] - 11.2) / (15.4 * 15.4), (c[2] - 1) / (13.4 * 13.4)).transformDirection(mw);
      if (n.z <= -0.02) continue;
      const poly = q.map((v) => P.pt(H, v).slice(0, 2));
      polys.push(poly);
      capPts.push(...poly);
    }
  }
  const hairCap = polys.length ? { t: 'mesh', pts: capPts, polys } : null;
  const nose = P.ell(H, [0, 9.2, 13.9], [1.8, 2.2, 2.6]);
  add(Math.max(torsoZ + 1, headZ + 4), () => {
    const hairOpts = { shadeColor: PAL.hairDark, lightColor: PAL.hairLight };
    if (hairBack.length) G(hairBack, PAL.hair, hairOpts);
    const farEars = ears.filter((e) => e.z < headZ + 2);
    const nearEars = ears.filter((e) => e.z >= headZ + 2);
    G([...farEars, headShape, nose], PAL.skin, { shadeColor: PAL.skinShade, lightColor: PAL.skinLight });
    drawFace(R, P, H, ex, [headShape, nose]);
    VARIANTE.viso?.({ ctx, P, H, S });
    const front = hairCap ? [hairCap, ...hairFront] : hairFront;
    if (front.length) G(front, PAL.hair, { ...hairOpts, contact: style.contact ? undefined : false });
    if (nearEars.length) G(nearEars, PAL.skin, { shadeColor: PAL.skinShade, shadeScale: 0.4 });
    if (ex.mark === '?' && opts.mark !== false) {
      const m = P.pt(H, [17, 31, 0]);
      ctx.save();
      ctx.fillStyle = '#F2A33A';
      ctx.font = `800 ${9 * S}px Nunito, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('?', m[0] + 4 * S, m[1] + 4 * S);
      ctx.restore();
    }
  });

  // oggetti di scena legati al corpo (zaino in mano, ecc.): entrano nello stesso ordine di profondità
  opts.extras?.({ J, P, add, G, wz, S, torsoZ });
  items.sort((a, b) => a.z - b.z);
  for (const it of items) it.draw();
  return { J, P };
}

/** Volto: ogni elemento sta sulla superficie della testa e si schiaccia in base a quanto guarda la camera. */
function drawFace(R, P, H, ex, headShapes) {
  const { ctx, style } = R;
  const S = P.S;
  const m = H.matrixWorld;
  const eyv = V(0, 1, 0).transformDirection(m);
  const exv = V(1, 0, 0).transformDirection(m);
  const roll = Math.atan2(eyv.x, eyv.y);
  const side = exv.x >= 0 ? 1 : -1;
  ctx.save();
  // tutto il volto resta dentro la sagoma della testa
  ctx.beginPath();
  for (const s of headShapes) {
    if (s.t === 'poly') {
      s.pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
      ctx.closePath();
    } else {
      ctx.moveTo(s.x + s.rx * Math.cos(s.rot || 0), s.y + s.rx * Math.sin(s.rot || 0));
      ctx.ellipse(s.x, s.y, s.rx, s.ry, s.rot || 0, 0, Math.PI * 2);
    }
  }
  ctx.clip();
  const frame = (local, normal, fn) => {
    const n = V(normal[0], normal[1], normal[2]).normalize().transformDirection(m);
    if (n.z < 0.1) return;
    const c = P.pt(H, local);
    ctx.save();
    ctx.translate(c[0], c[1]);
    ctx.rotate(roll);
    ctx.scale(S * Math.min(1, n.z * 1.06) * side, S);
    fn(n.z);
    ctx.restore();
  };
  const line = style.outline ? PAL.line : PAL.eye;

  // guance (felice)
  if (ex.blush) {
    for (const k of [1, -1])
      frame([k * 8.2, 7.6, 10.2], [k * 0.55, 0, 1], () => {
        ctx.fillStyle = PAL.blush;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.ellipse(0, 0, 2.6, 1.7, 0, 0, Math.PI * 2);
        ctx.fill();
      });
  }

  // occhi
  for (const k of [1, -1]) {
    frame([k * 5.1, 11.6, 12.3], [k * 0.3, 0, 1], () => {
      if (ex.happyEyes) {
        ctx.strokeStyle = line;
        ctx.lineWidth = 1.05;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-2.3, 0.8);
        ctx.quadraticCurveTo(0, -2.3, 2.3, 0.8);
        ctx.stroke();
        return;
      }
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.3, 2.75, 0, 0, Math.PI * 2);
      ctx.fillStyle = PAL.white;
      ctx.fill();
      ctx.save();
      ctx.clip();
      const gx = ex.gaze[0] * 0.95 * k * (k === 1 ? 1 : 1);
      ctx.fillStyle = PAL.eye;
      ctx.beginPath();
      ctx.ellipse(ex.gaze[0] * 0.8, -ex.gaze[1] * 0.75 + 0.2, 1.6, 1.95, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PAL.white;
      ctx.beginPath();
      ctx.arc(ex.gaze[0] * 0.8 - 0.5, -ex.gaze[1] * 0.75 - 0.5, 0.5, 0, Math.PI * 2);
      ctx.fill();
      void gx;
      // palpebra
      const lidY = -2.8 + ex.lid * 5;
      ctx.fillStyle = PAL.skin;
      ctx.fillRect(-4, -5, 8, lidY + 5);
      ctx.strokeStyle = line;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(-3.4, lidY);
      ctx.lineTo(3.4, lidY);
      if (ex.lid > 0.2) ctx.stroke();
      ctx.restore();
      // linea superiore dell'occhio
      ctx.strokeStyle = line;
      ctx.lineWidth = 0.62;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.3, 2.75, 0, Math.PI * 1.06, Math.PI * 1.94);
      if (ex.lid <= 0.2) ctx.stroke();
      if (ex.bags) {
        ctx.strokeStyle = PAL.skinShade;
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(-2, 3.5);
        ctx.quadraticCurveTo(0, 4.4, 2, 3.5);
        ctx.stroke();
      }
    });
  }

  // sopracciglia
  for (const k of [1, -1]) {
    const b = k === 1 ? ex.browL : ex.browR;
    frame([k * 5.4, 16.1, 12], [k * 0.34, 0.1, 1], () => {
      ctx.strokeStyle = PAL.hairDark;
      ctx.lineWidth = 1.35;
      ctx.lineCap = 'round';
      ctx.beginPath();
      // interno verso il naso (x negativa nel riquadro specchiato)
      ctx.moveTo(-3.1 * k, -b[0]);
      ctx.quadraticCurveTo(0, -(b[0] + b[1]) / 2 - 0.9, 3.2 * k, -b[1] + 0.4);
      ctx.stroke();
    });
  }

  // naso (solo di fronte: di profilo sporge dalla sagoma)
  frame([0, 8.8, 13.6], [0, 0, 1], (f) => {
    if (f < 0.45) return;
    ctx.strokeStyle = PAL.skinShade;
    ctx.lineWidth = 0.75;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0.9, -1.6);
    ctx.quadraticCurveTo(2, 0.8, 0.2, 1.3);
    ctx.stroke();
  });

  // bocca
  const mo = ex.mouth;
  const mouth = (f) => {
    const w = 3.5 * mo.w;
    const lift = mo.curve * 1.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (mo.open > 0.12) {
      const lips = new Path2D();
      lips.moveTo(-w, -lift * 0.6);
      lips.quadraticCurveTo(0, -lift * 0.6 + (mo.curve > 0 ? 0.6 : -0.4), w, -lift * 0.6 + mo.skew);
      lips.quadraticCurveTo(w * 0.72, mo.open * 4.6, 0, mo.open * 4.9);
      lips.quadraticCurveTo(-w * 0.72, mo.open * 4.6, -w, -lift * 0.6);
      lips.closePath();
      ctx.fillStyle = PAL.mouth;
      ctx.fill(lips);
      ctx.save();
      ctx.clip(lips);
      if (mo.curve > 0.5) {
        ctx.fillStyle = PAL.white;
        ctx.fillRect(-w, -lift * 0.6 - 0.2, w * 2, 1.25);
      }
      ctx.fillStyle = PAL.tongue;
      ctx.beginPath();
      ctx.ellipse(0, mo.open * 4.9, w * 0.6, mo.open * 1.9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // il contorno segue la bocca, non la lingua
      ctx.strokeStyle = line;
      ctx.lineWidth = 0.6;
      ctx.stroke(lips);
    } else {
      ctx.strokeStyle = style.outline ? PAL.line : PAL.mouth;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-w, -lift * 0.5 - mo.skew * 0.6);
      ctx.quadraticCurveTo(0, lift * 0.9, w, -lift * 0.5 + mo.skew * 1.2);
      ctx.stroke();
    }
    void f;
  };
  frame([0, 4.6, 12.9], [0, -0.1, 1], mouth);
  // di profilo: un tratto corto sul bordo del viso
  const facing = V(0, 0, 1).transformDirection(m).z;
  if (facing < 0.12 && facing > -0.3) {
    const c = P.pt(H, [0, 4.6, 12.4]);
    ctx.save();
    ctx.translate(c[0], c[1]);
    ctx.rotate(roll);
    ctx.strokeStyle = style.outline ? PAL.line : PAL.mouth;
    ctx.lineWidth = 0.85 * S;
    ctx.lineCap = 'round';
    const dir = V(0, 0, 1).transformDirection(m).x >= 0 ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(-dir * 0.3 * S, -ex.mouth.curve * 0.5 * S);
    ctx.lineTo(-dir * 3.2 * S, 0.1 * S);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/** Crea il contesto di disegno (tela principale + due tele di servizio). */
export function makeRenderer(canvas, styleName, cssW, cssH, dpr = 2) {
  canvas.width = cssW * dpr;
  canvas.height = cssH * dpr;
  canvas.style.width = cssW + 'px';
  canvas.style.height = cssH + 'px';
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const mk = () => {
    const c = document.createElement('canvas');
    c.width = canvas.width;
    c.height = canvas.height;
    return c;
  };
  return { ctx, style: STYLES[styleName], styleName, tmpA: mk(), tmpB: mk(), w: canvas.width, h: canvas.height, dpr };
}
