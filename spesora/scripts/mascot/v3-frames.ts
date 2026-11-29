/**
 * Controllo visivo di Mina V3: i fotogrammi di ogni animazione, calcolati dalla regia, in tavole PNG.
 *   npx tsx scripts/mascot/v3-frames.ts <cartella> [passo in s] [stati separati da virgola]
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { CLIPS, MINA_V3_STATES, type MinaV3State } from '../../src/ui/mascot/v3/clips';
import { MinaDirector } from '../../src/ui/mascot/v3/director';
import { buildScene, VIEWBOX } from '../../src/ui/mascot/v3/rig';
import { sceneToSvg } from '../../src/ui/mascot/v3/scene';

async function main() {
  const [dir, stepArg, list] = process.argv.slice(2);
  mkdirSync(dir, { recursive: true });
  const step = Number(stepArg ?? 0.1);
  const states = (list ? list.split(',') : MINA_V3_STATES) as MinaV3State[];
  const cell = 200;
  for (const st of states) {
    const d = new MinaDirector({ state: 'idle', seed: 3 }, 0);
    d.setState(st, 0.5);
    const end = 0.5 + Math.max(1, CLIPS[st].intro + 0.6, st === 'loading' ? 2.6 : 0);
    const times: number[] = [];
    for (let t = 0.5; t <= end + 1e-6; t += step) times.push(Math.round(t * 1000) / 1000);
    const tiles = [];
    for (const [i, t] of times.entries()) {
      d.update(t);
      const svg = sceneToSvg(buildScene(d.sample(t)), VIEWBOX);
      const img = await sharp(Buffer.from(svg), { density: 200 }).resize(cell).png().toBuffer();
      const label = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cell}" height="22"><text x="6" y="16" font-family="sans-serif" font-size="14" fill="#333">${st} ${(t - 0.5).toFixed(2)} s</text></svg>`);
      tiles.push({ input: img, left: (i % 8) * cell, top: Math.floor(i / 8) * (cell + 24) + 22 }, { input: label, left: (i % 8) * cell, top: Math.floor(i / 8) * (cell + 24) });
    }
    const rows = Math.ceil(times.length / 8);
    await sharp({ create: { width: 8 * cell, height: rows * (cell + 24), channels: 3, background: '#FDF7F0' } })
      .composite(tiles)
      .png()
      .toFile(join(dir, `${st}.png`));
  }
}
void main();
