/**
 * Mina V3 (prototipo): sorgente vettoriale a livelli, PNG delle pose, tavole di pose ed espressioni, tavole di
 * controllo dei fotogrammi di ogni animazione.
 *   npx tsx scripts/mascot/export-v3.ts <cartella>
 * I file SVG della cartella `sorgente/` hanno strati con nome (attributo id) per i programmi di grafica: non sono
 * usati dall'app, che disegna Mina in codice dagli stessi percorsi (senza id).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { CLIPS, MINA_V3_STATES } from '../../src/ui/mascot/v3/clips';
import { MinaDirector } from '../../src/ui/mascot/v3/director';
import { EXPRESSIONS, EXPRESSION_NAMES, POSES, POSE_NAMES } from '../../src/ui/mascot/v3/poses';
import { buildScene, neutralParams, VIEWBOX, type Params } from '../../src/ui/mascot/v3/rig';
import { sceneToSvg } from '../../src/ui/mascot/v3/scene';

const BG = '#FDF7F0';
const label = (text: string, w: number) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="30"><text x="${w / 2}" y="21" text-anchor="middle" font-family="sans-serif" font-size="17" font-weight="700" fill="#2B3A30">${text}</text></svg>`);

async function tile(p: Params, w: number) {
  return sharp(Buffer.from(sceneToSvg(buildScene(p), VIEWBOX)), { density: 400 }).resize(w).png().toBuffer();
}

async function sheet(items: { name: string; p: Params }[], cols: number, w: number, out: string) {
  const h = Math.round(w * 1.03) + 34;
  const parts = [];
  for (const [i, it] of items.entries()) {
    const left = (i % cols) * w;
    const top = Math.floor(i / cols) * h;
    parts.push({ input: await tile(it.p, w), left, top }, { input: label(it.name, w), left, top: top + h - 34 });
  }
  const rows = Math.ceil(items.length / cols);
  await sharp({ create: { width: cols * w, height: rows * h, channels: 3, background: BG } }).composite(parts).png().toFile(out);
}

const POSE_LABELS: Record<string, string> = {
  neutra: 'Neutra',
  salutoDestra: 'Saluto destro',
  salutoSinistra: 'Saluto sinistro',
  indicaDestra: 'Indica a destra',
  indicaSinistra: 'Indica a sinistra',
  felice: 'Felice',
  pensierosa: 'Pensierosa',
  preoccupata: 'Preoccupata',
  chef: 'Mina Chef',
  sorpresa: 'Sorpresa',
  concentrata: 'Concentrata',
  entusiasta: 'Entusiasta',
  sistema: 'Sistema la spesa',
};

async function main() {
  const [dir] = process.argv.slice(2);
  if (!dir) throw new Error('uso: npx tsx scripts/mascot/export-v3.ts <cartella>');
  for (const sub of ['sorgente', 'pose', 'controllo']) mkdirSync(join(dir, sub), { recursive: true });
  for (const n of POSE_NAMES) {
    const svg = sceneToSvg(buildScene(POSES[n]), VIEWBOX, { layers: true, width: 1024, height: 1053 });
    writeFileSync(join(dir, 'sorgente', `mina_v3_${n}.svg`), svg);
    await sharp(Buffer.from(sceneToSvg(buildScene(POSES[n]), VIEWBOX)), { density: 600 }).resize(1024).png().toFile(join(dir, 'pose', `mina_v3_${n}.png`));
  }
  await sheet(
    ['neutra', 'salutoSinistra', 'salutoDestra', 'indicaDestra', 'felice', 'pensierosa', 'chef', 'preoccupata'].map((n) => ({ name: POSE_LABELS[n], p: POSES[n as keyof typeof POSES] })),
    4,
    300,
    join(dir, 'tavola_pose.png'),
  );
  await sheet(
    EXPRESSION_NAMES.map((e) => ({ name: e[0].toUpperCase() + e.slice(1), p: { ...neutralParams(), face: EXPRESSIONS[e] } })),
    4,
    260,
    join(dir, 'tavola_espressioni.png'),
  );
  // Controllo dei fotogrammi: ogni 0,1 s di ogni animazione, calcolati dalla stessa regia dell'app.
  for (const st of MINA_V3_STATES) {
    const d = new MinaDirector({ state: 'idle', seed: 3 }, 0);
    d.setState(st, 0.5);
    const end = 0.5 + CLIPS[st].intro + 0.9 + (st === 'loading' ? 3 : 0);
    const items: { name: string; p: Params }[] = [];
    for (let t = 0.5; t <= end + 1e-6; t += 0.1) {
      d.update(t);
      items.push({ name: `${(t - 0.5).toFixed(1)} s`, p: d.sample(t) });
    }
    await sheet(items, 8, 170, join(dir, 'controllo', `${st}.png`));
  }
  process.stdout.write(`${POSE_NAMES.length} pose, ${EXPRESSION_NAMES.length} espressioni, ${MINA_V3_STATES.length} animazioni\n`);
}
void main();
