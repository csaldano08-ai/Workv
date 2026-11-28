/*
 * Concept C (scelto) rifinito: scheda completa e video delle animazioni previste nell'app. Non tocca l'app.
 *   node scripts/concept/mina-c.cjs <cartella> [url-base della demo web, per la prova nel banner della Home]
 *
 * Scrive:
 *   C1_scheda.png        figura, vista 3/4, rig, palette, pose principali ed extra, sequenza del saluto, prove in piccolo
 *   C2_nella_home.png    Mina C nel banner vero della Home (saluto, felice, pensierosa) accanto alla mascotte attuale
 *   C3_animazioni.mp4    le animazioni semplici previste nell'app: entrata morbida, respiro, saluto, bounce al tap,
 *                        cambio posa (dissolvenza breve tra due pose disegnate)
 *   C4_mina_chef.png     Mina Chef da vicino (cappello grande): fronte, 3/4, felice, indica, badge
 */
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { mina, CSS, wavePose, ease } = require('./mina-concept.cjs');

const K = 'C';
const card = (svg, label, sub) => `<div class="card" style="flex:1">${svg}<div class="label">${label}</div>${sub ? `<div class="sub">(${sub})</div>` : ''}</div>`;
const SWATCH = [
  ['#FBEBCB', 'Borsa'], ['#2E8B47', 'Arti e manico'], ['#1F6B35', 'Scarpe'], ['#F59321', 'Carota'],
  ['#E2432A', 'Pomodoro'], ['#8DCB5C', 'Insalata'], ['#F4A096', 'Guance'], ['#F59B0C', 'Trattini'],
];

function sheet() {
  const leg = [['#9B6BD3', 'Spalla'], ['#3C8CE7', 'Gomito'], ['#2FC0CE', 'Polso / mano'], ['#F06AA0', 'Anca'], ['#F08A3C', 'Ginocchio'], ['#F2C230', 'Caviglia / piede']];
  const seq = [['idle', 'Inizio', '0 s'], ['alza', 'Alza il braccio', '0,2 s'], ['salutoR', 'Saluto', '0,4 s'], ['abbassa', 'Abbassa', '0,6 s'], ['idle', 'Torna neutra', '0,8 s']];
  const badge = (s) => `<div class="sub" style="text-align:center"><div style="width:${s}px;height:${s}px;border-radius:50%;background:#DCECD8;overflow:hidden;display:inline-block">${mina(K, { size: s, badge: true })}</div><br>${s} pt</div>`;
  return `<html><head><style>${CSS}
    .sw{display:flex;align-items:center;gap:10px;font-size:15px;margin:5px 0}.sw i{width:26px;height:26px;border-radius:8px;display:inline-block}
  </style></head><body><div class="wrap">
    <h1>Mina — concept C, rifinito</h1>
    <div class="lead">Borsa a sacchetto tonda in basso, volumi morbidi senza contorno scuro, occhi grandi, gambe corte. Stesso rig in tutte le pose.</div>
    <span class="tag">Figura e rig</span>
    <div class="row" style="align-items:flex-start">
      ${card(mina(K, { size: 215 }), 'Fronte')}
      ${card(mina(K, { size: 215, view: 'tq' }), 'Vista 3/4')}
      ${card(mina(K, { size: 215, view: 'tq', pose: 'salutoR' }), 'Vista 3/4', 'saluto')}
      ${card(mina(K, { size: 215, rig: true }), 'Scheletro')}
      <div class="legend" style="min-width:0;flex:0 0 220px"><b>Punti di rig</b>${leg.map(([c, n]) => `<div><span class="dot" style="border-color:${c};background:${c}33"></span>${n} (×2)</div>`).join('')}
      </div>
    </div>
    <div class="row" style="margin-top:14px;background:#fff;border-radius:22px;padding:14px 22px;gap:22px;flex-wrap:wrap">
      <b style="align-self:center">Colori</b>${SWATCH.map(([c, n]) => `<div class="sw"><i style="background:${c}"></i>${n}</div>`).join('')}
    </div>
    <span class="tag">Pose principali</span>
    <div class="row">
      ${card(mina(K, { size: 200 }), 'Neutra')}
      ${card(mina(K, { size: 200, pose: 'salutoR' }), 'Saluto', 'braccio destro')}
      ${card(mina(K, { size: 200, pose: 'indica' }), 'Indica')}
      ${card(mina(K, { size: 200, pose: 'felice' }), 'Felice')}
    </div>
    <span class="tag">Pose extra</span>
    <div class="row">
      ${card(mina(K, { size: 200, pose: 'pensierosa' }), 'Pensierosa', 'caricamenti')}
      ${card(mina(K, { size: 200, pose: 'preoccupata' }), 'Preoccupata', 'errori e avvisi')}
      ${card(mina(K, { size: 200, pose: 'chef' }), 'Mina Chef', 'cucina e ricette')}
      ${card(mina(K, { size: 200, pose: 'sorpresa' }), 'Sorpresa', 'novità')}
    </div>
    <span class="tag">Sequenza saluto</span>
    <div class="seq">${seq.map(([p, n, s], i) => `${i ? '<span class="arrow">→</span>' : ''}<div class="card" style="flex:1">${mina(K, { size: 150, pose: p })}<div class="label"><span class="num">${i + 1}</span>${n}</div><div class="sub">(${s})</div></div>`).join('')}</div>
    <span class="tag">In piccolo</span>
    <div class="row" style="background:#fff;border-radius:24px;padding:18px 26px;align-items:flex-end;gap:30px">
      ${[96, 64, 44].map((s) => `<div class="sub" style="text-align:center">${mina(K, { size: s })}<br>${s} pt</div>`).join('')}
      <div style="width:1px;align-self:stretch;background:#E8E2D6"></div>
      ${[56, 40, 28].map(badge).join('')}
      <div class="sub" style="text-align:center"><div style="width:56px;height:56px;border-radius:50%;background:#DCECD8;overflow:hidden;display:inline-block">${mina(K, { size: 56, badge: true, pose: 'chef' })}</div><br>Chef 56 pt</div>
      <div class="sub" style="align-self:center;max-width:300px;line-height:1.4">A destra il badge (solo viso, nel cerchio): per righe, avvisi e icone piccole.</div>
    </div>
  </div></body></html>`;
}

