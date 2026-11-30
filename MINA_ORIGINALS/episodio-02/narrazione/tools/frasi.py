"""Allinea (con tolleranza a piccole differenze) le frasi del copione EP02 alla presa scelta e salva i tempi.
    python frasi_v7.py <copione.json> <presa.wav> <uscita.json>"""
import json, re, sys, unicodedata, difflib
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
COP, WAV, OUT = sys.argv[1:4]
cop = json.load(open(COP))
def norm(s):
    s = unicodedata.normalize("NFKD", s.lower()); s = "".join(c for c in s if not unicodedata.combining(c))
    return re.findall(r"[a-z0-9]+", s.replace("'", " ").replace("’", " "))
x, sr = sf.read(WAV, dtype="float32"); x = x.mean(1) if x.ndim > 1 else x
x16 = resample_poly(np.concatenate([np.zeros(sr // 2, np.float32), x, np.zeros(sr // 2, np.float32)]), 16000, sr).astype(np.float32)
segs, _ = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8").transcribe(x16, language="it", word_timestamps=True, beam_size=5, condition_on_previous_text=False)
tok = [(t, w.start - 0.5, w.end - 0.5) for s in segs for w in s.words for t in norm(w.word)]
ref = []; owner = []
for b in cop["blocchi"]:
    for i, f in enumerate(b["frasi"]):
        for w in norm(f["testo"]): ref.append(w); owner.append((b["id"], i))
sm = difflib.SequenceMatcher(None, ref, [t for t, _, _ in tok], autojunk=False)
map_ = {}
for a, b_, n in sm.get_matching_blocks():
    for k in range(n): map_[a + k] = b_ + k
out = {}
for key in dict.fromkeys(owner):
    idx = [map_[i] for i, o in enumerate(owner) if o == key and i in map_]
    n_ref = sum(1 for o in owner if o == key)
    out[f"{key[0]}.{key[1]}"] = {"a": tok[min(idx)][1], "b": tok[max(idx)][2], "parole_trovate": f"{len(idx)}/{n_ref}"}
json.dump({"durata": len(x) / sr, "frasi": out, "parole": tok}, open(OUT, "w"), indent=1)
for k, v in out.items(): print(k, round(v["a"], 2), round(v["b"], 2), "durata", round(v["b"] - v["a"], 2), v["parole_trovate"])
