"""
Sceglie la presa migliore di ogni battuta scartando quelle con difetti (vedi voce_brian.py), poi pulisce e taglia.
    python voce_scegli.py <ref.wav> <narrazione.json> <cartella prese> <cartella uscita battute>
"""
import json, os, re, sys, unicodedata
import numpy as np, soundfile as sf
from scipy.signal import resample_poly, stft
from faster_whisper import WhisperModel

REF, COP, TAKES, OUT = sys.argv[1:5]
os.makedirs(OUT, exist_ok=True)
cop = json.load(open(COP))["battute"]
model = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8")

def norm(s):
    s = unicodedata.normalize("NFKD", s.lower()); s = "".join(c for c in s if not unicodedata.combining(c))
    s = s.replace("'", " ").replace("’", " ")
    return [{"21": "ventun"}.get(w, w) for w in re.findall(r"[a-z0-9]+", s)]

def logmel_mean(x, sr):
    f, t, Z = stft(x, sr, nperseg=1024, noverlap=768)
    P = np.abs(Z) ** 2
    e = P.sum(0)
    P = P[:, e > np.percentile(e, 50)]  # solo i tratti con voce
    bands = np.array_split(P[: int(len(f) * 0.6)], 24)
    return np.log(np.array([b.mean() for b in bands]) + 1e-12)

ref, rsr = sf.read(REF, dtype="float32")
refspec = logmel_mean(ref, rsr)
refspec = refspec - refspec.mean()

def sustained(x, sr, thr_s=0.28):
    """Tratto con energia alta e spettro quasi fermo più lungo di thr_s: vocale che si pianta."""
    f, t, Z = stft(x, sr, nperseg=int(0.025 * sr), noverlap=int(0.015 * sr))
    M = np.log(np.abs(Z) + 1e-6)
    flux = np.r_[0, np.abs(np.diff(M, axis=1)).mean(0)]
    en = np.log(np.abs(Z).sum(0) + 1e-6)
    loud = en > (en.max() - 2.2)
    still = flux < np.percentile(flux, 25)
    run = 0; best = 0
    for v in (loud & still):
        run = run + 1 if v else 0
        best = max(best, run)
    return best * 0.01  # passo di 10 ms

def pauses(x, sr, thr_db=-38):
    hop = int(0.01 * sr)
    n = len(x) // hop
    rms = np.array([np.sqrt(np.mean(x[i * hop:(i + 1) * hop] ** 2) + 1e-12) for i in range(n)])
    db = 20 * np.log10(rms / (rms.max() + 1e-9))
    q = db < thr_db
    first = int(np.argmax(~q)); last = n - int(np.argmax(~q[::-1]))
    runs = []; r = 0
    for v in q[first:last]:
        r = r + 1 if v else (runs.append(r) if r else 0) or 0
    return first * 0.01, (n - last) * 0.01, (max(runs) * 0.01 if runs else 0.0)

def shorten(x, sr, thr_db=-38, max_p=0.30, keep=0.2):
    hop = int(0.01 * sr); n = len(x) // hop
    rms = np.array([np.sqrt(np.mean(x[i * hop:(i + 1) * hop] ** 2) + 1e-12) for i in range(n)])
    db = 20 * np.log10(rms / (rms.max() + 1e-9)); q = db < thr_db
    first = int(np.argmax(~q)); last = n - int(np.argmax(~q[::-1]))
    out = [x[: first * hop]]; i = first
    while i < last:
        j = i
        while j < last and q[j] == q[i]: j += 1
        seg = x[i * hop: j * hop]
        if q[i] and (j - i) * 0.01 > max_p:
            k = int(keep * sr / 2); f = int(0.01 * sr)
            a, b = seg[:k].copy(), seg[-k:].copy()
            a[-f:] *= np.linspace(1, 0, f); b[:f] *= np.linspace(0, 1, f)
            seg = np.concatenate([a, b])
        out.append(seg); i = j
    out.append(x[last * hop:])
    return np.concatenate(out)

report = {}
for b in cop:
    ref_words = norm(b["testo"])
    rows = []
    for k in range(1, 9):
        p = os.path.join(TAKES, f"{b['id']}_p{k}.wav")
        if not os.path.exists(p): continue
        a, sr = sf.read(p, dtype="float32")
        a16 = resample_poly(np.concatenate([np.zeros(sr // 2, np.float32), a, np.zeros(sr // 2, np.float32)]), 16000, sr).astype(np.float32)
        segs, _ = model.transcribe(a16, language="it", word_timestamps=True, beam_size=5, condition_on_previous_text=False)
        ws = [(w.word, w.start - 0.5, w.end - 0.5) for s in segs for w in s.words]
        hyp = [x for w, _, _ in ws for x in norm(w)]
        ok_text = hyp == ref_words
        # solo parole di almeno 4 lettere: sulle paroline Whisper allunga i tempi e il rapporto non vuol dire nulla
        longw = [(e - s, w) for w, s, e in ws if len(re.sub(r"\W", "", w)) >= 4]
        slow = max(((e - s) / len(re.sub(r"\W", "", w)) for w, s, e in ws if len(re.sub(r"\W", "", w)) >= 4), default=0)
        lead, tail, gap = pauses(a, sr)
        st = sustained(a, sr)
        sp = logmel_mean(a, sr); sp = sp - sp.mean()
        dist = float(np.sqrt(np.mean((sp - refspec[: len(sp)]) ** 2)))
        defects = []
        if not ok_text: defects.append("testo")
        if slow > 0.22: defects.append(f"parola lenta {slow:.2f}")
        if st > 0.30: defects.append(f"vocale ferma {st:.2f}s")
        if gap > 0.60: defects.append(f"vuoto {gap:.2f}s")
        dur = len(a) / sr
        rows.append({"presa": k, "testo": " ".join(hyp), "difetti": defects, "durata": round(dur, 2), "lenta": round(slow, 3), "ferma": round(st, 2), "vuoto": round(gap, 2), "distanza_timbro": round(dist, 3)})
    good = [r for r in rows if not r["difetti"]]
    pool = good or [r for r in rows if "testo" not in r["difetti"]]
    report[b["id"]] = {"prese": rows, "scelta": None}
    if not pool:
        print(b["id"], "NESSUNA presa utilizzabile", rows, flush=True); continue
    best = min(pool, key=lambda r: (len(r["difetti"]), r["distanza_timbro"] + 0.4 * abs(r["lenta"] - 0.1)))
    report[b["id"]]["scelta"] = best["presa"]
    a, sr = sf.read(os.path.join(TAKES, f"{b['id']}_p{best['presa']}.wav"), dtype="float32")
    a = shorten(a, sr)
    f = int(0.02 * sr); a[:f] *= np.linspace(0, 1, f); a[-f:] *= np.linspace(1, 0, f)
    a = a / (np.sqrt(np.mean(a ** 2)) + 1e-9) * 0.085  # stesso livello per tutte le battute
    sf.write(os.path.join(OUT, f"{b['id']}.wav"), a, sr)
    print(b["id"], "presa", best["presa"], "difetti" if best["difetti"] else "ok", best["difetti"], f"{len(a)/sr:.2f}s", flush=True)
json.dump(report, open(os.path.join(OUT, "verifica_voce.json"), "w"), indent=1, ensure_ascii=False)