// ---------------------------------------------------------------------------------------------------------------
// Video delle animazioni previste nell'app
const SEG = [
  [0, 1.0, 'Entrata morbida'],
  [1.0, 2.6, 'Respiro'],
  [2.6, 5.0, 'Saluto'],
  [5.0, 6.2, 'Bounce al tap'],
  [6.2, 9.4, 'Cambio posa'],
];
const backOut = (x) => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);

/** Stato di un fotogramma: pose (con opacità per la dissolvenza), spostamento, scala, tocco. */
function frame(t) {
  const breath = 1.3 * Math.sin((t / 1.6) * Math.PI * 2);
  let layers = [[{ L: 'rest', R: 'rest', eyes: 'open', mouth: 'smile', breath }, 1]];
  let ty = 0;
  let sx = 1;
  let sy = 1;
  let op = 1;
  let tap = null;
  if (t < 1.0) {
    const p = ease(Math.min(1, t / 0.8));
    ty = (1 - p) * 28;
    sx = sy = 0.84 + 0.16 * backOut(Math.min(1, t / 0.8));
    op = Math.min(1, t / 0.35);
  } else if (t >= 2.6 && t < 5.0) {
    layers = [[wavePose(t - 2.6), 1]];
  } else if (t >= 5.0 && t < 6.2) {
    const u = t - 5.1;
    if (u >= 0 && u < 0.5) tap = u / 0.5;
    if (u >= 0 && u < 0.1) {
      sy = 1 - 0.1 * (u / 0.1);
      sx = 1 + 0.06 * (u / 0.1);
    } else if (u >= 0.1 && u < 0.55) {
      const k = (u - 0.1) / 0.45;
      ty = -24 * Math.sin(k * Math.PI);
      sy = 1.05 - 0.05 * k;
      sx = 0.97 + 0.03 * k;
      layers = [[{ L: [40, 168], Lh: 'open', R: [200, 168], Rh: 'open', eyes: 'happy', mouth: 'open' }, 1]];
    } else if (u >= 0.55 && u < 0.75) {
      const k = (u - 0.55) / 0.2;
      sy = 1 - 0.07 * Math.sin(k * Math.PI);
      sx = 1 + 0.04 * Math.sin(k * Math.PI);
    }
  } else if (t >= 6.2) {
    const seq = [['idle', 6.2], ['felice', 6.6], ['pensierosa', 7.6], ['idle', 8.6]];
    let cur = 0;
    for (let i = 0; i < seq.length; i++) if (t >= seq[i][1]) cur = i;
    const pose = (n) => ({ ...(n === 'felice' ? { L: [26, 102], Lh: 'open', R: [214, 102], Rh: 'open', eyes: 'happy', mouth: 'open', spark: 'LR' } : n === 'pensierosa' ? { L: 'rest', R: [137, 190], Rh: 'chin', eyes: 'up', mouth: 'smile', question: true } : { L: 'rest', R: 'rest', eyes: 'open', mouth: 'smile' }), breath });
    const since = t - seq[cur][1];
    const FADE = 0.18;
    if (cur > 0 && since < FADE) layers = [[pose(seq[cur - 1][0]), 1 - since / FADE], [pose(seq[cur][0]), since / FADE]];
    else layers = [[pose(seq[cur][0]), 1]];
    // piccolo saltello all'arrivo di «felice»
    if (seq[cur][0] === 'felice' && since < 0.35) ty = -10 * Math.sin((since / 0.35) * Math.PI);
  }
  return { layers, ty, sx, sy, op, tap };
}

