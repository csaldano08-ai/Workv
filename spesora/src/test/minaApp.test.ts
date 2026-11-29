import { describe, expect, it } from 'vitest';
import { CHEF_POSES, MINA_POSES, MINA_STATE_POSE, POSE_SPEC, resolvePose, stillOf } from '../ui/mascot/poseMap';
import { CLIPS } from '../ui/mascot/v3/clips';
import { MinaDirector } from '../ui/mascot/v3/director';
import { buildScene, VIEWBOX } from '../ui/mascot/v3/rig';
import { sceneToSvg } from '../ui/mascot/v3/scene';

describe('Mina nell’app: dalle pose delle schermate a Mina V3', () => {
  it('ognuna delle 27 pose storiche ha uno stato V3 esistente', () => {
    expect(MINA_POSES).toHaveLength(27);
    for (const p of MINA_POSES) {
      const spec = POSE_SPEC[p];
      expect(CLIPS[spec.state], p).toBeDefined();
      expect(['standard', 'chef']).toContain(spec.variant);
    }
  });

  it('i vecchi nomi italiani e i nomi sconosciuti restano validi', () => {
    expect(resolvePose('saluto')).toBe('welcome');
    expect(resolvePose('felice')).toBe('happy');
    expect(resolvePose('cucina')).toBe('cooking');
    expect(resolvePose('non-esiste')).toBe('neutral');
  });

  it('Mina Chef compare solo nelle pose di cucina e ricette', () => {
    expect([...CHEF_POSES].sort()).toEqual(['checklist', 'cooking', 'mixing', 'recipe', 'serving']);
    for (const p of MINA_POSES) expect(stillOf(POSE_SPEC[p]).chef, p).toBe(CHEF_POSES.includes(p) ? 1 : 0);
  });

  it('il benvenuto fermo è a riposo: coincide con la fine dell’intro, senza braccio alzato', () => {
    const still = stillOf(POSE_SPEC.welcome);
    expect(still.arms.L).toEqual(stillOf(POSE_SPEC.neutral).arms.L);
    expect(still.arms.R.hand.fist).toBe(0);
    // Lo stato `idle` e quello dell'intro finiscono nella stessa posa.
    const d = new MinaDirector({ state: 'greeting' }, 0);
    d.update(CLIPS.greeting.intro + 1);
    expect(d.running).toBe('idle');
  });

  it('gli stati di recitazione delle schermate puntano a pose valide', () => {
    for (const variant of ['standard', 'chef'] as const) for (const pose of Object.values(MINA_STATE_POSE[variant])) expect(MINA_POSES).toContain(pose);
  });

  it('ogni posa ferma è un disegno senza id (il web non la rende trasparente)', () => {
    for (const p of MINA_POSES) {
      const svg = sceneToSvg(buildScene(stillOf(POSE_SPEC[p])), VIEWBOX);
      expect(svg).not.toMatch(/\sid="|url\(#|<(linearGradient|radialGradient|clipPath|mask|pattern)\b/);
    }
  });
});

describe('Mina nell’app: regia', () => {
  it('l’evento «gesto finito» scatta una sola volta, alla fine del gesto', () => {
    const d = new MinaDirector({ state: 'greeting' }, 0);
    expect(d.gestureDone(0.5)).toBe(false);
    expect(d.gestureDone(CLIPS.greeting.intro + 0.01)).toBe(true);
    expect(d.gestureDone(CLIPS.greeting.intro + 0.5)).toBe(false);
    // Per gli stati senza gesto scatta dopo 0,3 s; con un nuovo stato si riarma.
    const e = new MinaDirector({}, 0);
    expect(e.gestureDone(0.2)).toBe(false);
    expect(e.gestureDone(0.31)).toBe(true);
    e.setState('happy', 1);
    expect(e.gestureDone(1.5)).toBe(false);
    expect(e.gestureDone(1 + CLIPS.happy.intro + 0.7)).toBe(true);
  });

  it('occhi fissi (felici) e occhiata breve', () => {
    const d = new MinaDirector({ reduced: false }, 0);
    d.setEyes('happy');
    expect(d.sample(2).face.eyeL.shape).toBe('happy');
    expect(d.sample(2).face.eyeR.shape).toBe('happy');
    d.setEyes(null);
    expect(d.sample(2).face.eyeL.shape).toBe('oval');
    const before = d.sample(5).face.gaze[0];
    d.glance(5);
    expect(d.glancing(5.5)).toBe(true);
    expect(d.sample(5.6).face.gaze[0]).toBeLessThan(before - 0.5);
    expect(d.glancing(6.3)).toBe(false);
  });

  it('Mina ferma (non principale): a gesto finito è «calma», così il ciclo di animazione si può fermare', () => {
    const d = new MinaDirector({ state: 'happy' }, 0);
    expect(d.isCalm(0.5)).toBe(false);
    d.update(3);
    expect(d.isCalm(3)).toBe(true);
    // Il caricamento non è mai calmo: finché dura il calcolo si muove.
    const l = new MinaDirector({ state: 'loading' }, 0);
    expect(l.isCalm(10)).toBe(false);
  });
});
