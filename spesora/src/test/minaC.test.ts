import { describe, expect, it } from 'vitest';
import { BADGE_VIEWBOX, CX, SHOULDER, armsOf, basePart, frontPart, minaSvg, targetOf, type Look, type Side } from '../ui/mascot/minaC/art';
import { CHEF_POSES, MINA_POSES, POSES, gestureOf, resolvePose, type MinaAction } from '../ui/mascot/minaC/poses';
import { MINA_STATE_POSE } from '../ui/mascot/minaC/states';

const ACTIONS: MinaAction[] = ['greet', 'greetL', 'happy', 'think', 'done', 'recipe', 'present', 'remind', 'concern', 'worry', 'point', 'lift', 'jump', 'pump', 'stir', 'emerge', 'none'];

/** Sul web un id SVG ripetuto in pagina rende Mina trasparente: nessun disegno deve usarne. */
function noIds(xml: string) {
  expect(xml).not.toMatch(/url\(#/);
  expect(xml).not.toMatch(/\sid="/);
  expect(xml).not.toMatch(/<(linearGradient|radialGradient|clipPath|mask|pattern)\b/);
}

describe('Mina C: disegno', () => {
  it('ogni posa, intera e come badge, è un SVG senza id', () => {
    for (const p of MINA_POSES) {
      noIds(minaSvg(POSES[p].look));
      noIds(minaSvg(POSES[p].look, { badge: true }));
    }
    noIds(basePart(false));
    noIds(basePart(true));
  });

  it('ogni fotogramma di ogni gesto è senza id e finisce sulla posa', () => {
    for (const p of MINA_POSES) {
      for (const a of ACTIONS) {
        const g = gestureOf(a, POSES[p].look, null);
        expect(g.final).toBe(g.looks.length - 1);
        expect(g.looks[g.final]).toEqual(POSES[p].look);
        for (const s of g.steps) {
          expect(s.to).toBeGreaterThanOrEqual(0);
          expect(s.to).toBeLessThanOrEqual(g.final);
        }
        if (g.steps.length) expect(g.steps[g.steps.length - 1].to).toBe(g.final);
        for (const l of g.looks) noIds(frontPart(l));
      }
    }
  });

  it('il cambio posa parte dalla posa precedente', () => {
    const g = gestureOf('none', POSES.happy.look, POSES.neutral.look);
    expect(g.looks[0]).toEqual(POSES.neutral.look);
    expect(g.looks[g.final]).toEqual(POSES.happy.look);
  });

  it('Mina Chef ha il cappello, le altre pose le verdure', () => {
    expect(CHEF_POSES.sort()).toEqual(['checklist', 'cooking', 'mixing', 'recipe', 'serving']);
    expect(basePart(true)).not.toEqual(basePart(false));
    expect(BADGE_VIEWBOX.chef).not.toEqual(BADGE_VIEWBOX.classic);
  });
});

describe('Mina C: rig', () => {
  const looks: Look[] = MINA_POSES.flatMap((p) => ACTIONS.flatMap((a) => gestureOf(a, POSES[p].look, null).looks));

  it('braccio e avambraccio hanno sempre la stessa lunghezza (niente braccia allungate o spezzate)', () => {
    for (const l of looks) {
      const arms = armsOf(l);
      for (const k of ['L', 'R'] as Side[]) {
        const { s, e } = arms[k];
        expect(Math.hypot(e[0] - s[0], e[1] - s[1])).toBeCloseTo(27, 3);
      }
    }
  });

  it('il gomito è sempre dalla parte esterna della linea spalla-mano', () => {
    for (const l of looks) {
      const arms = armsOf(l);
      for (const k of ['L', 'R'] as Side[]) {
        const side = k === 'L' ? -1 : 1;
        const { s, e, h } = arms[k];
        const mid = [(s[0] + h[0]) / 2, (s[1] + h[1]) / 2];
        // verso esterno: lontano dal centro della borsa e un po' in basso
        const out = (e[0] - mid[0]) * side + 0.25 * (e[1] - mid[1]);
        expect(out).toBeGreaterThanOrEqual(-0.01);
      }
    }
  });

  it('a riposo le mani scendono lungo i fianchi, fuori dalla borsa', () => {
    const r = POSES.neutral.look;
    expect(targetOf(r.L, 'L')[0]).toBeLessThan(SHOULDER.L[0]);
    expect(targetOf(r.R, 'R')[0]).toBeGreaterThan(SHOULDER.R[0]);
    expect(SHOULDER.L[0] + SHOULDER.R[0]).toBeCloseTo(2 * CX, 5);
  });
});

describe('Mina C: nomi delle pose', () => {
  it('i vecchi nomi italiani e quelli sconosciuti restano validi', () => {
    expect(resolvePose('saluto')).toBe('welcome');
    expect(resolvePose('pensierosa')).toBe('thinking');
    expect(resolvePose('qualcosa')).toBe('neutral');
  });

  it('ogni stato di recitazione punta a una posa esistente', () => {
    for (const v of Object.values(MINA_STATE_POSE)) for (const p of Object.values(v)) expect(MINA_POSES).toContain(p);
  });
});
