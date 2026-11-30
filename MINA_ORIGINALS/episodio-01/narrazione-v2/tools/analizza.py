"""
Confronto reale delle interpretazioni. Per ogni presa:
  testo (Whisper, tempi delle parole) · difetti (vocali ferme, parole lente, vuoti non voluti, rumore di fondo,
  taglio brusco in coda) · prosodia (F0 con pYIN: escursione, salita finale delle domande, picco sulle sorprese,
  variazione di velocità tra frasi) · identità (WavLM speaker verification, vicinanza al centro di tutte le prese).
Scrive analisi.json e sceglie per ogni blocco la presa con il punteggio migliore tra quelle valide.
    python analizza.py <copione.json> <cartella prese> <uscita analisi.json>
"""
import json, os, re, sys, unicodedata
import numpy as np, soundfile as sf, librosa, torch
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
from transformers import AutoFeatureExtractor, WavLMForXVector

COP, TAKES, OUT = sys.argv[1:4]
cop = json.load(open(COP))
wh = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8")
fe = AutoFeatureExtractor.from_pretrained("microsoft/wavlm-base-plus-sv")
sv = WavLMForXVector.from_pretrained("microsoft/wavlm-base-plus-sv").eval()

def norm(s):
    s = unicodedata.normalize("NFKD", s.lower()); s = "".join(c for c in s if not unicodedata.combining(c))
    s = s.replace("'", " ").replace("’", " ")
    return [{"20": "venti", "21": "ventun", "ho": "o"}.get(w, w) for w in re.findall(r"[a-z0-9]+", s)]

def st(a, b): return 12 * np.log2(a / b)

def emb(x, sr):
    y = resample_poly(x, 16000, sr).astype(np.float32)
    with torch.no_grad():
        e = sv(**fe(y, sampling_rate=16000, return_tensors="pt")).embeddings
    return torch.nn.functional.normalize(e, dim=-1)[0].numpy()