(async () => {
  const [outDir, appUrl] = process.argv.slice(2);
  if (!outDir) throw new Error('uso: node scripts/concept/mina-c.cjs <cartella> [url-base]');
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: 1400, height: 700 }, deviceScaleFactor: 2 });
  await page.setContent(sheet());
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(outDir, 'C1_scheda.png'), fullPage: true });
  process.stdout.write('C1_scheda.png\n');
  // Mina Chef da vicino: il cappello grande da fronte, in 3/4, felice e nel badge
  await page.setViewportSize({ width: 1400, height: 400 });
  await page.setContent(`<html><head><style>${CSS}</style></head><body><div class="wrap"><h1>Mina Chef</h1><div class="lead">Cappello da chef grande, a toque: fascia svasata e sbuffo largo. Sta nell'apertura della borsa al posto delle verdure.</div>
    <div class="row" style="align-items:flex-start">
      ${card(mina(K, { size: 225, pose: 'chef' }), 'Con il mestolo')}
      ${card(mina(K, { size: 225, pose: 'chef', view: 'tq' }), 'Vista 3/4')}
      ${card(mina(K, { size: 225, pose: { L: 'rest', R: 'rest', eyes: 'happy', mouth: 'open', chef: true } }), 'Felice')}
      ${card(mina(K, { size: 225, pose: { L: 'rest', R: [233, 138], Rh: 'point', eyes: 'wink', mouth: 'open', chef: true } }), 'Indica il passaggio')}
      <div class="card" style="flex:0 0 170px;align-self:stretch;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:10px">${[88, 56, 36].map((s) => `<div style="width:${s}px;height:${s}px;border-radius:50%;background:#DCECD8;overflow:hidden">${mina(K, { size: s, badge: true, pose: 'chef' })}</div>`).join('')}<div class="label">Badge</div></div>
    </div></div></body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(outDir, 'C4_mina_chef.png'), fullPage: true });
  process.stdout.write('C4_mina_chef.png\n');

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
    const clip = { x: 0, y: 0, width: 390, height: 470 };
    const crops = [['Attuale', await p.screenshot({ clip })]];
    for (const [pose, name] of [['salutoR', 'C · saluto'], ['felice', 'C · felice'], ['pensierosa', 'C · pensierosa']]) {
      await p.evaluate(
        ({ sel, svg, box }) => {
          document.querySelector(sel).style.visibility = 'hidden';
          document.getElementById('concept')?.remove();
          const d = document.createElement('div');
          d.id = 'concept';
          // la figura C occupa ~85% dell'altezza del disegno: stessa altezza visiva della mascotte attuale
          const h = box.height * 1.06;
          const w = (h * 288) / 285;
          d.style.cssText = `position:fixed;left:${box.x + box.width / 2 - w / 2}px;top:${box.y + box.height - h + 2}px;width:${w}px;height:${h}px;pointer-events:none;z-index:9`;
          d.innerHTML = svg.replace(/width="[^"]+" height="[^"]+"/, 'width="100%" height="100%"');
          document.body.appendChild(d);
        },
        { sel, svg: mina(K, { pose }), box },
      );
      crops.push([name, await p.screenshot({ clip })]);
    }
    await ctx.close();
    await page.setViewportSize({ width: 1400, height: 500 });
    await page.setContent(`<html><head><style>${CSS}</style></head><body><div class="wrap"><h1>Mina C nella Home</h1><div class="lead">App reale (demo web, 390 pt): la mascotte attuale e Mina C al suo posto, in tre pose.</div>
      <div class="row">${crops.map(([n, png]) => `<div style="flex:1"><div class="label" style="margin-bottom:8px">${n}</div><img style="width:100%;border-radius:18px" src="data:image/png;base64,${png.toString('base64')}"></div>`).join('')}</div></div></body></html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(outDir, 'C2_nella_home.png'), fullPage: true });
    process.stdout.write('C2_nella_home.png\n');
  }

  // video: scena 720×600, didascalia del segmento in alto
  const frames = path.join(outDir, '_frames');
  fs.mkdirSync(frames, { recursive: true });
  const vp = await b.newPage({ viewport: { width: 720, height: 600 }, deviceScaleFactor: 1 });
  await vp.setContent(`<html><head><style>${CSS}
    body{background:#FDF8F0}.stage{position:absolute;left:40px;right:40px;top:96px;bottom:36px;border-radius:34px;background:#ECF0DC;overflow:hidden}
    .hill{position:absolute;left:-10%;right:-10%;bottom:-120px;height:220px;border-radius:50%;background:#D7E5BC}
    .m{position:absolute;left:50%;bottom:30px;width:330px;height:327px;margin-left:-165px;transform-origin:50% 100%}
    .m svg{position:absolute;left:0;top:0}
    .cap{position:absolute;left:40px;top:28px;display:flex;gap:8px;flex-wrap:wrap}
    .cap span{font-weight:800;font-size:15px;padding:7px 13px;border-radius:99px;background:#F3F4E4;color:#5F6B64}
    .cap span.on{background:#1F6B4A;color:#fff}
    .tap{position:absolute;left:50%;bottom:150px;width:20px;height:20px;margin:0 0 0 -10px;border-radius:50%;border:4px solid #1F6B4A}
  </style></head><body><div class="cap" id="cap"></div><div class="stage"><div class="hill"></div><div class="m" id="m"></div><div class="tap" id="tap" style="opacity:0"></div></div></body></html>`);
  await vp.evaluate(() => document.fonts.ready);
  const FPS = 30;
  const DUR = 9.4;
  for (let i = 0; i < Math.round(FPS * DUR); i++) {
    const t = i / FPS;
    const st = frame(t);
    const seg = SEG.findIndex(([a, z]) => t >= a && t < z);
    await vp.evaluate(
      ({ svgs, st, seg, names }) => {
        document.getElementById('cap').innerHTML = names.map((n, j) => `<span class="${j === seg ? 'on' : ''}">${j + 1} · ${n}</span>`).join('');
        const m = document.getElementById('m');
        m.innerHTML = svgs.map(([s, o]) => `<div style="position:absolute;inset:0;opacity:${o}">${s}</div>`).join('');
        m.style.transform = `translateY(${st.ty}px) scale(${st.sx},${st.sy})`;
        m.style.opacity = st.op;
        const tap = document.getElementById('tap');
        if (st.tap === null) tap.style.opacity = 0;
        else {
          tap.style.opacity = String(1 - st.tap);
          tap.style.transform = `scale(${1 + st.tap * 5})`;
        }
      },
      { svgs: st.layers.map(([pose, o]) => [mina(K, { pose, size: 330 }), o]), st: { ty: st.ty, sx: st.sx, sy: st.sy, op: st.op, tap: st.tap }, seg, names: SEG.map((s) => s[2]) },
    );
    await vp.screenshot({ path: path.join(frames, `f${String(i).padStart(3, '0')}.png`) });
  }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(frames, 'f%03d.png'), '-vf', 'format=yuv420p', '-c:v', 'libx264', '-crf', '19', path.join(outDir, 'C3_animazioni.mp4')]);
  fs.rmSync(frames, { recursive: true, force: true });
  process.stdout.write('C3_animazioni.mp4\n');
  await b.close();
})();
