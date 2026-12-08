"""Parole (Whisper, tempi per parola) e tratti di voce (VAD Silero) di ogni presa: servono per posare le prese nel
montaggio frase per frase e per i tempi dei sottotitoli. Nessun ascolto: solo misure.
    python parole_prese.py <cartella prese> <uscita.json>"""
import glob, json, os, re, sys, unicodedata
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
from faster_whisper.vad import get_speech_timestamps, VadOptions

DIR, OUT = sys.argv[1:3]


def norm(s):
    s = unicodedata.normalize("NFKD", s.lower())
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.findall(r"[a-z0-9]+", s.replace("'", " ").replace("’", " "))


wh = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8")
out = json.load(open(OUT)) if os.path.exists(OUT) else {}
for f in sorted(glob.glob(os.path.join(DIR, "*.wav"))):
    name = os.path.basename(f)
    if name in out:
        continue
    x, sr = sf.read(f, dtype="float32")
    x = x.mean(1) if x.ndim > 1 else x
    y = resample_poly(x, 16000, sr).astype(np.float32)
    pad = np.zeros(8000, np.float32)
    segs, _ = wh.transcribe(np.concatenate([pad, y, pad]), language="it", word_timestamps=True, beam_size=5,
                            condition_on_previous_text=False)
    parole = [{"p": t, "a": round(w.start - 0.5, 3), "b": round(w.end - 0.5, 3)}
              for s in segs for w in s.words for t in norm(w.word)]
    yn = y / (np.abs(y).max() + 1e-9) * 0.9
    ts = get_speech_timestamps(yn, VadOptions(threshold=0.5, min_speech_duration_ms=80, min_silence_duration_ms=80,
                                              speech_pad_ms=20))
    out[name] = {"durata": round(len(x) / sr, 3), "parole": parole,
                 "vad": [[round(t["start"] / 16000, 3), round(t["end"] / 16000, 3)] for t in ts]}
    json.dump(out, open(OUT, "w"), ensure_ascii=False)
    print(name, len(parole), "parole", len(ts), "tratti", flush=True)
