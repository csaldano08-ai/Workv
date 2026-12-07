"""Controlli misurati sull'audio dell'EP03 (nessun ascolto: solo misure).
    python qa_audio3.py <copione.json> <cartella stems> <blocchi3.js> <rapporto.json>
1. Whisper sul mix finale: il testo riconosciuto confrontato parola per parola con il copione.
2. Whisper su musica ed effetti da soli: nessuna parola attesa (nessuna seconda voce).
3. Rumore: energia sopra 4 kHz di musica ed effetti, e livello degli effetti fuori dai quattro eventi (silenzio vero).
4. Sincronia: scarto tra l'istante di ogni parola nel mix e quello usato dai sottotitoli."""
import json, re, sys, unicodedata, difflib
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel

COP, DIR, BLK, OUT = sys.argv[1:5]


def norm(s):
    s = unicodedata.normalize("NFKD", s.lower())
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.findall(r"[a-z0-9]+", s.replace("'", " ").replace("’", " "))


def load(name):
    x, sr = sf.read(f"{DIR}/{name}.wav", dtype="float32")
    return (x.mean(1) if x.ndim > 1 else x), sr


model = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8")


def asr(x, sr):
    segs, _ = model.transcribe(resample_poly(x, 16000, sr).astype(np.float32), language="it", word_timestamps=True,
                               beam_size=5, condition_on_previous_text=False, vad_filter=False)
    segs = list(segs)
    return segs, [(t, w.start, w.end) for s in segs for w in (s.words or []) for t in norm(w.word)]


rep = {}
ref = [n for b in json.load(open(COP))["blocchi"] for f in b["frasi"] for n in norm(f["testo"])]
mix, sr = load("mix")
_, tok = asr(mix, sr)
hyp = [t for t, _, _ in tok]
sm = difflib.SequenceMatcher(None, ref, hyp, autojunk=False)
diff = [(op, ref[a:b], hyp[c:d]) for op, a, b, c, d in sm.get_opcodes() if op != "equal"]
rep["whisper_mix"] = {"parole_copione": len(ref), "parole_riconosciute": len(hyp), "differenze": diff,
                      "testo": " ".join(hyp)}
# Whisper da solo, su audio senza voce, «inventa» frasi di chiusura (es. «grazie a tutti»: allucinazione nota, compare
# anche sul silenzio digitale). Per gli stems vale quindi il rilevatore di voce Silero (VAD), tarato sulla voce stessa.
from faster_whisper.vad import get_speech_timestamps, VadOptions
for stem in ["voce", "musica", "effetti"]:
    x, sr = load(stem)
    y = resample_poly(x, 16000, sr).astype(np.float32)
    y = y / (np.abs(y).max() + 1e-9) * 0.9  # stessa scala per tutti: il VAD non dipende dal volume dello stem
    ts = get_speech_timestamps(y, VadOptions(threshold=0.5, min_speech_duration_ms=150))
    rep.setdefault("vad_secondi_di_voce", {})[stem] = round(sum(t["end"] - t["start"] for t in ts) / 16000, 2)
    if stem != "voce":
        segs, tk = asr(x, sr)
        rep[f"whisper_{stem}_senza_vad"] = [t for t, _, _ in tk]
for stem in ["musica", "effetti", "mix"]:
    x, sr = load(stem)
    X = np.abs(np.fft.rfft(x)) ** 2
    f = np.fft.rfftfreq(len(x), 1 / sr)
    rep.setdefault("energia_sopra_4kHz_percento", {})[stem] = round(float(100 * X[f > 4000].sum() / X.sum()), 3)
fx, sr = load("effetti")
ev = [e["t"] for e in json.load(open(f"{DIR}/effetti.json"))]
mask = np.ones(len(fx), bool)
for t in ev:
    mask[int(t * sr): int((t + 0.45) * sr)] = False
rep["effetti_fuori_eventi_picco_dbfs"] = round(float(20 * np.log10(np.abs(fx[mask]).max() + 1e-12)), 1)
rep["effetti_eventi"] = len(ev)
# sincronia sottotitoli ↔ voce nel mix
txt = open(BLK).read()
blk = json.loads(txt[txt.index("["): txt.rindex("]") + 1])
sub = [(n, p["a"]) for b in blk for p in b["parole"] for n in norm(p["w"])[:1]]
sm2 = difflib.SequenceMatcher(None, [n for n, _ in sub], hyp, autojunk=False)
# dove Whisper anticipa l'inizio di una parola dopo una pausa, la voce a quell'istante è ancora silenzio: lo si mostra
vo, srv = load("voce")
lev = lambda t: round(float(20 * np.log10(np.sqrt(np.mean(vo[max(0, int(t * srv)): int((t + 0.03) * srv)] ** 2)) + 1e-12) - 20 * np.log10(np.abs(vo).max())), 1)
dev, grandi = [], []
for a, b, n in sm2.get_matching_blocks():
    for k in range(n):
        d = abs(sub[a + k][1] - tok[b + k][1])
        dev.append(d)
        if d > 0.1:
            grandi.append({"parola": sub[a + k][0], "sottotitolo_s": sub[a + k][1], "whisper_s": round(tok[b + k][1], 2),
                           "voce_a_istante_whisper_dB": lev(tok[b + k][1]), "voce_a_istante_sottotitolo_dB": lev(sub[a + k][1])})
rep["sincronia_scarti_oltre_0_1_s"] = grandi
dev = np.array(dev)
rep["sincronia_parole"] = {"confrontate": int(len(dev)), "scarto_mediano_s": round(float(np.median(dev)), 3),
                           "scarto_p90_s": round(float(np.percentile(dev, 90)), 3), "scarto_max_s": round(float(dev.max()), 3)}
json.dump(rep, open(OUT, "w"), indent=1, ensure_ascii=False)
print(json.dumps(rep, indent=1, ensure_ascii=False))
