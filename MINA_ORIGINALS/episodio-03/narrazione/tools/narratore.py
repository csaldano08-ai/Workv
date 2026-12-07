"""Costruisce la traccia del solo narratore: ritaglia le frasi dalla presa scelta (nei silenzi tra una frase e l'altra)
e le posa sulla linea temporale del video. Solo guadagno e dissolvenze di 20 ms: niente cambio di velocità né di intonazione.
    python narratore_v7.py <presa.wav> <frasi.json> <piano.json> <uscita.wav>"""
import json, sys
import numpy as np, soundfile as sf
WAV, FR, PIANO, OUT = sys.argv[1:5]
x, sr = sf.read(WAV, dtype="float32"); x = x.mean(1) if x.ndim > 1 else x
F = json.load(open(FR)); fr = F["frasi"]; tok = F["parole"]
piano = json.load(open(PIANO))  # {"inizio": {"B1.0": 2.65, ...}, "durata": 56.4}
order = list(fr)
def quiet(lo, hi):
    lo = max(0.0, lo); hi = min(F["durata"], max(hi, lo + 0.01))
    n = int(0.01 * sr); best, bt = 1e9, (lo + hi) / 2
    t = lo
    while t + 0.01 <= hi:
        r = float(np.sqrt(np.mean(x[int(t * sr):int(t * sr) + n] ** 2)))
        if r < best: best, bt = r, t + 0.005
        t += 0.005
    return bt
out = np.zeros(int(piano["durata"] * sr), np.float32)
log = {}
for i, k in enumerate(order):
    a, b = fr[k]["a"], fr[k]["b"]
    if k in piano.get("salta_prima_di", {}):          # parola in più del motore: si parte dalla parola indicata
        w = piano["salta_prima_di"][k]
        a = next(s for t, s, e in tok if t == w and s >= a - 0.01)
    prev_b = fr[order[i - 1]]["b"] if i else 0.0
    next_a = fr[order[i + 1]]["a"] if i + 1 < len(order) else F["durata"]
    # taglio nel punto più silenzioso tra le due parole (finestre di 10 ms), mai dentro una parola
    s = min(quiet(min(prev_b, a - 0.03), a), a - 0.005) if i else max(0.0, a - 0.10)
    e = max(quiet(b, max(next_a, b + 0.03)), b + 0.005) if i + 1 < len(order) else min(F["durata"], b + 0.25)
    s = max(s, a - 0.12) if i else s
    e = min(e, b + 0.20)
    seg = x[int(s * sr):int(e * sr)].copy()
    n = int(0.02 * sr); seg[:n] *= np.linspace(0, 1, n); seg[-n:] *= np.linspace(1, 0, n)
    t0 = piano["inizio"][k] - (a - s)               # la parola cade sul tempo indicato
    p = int(round(t0 * sr))
    if p < 0: seg = seg[-p:]; p = 0
    out[p:p + len(seg)] += seg[: len(out) - p]
    log[k] = {"posa": round(piano["inizio"][k], 2), "fine": round(piano["inizio"][k] + (b - a), 2), "ritaglio": [round(s, 2), round(e, 2)]}
pk = np.abs(out).max(); out *= 0.7 / pk
sf.write(OUT, out, sr)
json.dump(log, open(OUT.replace(".wav", "_tempi.json"), "w"), indent=1)
for k, v in log.items(): print(k, v)
