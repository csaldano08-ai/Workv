/** Esporta la linea temporale (src/timeline.js) in build/timeline.json per l'audio: node tools/timeline-json.mjs */
import { writeFileSync, mkdirSync } from 'fs';
import { SHOTS, DUR, FPS, BPM, BEAT, BAR } from '../src/timeline.js';
mkdirSync(new URL('../build/', import.meta.url), { recursive: true });
writeFileSync(new URL('../build/timeline.json', import.meta.url), JSON.stringify({ DUR, FPS, BPM, BEAT, BAR, SHOTS }, null, 1));
console.log(SHOTS.map((s) => `${s.id} ${s.t0.toFixed(2)}`).join(' | '), '| fine', DUR);
