/**
 * Strumento di sviluppo (eseguito una volta, non fa parte della build del sito): esporta dall'app, SENZA
 * modificarla, il logo vero e i fotogrammi SVG della mascotte Mina V3 calcolati dalla sua regia.
 *   (dalla cartella spesora)  npx tsx ../website/scripts/export-mina-assets.ts ../website/public
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { MinaDirector } from '../../spesora/src/ui/mascot/v3/director';
import { buildScene, VIEWBOX } from '../../spesora/src/ui/mascot/v3/rig';
import { sceneToSvg } from '../../spesora/src/ui/mascot/v3/scene';
import { minaLogoSvg } from '../../spesora/src/ui/brand/logoArt';

const out = process.argv[2];
mkdirSync(join(out, 'mina'), { recursive: true });
mkdirSync(join(out, 'brand'), { recursive: true });
const FPS = 15;
const clip = (from: string, steps: [number, string][], dur: number) => {
  const d = new MinaDirector({ state: from as never, seed: 7 }, 0);
  const frames: string[] = [];
  let k = 0;
  for (let i = 0; i < Math.round(dur * FPS); i++) {
    const t = 0.4 + i / FPS;
    while (k < steps.length && steps[k][0] <= i / FPS) {
      d.setState(steps[k][1] as never, t);
      k++;
    }
    d.update(t);
    frames.push(sceneToSvg(buildScene(d.sample(t)), VIEWBOX));
  }
  return frames;
};
const greeting = clip('idle', [[0, 'greeting'], [2.2, 'idle']], 2.8);
const success = clip('idle', [[0, 'success'], [1.6, 'happy']], 2.2);
writeFileSync(join(out, 'mina', 'mina-greeting.json'), JSON.stringify({ fps: FPS, viewBox: VIEWBOX, frames: greeting }));
writeFileSync(join(out, 'mina', 'mina-success.json'), JSON.stringify({ fps: FPS, viewBox: VIEWBOX, frames: success }));
writeFileSync(join(out, 'mina', 'mina-idle.svg'), greeting[greeting.length - 1]);
writeFileSync(join(out, 'brand', 'mina-logo.svg'), minaLogoSvg({ uid: 'web' }));
console.log(`saluto ${greeting.length} fotogrammi, successo ${success.length} fotogrammi`);
