"""
Analisi delle prese «intere» della V7: trascrizione con tempi (Whisper), confronto con il copione, tempi di ogni
frase e ogni pausa, identità vocale lungo tutto il racconto (WavLM-SV su finestre di 3 s: una sola persona deve
restare sopra la soglia), qualità (vocali ferme, rumore di fondo, taglio in coda).
    python analizza_v7.py <copione_v7.json> <cartella prese> <uscita.json>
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
    return re.findall(r"[a-z0-9]+", s)
def emb(x, sr):
    y = resample_poly(x, 16000, sr).astype(np.float32)
    with torch.no_grad(): e = sv(**fe(y, sampling_rate=16000, return_tensors="pt")).embeddings
    return torch.nn.functional.normalize(e, dim=-1)[0].numpy()
ref = [(b["id"], w) for b in cop["blocchi"] for w in norm(b["testo"])]
res = {}
for f in sorted(os.listdir(TAKES)):
    if not f.endswith(".wav"): continue
    x, sr = sf.read(os.path.join(TAKES, f), dtype="float32"); x = x.mean(1) if x.ndim > 1 else x
    x16 = resample_poly(np.concatenate([np.zeros(sr // 2, np.float32), x, np.zeros(sr // 2, np.float32)]), 16000, sr).astype(np.float32)
    segs, _ = wh.transcribe(x16, language="it", word_timestamps=True, beam_size=5, condition_on_previous_text=False)
    tok = [(t, w.start - 0.5, w.end - 0.5) for s in segs for w in s.words for t in norm(w.word)]
    hyp = [t for t, _, _ in tok]
    r = {"durata": round(len(x) / sr, 2), "testo": " ".join(hyp), "difetti": []}
    r["testo_ok"] = hyp == [w for _, w in ref]
    # distanza parola per parola (per leggere dove sbaglia)
    R = [w for _, w in ref]; D = np.zeros((len(R) + 1, len(hyp) + 1), int); D[:, 0] = range(len(R) + 1); D[0, :] = range(len(hyp) + 1)
    for i in range(1, len(R) + 1):
        for j in range(1, len(hyp) + 1): D[i, j] = min(D[i-1, j] + 1, D[i, j-1] + 1, D[i-1, j-1] + (R[i-1] != hyp[j-1]))
    r["wer"] = round(float(D[-1, -1] / len(R)), 3)
    if r["testo_ok"]:
        k = 0; blocchi = {}
        for b in cop["blocchi"]:
            n = len(norm(b["testo"])); seg = tok[k:k + n]; k += n
            blocchi[b["id"]] = {"a": float(seg[0][1]), "b": float(seg[-1][2])}
            # frasi del blocco
            fr = []; kk = k - n
            for f_ in b["frasi"]:
                m = len(norm(f_["testo"])); s2 = tok[kk:kk + m]; kk += m
                fr.append({"testo": f_["testo"], "a": float(s2[0][1]), "b": float(s2[-1][2])})
            blocchi[b["id"]]["frasi"] = fr
        r["blocchi"] = blocchi
        r["pause_tra_blocchi"] = {f"{a}->{b}": round(blocchi[b]["a"] - blocchi[a]["b"], 2) for a, b in zip(list(blocchi)[:-1], list(blocchi)[1:])}
    # identità lungo il racconto: finestre di 3 s, passo 1,5 s, contro il centro della stessa presa
    win = int(3 * sr); hop = int(1.5 * sr); E = []
    for i in range(0, max(1, len(x) - win), hop):
        seg = x[i:i + win]
        if np.sqrt(np.mean(seg ** 2)) > 0.01: E.append((i / sr, emb(seg, sr)))
    C = np.mean([e for _, e in E], axis=0); C /= np.linalg.norm(C)
    sims = [float(np.dot(e, C)) for _, e in E]
    r["identita_min"] = round(min(sims), 3); r["identita_media"] = round(float(np.mean(sims)), 3)
    r["identita_finestre"] = [(round(t, 1), round(s, 3)) for (t, _), s in zip(E, sims)]
    # difetti
    lungh = [(e - s) / len(w) for w, s, e in tok if len(w) >= 4]
    r["lenta"] = round(max(lungh, default=0), 3)
    if r["lenta"] > 0.24: r["difetti"].append(f"parola lenta {r['lenta']}")
    S_ = np.abs(librosa.stft(x, n_fft=int(0.025 * sr), hop_length=int(0.01 * sr)))
    M = np.log(S_ + 1e-6); flux = np.r_[0, np.abs(np.diff(M, axis=1)).mean(0)]
    en = np.log(S_.sum(0) + 1e-6); run = best = 0
    for v in (en > en.max() - 2.2) & (flux < np.percentile(flux, 25)):
        run = run + 1 if v else 0; best = max(best, run)
    r["ferma"] = round(best * 0.01, 2)
    if r["ferma"] > 0.32: r["difetti"].append(f"vocale ferma {r['ferma']}s")
    rms = np.array([np.sqrt(np.mean(x[i:i + int(0.01 * sr)] ** 2) + 1e-12) for i in range(0, len(x) - int(0.01 * sr), int(0.01 * sr))])
    q = np.argsort(rms)[: max(5, len(rms) // 8)]
    flat = float(np.mean(librosa.feature.spectral_flatness(S=S_[:, q[q < S_.shape[1]]])))
    r["rumore_db"] = round(float(20 * np.log10(np.mean(rms[q]) / rms.max() + 1e-9)), 1); r["flatness_fondo"] = round(flat, 3)
    if r["rumore_db"] > -40 and flat > 0.3: r["difetti"].append("rumore di fondo")
    tail = np.sqrt(np.mean(x[-int(0.03 * sr):] ** 2)); r["coda"] = round(float(tail / (np.sqrt(np.mean(x ** 2)) + 1e-9)), 3)
    if r["coda"] > 0.45: r["difetti"].append("taglio in coda")
    f0, vf, _ = librosa.pyin(x, fmin=70, fmax=420, sr=sr, frame_length=1536, hop_length=int(0.01 * sr))
    ok = vf & ~np.isnan(f0)
    r["escursione_st"] = round(float(12 * np.log2(np.percentile(f0[ok], 92) / np.percentile(f0[ok], 8))), 2) if ok.sum() > 20 else 0
    res[f[:-4]] = r
    print(f[:-4], "testo_ok", r["testo_ok"], "wer", r["wer"], "durata", r["durata"], "identità min/media", r["identita_min"], r["identita_media"], r["difetti"], flush=True)
    if r["testo_ok"]: print("   pause:", r["pause_tra_blocchi"], flush=True)
json.dump(res, open(OUT, "w"), indent=1, ensure_ascii=False)
print("analisi salvata")
