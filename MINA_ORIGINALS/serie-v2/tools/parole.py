"""Tempi parola per parola (Whisper) di una o più prese: python parole.py <file.wav> [...] → JSON su stdout.
Gli istanti sono nel file della presa (secondi); l'inizio dopo una pausa si corregge col primo campione di voce (VAD)."""
import json, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel

model = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8")
out = {}
for f in sys.argv[1:]:
    x, sr = sf.read(f, dtype="float32")
    x = x.mean(1) if x.ndim > 1 else x
    pad = np.zeros(sr // 2, np.float32)
    y = resample_poly(np.concatenate([pad, x, pad]), 16000, sr).astype(np.float32)
    segs, _ = model.transcribe(y, language="it", word_timestamps=True, beam_size=5, condition_on_previous_text=False)
    words = [(w.word.strip(), round(w.start - 0.5, 3), round(w.end - 0.5, 3)) for s in segs for w in s.words]
    # inizio vero di ogni parola: primo istante (passo 10 ms) dopo w.start in cui la voce supera −35 dB dal picco
    env = np.sqrt(np.convolve(x ** 2, np.ones(int(0.01 * sr)) / int(0.01 * sr), mode="same"))
    thr = env.max() * 10 ** (-35 / 20)
    fix = []
    for w, a, b in words:
        i = max(0, int(a * sr))
        while i < int(b * sr) and env[i] < thr:
            i += int(0.01 * sr)
        fix.append({"w": w, "a": round(max(a, i / sr), 3), "b": b})
    out[f.split("/")[-1]] = fix
print(json.dumps(out, ensure_ascii=False, indent=0))
