"""QA per fotogramma dalle misure registrate durante la resa (misure_*.jsonl).

Per ogni inquadratura: penetrazione minima di ogni mano in primo piano (cm, negativo = dentro l'oggetto), fotogrammi
con penetrazione oltre la soglia, contatti; sottotitoli che toccano una zona vietata (volti, schermi).
Uso: python3 qa_frames.py <cartella fotogrammi> <report.json> [soglia_cm=0.05]
"""
import glob, json, sys, collections

cart, out = sys.argv[1], sys.argv[2]
soglia = float(sys.argv[3]) if len(sys.argv) > 3 else 0.05
# una nuova resa parziale aggiunge righe: per ogni fotogramma vale l'ultima misura scritta (file in ordine di modifica)
import os
per_f = {}
for f in sorted(glob.glob(cart + '/misure_*.jsonl'), key=os.path.getmtime):
    for l in open(f):
        d = json.loads(l)
        per_f[d['f']] = d
righe = [per_f[k] for k in sorted(per_f)]
MANI = ('manoR', 'manoL', 'L', 'R')

def inter(a, b):
    return max(0, min(a[2], b[2]) - max(a[0], b[0])) * max(0, min(a[3], b[3]) - max(a[1], b[1]))

shot = collections.OrderedDict()
sovr = []
for d in righe:
    s = shot.setdefault(d['shot'], {'fotogrammi': 0, 'mani': {}})
    s['fotogrammi'] += 1
    for k, v in d.items():
        if not isinstance(v, dict) or 'pen' not in v:
            continue
        if k not in MANI and not k.startswith('mano'):
            pass
        m = s['mani'].setdefault(k, {'pen_min': 99, 'f_pen_min': None, 'oltre_soglia': 0, 'contatti_max': 0, 'misurati': 0})
        m['misurati'] += 1
        if v['pen'] < m['pen_min']:
            m['pen_min'], m['f_pen_min'] = round(v['pen'], 3), d['f']
        if v['pen'] < -soglia:
            m['oltre_soglia'] += 1
        m['contatti_max'] = max(m['contatti_max'], v.get('contatti', 0))
    cap = d.get('sottotitolo')
    for z in d.get('vietate', []):
        if cap and inter(cap, z['r']) > 0:
            sovr.append({'f': d['f'], 'shot': d['shot'], 'tipo': z['tipo'], 'cap': cap, 'zona': z['r']})
basso = max(((d['sottotitolo'][3], d['f'], d['shot']) for d in righe if d.get('sottotitolo')), default=(None, None, None))
rep = {'soglia_cm': soglia, 'fotogrammi': len(righe), 'inquadrature': shot, 'sottotitoli_su_zone_vietate': len(sovr),
       'sottotitoli_bordo_basso_max_px': {'y': None if basso[0] is None else round(basso[0]), 'f': basso[1], 'shot': basso[2]},
       'dettaglio_sovrapposizioni': sovr[:40]}
json.dump(rep, open(out, 'w'), indent=1, ensure_ascii=False)
print('fotogrammi', len(righe), '· sottotitoli su zone vietate:', len(sovr), '· bordo basso max', rep['sottotitoli_bordo_basso_max_px'])
for k, s in shot.items():
    mm = ' '.join(f"{h}: min {m['pen_min']} (f{m['f_pen_min']}) oltre {m['oltre_soglia']}/{m['misurati']} c{m['contatti_max']}" for h, m in s['mani'].items())
    print(f"{k:14s} {s['fotogrammi']:4d}  {mm}")
