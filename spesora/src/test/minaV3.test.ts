import { describe, expect, it } from 'vitest';
import { HAND_PALM, bodyCmds } from '../ui/mascot/v3/art';
import { CLIPS, MINA_V3_STATES, type MinaV3State } from '../ui/mascot/v3/clips';
import { MinaDirector, blinkFactor } from '../ui/mascot/v3/director';
import { mixFace } from '../ui/mascot/v3/motion';
import { EXPRESSIONS, EXPRESSION_NAMES, POSES, POSE_NAMES } from '../ui/mascot/v3/poses';
import { apply, cubicAt, cubicLength, cubicTangent, dist, type Cmd, type Mat, type Pt } from '../ui/mascot/v3/geometry';
import { SIDES, ankleOf, armCurve, bodyMatrix, buildScene, frontSplit, handMatrix, type Params } from '../ui/mascot/v3/rig';
import { partsOf, sceneToSvg } from '../ui/mascot/v3/scene';

// ─────────────────────────────── strumenti ───────────────────────────────

/** Contorno del corpo come poligono (cubiche campionate), nel sistema del mondo. */
function bodyPolygon(B: Mat): Pt[] {
  const pts: Pt[] = [];
  let cur: Pt = [0, 0];
  for (const c of bodyCmds as Cmd[]) {
    if (c[0] === 'M') cur = c[1];
    if (c[0] === 'C') {
      for (let i = 1; i <= 8; i++) pts.push(cubicAt([cur, c[1], c[2], c[3]], i / 8));
      cur = c[3];
    }
  }
  return pts.map((p) => apply(B, p));
}
function inside(poly: Pt[], p: Pt): boolean {
  let r = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) r = !r;
  }
  return r;
}
/** Distanza di un punto dal contorno (per «dentro di almeno x»). */
function depthInside(poly: Pt[], p: Pt): number {
  if (!inside(poly, p)) return 0;
  let d = Infinity;
  for (const q of poly) d = Math.min(d, dist(p, q));
  return d;
}

/** Tutti i fotogrammi di uno stato a 60 fps: gesto e un secondo e mezzo di tenuta, con interruzioni in mezzo. */
function framesOf(state: MinaV3State, variant: 'standard' | 'chef' = 'standard'): Params[] {
  const d = new MinaDirector({ state: 'idle', variant, seed: 5 }, 0);
  d.setState(state, 0.4);
  const end = 0.4 + CLIPS[state].intro + 1.5 + (state === 'loading' ? 2.4 : 0);
  const out: Params[] = [];
  for (let t = 0; t <= end; t += 1 / 60) {
    d.update(t);
    out.push(d.sample(t));
  }
  return out;
}
const ALL_FRAMES: [string, Params[]][] = [
  ...MINA_V3_STATES.map((s): [string, Params[]] => [s, framesOf(s)]),
  ...(['greeting', 'pointingRight', 'happy', 'success'] as const).map((s): [string, Params[]] => [`${s} (Chef)`, framesOf(s, 'chef')]),
];

const keyPoints = (p: Params): Pt[] => {
  const B = bodyMatrix(p.body);
  const pts: Pt[] = [apply(B, [100, 120])];
  for (const s of SIDES) {
    const c = armCurve(p.arms[s], B, p.body.tilt);
    pts.push(c[3], apply(handMatrix(p.arms[s], c, s, p.body.tilt), [HAND_PALM.cx, 0]), ankleOf(p, s));
  }
  return pts;
};

// ─────────────────────────────── disegno ───────────────────────────────

