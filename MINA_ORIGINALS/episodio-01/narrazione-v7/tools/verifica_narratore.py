"""Verifica la traccia del solo narratore: trascrizione, parole in più/in meno, identità vocale tra le frasi, finestre."""
import json, re, sys, unicodedata, difflib
import numpy as np, soundfile as sf, torch
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
from transformers import AutoFeatureExtractor, WavLMForXVector
WAV, TEMPI, COP = sys.argv[1:4]
x, sr = sf.read(WAV, dtype="float32")
tempi = json.load(open(TEMPI)); cop = json.load(open(COP))
def norm(s):
    s = unicodedata.normalize("NFKD", s.lower()); s = "".join(c for c in s if not unicodedata.combining(c))
    return re.findall(r"[a-z0-9]+", s.replace("'", " ").replace("’", " "))
x16 = resample_poly(x, 16000, sr).astype(np.float32)
segs, _ = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8").transcribe(x16, language="it", word_timestamps=True, beam_size=5, condition_on_previous_text=False)
tok = [(t, w.start, w.end) for s in segs for w in s.words for t in norm(w.word)]
ref = [w for b in cop["blocchi"] for w in norm(b["testo"])]; hyp = [t for t, _, _ in tok]
print("RIFERIMENTO:", " ".join(ref)); print("TRASCRITTO :", " ".join(hyp))
for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, ref, hyp, autojunk=False).get_opcodes():
    if op != "equal": print("  differenza:", op, ref[i1:i2], "->", hyp[j1:j2])
fe = AutoFeatureExtractor.from_pretrained("microsoft/wavlm-base-plus-sv"); sv = WavLMForXVector.from_pretrained("microsoft/wavlm-base-plus-sv").eval()
def emb(seg):
    y = resample_poly(seg, 16000, sr).astype(np.float32)
    with torch.no_grad(): e = sv(**fe(y, sampling_rate=16000, return_tensors="pt")).embeddings
    return torch.nn.functional.normalize(e, dim=-1)[0].numpy()
E = {k: emb(x[int(v["posa"] * sr):int(v["fine"] * sr)]) for k, v in tempi.items() if v["fine"] - v["posa"] > 0.9}
ks = list(E); M = np.array([[float(E[a] @ E[b]) for b in ks] for a in ks])
print("identità tra frasi (>0.90 attesa per una sola persona): min", round(M.min(), 3), "media", round(M[np.triu_indices(len(ks), 1)].mean(), 3))
i, j = np.unravel_index(M.argmin(), M.shape); print("  coppia più lontana:", ks[i], ks[j])
# silenzi tra frasi e picchi
rms = lambda s: float(np.sqrt(np.mean(s ** 2) + 1e-12))
print("RMS globale dBFS", round(20 * np.log10(rms(x)), 1), "picco", round(float(np.abs(x).max()), 3))
ordine = list(tempi)
for a, b in zip(ordine[:-1], ordine[1:]):
    g = tempi[b]["posa"] - tempi[a]["fine"]
    print(f"  pausa {a}->{b}: {g:.2f}s")
