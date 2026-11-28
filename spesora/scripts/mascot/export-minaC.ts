/**
 * Tavola delle pose di Mina e un PNG trasparente 1024 px per posa (per video e grafica, non usati dall'app: l'app
 * disegna Mina in codice, `src/ui/mascot/minaC/`).
 *   npx tsx scripts/mascot/export-minaC.ts <tavola.png> <cartella PNG>
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { minaSvg } from '../../src/ui/mascot/minaC/art';
import { MINA_POSES, POSES } from '../../src/ui/mascot/minaC/poses';

async function main() {
  const [sheet, dir] = process.argv.slice(2);
  if (!sheet || !dir) throw new Error('uso: npx tsx scripts/mascot/export-minaC.ts <tavola.png> <cartella>');
  mkdirSync(dir, { recursive: true });
  const cell = 240;
  const cols = 7;
  const tiles: { input: Buffer; left: number; top: number }[] = [];
  for (const [i, p] of MINA_POSES.entries()) {
    const svg = minaSvg(POSES[p].look);
    await sharp(Buffer.from(svg), { density: 400 }).resize(1024, 1024, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(join(dir, `mina_${p}.png`));
    const tile = await sharp(Buffer.from(svg), { density: 150 }).resize(cell - 20, cell - 20, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    tiles.push({ input: tile, left: (i % cols) * cell + 10, top: Math.floor(i / cols) * cell + 10 });
  }
  const rows = Math.ceil(MINA_POSES.length / cols);
  await sharp({ create: { width: cols * cell, height: rows * cell, channels: 4, background: '#FDF8F0' } }).composite(tiles).png().toFile(sheet);
  process.stdout.write(`${MINA_POSES.length} pose esportate\n`);
}

void main();
