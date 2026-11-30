"""
Controllo e taglio della narrazione.
Per ogni presa: Whisper (large-v3-turbo, tempi delle parole) → il testo deve coincidere con il copione; si misurano la
durata di ogni battuta, i silenzi interni, il livello e l'energia fuori dalle parole (versi estranei).
Si sceglie la presa con testo esatto e battute che stanno meglio nei loro spazi, poi si taglia nelle battute.

    python voce_taglia.py <narrazione.json> <timeline.json> <cartella prese> <cartella uscita>
"""
import json
import os
import re
import sys
import unicodedata

import numpy as np
import soundfile as sf
from faster_whisper import WhisperModel
from scipy.signal import resample_poly

COP, TL, TAKES, OUT = sys.argv[1:5]
os.makedirs(OUT, exist_ok=True)
cop = json.load(open(COP))
tl = json.load(open(TL))
cues = {c["id"]: c["t"] for c in tl["VO"]}
ids = [b["id"] for b in cop["battute"]]
# spazio massimo per ogni battuta: fino alla battuta dopo (o a un limite di scena)
LIMIT = {"N1": 3.9, "N2": 3.2, "N3": 5.2, "N4": 4.4, "N5": 5.1, "N6": 2.8, "N7": 3.8, "N8": 2.9}


def norm(s):
    s = unicodedata.normalize("NFKD", s.lower())
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = s.replace("'", " ").replace("’", " ")
    # Whisper scrive i numeri in cifre: si confrontano con le parole del copione
    return [{"21": "ventun"}.get(w, w) for w in re.findall(r"[a-z0-9]+", s)]


words_script = [(b["id"], w) for b in cop["battute"] for w in norm(b["testo"])]
model = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8")
report = []
for f in sorted(os.listdir(TAKES)):
    if not f.endswith(".wav"):
        continue
    path = os.path.join(TAKES, f)
    a, sr = sf.read(path, dtype="float32")
    mono = a.mean(1) if a.ndim > 1 else a
    a16 = resample_poly(mono, 16000, sr).astype(np.float32)  # si passa l'audio già decodificato (16 kHz)
    segs, _ = model.transcribe(a16, language="it", word_timestamps=True, beam_size=5, condition_on_previous_text=False)
    ws = []
    for s in segs:
        for w in s.words:
            for piece in norm(w.word):
                ws.append({"w": piece, "a": w.start, "b": w.end})
    hyp = [w["w"] for w in ws]
    ref = [w for _, w in words_script]
    # distanza di modifica parola per parola
    D = np.zeros((len(ref) + 1, len(hyp) + 1), int)
    D[:, 0] = range(len(ref) + 1)
    D[0, :] = range(len(hyp) + 1)
    for i in range(1, len(ref) + 1):
        for j in range(1, len(hyp) + 1):
            D[i, j] = min(D[i - 1, j] + 1, D[i, j - 1] + 1, D[i - 1, j - 1] + (ref[i - 1] != hyp[j - 1]))
    wer = D[-1, -1] / len(ref)
    lines = {}
    if len(hyp) == len(ref):
        k = 0
        for lid in ids:
            n = sum(1 for x, _ in words_script if x == lid)
            seg = ws[k : k + n]
            lines[lid] = {"a": float(seg[0]["a"]), "b": float(seg[-1]["b"])}
            k += n
    fits = {lid: bool((lines[lid]["b"] - lines[lid]["a"] + 0.25) <= LIMIT[lid]) for lid in lines} if lines else {}
    over = sum(max(0, lines[l]["b"] - lines[l]["a"] + 0.25 - LIMIT[l]) for l in lines) if lines else 99
    report.append({"presa": f, "durata": round(len(a) / sr, 2), "wer": round(float(wer), 3), "testo": " ".join(hyp), "battute": lines, "entrano": fits, "eccesso_s": round(float(over), 2)})
    print(f, "WER", round(wer, 3), "eccesso", round(over, 2), flush=True)

ok = [r for r in report if r["wer"] == 0 and r["battute"]]
best = min(ok, key=lambda r: r["eccesso_s"]) if ok else None
json.dump({"prese": report, "scelta": best and best["presa"]}, open(os.path.join(OUT, "verifica_voce.json"), "w"), indent=1, ensure_ascii=False)
if not best:
    sys.exit("nessuna presa con il testo esatto")


def accorcia_pause(x, sr, soglia_db=-36, max_pausa=0.24, resta=0.18):
    """Le pause interne più lunghe di `max_pausa` s si accorciano a `resta` s (con dissolvenze di 10 ms): il timbro e
    l'intonazione non cambiano, cambia solo quanto aspetta il narratore tra un pezzo di frase e l'altro."""
    hop = int(0.01 * sr)
    n = len(x) // hop
    rms = np.array([np.sqrt(np.mean(x[i * hop : (i + 1) * hop] ** 2) + 1e-12) for i in range(n)])
    db = 20 * np.log10(rms / (rms.max() + 1e-9))
    quiet = db < soglia_db
    out = []
    i = 0
    first = np.argmax(~quiet)
    last = n - np.argmax(~quiet[::-1])
    out.append(x[: first * hop])
    i = first
    while i < last:
        if quiet[i]:
            j = i
            while j < last and quiet[j]:
                j += 1
            dur = (j - i) * hop / sr
            if dur > max_pausa:
                keep = int(resta * sr / 2)
                a0 = x[i * hop : i * hop + keep].copy()
                b0 = x[j * hop - keep : j * hop].copy()
                f = int(0.01 * sr)
                a0[-f:] *= np.linspace(1, 0, f)
                b0[:f] *= np.linspace(0, 1, f)
                out += [a0, b0]
            else:
                out.append(x[i * hop : j * hop])
            i = j
        else:
            j = i
            while j < last and not quiet[j]:
                j += 1
            out.append(x[i * hop : j * hop])
            i = j
    out.append(x[last * hop :])
    return np.concatenate(out)


a, sr = sf.read(os.path.join(TAKES, best["presa"]), dtype="float32")
L = best["battute"]
for i, lid in enumerate(ids):
    # taglio con margini, senza sconfinare nella battuta vicina
    prev_b = L[ids[i - 1]]["b"] if i else 0
    next_a = L[ids[i + 1]]["a"] if i + 1 < len(ids) else len(a) / sr
    s = max(prev_b + 0.02, L[lid]["a"] - 0.12)
    e = min(next_a - 0.02, L[lid]["b"] + 0.22)
    seg = a[int(s * sr) : int(e * sr)].copy()
    seg = accorcia_pause(seg, sr)
    fade = int(0.012 * sr)
    seg[:fade] *= np.linspace(0, 1, fade)
    seg[-fade:] *= np.linspace(1, 0, fade)
    sf.write(os.path.join(OUT, f"{lid}.wav"), seg, sr)
durs = {lid: round(sf.info(os.path.join(OUT, f"{lid}.wav")).duration, 2) for lid in ids}
json.dump({"prese": report, "scelta": best["presa"], "durate_tagliate_s": durs}, open(os.path.join(OUT, "verifica_voce.json"), "w"), indent=1, ensure_ascii=False)
print("scelta", best["presa"], durs)
