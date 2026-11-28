/*
 * PROPOSTA (non ancora nell'app): Mina ridisegnata più morbida, nello stile della reference «Mina — mascotte raffinata».
 *   node scripts/screenshots/proposta-mina.cjs <cartella> [url-base dell'app]
 * Scrive <cartella>/mina_proposta.png (scheda con le 4 pose, prova in piccolo e prima/dopo) e, se c'è l'url dell'app
 * (demo web già avviata), <cartella>/home_con_mina_proposta.png: la Home vera con la mascotte proposta al posto di
 * quella attuale. Il disegno è vettoriale, senza contorni scuri e senza id SVG; le braccia sono un solo tratto curvo
 * spalla → mano (gomito sempre verso l'esterno, mai spezzato).
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const C = {
  bag: '#FBEFD3', bagShade: '#F0DDB4', bagRim: '#E7D2A4', green: '#2F8A45', greenDark: '#226B35', greenLight: '#58B368',
  carrot: '#F59A23', carrotLight: '#FFC766', tomato: '#E8452C', tomatoLight: '#F47A5E', leaf: '#5DB548', leafLight: '#86D160',
  eye: '#27302A', cheek: '#F6A79B', mouth: '#7A2B1C', tongue: '#F26B5B', spark: '#F59B0C',
};

/** Braccio: un tratto curvo dalla spalla alla mano (gomito = punto di controllo, sempre all'esterno) + mano a muffola. */
function arm(side, elbow, hand, opts = {}) {
  const sx = side === 'L' ? 57 : 183;
  const d = `M${sx},142 Q${elbow[0]},${elbow[1]} ${hand[0]},${hand[1]}`;
  const dir = side === 'L' ? -1 : 1;
  let handShape = `<circle cx="${hand[0]}" cy="${hand[1]}" r="10" fill="${C.green}"/><circle cx="${hand[0] - dir * 8}" cy="${hand[1] - 5}" r="4.6" fill="${C.green}"/>`;
  if (opts.point) handShape = `<circle cx="${hand[0]}" cy="${hand[1]}" r="9" fill="${C.green}"/><path d="M${hand[0]},${hand[1] - 2} L${hand[0] + dir * 17},${hand[1] - 4}" stroke="${C.green}" stroke-width="7" stroke-linecap="round"/><circle cx="${hand[0] - dir * 2}" cy="${hand[1] - 9}" r="4.4" fill="${C.green}"/>`;
  if (opts.open) handShape = `<circle cx="${hand[0]}" cy="${hand[1]}" r="10" fill="${C.green}"/>` + [-34, -8, 18].map((a) => { const r = ((a + (side === 'L' ? -10 : 10)) * Math.PI) / 180; return `<path d="M${hand[0]},${hand[1]} L${(hand[0] + Math.sin(r) * 15).toFixed(1)},${(hand[1] - Math.cos(r) * 15).toFixed(1)}" stroke="${C.green}" stroke-width="6.4" stroke-linecap="round"/>`; }).join('') + `<circle cx="${hand[0] - dir * 9}" cy="${hand[1] + 2}" r="4.6" fill="${C.green}"/>`;
  return `<path d="${d}" stroke="${C.green}" stroke-width="13" stroke-linecap="round" fill="none"/><path d="${d}" stroke="${C.greenLight}" stroke-width="3.4" stroke-linecap="round" fill="none" opacity=".55" transform="translate(${-dir * 2.2},-2.4)"/>${handShape}`;
}

const sparkle = (x, y, rot = 0) => `<g transform="translate(${x},${y}) rotate(${rot})"><path d="M0,-6 L-3,-20 M9,-2 L21,-12 M11,9 L26,9" stroke="${C.spark}" stroke-width="4.2" stroke-linecap="round"/></g>`;

const POSES = {
  neutra: { armL: arm('L', [34, 158], [40, 186]), armR: arm('R', [206, 158], [200, 186]), eyes: 'open', mouth: 'smile' },
  saluto: { armL: arm('L', [34, 158], [40, 186]), armR: arm('R', [214, 138], [210, 100], { open: true }), eyes: 'open', mouth: 'open', extra: sparkle(222, 78, 10) },
  indica: { armL: arm('L', [30, 150], [50, 176]), armR: arm('R', [204, 152], [218, 140], { point: true }), eyes: 'wink', mouth: 'open' },
  felice: { armL: arm('L', [24, 132], [30, 98], { open: true }), armR: arm('R', [216, 132], [210, 98], { open: true }), eyes: 'happy', mouth: 'open', extra: sparkle(222, 76, 10) + `<g transform="translate(240,0) scale(-1,1)">${sparkle(222, 76, 10)}</g>` },
};