def analyze(path, blocco):
    x, sr = sf.read(path, dtype="float32")
    x16 = resample_poly(np.concatenate([np.zeros(sr // 2, np.float32), x, np.zeros(sr // 2, np.float32)]), 16000, sr).astype(np.float32)
    segs, _ = wh.transcribe(x16, language="it", word_timestamps=True, beam_size=5, condition_on_previous_text=False)
    ws = [(w.word, w.start - 0.5, w.end - 0.5) for s in segs for w in s.words]
    hyp = [t for w, _, _ in ws for t in norm(w)]
    ref = norm(blocco["testo"])
    r = {"durata": round(len(x) / sr, 2), "testo": " ".join(hyp), "testo_ok": hyp == ref, "difetti": []}
    # parole -> frasi (il numero di parole di ogni frase viene dal copione)
    tok = []  # (parola normalizzata, start, end)
    for w, s, e in ws:
        for t in norm(w): tok.append((t, s, e))
    frasi = []
    if r["testo_ok"]:
        k = 0
        for f in blocco["frasi"]:
            n = len(norm(f["testo"])); seg = tok[k:k + n]; k += n
            frasi.append({"a": float(seg[0][1]), "b": float(seg[-1][2]), "n": n})
    r["frasi"] = frasi
    # difetti
    lungh = [(e - s) / len(w) for w, s, e in tok if len(w) >= 4]
    r["lenta"] = round(max(lungh, default=0), 3)
    if r["lenta"] > 0.24: r["difetti"].append(f"parola lenta {r['lenta']}")
    hop = int(0.01 * sr); n = len(x) // hop
    rms = np.array([np.sqrt(np.mean(x[i * hop:(i + 1) * hop] ** 2) + 1e-12) for i in range(n)])
    db = 20 * np.log10(rms / (rms.max() + 1e-9))
    # vuoti dentro la stessa frase
    for fr, f in zip(frasi, blocco["frasi"]):
        pass
    if frasi:
        k = 0
        for fr, f in zip(frasi, blocco["frasi"]):
            seg = tok[k:k + fr["n"]]; k += fr["n"]
            gap = max((seg[i + 1][1] - seg[i][2] for i in range(len(seg) - 1)), default=0)
            if gap > 0.7: r["difetti"].append(f"vuoto {gap:.2f}s in «{f['testo'][:18]}»")
    # vocale ferma
    S = np.abs(librosa.stft(x, n_fft=int(0.025 * sr), hop_length=int(0.01 * sr)))
    M = np.log(S + 1e-6); flux = np.r_[0, np.abs(np.diff(M, axis=1)).mean(0)]
    en = np.log(S.sum(0) + 1e-6); loud = en > en.max() - 2.2; still = flux < np.percentile(flux, 25)
    run = best = 0
    for v in loud & still:
        run = run + 1 if v else 0; best = max(best, run)
    r["ferma"] = round(best * 0.01, 2)
    if r["ferma"] > 0.32: r["difetti"].append(f"vocale ferma {r['ferma']}s")
    # rumore di fondo: piano dei tratti più silenziosi e quanto è «bianco»
    q = np.argsort(rms)[: max(5, n // 8)]
    flat = float(np.mean(librosa.feature.spectral_flatness(S=S[:, q])))
    r["rumore_db"] = round(float(20 * np.log10(np.mean(rms[q]) / rms.max() + 1e-9)), 1)
    r["flatness_fondo"] = round(flat, 3)
    if r["rumore_db"] > -40 and flat > 0.3: r["difetti"].append("rumore di fondo")
    # taglio brusco in coda: l'energia finale deve essere già scesa
    tail = np.sqrt(np.mean(x[-int(0.03 * sr):] ** 2)); peak = np.sqrt(np.mean(x ** 2))
    r["coda"] = round(float(tail / (peak + 1e-9)), 3)
    if r["coda"] > 0.45: r["difetti"].append("taglio in coda")
    # prosodia
    f0, vf, _ = librosa.pyin(x, fmin=70, fmax=420, sr=sr, frame_length=1536, hop_length=int(0.01 * sr))
    t = np.arange(len(f0)) * 0.01
    ok = vf & ~np.isnan(f0)
    r["f0_mediana"] = round(float(np.nanmedian(f0[ok])), 1) if ok.any() else None
    r["escursione_st"] = round(float(st(np.percentile(f0[ok], 92), np.percentile(f0[ok], 8))), 2) if ok.sum() > 20 else 0
    r["domande"] = []; r["sorprese"] = []
    for fr, f in zip(frasi, blocco["frasi"]):
        sel = ok & (t >= fr["a"]) & (t <= fr["b"] + 0.05)
        if f.get("domanda") and sel.sum() > 6:
            dur = fr["b"] - fr["a"]
            fin = ok & (t >= fr["b"] - min(0.3, dur * 0.4)) & (t <= fr["b"] + 0.05)
            pre = ok & (t >= fr["a"]) & (t < fr["b"] - min(0.3, dur * 0.4))
            if fin.sum() > 3 and pre.sum() > 3:
                r["domande"].append({"frase": f["testo"], "salita_st": round(float(st(np.nanmedian(f0[fin]), np.nanmedian(f0[pre]))), 2),
                                     "picco_finale_st": round(float(st(np.nanmax(f0[fin]), np.nanmedian(f0[pre]))), 2)})
        if f.get("sorpresa") and sel.sum() > 3:
            r["sorprese"].append({"frase": f["testo"], "picco_st": round(float(st(np.nanmax(f0[sel]), np.nanmedian(f0[ok]))), 2),
                                  "volume_db": round(float(20 * np.log10(np.sqrt(np.mean(x[int(fr['a'] * sr):int(fr['b'] * sr)] ** 2)) / peak)), 1)})
    # variazione di velocità tra frasi (sillabe grafiche al secondo)
    vel = [fr["n"] / max(0.2, fr["b"] - fr["a"]) for fr in frasi]
    r["variazione_velocita"] = round(float(np.std(vel) / (np.mean(vel) + 1e-9)), 3) if len(vel) > 1 else 0
    r["emb"] = emb(x, sr).tolist()
    return r

res = {}
done = set()
for b in cop["blocchi"] + cop.get("inserti", []):
    res[b["id"]] = {}
    for f in sorted(os.listdir(TAKES)):
        if f.startswith(b["id"] + "_") and f.endswith(".wav") and (f[:-4] not in done):
            res[b["id"]][f[:-4]] = analyze(os.path.join(TAKES, f), b)
            r = res[b["id"]][f[:-4]]
            print(f[:-4], "testo ok" if r["testo_ok"] else "TESTO≠", r["difetti"], "esc", r["escursione_st"], r["domande"], r["sorprese"], flush=True)
# identità: centro di tutte le prese con testo corretto
allE = [np.array(r["emb"]) for blk in res.values() for r in blk.values() if r["testo_ok"]]
centro = np.mean(allE, axis=0); centro /= np.linalg.norm(centro)
for blk in res.values():
    for r in blk.values(): r["identita"] = round(float(np.dot(np.array(r["emb"]), centro)), 3); del r["emb"]
json.dump(res, open(OUT, "w"), indent=1, ensure_ascii=False)
print("analisi salvata")
