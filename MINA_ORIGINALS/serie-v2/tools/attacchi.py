"""Sincronia dei sottotitoli misurata sulla traccia della voce (non su Whisper).
Per ogni blocco: se nella finestra [inizio − 0,6 s, inizio + 0,3 s] c'è una pausa (≥ 0,12 s con l'inviluppo a 20 ms
sotto −35 dB dal picco), l'attacco reale è la fine dell'ultima pausa che termina in quella finestra; scarto =
inizio del sottotitolo − attacco. Se non c'è pausa il blocco comincia a metà frase (parola dentro il parlato
continuo): non si misura qui, il tempo viene dalle parole di Whisper sulla presa isolata.
    python attacchi.py <controllo-audio.json> <voce.flac> [uscita.json]"""
import json, sys
import numpy as np, soundfile as sf
rep = json.load(open(sys.argv[1]))
v, sr = sf.read(sys.argv[2])
v = v.mean(1) if v.ndim > 1 else v
h = int(0.01 * sr)
env = np.array([np.sqrt(np.mean(v[i:i + 2 * h] ** 2)) for i in range(0, len(v) - 2 * h, h)])
db = 20 * np.log10(env + 1e-12) - 20 * np.log10(np.abs(v).max())
out = []
for b in rep["sincronia_blocchi"]:
    t = b["sottotitolo_s"]
    a, z = max(0, int((t - 0.6) / 0.01)), min(len(db) - 1, int((t + 0.3) / 0.01))
    att, run = None, 0
    for i in range(max(0, a - 40), z + 1):
        if db[i] < -35:
            run += 1
        else:
            if run >= 12 and i >= a:
                att = (i + 1) * 0.01  # centro della prima finestra sopra soglia
            run = 0
    r = {"blocco": b["blocco"], "sottotitolo_s": t}
    if att is None:
        r["tipo"] = "a metà frase"
    else:
        r.update(tipo="dopo una pausa", attacco_voce_s=round(att, 2), scarto_s=round(t - att, 2))
    out.append(r)
dopo = [r["scarto_s"] for r in out if "scarto_s" in r]
ris = {"blocchi": out, "dopo_pausa": len(dopo), "scarto_max_assoluto_s": round(max(map(abs, dopo)), 2) if dopo else None}
s = json.dumps(ris, ensure_ascii=False, indent=1)
if len(sys.argv) > 3:
    open(sys.argv[3], "w").write(s + "\n")
print(s)
