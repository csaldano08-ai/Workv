/**
 * Regia di Mina V3: la macchina a stati che decide quale animazione è attiva e compone il fotogramma.
 *
 * - Un solo stato alla volta. Il cambio parte dalla posa corrente (fusione breve, nessun salto).
 * - Se un braccio è davanti al corpo (mano al mento), prima di un altro gesto c'è un'uscita sicura che lo riporta
 *   dietro: due animazioni non muovono mai lo stesso arto insieme.
 * - Il tocco è una sovrapposizione breve: muove le braccia solo se lo stato corrente le lascia libere, ed è ignorato
 *   durante un gesto.
 * - Sopra tutto: respiro, sguardo che vaga, battito delle palpebre (solo con gli occhi aperti) e oscillazione
 *   secondaria di manico e ingredienti, calcolata dal movimento del corpo.
 * - «Riduci movimento»: una sola posa ferma per stato, niente cicli.
 *
 * Il tempo è passato da fuori (secondi): la regia non usa timer, quindi non lascia nulla attivo quando la pagina
 * cambia. È pura e deterministica: lo stesso tempo dà lo stesso fotogramma.
 */
import { CLIPS, TAP_DURATION, tapOverlay, type Clip, type MinaV3State } from './clips';
import { EYE_SWAP, ease, mixParams } from './motion';
import { clamp } from './geometry';
import type { Params } from './rig';

export type MinaV3Variant = 'standard' | 'chef';

interface Active {
  clip: Clip;
  start: number;
  /** Posa da cui si parte (fusione), oppure null all'avvio. */
  from: Params | null;
  /** Durata della fusione degli occhi: brevissima se la clip parte con gli stessi occhi (li cambia lei). */
  eyeBlend: number;
  /** Durata della fusione dalla posa precedente: più lunga quando le mani devono fare più strada. */
  blend: number;
  /**
   * Ritardo della clip quando la fusione è lunga (interruzione a metà di un gesto): Mina prima si libera del gesto
   * precedente e poi parte, così i due movimenti non si sommano.
   */
  delay: number;
}
interface Exit {
  clip: Clip;
  start: number;
  next: MinaV3State;
}

