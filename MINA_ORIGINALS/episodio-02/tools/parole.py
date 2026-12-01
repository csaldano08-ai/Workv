"""Sottotitoli a blocchi di 2–3 parole, con i tempi veri di ogni parola nella traccia del narratore (Whisper),
scritti con il testo e la punteggiatura del copione. Le parole in evidenza vengono dagli *asterischi* di captions.js.
    python parole.py <copione.json> <narratore.wav> <captions.js> <uscita.js> <uscita.srt>"""
import json, re, sys, unicodedata, difflib
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
COP, WAV, CAPJS, OUTJS, OUTSRT = sys.argv[1:6]
def norm(s):
    s = unicodedata.normalize("NFKD", s.lower()); s = "".join(c for c in s if not unicodedata.combining(c))
    return re.findall(r"[a-z0-9]+", s.replace("'", " ").replace("’", " "))
# parole del copione con la loro punteggiatura (unità = parola scritta, «un'ora» resta una parola)
words = []
for b in json.load(open(COP))["blocchi"]:
    for f in b["frasi"]:
        for w in f["testo"].split():
            words.append({"w": w, "n": norm(w), "frase": f["testo"]})
# evidenze: le stesse frasi chiave dei sottotitoli dell'episodio (sequenze di parole, nell'ordine del copione)
KEY = []
for t in re.findall(r"text: '([^']*)'", open(CAPJS).read()):
    KEY += [norm(m) for m in re.findall(r"\*([^*]+)\*", t)]
FUNZ = {"e", "di", "a", "al", "in", "con", "per", "la", "le", "il", "ti", "che", "un", "da", "ma", "se"}
x, sr = sf.read(WAV, dtype="float32"); x = x.mean(1) if x.ndim > 1 else x
segs, _ = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8").transcribe(
    resample_poly(x, 16000, sr).astype(np.float32), language="it", word_timestamps=True, beam_size=5, condition_on_previous_text=False)
tok = [(t, w.start, w.end) for s in segs for w in s.words for t in norm(w.word)]
flat = [(i, n) for i, w in enumerate(words) for n in w["n"]]
sm = difflib.SequenceMatcher(None, [n for _, n in flat], [t for t, _, _ in tok], autojunk=False)
mp = {}
for a, b2, n in sm.get_matching_blocks():
    for k in range(n): mp[a + k] = b2 + k
for i, w in enumerate(words):
    idx = [mp[j] for j, (wi, _) in enumerate(flat) if wi == i and j in mp]
    w["a"], w["b"] = (tok[min(idx)][1], tok[max(idx)][2]) if idx else (None, None)
# parole non trovate: interpolate tra le vicine
for i, w in enumerate(words):
    if w["a"] is None:
        p = next((words[j]["b"] for j in range(i - 1, -1, -1) if words[j]["b"] is not None), 0)
        q = next((words[j]["a"] for j in range(i + 1, len(words)) if words[j]["a"] is not None), p + 0.3)
        w["a"], w["b"] = p, q
# parole in evidenza: ogni frase chiave si cerca in sequenza, dalla posizione dopo l'ultima trovata
for w in words: w["hi"] = False
pos = 0
for key in KEY:
    seq = [w["n"][0] if w["n"] else "" for w in words]
    for i in range(pos, len(words) - len(key) + 1):
        if seq[i:i + len(key)] == key:
            for j in range(i, i + len(key)): words[j]["hi"] = True
            pos = i + len(key)
            break
# blocchi: 2–3 parole, chiusi su punteggiatura o su una pausa vera, mai a cavallo di due frasi, mai finiti con
# una parolina («in», «di», «con»…): la parolina passa al blocco dopo
chunks = []
cur = []
i = 0
while i < len(words):
    w = words[i]
    cur.append(w)
    nxt = words[i + 1] if i + 1 < len(words) else None
    end = nxt is None or nxt["frase"] != w["frase"] or (nxt["a"] - w["b"]) > 0.35
    punct = w["w"][-1] in ".!?…,"
    if end or punct and len(cur) >= 1 and (len(cur) >= 2 or nxt is None or nxt["frase"] != w["frase"]):
        chunks.append(cur); cur = []
    elif len(cur) == 3:
        if cur[-1]["n"] and cur[-1]["n"][0] in FUNZ:
            last = cur.pop()
            chunks.append(cur); cur = [last]
        else:
            chunks.append(cur); cur = []
    i += 1
if cur: chunks.append(cur)
# una parola sola rimasta da sola si unisce al blocco precedente se della stessa frase
out = []
for c in chunks:
    if len(c) == 1 and out and out[-1][-1]["frase"] == c[0]["frase"] and len(out[-1]) < 3 and len(c[0]["w"]) < 8:
        out[-1] += c
    else:
        out.append(c)
res = []
for k, c in enumerate(out):
    t0 = c[0]["a"] - 0.05
    nxt = out[k + 1][0]["a"] - 0.05 if k + 1 < len(out) else c[-1]["b"] + 0.6
    t1 = min(nxt, c[-1]["b"] + 0.6)
    res.append({"t0": round(t0, 3), "t1": round(max(t1, t0 + 0.45), 3), "parole": [{"w": w["w"], "hi": w["hi"]} for w in c]})
open(OUTJS, "w").write("/** Sottotitoli a blocchi di 2–3 parole (generato da tools/parole.py dalla voce V7 dell'EP02). */\nexport const BLOCCHI = " + json.dumps(res, ensure_ascii=False, indent=0) + ";\n")
f = lambda s: f"{int(s // 3600):02d}:{int(s // 60) % 60:02d}:{int(s) % 60:02d},{int(round(s * 1000)) % 1000:03d}"
open(OUTSRT, "w").write("\n".join(f"{i + 1}\n{f(r['t0'])} --> {f(r['t1'])}\n{' '.join(p['w'] for p in r['parole'])}\n" for i, r in enumerate(res)))
for r in res: print(f"{r['t0']:6.2f}-{r['t1']:6.2f}  " + " ".join(("*" + p["w"] + "*") if p["hi"] else p["w"] for p in r["parole"]))
