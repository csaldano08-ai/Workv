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
out = np.zeros(int(piano["durata"] * sr), np.float32)
log = {}
for i, k in enumerate(order):
    a, b = fr[k]["a"], fr[k]["b"]
    if k in piano.get("salta_prima_di", {}):          # parola in più del motore: si parte dalla parola indicata
        w = piano["salta_prima_di"][k]
        a = next(s for t, s, e in tok if t == w and s >= a - 0.01)
    prev_b = fr[order[i - 1]]["b"] if i else 0.0
    next_a = fr[order[i + 1]]["a"] if i + 1 < len(order) else F["durata"]
    s = max(0.0, a - 0.10, (prev_b + a) / 2 if i else 0.0)
    e = min(F["durata"], b + 0.16, (b + next_a) / 2 if i + 1 < len(order) else F["durata"])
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