function eyes(kind) {
  const open = (x) => `<ellipse cx="${x}" cy="147" rx="7" ry="10" fill="${C.eye}"/><circle cx="${x + 2.4}" cy="142.6" r="2.7" fill="#fff"/>`;
  const arc = (x) => `<path d="M${x - 8},149 Q${x},138 ${x + 8},149" stroke="${C.eye}" stroke-width="4.2" stroke-linecap="round" fill="none"/>`;
  if (kind === 'happy') return arc(98) + arc(142);
  if (kind === 'wink') return open(98) + arc(142);
  return open(98) + open(142);
}

function mouth(kind) {
  if (kind === 'smile') return `<path d="M109,163 Q120,174 131,163" stroke="${C.mouth}" stroke-width="3.6" stroke-linecap="round" fill="none"/>`;
  return `<path d="M107,160 Q120,166 133,160 Q131,181 120,181 Q109,181 107,160 Z" fill="${C.mouth}"/><ellipse cx="120" cy="175" rx="7" ry="4.4" fill="${C.tongue}"/>`;
}

/** Mina proposta: SVG completo di una posa (viewBox 0 0 240 262). */
function minaSvg(pose = 'neutra', size = 240) {
  const p = POSES[pose];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${(size * 262) / 240}" viewBox="0 0 240 262">
  <ellipse cx="120" cy="251" rx="62" ry="7" fill="#3B2A10" opacity=".09"/>
  <!-- verdure dietro al manico: carota a sinistra, insalata a destra -->
  <g transform="rotate(-27 80 66)"><rect x="66" y="26" width="29" height="84" rx="14.5" fill="${C.carrot}"/><path d="M71,48 L88,42 M70,64 L90,57 M71,80 L88,74" stroke="${C.carrotLight}" stroke-width="4" stroke-linecap="round"/></g>
  <g fill="${C.leaf}"><ellipse cx="156" cy="62" rx="15" ry="22" transform="rotate(14 156 62)"/><ellipse cx="174" cy="72" rx="14" ry="20" transform="rotate(38 174 72)"/></g>
  <g fill="${C.leafLight}"><ellipse cx="165" cy="70" rx="9" ry="17" transform="rotate(24 165 70)"/></g>
  <!-- manico morbido -->
  <path d="M84,98 C82,26 158,26 156,98" stroke="${C.green}" stroke-width="14" stroke-linecap="round" fill="none"/>
  <path d="M90,84 C92,44 132,36 146,60" stroke="${C.greenLight}" stroke-width="3.6" stroke-linecap="round" fill="none" opacity=".6"/>
  <!-- pomodoro davanti al manico -->
  <circle cx="120" cy="76" r="23" fill="${C.tomato}"/><ellipse cx="111" cy="68" rx="8" ry="5.5" fill="${C.tomatoLight}" opacity=".8" transform="rotate(-24 111 68)"/>
  <path d="M120,56 l5,-8 l3,8 l9,-2 l-6,7 l-11,2 l-11,-2 l-6,-7 l9,2 l3,-8 z" fill="${C.green}"/>
  <!-- gambe e scarpe -->
  <path d="M98,206 L96,236 M142,206 L144,236" stroke="${C.green}" stroke-width="16" stroke-linecap="round"/>
  <ellipse cx="91" cy="241" rx="16" ry="9.5" fill="${C.greenDark}"/><ellipse cx="149" cy="241" rx="16" ry="9.5" fill="${C.greenDark}"/>
  <!-- braccio dietro al corpo -->
  ${p.armL}
  <!-- corpo: borsa morbida, leggermente svasata, senza contorno scuro -->
  <path d="M77,92 Q120,85 163,92 Q180,94 182,110 Q191,160 189,192 Q188,211 168,213 Q120,219 72,213 Q52,211 51,192 Q49,160 58,110 Q60,94 77,92 Z" fill="${C.bag}"/>
  <path d="M163,92 Q180,94 182,110 Q191,160 189,192 Q188,211 168,213 Q150,215.500 136,216.400 Q172,206 172,170 Q173,120 163,92 Z" fill="${C.bagShade}" opacity=".7"/>
  <path d="M51,192 Q52,211 72,213 Q120,219 168,213 Q188,211 189,192 Q186,203 166,205 Q120,210 74,205 Q54,203 51,192 Z" fill="${C.bagShade}"/>
  <path d="M66,104 Q120,96 174,104" stroke="${C.bagRim}" stroke-width="3" stroke-linecap="round" fill="none"/>
  <!-- viso -->
  <ellipse cx="82" cy="165" rx="10.500" ry="6.800" fill="${C.cheek}" opacity=".78"/><ellipse cx="158" cy="165" rx="10.500" ry="6.800" fill="${C.cheek}" opacity=".78"/>
  ${eyes(p.eyes)}${mouth(p.mouth)}
  <!-- foglia del marchio -->
  <g transform="rotate(38 150 190)"><path d="M150,174 Q163,190 150,207 Q137,190 150,174 Z" fill="${C.leaf}"/><path d="M150,180 L150,203" stroke="${C.leafLight}" stroke-width="2.200" stroke-linecap="round"/></g>
  ${p.armR}${p.extra ?? ''}
</svg>`;
}

(async () => {
  const [outDir, appUrl] = process.argv.slice(2);
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch();
  const names = { neutra: 'Neutra', saluto: 'Saluto', indica: 'Indica', felice: 'Felice' };
  let before = '';

  if (appUrl) {
    // Home vera: nasconde la Mina attuale e disegna quella proposta nello stesso punto del banner
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'it-IT', reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    const delta = new Date('2026-11-23T12:15:00').getTime() - Date.now();
    await p.addInitScript((d) => { const R = Date; class D extends R { constructor(...a) { if (a.length === 0) super(R.now() + d); else super(...a); } static now() { return R.now() + d; } } Date = D; }, delta);
    await p.goto(appUrl + '/onboarding');
    await p.waitForTimeout(2000);
    for (let i = 0; i < 45; i++) {
      if (p.url().includes('/abbonamento')) break;
      const next = p.getByRole('button', { name: /^(Avanti|Salta|Continua|Procedi)/ }).filter({ visible: true }).first();
      if (!(await next.count())) { await p.waitForTimeout(800); continue; }
      await next.click().catch(() => {});
      await p.waitForTimeout(500);
      if (await p.getByText(/Preparo la tua settimana/).count()) await p.waitForTimeout(4000);
    }
    await p.goto(appUrl + '/');
    await p.waitForTimeout(2600);
    const sel = '[aria-label="Mina, la tua borsetta della spesa"]';
    const box = await p.locator(sel).first().boundingBox();
    before = (await p.locator(sel).first().screenshot()).toString('base64');
    await p.evaluate(({ sel, svg, box }) => {
      document.querySelector(sel).style.visibility = 'hidden';
      const d = document.createElement('div');
      // la figura proposta riempie il proprio riquadro: stessa base e stesso centro di quella attuale
      const h = box.height * 0.93;
      d.style.cssText = `position:fixed;left:${box.x + box.width / 2 - (h * 240) / 262 / 2}px;top:${box.y + box.height * 0.99 - h}px;width:${(h * 240) / 262}px;height:${h}px;pointer-events:none;z-index:9`;
      d.innerHTML = svg.replace(/width="[^"]+" height="[^"]+"/, 'width="100%" height="100%"');
      document.body.appendChild(d);
    }, { sel, svg: minaSvg('saluto'), box });
    await p.screenshot({ path: path.join(outDir, 'home_con_mina_proposta.png') });
    await ctx.close();
  }

  const page = await b.newPage({ viewport: { width: 1180, height: 600 }, deviceScaleFactor: 2 });
  const card = (k) => `<div class="pose"><div class="art">${minaSvg(k, 210)}</div><span>${names[k]}</span></div>`;
  await page.setContent(`<html><head><style>
    body{margin:0;background:#FDF8F0;font-family:Nunito,'Trebuchet MS',Arial,sans-serif;color:#174F37}
    h1{font-size:30px;margin:0 0 4px} p{margin:0 0 22px;color:#5F6B64;font-size:17px}
    .wrap{padding:36px 40px} .row{display:flex;gap:18px} .pose{background:#ECF0DC;border-radius:28px;padding:18px 14px 14px;text-align:center;flex:1}
    .pose span{display:inline-block;margin-top:8px;background:#fff;border-radius:99px;padding:6px 18px;font-weight:800;font-size:17px}
    .h2{font-weight:800;font-size:20px;margin:30px 0 12px} .small{display:flex;gap:26px;align-items:flex-end;background:#fff;border-radius:22px;padding:18px 26px}
    .small div{text-align:center;font-size:13px;color:#5F6B64} .cmp{display:flex;gap:22px;align-items:center;background:#fff;border-radius:22px;padding:18px 26px}
    .cmp img{height:150px} .arrow{font-size:40px;color:#2F8A45} .cols{display:flex;gap:24px} .cols>div{flex:1}
  </style></head><body><div class="wrap">
    <h1>Mina — proposta della mascotte ridisegnata</h1>
    <p>Borsetta morbida e leggermente svasata, senza contorni scuri. Braccia: un solo tratto curvo, gomito sempre verso l'esterno.</p>
    <div class="row">${Object.keys(POSES).map(card).join('')}</div>
    <div class="cols"><div><div class="h2">In piccolo (leggibilità)</div><div class="small">${[96, 64, 44, 32].map((s) => `<div>${minaSvg('neutra', s)}<br>${s} pt</div>`).join('')}</div></div>
    <div><div class="h2">Prima → dopo</div><div class="cmp">${before ? `<img src="data:image/png;base64,${before}">` : ''}<span class="arrow">→</span>${minaSvg('saluto', 138)}</div></div></div>
  </div></body></html>`);
  await page.screenshot({ path: path.join(outDir, 'mina_proposta.png'), fullPage: true });
  await b.close();
})();
