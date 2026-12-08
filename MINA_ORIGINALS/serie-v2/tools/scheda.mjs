/**
 * Tabelle per la scheda di un episodio, lette dalla stessa linea temporale usata per immagini, voce e sottotitoli:
 * inquadrature (inizio–fine), prese della voce (ritaglio e posizione), sottotitoli (tempi nel montaggio).
 * Uso: node tools/scheda.mjs ep07 [--json]
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ep = process.argv[2];
// timeline.js importa makeTimeline da src/base.js, che carica il disegno (solo browser): qui lo si legge come testo
// con la sola funzione makeTimeline accanto, identica a quella di src/base.js.
const base = readFileSync(fileURLToPath(new URL('../src/base.js', import.meta.url)), 'utf8');
const mk = base.slice(base.indexOf('export function makeTimeline'), base.indexOf('\n}\n', base.indexOf('export function makeTimeline')) + 3);
const src = readFileSync(fileURLToPath(new URL(`../${ep}/src/timeline.js`, import.meta.url)), 'utf8').replace(/^import .*$/m, '');
const M = await import('data:text/javascript,' + encodeURIComponent(mk + src));
// --voce=giuseppe: tabelle della variante di voce (VOCE_G, SOTTOTITOLI_G)
const G = process.argv.includes('--voce=giuseppe');
const { TL } = M;
const VOCE = G ? M.VOCE_G : M.VOCE;
const SOTTOTITOLI = G ? M.SOTTOTITOLI_G : M.SOTTOTITOLI;
if (process.argv[3] === '--tutto') {
  console.log(JSON.stringify({ dur: TL.DUR, shots: TL.shots.map(({ id, t0, t1 }) => ({ id, t0, t1 })), VOCE, SOTTOTITOLI }));
  process.exit(0);
}
if (process.argv[3] === '--json') {
  console.log(JSON.stringify({ dur: TL.DUR, shots: TL.shots.map(({ id, t0, t1 }) => ({ id, t0, t1 })) }));
  process.exit(0);
}
const f = (x) => x.toFixed(2);
const out = [];
out.push(`Durata: ${f(TL.DUR)} s (${Math.round(TL.DUR * 30)} fotogrammi a 30 FPS)\n`);
out.push('| # | Inquadratura | Tempo (s) | Durata |', '|---|---|---|---|');
TL.shots.forEach((s, i) => out.push(`| ${i + 1} | ${s.id} | ${f(s.t0)}–${f(s.t1)} | ${f(s.d)} |`));
out.push('', '| Battuta | Presa | Ritaglio nel file (s) | Nel montaggio (s) |', '|---|---|---|---|');
VOCE.forEach((v) => out.push(`| ${v.id} | \`${v.file}\` | ${f(v.a)}–${f(v.b)} | ${f(v.da)}–${f(v.da + v.b - v.a)} |`));
out.push('', '| Tempo (s) | Sottotitolo | Parole chiave |', '|---|---|---|');
SOTTOTITOLI.forEach((s) => out.push(`| ${f(s.t0)}–${f(s.t1)} | ${s.testo} | ${(s.chiave ?? []).join(', ')} |`));
console.log(out.join('\n'));
