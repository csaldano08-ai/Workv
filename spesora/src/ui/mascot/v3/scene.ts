/**
 * Scena di Mina V3: un albero di percorsi e gruppi con matrici, senza id. Lo stesso albero viene disegnato da
 * react-native-svg nell'app (`MinaV3.tsx`) e trasformato in testo SVG per test, esportazioni e video.
 */
import { isIdentity, toD, type Cmd, type Mat } from './geometry';
import { INK, SW } from './art';

export interface PathNode {
  k: 'p';
  d: string;
  fill?: string;
  stroke?: string;
  sw?: number;
  op?: number;
  cap?: 'round' | 'butt';
}
export interface GroupNode {
  k: 'g';
  /** Nome della parte (strato) per la sorgente vettoriale e i test. */
  part: string;
  m?: Mat;
  c: readonly SceneNode[];
}
export type SceneNode = PathNode | GroupNode;

export const group = (part: string, c: readonly SceneNode[], m?: Mat): GroupNode => (m && !isIdentity(m) ? { k: 'g', part, m, c } : { k: 'g', part, c });

/** Forma piena con contorno scuro. */
export const shape = (cmds: readonly Cmd[], fill: string, sw: number = SW, stroke: string = INK, m?: Mat): PathNode => ({ k: 'p', d: toD(cmds, m), fill, stroke, sw });
/** Forma piena senza contorno. */
export const flat = (cmds: readonly Cmd[], fill: string, op?: number, m?: Mat): PathNode => (op === undefined ? { k: 'p', d: toD(cmds, m), fill } : { k: 'p', d: toD(cmds, m), fill, op });
/** Tratto (linea) con estremità tonde. */
export const line = (cmds: readonly Cmd[], stroke: string, sw: number, m?: Mat, cap: 'round' | 'butt' = 'round'): PathNode => ({ k: 'p', d: toD(cmds, m), stroke, sw, cap });
/** Tubo con contorno (braccia, gambe, manico): contorno scuro più largo e riempimento sopra. */
export const tube = (cmds: readonly Cmd[], color: string, width: number, out: number, m?: Mat, cap: 'round' | 'butt' = 'round'): PathNode[] => [line(cmds, INK, width + out * 2, m, cap), line(cmds, color, width, m, cap)];

const attr = (n: PathNode) => {
  const a = [`d="${n.d}"`, `fill="${n.fill ?? 'none'}"`];
  if (n.stroke) a.push(`stroke="${n.stroke}"`, `stroke-width="${n.sw ?? 1}"`, 'stroke-linejoin="round"', `stroke-linecap="${n.cap ?? 'round'}"`);
  if (n.op !== undefined) a.push(`opacity="${n.op}"`);
  return a.join(' ');
};

/**
 * Testo SVG della scena. Con `layers` i gruppi diventano strati con nome (attributo id): solo per i file sorgente da
 * aprire in un programma di grafica, mai per le pagine web dell'app.
 */
export function sceneToSvg(nodes: readonly SceneNode[], viewBox: string, opts: { layers?: boolean; width?: number; height?: number } = {}): string {
  const used = new Map<string, number>();
  const name = (p: string) => {
    const n = (used.get(p) ?? 0) + 1;
    used.set(p, n);
    return n === 1 ? p : `${p}-${n}`;
  };
  const walk = (ns: readonly SceneNode[]): string =>
    ns
      .map((n) => {
        if (n.k === 'p') return `<path ${attr(n)}/>`;
        const tr = n.m ? ` transform="matrix(${n.m.map((v) => Math.round(v * 10000) / 10000).join(' ')})"` : '';
        const label = opts.layers ? ` id="${name(n.part)}"` : ` data-part="${n.part}"`;
        return `<g${label}${tr}>${walk(n.c)}</g>`;
      })
      .join('');
  const size = opts.width ? ` width="${opts.width}" height="${opts.height ?? opts.width}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"${size}>${walk(nodes)}</svg>`;
}

/** Tutti i nomi delle parti presenti nella scena (per i test). */
export function partsOf(nodes: readonly SceneNode[], out = new Set<string>()): Set<string> {
  for (const n of nodes) {
    if (n.k === 'g') {
      out.add(n.part);
      partsOf(n.c, out);
    }
  }
  return out;
}
