"""EP03: sottotitoli a blocchi di 2–3 parole, con i tempi veri di ogni parola nella traccia del narratore posata
(Whisper), scritti con il testo e la punteggiatura del copione. Whisper tende ad anticipare l'inizio della prima
parola dopo una pausa: se all'istante trovato c'è ancora silenzio, l'inizio si sposta al primo attacco reale della
voce (energia sopra soglia). Ogni parola porta il suo istante (a, b): nel video si accende mentre viene detta.
I blocchi sono scelti a mano per frase (2–3 parole, mai una parola sola salvo «Mina.»; un solo blocco di 4 parole
brevi, «e la tua spesa», per non spezzare «la tua spesa»).
    python parole3.py <copione.json> <narratore.wav> <uscita.js> <uscita.srt>"""
import json, re, sys, unicodedata, difflib
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
COP, WAV, OUTJS, OUTSRT = sys.argv[1:5]
# parole per blocco, frase per frase (stesso ordine del copione)
GRUPPI = [[2, 2], [3, 2], [3], [3, 2], [3], [3, 3], [2, 3, 4, 3], [2, 2], [2, 2], [1], [2, 2]]
def norm(s):
    s = unicodedata.normalize("NFKD", s.lower()); s = "".join(c for c in s if not unicodedata.combining(c))
    return re.findall(r"[a-z0-9]+", s.replace("'", " ").replace("’", " "))
frasi = [f["testo"] for b in json.load(open(COP))["blocchi"] for f in b["frasi"]]
assert len(frasi) == len(GRUPPI)
words = [{"w": w, "n": norm(w), "frase": i} for i, f in enumerate(frasi) for w in f.split()]
x, sr = sf.read(WAV, dtype="float32"); x = x.mean(1) if x.ndim > 1 else x
segs, _ = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8").transcribe(
    resample_poly(x, 16000, sr).astype(np.float32), language="it", word_timestamps=True, beam_size=5, condition_on_previous_text=False)
tok = [(t, w.start, w.end) for s in segs for w in s.words for t in norm(w.word)]
flat = [(i, n) for i, w in enumerate(words) for n in w["n"]]
sm = difflib.SequenceMatcher(None, [n for _, n in flat], [t for t, _, _ in tok], autojunk=False)
mp = {}
for a, b2, n in sm.get_matching_blocks():
    for k in range(n): mp[a + k] = b2 + k
mancanti = 0
for i, w in enumerate(words):
    idx = [mp[j] for j, (wi, _) in enumerate(flat) if wi == i and j in mp]
    w["a"], w["b"] = (tok[min(idx)][1], tok[max(idx)][2]) if idx else (None, None)
    mancanti += not idx
for i, w in enumerate(words):
    if w["a"] is None:
        p = next((words[j]["b"] for j in range(i - 1, -1, -1) if words[j]["b"] is not None), 0)
        q = next((words[j]["a"] for j in range(i + 1, len(words)) if words[j]["a"] is not None), p + 0.3)
        w["a"], w["b"] = p, q
# attacco reale della voce (finestre di 10 ms)
hop = int(0.01 * sr)
rms = np.array([np.sqrt(np.mean(x[k:k + hop] ** 2) + 1e-12) for k in range(0, len(x) - hop, hop)])
db = 20 * np.log10(rms)
thr = max(-40.0, db.max() - 32)
def silent(t): return db[min(len(db) - 1, max(0, int(t / 0.01)))] < thr
spostate = []
for w in words:
    if silent(w["a"] + 0.01):
        k0 = int(w["a"] / 0.01); k1 = int(w["b"] / 0.01)
        on = next((k for k in range(k0, k1) if db[k] >= thr), None)
        if on is not None:
            na = max(w["a"], on * 0.01 - 0.02)
            spostate.append((w["w"], round(w["a"], 2), round(na, 2)))
            w["a"] = na
blocks = []
pos = 0
for fi, g in enumerate(GRUPPI):
    for n in g:
        blocks.append(words[pos:pos + n]); pos += n
assert pos == len(words)
res = []
for k, c in enumerate(blocks):
    t0 = c[0]["a"] - 0.04
    end = c[-1]["b"]
    nxt = blocks[k + 1][0]["a"] - 0.04 if k + 1 < len(blocks) else end + 0.5
    t1 = nxt if nxt - end < 0.55 else end + 0.45
    res.append({"t0": round(t0, 3), "t1": round(max(t1, t0 + 0.4), 3), "parole": [{"w": w["w"], "a": round(w["a"], 3), "b": round(w["b"], 3)} for w in c]})
open(OUTJS, "w").write("/** Sottotitoli a blocchi di 2–3 parole con i tempi di ogni parola (generato da tools/parole3.py dalla voce dell'EP03). */\nexport const BLOCCHI = " + json.dumps(res, ensure_ascii=False, indent=0) + ";\n")
f = lambda s: f"{int(s // 3600):02d}:{int(s // 60) % 60:02d}:{int(s) % 60:02d},{int(round(s * 1000)) % 1000:03d}"
open(OUTSRT, "w").write("\n".join(f"{i + 1}\n{f(max(0, r['t0']))} --> {f(r['t1'])}\n{' '.join(p['w'] for p in r['parole'])}\n" for i, r in enumerate(res)))
print("parole non trovate da Whisper:", mancanti, "| inizi spostati sull'attacco reale:", spostate)
for r in res: print(f"{r['t0']:6.2f}-{r['t1']:6.2f}  " + " ".join(f"{p['w']}@{p['a']:.2f}" for p in r["parole"]))
