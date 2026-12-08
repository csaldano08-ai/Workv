"""Immagine ferma sotto la voce: per ogni inquadratura, la serie più lunga di fotogrammi consecutivi identici (differenza
media < 0,05 livelli su 255, a 270×480 in scala di grigi) mentre il narratore parla. Non misura la recitazione:
dice solo se qualcosa si muove.
    python3 movimento.py <ep> <cartella fotogrammi> [uscita.json]"""
import json, os, re, subprocess, sys
import numpy as np
from PIL import Image
ep, d = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
tl = json.loads(subprocess.check_output(['node', os.path.join(here, 'scheda.mjs'), ep, '--json']))
tab = subprocess.check_output(['node', os.path.join(here, 'scheda.mjs'), ep]).decode()
voce = [tuple(map(float, m)) for m in re.findall(r'\| (?:[A-Z]\d) \| `[^`]+` \| [\d.]+–[\d.]+ \| ([\d.]+)–([\d.]+) \|', tab)]
n = int(round(tl['dur'] * 30))
prev, diffs = None, []
for f in range(n):
    im = np.asarray(Image.open(os.path.join(d, f'f{f:05d}.png')).convert('L').resize((270, 480)), dtype=np.float32)
    diffs.append(None if prev is None else float(np.abs(im - prev).mean()))
    prev = im
out = {}
for s in tl['shots']:
    if s['id'] == 'outro':
        continue
    best = run = 0
    for f in range(int(np.ceil(s['t0'] * 30)) + 1, int(np.floor(s['t1'] * 30))):
        t = f / 30
        parla = any(a <= t <= b for a, b in voce)
        if parla and diffs[f] is not None and diffs[f] < 0.05:
            run += 1
            best = max(best, run)
        else:
            run = 0
    out[s['id']] = round(best / 30, 2)
r = {'ferma_sotto_la_voce_s': out, 'massimo_s': max(out.values())}
if len(sys.argv) > 3:
    json.dump(r, open(sys.argv[3], 'w'), indent=1, ensure_ascii=False)
print(json.dumps(r, ensure_ascii=False))