/** Generatore pseudo-casuale con seme (mulberry32): battiti e sguardi sempre uguali a parità di seme. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CYCLE = 120;
export const BLINK = 0.2;

export class MinaDirector {
  private active: Active;
  private exit: Exit | null = null;
  private tapAt = -Infinity;
  private chefFrom = 0;
  private chefTo = 0;
  private chefAt = -Infinity;
  private variant: MinaV3Variant;
  private reduced: boolean;
  /** Forma degli occhi imposta da chi usa Mina (es. occhi felici fissi): sostituisce quella dello stato. */
  private eyes: 'happy' | 'wink' | null = null;
  private glanceAt = -Infinity;
  private doneFired = false;
  private readonly blinks: number[] = [];
  private readonly glances: { t: number; d: number; x: number; y: number }[] = [];

  constructor(opts: { state?: MinaV3State; variant?: MinaV3Variant; reduced?: boolean; seed?: number } = {}, now = 0) {
    this.reduced = opts.reduced ?? false;
    this.variant = opts.variant ?? 'standard';
    this.active = this.activate(CLIPS[opts.state ?? 'idle'], now, null);
    const chef = this.variant === 'chef' || opts.state === 'chef' ? 1 : 0;
    this.chefFrom = chef;
    this.chefTo = chef;
    const r = rng(opts.seed ?? 7);
    for (let t = 1.4; t < CYCLE; t += 2.4 + r() * 2.6) {
      this.blinks.push(t);
      if (r() < 0.16) this.blinks.push(t + 0.34);
    }
    for (let t = 3.5; t < CYCLE; t += 4.2 + r() * 3) {
      const d = 0.9 + r() * 0.7;
      this.glances.push({ t, d, x: (r() < 0.5 ? -1 : 1) * (0.35 + r() * 0.3), y: (r() - 0.6) * 0.4 });
      t += d;
    }
  }

  get state(): MinaV3State {
    return this.exit ? this.exit.next : this.active.clip.name;
  }

  /** Stato attualmente in esecuzione (durante un'uscita sicura è ancora quello vecchio). */
  get running(): MinaV3State {
    return this.active.clip.name;
  }

  setReduced(r: boolean) {
    this.reduced = r;
  }

  /** Occhi fissi (felici o occhiolino) al posto di quelli dello stato; `null` li ripristina. */
  setEyes(shape: 'happy' | 'wink' | null) {
    this.eyes = shape;
  }

  /** Occhiata breve di lato (1,2 s), per dare un'occhiata al contenuto accanto. */
  glance(now: number) {
    this.glanceAt = now;
  }

  /** Vero mentre l'occhiata breve è in corso. */
  glancing(now: number): boolean {
    return now - this.glanceAt >= 0 && now - this.glanceAt <= 1.2;
  }

  /**
   * Vero una sola volta, quando il gesto dello stato corrente è finito (per gli stati senza gesto, dopo 0,3 s).
   * Non scatta durante un'uscita sicura.
   */
  gestureDone(now: number): boolean {
    if (this.doneFired || this.exit) return false;
    const a = this.active;
    const end = a.start + a.delay + (a.clip.intro > 0 ? a.clip.intro : 0.3);
    if (now < end) return false;
    this.doneFired = true;
    return true;
  }

  /** Cambia stato. Lo stesso stato non riparte (usa `replay`). */
  setState(next: MinaV3State, now: number) {
    if (next === this.state) return;
    this.go(next, now);
  }

  /** Fa ripartire lo stato corrente (per esempio un nuovo saluto). */
  replay(now: number) {
    this.go(this.state, now);
  }

  setVariant(v: MinaV3Variant, now: number) {
    this.variant = v;
    this.retargetChef(now);
  }

  /** Cappello e grembiule: indossati con la variante Chef o nello stato `chef`. */
  private retargetChef(now: number) {
    const target = this.variant === 'chef' || this.state === 'chef' ? 1 : 0;
    if (target === this.chefTo) return;
    this.chefFrom = this.chefValue(now);
    this.chefTo = target;
    this.chefAt = now;
  }

  /** Tocco: accettato solo a riposo o nella tenuta di uno stato, e non più di uno ogni 0,45 s. */
  tap(now: number): boolean {
    if (this.reduced || this.exit) return false;
    if (now - this.tapAt < 0.45) return false;
    const local = now - this.active.start - this.active.delay;
    if (local < this.active.clip.intro && this.active.clip.name !== 'idle') return false;
    this.tapAt = now;
    return true;
  }

  /** Gesti finiti e uscite completate: va chiamato prima di ogni fotogramma. */
  update(now: number) {
    if (this.exit && now >= this.exit.start + (this.exit.clip.exit?.duration ?? 0)) {
      const from = this.rawAt(now);
      const next = this.exit.next;
      this.exit = null;
      this.doneFired = false;
      this.active = this.activate(CLIPS[next], now, from);
      return;
    }
    const c = this.active.clip;
    if (!this.exit && c.oneShot && now - this.active.start >= c.intro + this.active.delay) {
      this.active = this.activate(CLIPS.idle, now, c.at(c.intro));
    }
  }

  /** Vero quando Mina è in una tenuta tranquilla: basta mezzo frame rate. */
  isCalm(now: number): boolean {
    if (this.reduced) return true;
    if (this.exit || now - this.tapAt < TAP_DURATION) return false;
    if (Math.abs(this.chefValue(now) - this.chefTo) > 0.001) return false;
    const c = this.active.clip;
    return c.name !== 'loading' && now - this.active.start > c.intro + this.active.blend + this.active.delay;
  }

  /** Fotogramma completo al tempo `now` (s). */
  sample(now: number): Params {
    const chef = this.chefValue(now);
    if (this.reduced) {
      const st = this.exit ? CLIPS[this.exit.next].still : this.active.clip.still;
      return { ...st, chef: Math.max(st.chef, this.chefTo) };
    }
    let p = this.rawAt(now);
    const prev = this.rawAt(now - 0.09);
    // Oscillazione secondaria: manico e ingredienti seguono in ritardo inclinazione e salti del corpo.
    const sway = clamp(2.6 * (prev.body.tilt - p.body.tilt) + 1.6 * (prev.body.x - p.body.x) * 0.2, -4, 4);
    const bounce = clamp(0.3 * (prev.body.y - p.body.y), -2.4, 2.4);
    p = { ...p, sway: p.sway + sway, bounce: p.bounce + bounce };
    p = this.idleLayer(p, now);
    // Tocco sopra tutto, con le braccia solo se libere.
    const tl = now - this.tapAt;
    if (tl >= 0 && tl <= TAP_DURATION) p = tapOverlay(p, tl, this.active.clip.armsFree && !this.exit);
    const withChef = Math.max(chef, p.chef);
    let face = this.blink(p, now);
    if (this.eyes) {
      const e = { shape: this.eyes, open: 1, scale: 1 } as const;
      face = { ...face, eyeL: e, eyeR: e };
    }
    const g = now - this.glanceAt;
    if (g >= 0 && g <= 1.2) {
      const w = Math.sin((g / 1.2) * Math.PI) ** 0.5;
      face = { ...face, gaze: [face.gaze[0] - 0.9 * w, face.gaze[1] + 0.25 * w] };
    }
    return { ...p, chef: withChef, face };
  }

  // ─────────────────────────────── interni ───────────────────────────────

  private go(next: MinaV3State, now: number) {
    const from = this.rawAt(now);
    this.doneFired = false;
    const cur = this.active.clip;
    const frontArm = from.arms.L.front >= 0.5 || from.arms.R.front >= 0.5;
    if (this.exit) {
      this.exit.next = next;
      this.retargetChef(now);
      return;
    }
    if (cur.exit && frontArm && !this.reduced) {
      this.exit = { clip: cur, start: now, next };
      this.exitFrom = from;
      this.retargetChef(now);
      return;
    }
    this.active = this.activate(CLIPS[next], now, from);
    this.retargetChef(now);
  }

  private activate(clip: Clip, start: number, from: Params | null): Active {
    const first = clip.at(0);
    const at0 = first.face;
    const same = !from || (from.face.eyeL.shape === at0.eyeL.shape && from.face.eyeR.shape === at0.eyeR.shape);
    // Strada da fare (polsi e rotazione delle mani): circa 140 unità al secondo, mai meno della fusione della clip.
    let travel = 0;
    if (from) {
      // Confronto con l'inizio della clip e con dove sarà alla fine della fusione (la clip intanto si muove).
      for (const target of [first, clip.at(clip.blendIn)]) {
        for (const s of ['L', 'R'] as const) {
          const a = from.arms[s];
          const b = target.arms[s];
          const turn = Math.abs(((((b.dir - a.dir + 180) % 360) + 360) % 360) - 180);
          travel = Math.max(travel, Math.hypot(a.wrist[0] - b.wrist[0], a.wrist[1] - b.wrist[1]) + turn * 0.15);
        }
      }
    }
    const blend = Math.min(0.6, Math.max(clip.blendIn, travel / 140));
    const delay = Math.max(0, blend - clip.blendIn);
    return { clip, start, from, eyeBlend: same ? 0.05 : Math.min(blend, EYE_SWAP), blend, delay };
  }

  private exitFrom: Params | null = null;

  /** Posa della clip (con fusione dalla posa precedente), senza strati di vita. */
  private rawAt(t: number): Params {
    if (this.exit && this.exit.clip.exit && this.exitFrom) {
      const local = Math.max(0, t - this.exit.start);
      const e = this.exit.clip.exit;
      const target = e.at(local);
      const u = clamp(local / 0.15);
      return mixParams(this.exitFrom, target, ease.inOut(u), clamp(local / EYE_SWAP));
    }
    const { clip, start, from, eyeBlend, blend, delay } = this.active;
    const local = Math.max(0, t - start);
    const raw = clip.at(Math.max(0, local - delay));
    if (!from || local >= blend) return raw;
    const u = local / blend;
    return mixParams(from, raw, ease.inOut(u), clamp(local / eyeBlend));
  }

  private chefValue(now: number): number {
    const t = now - this.chefAt;
    if (t >= 0.6 || !Number.isFinite(t)) return this.chefTo;
    const u = t / 0.6;
    // Arrivo del cappello con un piccolo rimbalzo; uscita semplice.
    return this.chefTo > this.chefFrom ? this.chefFrom + (this.chefTo - this.chefFrom) * ease.outBack(u) : this.chefFrom + (this.chefTo - this.chefFrom) * ease.inOut(u);
  }

  /** Respiro, piccola oscillazione del corpo e sguardo che vaga. */
  private idleLayer(p: Params, now: number): Params {
    const c = this.active.clip;
    const local = now - this.active.start - this.active.delay;
    const hold = c.idleMotion ? clamp((local - c.intro) / 0.4) : 0;
    const amt = 0.35 + 0.65 * hold;
    const br = Math.sin((now / 3.4) * Math.PI * 2);
    const follow = Math.sin((now / 3.4) * Math.PI * 2 - 0.7);
    const arms = { ...p.arms };
    for (const s of ['L', 'R'] as const) {
      const a = arms[s];
      if (a.hand.point < 0.5 && a.front < 0.5) arms[s] = { ...a, wrist: [a.wrist[0], a.wrist[1] + 0.7 * amt * follow] as const };
    }
    let gaze = p.face.gaze;
    if (hold > 0 && (c.name === 'idle' || c.name === 'happy' || c.name === 'chef')) {
      const tt = now % CYCLE;
      for (const g of this.glances) {
        if (tt >= g.t && tt <= g.t + g.d) {
          const u = Math.min(1, (tt - g.t) / 0.22, (g.t + g.d - tt) / 0.22);
          const w = ease.inOut(clamp(u)) * hold;
          gaze = [gaze[0] + g.x * w, gaze[1] + g.y * w];
          break;
        }
      }
    }
    return {
      ...p,
      arms,
      face: { ...p.face, gaze },
      body: { ...p.body, sy: p.body.sy * (1 + 0.013 * amt * br), sx: p.body.sx * (1 - 0.006 * amt * br), tilt: p.body.tilt + 0.45 * amt * Math.sin((now / 7.1) * Math.PI * 2) },
      sway: p.sway + 0.5 * amt * Math.sin((now / 2.9) * Math.PI * 2),
    };
  }

  /** Battito delle palpebre: 0,2 s, solo sugli occhi ovali aperti. */
  private blink(p: Params, now: number) {
    const f = p.face;
    if (f.eyeL.shape !== 'oval' || f.eyeR.shape !== 'oval' || f.eyeL.open < 0.6 || f.eyeR.open < 0.6) return f;
    const k = blinkFactor(this.blinks, now);
    if (k >= 1) return f;
    return { ...f, eyeL: { ...f.eyeL, open: f.eyeL.open * k }, eyeR: { ...f.eyeR, open: f.eyeR.open * k } };
  }
}

/** Apertura (0–1) dovuta al battito al tempo t: si chiude in 0,07 s e si riapre in 0,13 s. */
export function blinkFactor(blinks: readonly number[], now: number): number {
  const tt = ((now % CYCLE) + CYCLE) % CYCLE;
  for (const b of blinks) {
    if (tt >= b && tt <= b + BLINK) {
      const u = (tt - b) / BLINK;
      return u < 0.35 ? 1 - ease.outQuad(u / 0.35) : ease.inOut((u - 0.35) / 0.65);
    }
  }
  return 1;
}
