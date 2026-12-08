/**
 * EP05 — la giornata in tre frammenti a ritmo crescente: i messaggi che arrivano (rispondi a tutti), le finestre
 * di conferma (decidi tutto), i post-it (ti ricordi mille cose). Luce di giorno, fredda e piena; nessuna app vera
 * di terzi: interfacce generiche disegnate qui.
 */
import { DBG, H, W, clamp, grade, lerp, rr, vgrad, rand, makeLayer, glow } from '../../../episodio-02/src/kit2.js';
import { EASE, buildBokehSuper } from '../../../episodio-02/src/common.js';
import { projector, oggetto, POSE } from '../../src/mani.js';
import { M4, traccia, manoCU } from '../../src/primipiani.js';
import { WRAP } from '../../src/atti.js';
import { telefono } from '../../src/oggetti3d.js';
import { vieta } from '../../src/base.js';
import { THREE } from '../../../luca-concepts/src/model.js';
import { misure } from './ingresso.js';

const L = {};
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Ufficio fuori fuoco: finestre chiare, scrivanie, luce fredda. */
function buildUfficio(seed = 3) {
  return makeLayer((c) => {
    c.fillStyle = vgrad(c, -260, H + 260, [[0, '#E4ECF2'], [0.5, '#D3DDE6'], [1, '#BCC7D2']]);
    c.fillRect(-260, -260, W + 520, H + 520);
    for (let i = 0; i < 5; i++) {
      c.fillStyle = 'rgba(255,255,255,0.75)';
      rr(c, -200 + i * 300, 60, 230, 900, 10);
      c.fill();
    }
    const cols = ['#5B7FB0', '#E0B04A', '#7FA88A', '#D6695A', '#9AA7B8', '#F2F2F2'];
    for (let i = 0; i < 26; i++) {
      c.fillStyle = cols[Math.floor(rand(seed * 11 + i) * cols.length)];
      rr(c, -200 + rand(seed + i * 3) * 1400, 1050 + rand(seed * 5 + i) * 700, 80 + rand(i) * 140, 50 + rand(i + 9) * 90, 10);
      c.fill();
    }
    c.fillStyle = 'rgba(140,150,165,0.6)';
    c.fillRect(-260, 1180, W + 520, 30);
  }, 34);
}
export function build() {
  L.ufficio = buildUfficio(3);
  L.ufficio2 = buildUfficio(8);
}

// ─────────────────────────────── 04 · messaggi (soggettiva: rispondi a tutti) ───────────────────────────────

