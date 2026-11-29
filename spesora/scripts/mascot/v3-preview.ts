/**
 * Anteprima di sviluppo di Mina V3: tutte le pose chiave in una tavola PNG.
 *   npx tsx scripts/mascot/v3-preview.ts <out.png> [larghezza cella] [pose separate da virgola]
 */
import sharp from 'sharp';
import { POSES, POSE_NAMES, type PoseName } from '../../src/ui/mascot/v3/poses';
import { buildScene, VIEWBOX } from '../../src/ui/mascot/v3/rig';
import { sceneToSvg } from '../../src/ui/mascot/v3/scene';

async function main() {
  const [out, w, list] = process.argv.slice(2);
  const cell = Number(w ?? 360);
  const names = (list ? list.split(',') : POSE_NAMES) as PoseName[];
  const cols = Math.min(4, names.length);
  const tiles = await Promise.all(
    names.map(async (n, i) => {
      const svg = sceneToSvg(buildScene(POSES[n]), VIEWBOX);
      const input = await sharp(Buffer.from(svg), { density: 300 }).resize(cell).png().toBuffer();
      return { input, left: (i % cols) * cell, top: Math.floor(i / cols) * Math.round(cell * 1.03) };
    }),
  );
  const rows = Math.ceil(names.length / cols);
  await sharp({ create: { width: cols * cell, height: rows * Math.round(cell * 1.03), channels: 3, background: '#FDF7F0' } })
    .composite(tiles)
    .png()
    .toFile(out);
}
void main();
