/**
 * Mascotte V3 per l'episodio: fotogrammi SVG calcolati dalla regia vera dell'app (`spesora/src/ui/mascot/v3`).
 *   (dalla cartella spesora) npx tsx ../MINA_ORIGINALS/episodio-01/tools/mina-frames.ts <uscita.json>
 * Sequenza: saluto, poi contenta. 30 fotogrammi al secondo. Insieme, il logo vero dell'app.
 */
import { writeFileSync } from 'node:fs';
import { MinaDirector } from '../../../spesora/src/ui/mascot/v3/director';
import { buildScene, VIEWBOX } from '../../../spesora/src/ui/mascot/v3/rig';
import { sceneToSvg } from '../../../spesora/src/ui/mascot/v3/scene';
import { minaLogoSvg } from '../../../spesora/src/ui/brand/logoArt';

const out = process.argv[2];
const FPS = 30;
const seq: { name: string; dur: number; steps: [number, string][] }[] = [
  { name: 'finale', dur: 3.4, steps: [[0, 'greeting'], [1.9, 'happy']] },
];
const res: Record<string, { viewBox: string; frames: string[] }> = {};
for (const s of seq) {
  const d = new MinaDirector({ state: 'idle', seed: 7 }, 0);
  const frames: string[] = [];
  let k = 0;
  for (let i = 0; i < Math.round(s.dur * FPS); i++) {
    const t = 0.4 + i / FPS;
    while (k < s.steps.length && s.steps[k][0] <= i / FPS) {
      d.setState(s.steps[k][1] as never, t);
      k++;
    }
    d.update(t);
    frames.push(sceneToSvg(buildScene(d.sample(t)), VIEWBOX));
  }
  res[s.name] = { viewBox: VIEWBOX, frames };
}
writeFileSync(out, JSON.stringify({ ...res, logo: minaLogoSvg({ uid: 'ep' }) }));
console.log(Object.entries(res).map(([k, v]) => `${k}: ${v.frames.length} fotogrammi`).join(', '));