const MSG = [
  ['Giulia', 'Ci sei alle 15?', '#E08A6A'],
  ['Ufficio', 'Hai visto la mail?', '#6C8FC0'],
  ['Mamma', 'Hai mangiato?', '#C77DA8'],
  ['Marco', 'Mi giri il file?', '#7FA88A'],
  ['Calcetto', 'Giovedì chi c’è?', '#E0B04A'],
  ['Corriere', 'Consegna tra 10 minuti', '#9AA7B8'],
  ['Sara', 'Hai due minuti?', '#D6695A'],
  ['Condominio', 'Riunione lunedì', '#8E7CC3'],
  ['Luca F.', 'Domani ci sei?', '#5BA3A0'],
  ['Ufficio', 'Call spostata alle 16', '#6C8FC0'],
];
/** Istanti di arrivo dei messaggi: sempre più ravvicinati. */
const ARRIVI = (() => {
  const a = [];
  let t = 0.12;
  let g = 0.36;
  for (let i = 0; i < MSG.length; i++) {
    a.push(t);
    t += g;
    g *= 0.8;
  }
  return a;
})();
function schermoMessaggi(u) {
  return (c, w, h) => {
    c.fillStyle = '#F6F7F9';
    c.fillRect(0, 0, w, h);
    // barra di stato: l'ora corre con i messaggi
    const n = ARRIVI.filter((t) => u >= t).length;
    const min = 11 * 60 + 48 + Math.floor(n * 17.3);
    const hh = String(Math.floor(min / 60)).padStart(2, '0');
    const mm = String(min % 60).padStart(2, '0');
    c.fillStyle = '#1F2430';
    c.font = '700 16px Nunito, sans-serif';
    c.textBaseline = 'middle';
    c.fillText(`${hh}:${mm}`, 34, 26);
    c.fillRect(330, 20, 26, 12);
    c.font = '800 30px Nunito, sans-serif';
    c.fillText('Messaggi', 22, 92);
    c.fillStyle = '#E5544B';
    rr(c, 168, 78, 36, 28, 14);
    c.fill();
    c.fillStyle = '#FFF';
    c.font = '800 16px Nunito, sans-serif';
    c.textAlign = 'center';
    c.fillText(String(n + 3), 186, 92);
    c.textAlign = 'left';
    // schede: l'ultima arrivata in alto, le altre scendono
    let y = 128;
    for (let i = n - 1; i >= 0; i--) {
      const k = EASE.o(clamp((u - ARRIVI[i]) / 0.12));
      const [nome, testo, col] = MSG[i];
      const hgt = 76 * k;
      if (hgt < 2) continue;
      c.save();
      c.globalAlpha = k;
      c.fillStyle = '#FFFFFF';
      c.shadowColor = 'rgba(30,40,60,0.12)';
      c.shadowBlur = 10;
      rr(c, 14, y, 362, hgt - 8, 16);
      c.fill();
      c.shadowBlur = 0;
      c.fillStyle = col;
      c.beginPath();
      c.arc(48, y + hgt / 2 - 4, 22 * k, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#FFF';
      c.font = '800 20px Nunito, sans-serif';
      c.textAlign = 'center';
      c.fillText(nome[0], 48, y + hgt / 2 - 3);
      c.textAlign = 'left';
      c.fillStyle = '#1F2430';
      c.font = '800 18px Nunito, sans-serif';
      c.fillText(nome, 82, y + 24 * k);
      c.fillStyle = '#5A6070';
      c.font = '600 16px Nunito, sans-serif';
      c.fillText(testo, 82, y + 48 * k);
      c.fillStyle = '#2F80ED';
      c.beginPath();
      c.arc(352, y + 24 * k, 6, 0, Math.PI * 2);
      c.fill();
      c.restore();
      y += hgt;
    }
  };
}
const CULLA = M4([4.6, -6.5, 1.98], [0, 0, -90]);
const SPEC_TEL = { f: WRAP([0, 70, 105, 70]), t: { da: [26, 80, -62, 0, 0], a: [26, 40, -62, 40, 50] } };
function messaggi(R, u, d) {
  DBG.cur.capY = 1420;
  const { ctx } = R;
  ctx.save();
  ctx.translate(W / 2 - 20 * u, H / 2);
  ctx.scale(1.15, 1.15);
  ctx.drawImage(L.ufficio, -L.ufficio.width / 2, -L.ufficio.height / 2);
  ctx.restore();
  const S = 62;
  const Pj = projector(W / 2 + 40, 830, S);
  // vibrazione breve a ogni arrivo (il telefono trema 0,1 s)
  const buzz = ARRIVI.reduce((s, t) => s + (u >= t && u < t + 0.1 ? Math.sin((u - t) * 180) * (1 - (u - t) / 0.1) : 0), 0);
  const Mphone = traccia([
    [0, [0, -0.8, 0], [-8, 4, 3]],
    [d, [0, 0.2, 0], [-6, 2, 1]],
  ])(u).multiply(M4([0.06 * buzz, 0, 0], [0, 0, 0.8 * buzz]));
  const ph = oggetto({ forma: 'box', half: [3.6, 7.4, 0.42], round: 0.42 }, Mphone);
  const Mroot = Mphone.clone().multiply(CULLA.clone().invert());
  const drawPh = (P) => telefono(R, P, Mphone, schermoMessaggi(u));
  const r = manoCU(R, Pj, 'L', Mroot, POSE.aperta, { objs: [{ ob: ph, draw: drawPh }], presa: SPEC_TEL, manica: { len: 30 } });
  misure('manoL', r);
  const w = 6.64;
  const hh = w * (844 / 390);
  const c = [V(-w / 2, hh / 2, 0.44), V(w / 2, -hh / 2, 0.44)].map((v) => Pj.p(v.applyMatrix4(Mphone)));
  vieta([Math.min(c[0][0], c[1][0]), Math.min(c[0][1], c[1][1]), Math.max(c[0][0], c[1][0]), Math.max(c[0][1], c[1][1])], 'schermo');
  grade(ctx, 0.02, 0.3);
}

// ─────────────────────────────── 05 · decidi (lo schermo del portatile: conferme a raffica) ───────────────────────────────

const DOMANDE = [
  ['Approvi la bozza?', 'Approva', 'Rifiuta'],
  ['Spostiamo la call alle 16?', 'Sì', 'No'],
  ['Versione A o versione B?', 'A', 'B'],
  ['Ordiniamo il pranzo?', 'Sì', 'Dopo'],
];
const T_DOM = [0.05, 0.42, 0.74, 1.02];
function decidi(R, u, d) {
  const { ctx } = R;
  const z = lerp(1.0, 1.06, u / d);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(z, z);
  ctx.translate(-W / 2, -H / 2);
  // schermo del portatile a tutto campo: scrivania digitale, finestra della posta dietro
  ctx.fillStyle = vgrad(ctx, 0, H, [[0, '#7FA3C9'], [1, '#5D7FA8']]);
  ctx.fillRect(-60, -60, W + 120, H + 120);
  ctx.fillStyle = '#F4F6F9';
  rr(ctx, 70, 300, W - 140, 1240, 18);
  ctx.fill();
  ctx.fillStyle = '#E3E8EF';
  rr(ctx, 70, 300, W - 140, 64, 18);
  ctx.fill();
  for (const [i, col] of [[0, '#E5544B'], [1, '#E0B04A'], [2, '#5FB36E']]) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(110 + i * 34, 332, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 3 === 0 ? '#C9D3E0' : '#DDE3EB';
    rr(ctx, 110, 400 + i * 88, i % 2 ? 640 : 820, 26, 13);
    ctx.fill();
  }
  // finestre di conferma che si accavallano; il cursore clicca sempre il primo tasto
  let cur = [W / 2 + 260, 1500];
  for (let i = 0; i < DOMANDE.length; i++) {
    const t0 = T_DOM[i];
    const t1 = T_DOM[i + 1] ?? d + 1;
    if (u < t0) break;
    const k = EASE.back(clamp((u - t0) / 0.1));
    const via = clamp((u - t1 + 0.04) / 0.06);
    const [q, a, b] = DOMANDE[i];
    const cx = W / 2 + (i % 2 ? 40 : -30);
    const cy = 860 + i * 40;
    const bx = cx - 150;
    const by = cy + 70;
    if (via < 1) {
      ctx.save();
      ctx.globalAlpha = 1 - via;
      ctx.translate(cx, cy);
      ctx.scale(k, k);
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = 'rgba(20,30,50,0.3)';
      ctx.shadowBlur = 40;
      ctx.shadowOffsetY = 10;
      rr(ctx, -380, -150, 760, 300, 22);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#1F2430';
      ctx.font = '800 46px Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(q, 0, -60);
      const press = u > t1 - 0.1 && u < t1 ? 1 : 0;
      ctx.fillStyle = press ? '#1E5FBF' : '#2F80ED';
      rr(ctx, -330, 30, 300, 86, 16);
      ctx.fill();
      ctx.fillStyle = '#E3E8EF';
      rr(ctx, 30, 30, 300, 86, 16);
      ctx.fill();
      ctx.font = '800 38px Nunito, sans-serif';
      ctx.fillStyle = '#FFF';
      ctx.fillText(a, -180, 74);
      ctx.fillStyle = '#3A4252';
      ctx.fillText(b, 180, 74);
      ctx.restore();
    }
    // il cursore va al tasto e clicca poco prima della finestra successiva
    const g = EASE.io(clamp((u - t0 - 0.06) / Math.max(0.08, t1 - t0 - 0.2)));
    if (u >= t0) cur = [lerp(cur[0], bx, g), lerp(cur[1], by, g)];
    if (u > t1 - 0.12 && u < t1 + 0.05 && via < 1) {
      ctx.strokeStyle = 'rgba(47,128,237,0.5)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(bx, by, 20 + 260 * (u - t1 + 0.12), 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // freccia del mouse
  ctx.save();
  ctx.translate(cur[0], cur[1]);
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 64);
  ctx.lineTo(16, 50);
  ctx.lineTo(28, 76);
  ctx.lineTo(38, 71);
  ctx.lineTo(26, 46);
  ctx.lineTo(46, 46);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();
  vieta([70, 600, W - 70, 1200], 'schermo');
  grade(ctx, 0.0, 0.3);
}

// ─────────────────────────────── 06 · ricordi (post-it che riempiono tutto) ───────────────────────────────

const NOTE = ['bollette!', 'chiamare Sara', 'mail fornitore', 'dentista ven.', 'regalo zia', 'slide 3', 'lavatrice', 'password wifi', 'call 16:00', 'rinnovo bici', 'latte?', 'firmare modulo', 'pagare affitto', 'ricarica', 'risp. Marco', 'prenotare', 'scadenza 30', 'cena giovedì', 'stampare', 'auguri Ale', 'tagliando', 'ok capo?', 'chiavi!!', 'ritirare pacco', 'IBAN', 'riunione', 'palestra', 'medico', 'bonifico', 'curriculum'];
const COL_NOTE = ['#FBE37C', '#F9B7C5', '#B9E3A8', '#A9D4F2', '#FFCF8A'];
function ricordi(R, u, d) {
  const { ctx } = R;
  const z = lerp(1.0, 1.12, EASE.i(clamp(u / d)));
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(z, z);
  ctx.translate(-W / 2, -H / 2);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(1.1, 1.1);
  ctx.drawImage(L.ufficio2, -L.ufficio2.width / 2, -L.ufficio2.height / 2);
  ctx.restore();
  // bordo del monitor (in alto) e la parete accanto: i post-it arrivano sempre più fitti
  ctx.fillStyle = '#26292F';
  rr(ctx, 120, 260, 840, 520, 24);
  ctx.fill();
  ctx.fillStyle = vgrad(ctx, 290, 760, [[0, '#9DB6D3'], [1, '#7D98BA']]);
  rr(ctx, 146, 286, 788, 468, 10);
  ctx.fill();
  ctx.fillStyle = '#2D3138';
  ctx.fillRect(500, 780, 80, 220);
  rr(ctx, 380, 990, 320, 40, 12);
  ctx.fill();
  let t = 0.02;
  let g = 0.2;
  for (let i = 0; i < NOTE.length; i++) {
    if (u < t) break;
    const k = EASE.back(clamp((u - t) / 0.09));
    const x = 120 + rand(i * 7 + 1) * 840;
    const y = 200 + rand(i * 13 + 5) * 1400;
    const rot = (rand(i * 3 + 2) - 0.5) * 0.4;
    const s = 230 + rand(i * 5) * 50;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(k, k);
    ctx.fillStyle = 'rgba(40,30,20,0.18)';
    ctx.filter = 'blur(6px)';
    ctx.fillRect(-s / 2 + 6, -s / 2 + 10, s, s);
    ctx.filter = 'none';
    ctx.fillStyle = COL_NOTE[i % COL_NOTE.length];
    ctx.fillRect(-s / 2, -s / 2, s, s);
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    ctx.fillRect(-s / 2, -s / 2, s, s * 0.16);
    ctx.fillStyle = '#2B2A33';
    ctx.font = `800 ${Math.round(s * 0.15)}px Nunito, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(NOTE[i], 0, 6);
    ctx.restore();
    t += g;
    g = Math.max(0.03, g * 0.8);
  }
  ctx.restore();
  grade(ctx, 0.0, 0.32);
}

export const SHOTS = { messaggi, decidi, ricordi };
