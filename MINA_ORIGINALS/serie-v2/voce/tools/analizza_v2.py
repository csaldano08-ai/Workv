"""Analisi delle prese della serie V2 (nessun ascolto: solo misure).
Per ogni presa: testo riconosciuto (Whisper) confrontato con la battuta, parole in più (istruzione di stile letta per
errore?), identità della voce rispetto al riferimento approvato (WavLM-SV), durata, velocità (sillabe/s), escursione
di intonazione (semitoni, pYIN), pause interne (VAD Silero), coda tagliata.
    python analizza_v2.py <copione.json> <riferimento.wav> <cartella prese> <uscita.json>"""
import glob, json, os, re, sys, unicodedata, difflib
import numpy as np, soundfile as sf, torch, librosa
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
from faster_whisper.vad import get_speech_timestamps, VadOptions
from transformers import AutoFeatureExtractor, WavLMForXVector

COP, REF, DIR, OUT = sys.argv[1:5]
cop = {b["id"]: b for b in json.load(open(COP))["blocchi"]}


def norm(s):
    s = unicodedata.normalize("NFKD", s.lower())
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.findall(r"[a-z0-9]+", s.replace("'", " ").replace("’", " "))


VOC = "aeiouy"


def sillabe(words):
    n = 0
    for w in words:
        n += max(1, len(re.findall(r"[aeiou]+", w)))
    return n


wh = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8")
fe = AutoFeatureExtractor.from_pretrained("microsoft/wavlm-base-plus-sv")
sv = WavLMForXVector.from_pretrained("microsoft/wavlm-base-plus-sv").eval()


def load(f):
    x, sr = sf.read(f, dtype="float32")
    return (x.mean(1) if x.ndim > 1 else x), sr


def emb(x, sr):
    y = resample_poly(x, 16000, sr).astype(np.float32)
    with torch.no_grad():
        e = sv(**fe(y, sampling_rate=16000, return_tensors="pt")).embeddings
    return torch.nn.functional.normalize(e, dim=-1)[0].numpy()


xr, srr = load(REF)
E_ref = emb(xr, srr)
out = json.load(open(OUT)) if os.path.exists(OUT) else {}
for f in sorted(glob.glob(os.path.join(DIR, "*.wav"))):
    name = os.path.basename(f)
    if name in out:
        continue
    bid = name.split("_")[0]
    if bid not in cop:
        continue
    x, sr = load(f)
    x16 = resample_poly(np.concatenate([np.zeros(sr // 2, np.float32), x, np.zeros(sr // 2, np.float32)]), 16000, sr).astype(np.float32)
    segs, _ = wh.transcribe(x16, language="it", word_timestamps=True, beam_size=5, condition_on_previous_text=False)
    tok = [(t, w.start - 0.5, w.end - 0.5) for s in segs for w in s.words for t in norm(w.word)]
    ref = norm(cop[bid]["testo"])
    hyp = [t for t, _, _ in tok]
    sm = difflib.SequenceMatcher(None, ref, hyp, autojunk=False)
    diffs = [(op, ref[a:b], hyp[c:d]) for op, a, b, c, d in sm.get_opcodes() if op != "equal"]
    # parlato: dal primo all'ultimo campione di voce (VAD)
    y = resample_poly(x, 16000, sr).astype(np.float32)
    y = y / (np.abs(y).max() + 1e-9) * 0.9
    ts = get_speech_timestamps(y, VadOptions(threshold=0.5, min_speech_duration_ms=120, min_silence_duration_ms=120, speech_pad_ms=30))
    a = ts[0]["start"] / 16000 if ts else 0
    b = ts[-1]["end"] / 16000 if ts else len(x) / sr
    pause = [round((ts[i + 1]["start"] - ts[i]["end"]) / 16000, 2) for i in range(len(ts) - 1)]
    parlato = sum(t["end"] - t["start"] for t in ts) / 16000
    # intonazione
    f0, vflag, _ = librosa.pyin(x, fmin=65, fmax=320, sr=sr, frame_length=2048, hop_length=256)
    f0 = f0[vflag & np.isfinite(f0)]
    if len(f0) > 10:
        st = 12 * np.log2(f0 / np.median(f0))
        esc = float(np.percentile(st, 95) - np.percentile(st, 5))
        med = float(np.median(f0))
        sd = float(np.std(st))
    else:
        esc = med = sd = 0.0
    tail = float(np.sqrt(np.mean(x[-int(0.03 * sr):] ** 2)) / (np.sqrt(np.mean(x ** 2)) + 1e-9))
    seg = x[int(a * sr):int(b * sr)]
    r = {
        "id": bid,
        "testo": " ".join(hyp),
        "esatto": not diffs,
        "diff": diffs,
        "durata": round(len(x) / sr, 2),
        "inizio": round(a, 2),
        "fine": round(b, 2),
        "pause": pause,
        "sill_s": round(sillabe(ref) / max(parlato, 0.1), 2),
        "escursione_st": round(esc, 2),
        "dev_st": round(sd, 2),
        "f0_med": round(med, 1),
        "id_ref": round(float(emb(seg, sr) @ E_ref), 3) if len(seg) > sr * 0.6 else None,
        "coda": round(tail, 3),
    }
    out[name] = r
    print(name, r["esatto"], r["testo"][:70], "| id", r["id_ref"], "esc", r["escursione_st"], "sill/s", r["sill_s"], "pause", r["pause"], flush=True)
    json.dump(out, open(OUT, "w"), indent=1, ensure_ascii=False)
