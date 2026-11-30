"""Analisi delle prese EP02: testo (Whisper, tollerante), tempi di ogni battuta, identità della voce di ogni battuta
rispetto al riferimento approvato (WavLM-SV), parole troppo lente, coda tagliata.
    python analizza_ep02.py <copione.json> <riferimento.wav> <presa.wav>... """
import json, re, sys, unicodedata, difflib
import numpy as np, soundfile as sf, torch
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
from transformers import AutoFeatureExtractor, WavLMForXVector
COP, REF, *TAKES = sys.argv[1:]
cop = json.load(open(COP))
def norm(s):
    s = unicodedata.normalize("NFKD", s.lower()); s = "".join(c for c in s if not unicodedata.combining(c))
    return re.findall(r"[a-z0-9]+", s.replace("'", " ").replace("’", " "))
wh = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8")
fe = AutoFeatureExtractor.from_pretrained("microsoft/wavlm-base-plus-sv"); sv = WavLMForXVector.from_pretrained("microsoft/wavlm-base-plus-sv").eval()
def load(f):
    x, sr = sf.read(f, dtype="float32"); return (x.mean(1) if x.ndim > 1 else x), sr
def emb(x, sr):
    y = resample_poly(x, 16000, sr).astype(np.float32)
    with torch.no_grad(): e = sv(**fe(y, sampling_rate=16000, return_tensors="pt")).embeddings
    return torch.nn.functional.normalize(e, dim=-1)[0].numpy()
xr, srr = load(REF); E_ref = emb(xr, srr)
ref = []; own = []
for b in cop["blocchi"]:
    for w in norm(b["testo"]): ref.append(w); own.append(b["id"])
out = {}
for f in TAKES:
    x, sr = load(f)
    x16 = resample_poly(np.concatenate([np.zeros(sr // 2, np.float32), x, np.zeros(sr // 2, np.float32)]), 16000, sr).astype(np.float32)
    segs, _ = wh.transcribe(x16, language="it", word_timestamps=True, beam_size=5, condition_on_previous_text=False)
    tok = [(t, w.start - 0.5, w.end - 0.5) for s in segs for w in s.words for t in norm(w.word)]
    hyp = [t for t, _, _ in tok]
    sm = difflib.SequenceMatcher(None, ref, hyp, autojunk=False)
    diffs = [(op, ref[a:b], hyp[c:d]) for op, a, b, c, d in sm.get_opcodes() if op != "equal"]
    mp = {}
    for a, b2, n in sm.get_matching_blocks():
        for k in range(n): mp[a + k] = b2 + k
    blk = {}
    for bid in dict.fromkeys(own):
        idx = [mp[i] for i, o in enumerate(own) if o == bid and i in mp]
        if not idx: continue
        a, b = tok[min(idx)][1], tok[max(idx)][2]
        seg = x[max(0, int(a * sr)):int(b * sr)]
        blk[bid] = {"a": round(a, 2), "b": round(b, 2), "dur": round(b - a, 2), "id_ref": round(float(emb(seg, sr) @ E_ref), 3) if len(seg) > sr * 0.8 else None}
    lenta = max([(e - s) / len(w) for w, s, e in tok if len(w) >= 4], default=0)
    tail = float(np.sqrt(np.mean(x[-int(0.03 * sr):] ** 2)) / (np.sqrt(np.mean(x ** 2)) + 1e-9))
    out[f] = {"durata": round(len(x) / sr, 2), "diff": diffs, "blocchi": blk, "id_intera": round(float(emb(x, sr) @ E_ref), 3), "lenta": round(lenta, 3), "coda": round(tail, 3)}
    print(f.split("/")[-1], "durata", out[f]["durata"], "id intera", out[f]["id_intera"], "lenta", out[f]["lenta"], "coda", out[f]["coda"])
    for d in diffs: print("   diff", d)
    for k, v in blk.items(): print("  ", k, v)
json.dump(out, open(TAKES[0].rsplit("/", 1)[0] + "/analisi.json", "w"), indent=1, ensure_ascii=False)
