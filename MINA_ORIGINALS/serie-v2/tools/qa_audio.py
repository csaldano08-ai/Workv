"""Controlli misurati sull'audio di un episodio della serie V2 (nessun ascolto: solo misure).
    python qa_audio.py <timeline.js> <cartella stems> <rapporto.json>
1. Whisper sul mix: il testo riconosciuto confrontato parola per parola con i sottotitoli (che sono il copione).
2. Silero VAD su musica ed effetti: nessuna seconda voce.
3. Rumore: energia sopra 4 kHz; picco degli effetti fuori dagli eventi (silenzio vero tra un'azione e l'altra).
4. Sincronia: inizio di ogni blocco di sottotitoli contro la prima parola riconosciuta nel mix.
5. Voce sopra la musica: rapporto voce/(musica+effetti) nei tratti parlati, in dB (RMS su 0,4 s)."""
import json, os, re, sys, unicodedata, difflib
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
from faster_whisper.vad import get_speech_timestamps, VadOptions

TL, DIR, OUT = sys.argv[1:4]


def norm(s):
    s = unicodedata.normalize("NFKD", s.lower())
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.findall(r"[a-z0-9]+", s.replace("'", " ").replace("’", " "))


def load(name):
    x, sr = sf.read(f"{DIR}/{name}.flac", dtype="float32")
    return (x.mean(1) if x.ndim > 1 else x), sr


src = open(TL, encoding="utf-8").read()
# variante di voce (MINA_VOCE=giuseppe): solo la sezione VOCE_G / SOTTOTITOLI_G; altrimenti solo la V7
if os.environ.get("MINA_VOCE"):
    src = src[src.index("export const VOCE_G"):]
elif "export const VOCE_G" in src:
    src = src[:src.index("export const VOCE_G")]
# istanti scritti come numeri (EP04) o come P('id', t) = t − a + da sulla presa (EP05 in poi)
VO = {i: (float(a), float(da)) for i, a, da in re.findall(r"id: '(\w+)'[^}]*?a: ([0-9.]+)[^}]*?da: ([0-9.]+)", src)}


def _t(x):
    m = re.match(r"P\('(\w+)', ([0-9.]+)\)", x)
    return round(float(m.group(2)) - VO[m.group(1)][0] + VO[m.group(1)][1], 2) if m else float(x)


NUM = r"([0-9.]+|P\('\w+', [0-9.]+\))"
sub = [(_t(a), _t(b), t) for a, b, t in re.findall(r"\{ t0: " + NUM + r", t1: " + NUM + r", testo: '([^']*)'", src)]
sub += [(float(a), float(b), t) for a, b, t in re.findall(r'\{"t0": ([0-9.]+), "t1": ([0-9.]+), "testo": "([^"]*)"', src)]
model = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8")


def asr(x, sr):
    segs, _ = model.transcribe(resample_poly(x, 16000, sr).astype(np.float32), language="it", word_timestamps=True,
                               beam_size=5, condition_on_previous_text=False, vad_filter=False)
    return [(t, w.start, w.end) for s in segs for w in (s.words or []) for t in norm(w.word)]


rep = {}
ref, ref_blk = [], []
for i, (a, b, t) in enumerate(sub):
    for n in norm(t):
        ref.append(n)
        ref_blk.append(i)
mix, sr = load("mix")
tok = asr(mix, sr)
hyp = [t for t, _, _ in tok]
sm = difflib.SequenceMatcher(None, ref, hyp, autojunk=False)
rep["whisper_mix"] = {"parole_copione": len(ref), "parole_riconosciute": len(hyp),
                      "differenze": [(op, ref[a:b], hyp[c:d]) for op, a, b, c, d in sm.get_opcodes() if op != "equal"],
                      "testo": " ".join(hyp)}
for stem in ["voce", "musica", "effetti"]:
    x, s2 = load(stem)
    y = resample_poly(x, 16000, s2).astype(np.float32)
    y = y / (np.abs(y).max() + 1e-9) * 0.9
    ts = get_speech_timestamps(y, VadOptions(threshold=0.5, min_speech_duration_ms=150))
    rep.setdefault("vad_secondi_di_voce", {})[stem] = round(sum(t["end"] - t["start"] for t in ts) / 16000, 2)
for stem in ["musica", "effetti", "mix"]:
    x, s2 = load(stem)
    X = np.abs(np.fft.rfft(x)) ** 2
    f = np.fft.rfftfreq(len(x), 1 / s2)
    rep.setdefault("energia_sopra_4kHz_percento", {})[stem] = round(float(100 * X[f > 4000].sum() / X.sum()), 3)
fx, s2 = load("effetti")
ev = [e["t"] for e in json.load(open(f"{DIR}/effetti.json"))]
mask = np.ones(len(fx), bool)
for t in ev:
    mask[int(t * s2): int((t + 0.5) * s2)] = False
rep["effetti_fuori_eventi_picco_dbfs"] = round(float(20 * np.log10(np.abs(fx[mask]).max() + 1e-12)), 1)
rep["effetti_eventi"] = len(ev)
# sincronia: prima parola di ogni blocco
prima = {}
for a, b, n in sm.get_matching_blocks():
    for k in range(n):
        i = ref_blk[a + k]
        if i not in prima and (a + k == 0 or ref_blk[a + k - 1] != i):
            prima[i] = tok[b + k][1]
rep["sincronia_blocchi"] = [{"blocco": sub[i][2], "sottotitolo_s": sub[i][0], "voce_whisper_s": round(prima[i], 2),
                             "scarto_s": round(sub[i][0] - prima[i], 2)} for i in sorted(prima)]
rep["blocchi_senza_ancora"] = [sub[i][2] for i in range(len(sub)) if i not in prima]
# voce sopra la musica
vo, _ = load("voce")
mu, _ = load("musica")
fe, _ = load("effetti")
bg = mu + fe
w = int(0.4 * sr)
rr = []
for i in range(0, len(vo) - w, w // 2):
    v = np.sqrt(np.mean(vo[i:i + w] ** 2))
    if 20 * np.log10(v + 1e-12) - 20 * np.log10(np.abs(vo).max()) > -30:
        rr.append(20 * np.log10(v / (np.sqrt(np.mean(bg[i:i + w] ** 2)) + 1e-9)))
rr = np.array(rr)
rep["voce_su_fondo_dB"] = {"finestre": int(len(rr)), "mediana": round(float(np.median(rr)), 1),
                           "minimo": round(float(rr.min()), 1), "p10": round(float(np.percentile(rr, 10)), 1)}
json.dump(rep, open(OUT, "w"), indent=1, ensure_ascii=False)
print(json.dumps(rep, indent=1, ensure_ascii=False))