describe('Mina V3: sorgente grafica', () => {
  it('nessun id, gradiente o clipPath nel disegno usato dall’app', () => {
    for (const n of POSE_NAMES) {
      const svg = sceneToSvg(buildScene(POSES[n]), '0 0 10 10');
      expect(svg).not.toMatch(/\sid="/);
      expect(svg).not.toMatch(/url\(#/);
      expect(svg).not.toMatch(/<(linearGradient|radialGradient|clipPath|mask|pattern)\b/);
    }
  });

  it('ogni posa ha tutte le parti separate (stessa sorgente per tutte)', () => {
    for (const n of POSE_NAMES) {
      const parts = partsOf(buildScene(POSES[n]));
      for (const want of ['corpo', 'viso', 'ingredienti', 'pane', 'pomodoro', 'carota', 'verdure', 'braccio-sinistro', 'braccio-destro', 'mano-sinistra', 'mano-destra', 'gamba-sinistra', 'gamba-destra', 'piede-sinistro', 'piede-destro', 'ombra'])
        expect(parts.has(want), `${n}: ${want}`).toBe(true);
      expect(parts.has('manico') || parts.has('manico-attacchi'), n).toBe(true);
    }
    const chef = partsOf(buildScene(POSES.chef));
    for (const want of ['cappello-chef', 'grembiule', 'cucchiaio']) expect(chef.has(want)).toBe(true);
  });

  it('le sette espressioni minime esistono e passano dall’una all’altra senza salti', () => {
    expect(EXPRESSION_NAMES).toEqual(['neutra', 'felice', 'sorpresa', 'concentrata', 'pensierosa', 'preoccupata', 'entusiasta']);
    for (const a of EXPRESSION_NAMES) {
      for (const b of EXPRESSION_NAMES) {
        for (let u = 0; u <= 1; u += 0.05) {
          const f = mixFace(EXPRESSIONS[a], EXPRESSIONS[b], u);
          // Cambio di forma dell'occhio solo da chiuso.
          for (const e of [f.eyeL, f.eyeR]) if (e.shape !== EXPRESSIONS[a].eyeL.shape && e.shape !== EXPRESSIONS[b].eyeL.shape) throw new Error('forma estranea');
          expect(Number.isFinite(f.mouth.open + f.mouth.curve + f.gaze[0])).toBe(true);
        }
      }
    }
  });
});

// ─────────────────────────────── rig ───────────────────────────────

describe('Mina V3: rig in ogni fotogramma di ogni animazione', () => {
  it('due braccia, due mani, due gambe e due piedi in ogni fotogramma', () => {
    for (const [name, frames] of ALL_FRAMES) {
      for (const p of frames) {
        const parts = partsOf(buildScene(p));
        for (const want of ['braccio-sinistro', 'braccio-destro', 'mano-sinistra', 'mano-destra', 'piede-sinistro', 'piede-destro']) expect(parts.has(want), `${name}: ${want}`).toBe(true);
      }
    }
  });

  it('braccia: la mano è sull’estremità, una sola curva (niente gomiti spezzati o curve invertite), lunghezza ragionevole', () => {
    for (const [name, frames] of ALL_FRAMES) {
      for (const p of frames) {
        const B = bodyMatrix(p.body);
        for (const s of SIDES) {
          const a = p.arms[s];
          const c = armCurve(a, B, p.body.tilt);
          const M = handMatrix(a, c, s, p.body.tilt);
          expect(dist([M[4], M[5]], c[3]), `${name}: mano staccata`).toBeLessThan(1e-6);
          // Curvatura con un solo segno lungo il braccio: niente «S» né gomiti al contrario.
          let sign = 0;
          for (let t = 0.08; t <= 0.92; t += 0.04) {
            const d1 = cubicTangent(c, t);
            const d2 = cubicTangent(c, Math.min(1, t + 0.01));
            const cross = d1[0] * d2[1] - d1[1] * d2[0];
            const k = cross / Math.pow(Math.hypot(d1[0], d1[1]) + 1e-9, 2);
            if (Math.abs(k) < 0.004) continue;
            const sg = Math.sign(k);
            if (sign === 0) sign = sg;
            expect(sg, `${name} ${s}: curvatura invertita`).toBe(sign);
          }
          // Nessuna punta: la tangente non si annulla.
          for (let t = 0; t <= 1; t += 0.05) expect(Math.hypot(...cubicTangent(c, t)), `${name} ${s}: punta`).toBeGreaterThan(3);
          const L = cubicLength(c);
          expect(L, `${name} ${s}: lunghezza`).toBeGreaterThan(8);
          expect(L, `${name} ${s}: lunghezza`).toBeLessThan(80);
        }
      }
    }
  });

  it('le mani dietro il corpo restano fuori dalla sagoma; il braccio passa davanti solo dove rientra sopra la borsa', () => {
    for (const [name, frames] of ALL_FRAMES) {
      let prev: Params | null = null;
      for (const p of frames) {
        const B = bodyMatrix(p.body);
        const poly = bodyPolygon(B);
        for (const s of SIDES) {
          const a = p.arms[s];
          const c = armCurve(a, B, p.body.tilt);
          const hand = apply(handMatrix(a, c, s, p.body.tilt), [HAND_PALM.cx, 0]);
          const split = a.front >= 0.5 ? frontSplit(c, B) : null;
          // Mano disegnata dietro: deve stare fuori dal corpo (altrimenti sparirebbe dietro la borsa).
          if (split === null) expect(depthInside(poly, hand), `${name} ${s}: mano dentro il corpo`).toBeLessThan(6);
          else {
            // Il tratto davanti comincia fuori dalla borsa: l'attacco non si vede mai sporgere sul corpo.
            expect(depthInside(poly, cubicAt(c, split)), `${name} ${s}: attacco davanti visibile`).toBe(0);
          }
          if (prev && prev.arms[s].front >= 0.5 !== a.front >= 0.5) {
            // Al cambio di lato il braccio non rientra sopra il corpo: dietro e davanti si disegna uguale.
            expect(frontSplit(c, B), `${name} ${s}: cambio di lato visibile`).toBeNull();
          }
        }
        prev = p;
      }
    }
  });

  it('corpo deformato con misura, ingredienti sempre nella borsa', () => {
    for (const [name, frames] of ALL_FRAMES) {
      for (const p of frames) {
        expect(p.body.sx, name).toBeGreaterThan(0.88);
        expect(p.body.sx, name).toBeLessThan(1.12);
        expect(p.body.sy, name).toBeGreaterThan(0.88);
        expect(p.body.sy, name).toBeLessThan(1.12);
        expect(Math.abs(p.body.tilt), name).toBeLessThan(6);
        expect(Math.abs(p.sway), name).toBeLessThan(6);
        expect(Math.abs(p.bounce), name).toBeLessThanOrEqual(2.4);
        for (const v of Object.values(p.lift)) {
          expect(v).toBeGreaterThanOrEqual(-0.5);
          expect(v).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  /**
   * Nessuno scatto: a 60 fps nessun punto principale (corpo, polsi, mani, caviglie) si sposta più di 8 unità in un
   * fotogramma (la borsa è larga 120) e la velocità non cambia di colpo (più di 3 unità tra due fotogrammi): un salto
   * o un arresto brusco darebbero un picco.
   */
  function smooth(name: string, frames: Params[]) {
    let prevV: Pt[] | null = null;
    for (let i = 1; i < frames.length; i++) {
      const a = keyPoints(frames[i - 1]);
      const b = keyPoints(frames[i]);
      const v = b.map((q, k): Pt => [q[0] - a[k][0], q[1] - a[k][1]]);
      for (let k = 0; k < v.length; k++) {
        expect(Math.hypot(...v[k]), `${name}: velocità al fotogramma ${i}`).toBeLessThan(8);
        if (prevV) expect(dist(v[k], prevV[k]), `${name}: accelerazione al fotogramma ${i}`).toBeLessThan(3);
      }
      prevV = v;
    }
  }

  it('nessuno scatto: velocità e accelerazione contenute in ogni animazione', () => {
    for (const [name, frames] of ALL_FRAMES) smooth(name, frames);
  });

  it('nessuno scatto anche interrompendo un’animazione a metà con un’altra', () => {
    const states = MINA_V3_STATES;
    for (const a of states) {
      for (const b of states) {
        if (a === b) continue;
        const d = new MinaDirector({}, 0);
        d.setState(a, 0);
        const frames: Params[] = [];
        for (let i = 0; i <= 150; i++) {
          const t = i / 60;
          if (i === 33) d.setState(b, t);
          d.update(t);
          frames.push(d.sample(t));
        }
        smooth(`${a} → ${b}`, frames);
      }
    }
  });

  it('gli occhi cambiano forma solo da chiusi (niente dissolvenze né salti)', () => {
    for (const [name, frames] of ALL_FRAMES) {
      for (let i = 1; i < frames.length; i++) {
        for (const k of ['eyeL', 'eyeR'] as const) {
          const a = frames[i - 1].face[k];
          const b = frames[i].face[k];
          if (a.shape !== b.shape) {
            expect(a.open, `${name} ${k}`).toBeLessThan(0.36);
            expect(b.open, `${name} ${k}`).toBeLessThan(0.36);
          }
        }
      }
    }
  });
});

// ─────────────────────────────── regia ───────────────────────────────

describe('Mina V3: macchina a stati', () => {
  it('saluto, successo e reazione al tocco tornano a riposo da soli', () => {
    for (const s of ['greeting', 'greetingLeft', 'success', 'tapReaction'] as const) {
      const d = new MinaDirector({}, 0);
      d.setState(s, 0);
      d.update(CLIPS[s].intro * 0.5);
      expect(d.running, s).toBe(s);
      // Al più 0,6 s di fusione dalla posa precedente.
      d.update(CLIPS[s].intro + 0.6);
      expect(d.running, s).toBe('idle');
    }
  });

  it('il caricamento finisce quando finisce il calcolo, senza aspettare la fine del ciclo', () => {
    const d = new MinaDirector({}, 0);
    d.setState('loading', 0);
    d.update(0.9);
    const during = d.sample(0.9);
    expect(during.arms.R.wrist[1]).toBeLessThan(100);
    d.setState('success', 0.9);
    d.update(0.9);
    expect(d.running).toBe('success');
    const after = d.sample(1.2);
    expect(after.arms.R.wrist[1]).toBeGreaterThan(during.arms.R.wrist[1] + 10);
  });

  it('due animazioni non muovono lo stesso arto: il tocco lascia stare il braccio impegnato', () => {
    const a = new MinaDirector({}, 0);
    const b = new MinaDirector({}, 0);
    for (const d of [a, b]) {
      d.setState('thinking', 0);
      d.update(2);
    }
    expect(a.tap(2)).toBe(true);
    const tapped = a.sample(2.25);
    const plain = b.sample(2.25);
    expect(tapped.arms.L).toEqual(plain.arms.L);
    expect(tapped.arms.R).toEqual(plain.arms.R);
    expect(tapped.body.y).not.toBe(plain.body.y);
  });

  it('il tocco è ignorato durante un gesto e accettato a riposo, non più di uno ogni 0,45 s', () => {
    const d = new MinaDirector({}, 0);
    d.setState('greeting', 0);
    expect(d.tap(0.5)).toBe(false);
    d.update(2.5);
    expect(d.tap(2.5)).toBe(true);
    expect(d.tap(2.7)).toBe(false);
    expect(d.tap(3.1)).toBe(true);
  });

  it('dalla mano al mento a un altro gesto: prima il braccio torna dietro, poi parte il nuovo stato', () => {
    const d = new MinaDirector({}, 0);
    d.setState('thinking', 0);
    d.update(3);
    d.setState('greeting', 3);
    expect(d.state).toBe('greeting');
    expect(d.running).toBe('thinking');
    // Durante l'uscita il braccio destro (quello del saluto) è fermo a riposo.
    const mid = d.sample(3.3);
    expect(mid.arms.R.hand.fist).toBe(0);
    d.update(3.75);
    expect(d.running).toBe('greeting');
    expect(d.sample(3.76).arms.L.front).toBe(0);
  });

  it('«Riduci movimento»: una posa ferma per stato, senza respiro né battiti', () => {
    for (const s of MINA_V3_STATES) {
      const d = new MinaDirector({ reduced: true }, 0);
      d.setState(s, 0);
      const a = d.sample(0.1);
      const b = d.sample(7.3);
      expect(a).toEqual(b);
      expect(d.isCalm(0)).toBe(true);
    }
  });

  it('stesso seme, stessi fotogrammi (deterministica); battito tra 0,15 e 0,25 s', () => {
    const a = framesOf('idle');
    const b = framesOf('idle');
    expect(a).toEqual(b);
    const blinks = [1];
    expect(blinkFactor(blinks, 0.99)).toBe(1);
    expect(blinkFactor(blinks, 1.07)).toBeLessThan(0.05);
    expect(blinkFactor(blinks, 1.21)).toBe(1);
  });

  it('variante Chef: il cappello arriva con un rimbalzo e se ne va tornando alla variante normale', () => {
    const d = new MinaDirector({}, 0);
    d.setVariant('chef', 1);
    expect(d.sample(1).chef).toBe(0);
    expect(d.sample(1.4).chef).toBeGreaterThan(1);
    expect(d.sample(1.7).chef).toBe(1);
    d.setVariant('standard', 2);
    expect(d.sample(2.7).chef).toBe(0);
    // Lo stato `chef` indossa il cappello anche con la variante normale.
    const e = new MinaDirector({}, 0);
    e.setState('chef', 0);
    expect(e.sample(1).chef).toBe(1);
  });
});
