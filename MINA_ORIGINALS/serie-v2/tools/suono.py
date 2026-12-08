"""
Suono della serie V2: gli strumenti approvati (EP01–EP03: piano elettrico FM, pad, basso, corda pizzicata,
glockenspiel del tema di Mina, cassa, legnetto tonale; nessun rumore bianco), la traccia della voce posata dalle prese
intere, il mix (ducking sotto la voce, stanza, −14 LUFS integrati, picco vero ≤ −1,5 dBTP) e le misure.
Ogni episodio importa questo modulo e scrive solo la propria partitura e i propri effetti.
"""
import json
import os
import re

import numpy as np
import soundfile as sf
from scipy.signal import butter, lfilter, sosfilt, resample_poly

SR = 48000
BPM = 100
BEAT = 60 / BPM
BAR = 4 * BEAT
rng = np.random.default_rng(7)
N = 0
# variante di voce (es. MINA_VOCE=giuseppe): legge VOCE_G dal timeline, le prese da voce/prese_<variante>,
# scrive gli stem in audio/<variante>/. Senza variabile: voce V7 approvata.
VAR = os.environ.get("MINA_VOCE", "")


def leggi_timeline(path):
    """Inquadrature ([id, durata]) e voce (VOCE) dal timeline.js dell'episodio: una sola fonte per immagini e suono."""
    s = open(path, encoding="utf-8").read()
    shots = re.findall(r"\[\s*'([a-zA-Z0-9_]+)'\s*,\s*([0-9.]+)\s*[,\]]", s.split("export const VOCE")[0])
    T, t = {}, 0.0
    for sid, dur in shots:
        T[sid] = round(t, 4)
        t += float(dur)
    voce = []
    m = re.search(r"export const VOCE%s = \[(.*?)\];" % ("_G" if VAR else ""), s, re.S)
    if m:
        for x in re.finditer(r"\{([^}]*)\}", m.group(1)):
            kv = dict(re.findall(r"(\w+):\s*'?([^,']+)'?", x.group(1)))
            voce.append({"id": kv["id"], "file": kv["file"], "a": float(kv["a"]), "b": float(kv["b"]), "da": float(kv["da"])})
    return T, round(t, 4), voce


def prepara(durata):
    """Imposta la lunghezza dei buffer (durata del video + 1 s)."""
    global N
    N = int(durata * SR) + SR


def traccia_voce(voce, cartella, durata):
    """Posa le prese intere nel montaggio (ritaglio [a, b] dal file, inizio a `da`), sfumature di 15 ms ai bordi."""
    if VAR:
        cartella = os.path.normpath(cartella) + "_" + VAR
    out = np.zeros(int(durata * SR) + SR, np.float32)
    for v in voce:
        x, sr0 = sf.read(os.path.join(cartella, v["file"]), dtype="float32")
        if x.ndim > 1:
            x = x.mean(1)
        if sr0 != SR:
            from math import gcd
            g_ = gcd(SR, sr0)
            x = resample_poly(x, SR // g_, sr0 // g_).astype(np.float32)
        seg = x[int(v["a"] * SR): int(v["b"] * SR)].copy()
        f = int(0.015 * SR)
        seg[:f] *= np.linspace(0, 1, f)
        seg[-f:] *= np.linspace(1, 0, f)
        i = int(round(v["da"] * SR))
        out[i: i + len(seg)] += seg[: len(out) - i]
    return out


def buf():
    return np.zeros((N, 2), np.float32)


def put(dst, x, t, gain=1.0, pan=0.0):
    i = int(round(t * SR))
    if i >= N:
        return
    if x.ndim == 1:
        l = np.cos((pan + 1) * np.pi / 4)
        r = np.sin((pan + 1) * np.pi / 4)
        x = np.stack([x * l, x * r], 1)
    if i < 0:
        x = x[-i:]
        i = 0
    j = min(N, i + len(x))
    dst[i:j] += (x[: j - i] * gain).astype(np.float32)


def env(n, a=0.005, d=0.3, s=0.0, r=0.05, hold=None):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4))
    if hold is None:
        e = e * np.exp(-np.maximum(0, t - a) / max(d, 1e-4))
    else:
        rel = np.clip((t - hold) / r, 0, 1)
        e = e * (s + (1 - s) * np.exp(-np.maximum(0, t - a) / d)) * (1 - rel)
    return e


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], btype="band", fs=SR, output="sos"), x)


def lp(x, f, order=2):
    return sosfilt(butter(order, f, btype="low", fs=SR, output="sos"), x)


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def tt(dur):
    return np.arange(int(dur * SR)) / SR


# ─────────────────────────────── strumenti (quelli approvati) ───────────────────────────────

def ep(m, dur, vel=0.6):
    """Piano elettrico (FM): campanella sull'attacco, corpo caldo."""
    t = tt(dur + 0.6)
    f = mtof(m)
    idx = 1.6 * np.exp(-t * 6) + 0.25
    x = np.sin(2 * np.pi * f * t + np.sin(2 * np.pi * f * t) * idx) + 0.12 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 3)
    e = env(len(t), 0.004, 1.2, hold=dur, r=0.25, s=0.25)
    return (x * e * vel * (1 + 0.04 * np.sin(2 * np.pi * 5 * t))).astype(np.float32)


def pad(m, dur, vel=0.25, rel=1.0):
    t = tt(dur + rel)
    f = mtof(m)
    x = sum(np.sin(2 * np.pi * f * d * t + p) for d, p in [(1, 0), (1.004, 1.3), (0.996, 2.1), (2.002, 0.4)])
    x = lp(x, 1800)
    e = np.minimum(1, t / 0.6) * (1 - np.clip((t - dur) / rel, 0, 1))
    return (x * e * vel * 0.3).astype(np.float32)


def bass(m, dur, vel=0.7):
    t = tt(dur + 0.1)
    f = mtof(m)
    x = np.tanh(1.6 * (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t)))
    return (x * env(len(t), 0.006, 0.5, hold=dur, r=0.06, s=0.55) * vel * 0.55).astype(np.float32)


def pluck(m, dur=0.5, vel=0.4, bright=0.5):
    """Corda pizzicata (Karplus–Strong): l'eccitazione è un impulso breve filtrato, poi la corda suona da sola."""
    f = mtof(m)
    n = int((dur + 0.3) * SR)
    p = max(2, int(SR / f))
    x = np.zeros(n)
    x[:p] = lp(rng.uniform(-1, 1, p), 2000 + 6000 * bright)
    a = 0.995 + 0.004 * bright
    den = np.zeros(p + 2)
    den[0], den[p], den[p + 1] = 1, -a / 2, -a / 2
    return (lfilter([1.0], den, x) * vel).astype(np.float32)


def glock(m, dur=1.2, vel=0.35):
    t = tt(dur)
    f = mtof(m)
    x = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6) + 0.15 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 12)
    return (x * np.exp(-t * 2.8) * np.minimum(1, t / 0.002) * vel).astype(np.float32)


def kick(vel=0.9):
    t = tt(0.45)
    f = 45 + 80 * np.exp(-t * 30)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7) * vel).astype(np.float32)


def wood(vel=0.3, f=820):
    """Legnetto tonale (al posto del rullante a rumore): due parziali inarmoniche, decadimento rapido."""
    t = tt(0.12)
    x = np.sin(2 * np.pi * f * t) + 0.45 * np.sin(2 * np.pi * f * 2.13 * t) * np.exp(-t * 40)
    return (x * np.exp(-t * 38) * np.minimum(1, t / 0.0015) * vel).astype(np.float32)


def lufs(x):
    """Sonorità integrata ITU-R BS.1770-4 (pesatura K, finestre di 400 ms al 75 %, soglie −70 LUFS e relativa −10 LU)."""
    sos = np.array([[1.53512485958697, -2.69169618940638, 1.19839281085285, 1.0, -1.69065929318241, 0.73248077421585],
                    [1.0, -2.0, 1.0, 1.0, -1.99004745483398, 0.99007225036621]])
    y = sosfilt(sos, x, axis=0)
    w, h = int(0.4 * SR), int(0.1 * SR)
    z = np.array([np.mean(y[i:i + w] ** 2, axis=0).sum() for i in range(0, len(y) - w, h)])
    l = -0.691 + 10 * np.log10(z + 1e-12)
    z1 = z[l > -70]
    rel = -0.691 + 10 * np.log10(z1.mean()) - 10
    return -0.691 + 10 * np.log10(z1[(-0.691 + 10 * np.log10(z1)) > rel].mean())


def true_peak(x):
    return 20 * np.log10(np.abs(resample_poly(x, 4, 1, axis=0)).max() + 1e-12)




def mixa(mus, fx, voce_mono, durata, cartella, effetti, MUS_GAIN=0.28, FX_GAIN=0.45, TARGET=-14.0):
    """Mix come EP01–EP03: voce a livello fisso, musica abbassata sotto la voce, stanza leggera, limitatore morbido."""
    vo = np.zeros((N, 2), np.float32)
    n_ = min(N, len(voce_mono))
    vo[:n_, 0] = voce_mono[:n_]
    vo[:n_, 1] = voce_mono[:n_]
    a = voce_mono
    env_ = np.abs(a)
    thr = 0.2 * np.percentile(env_[env_ > 0], 99)
    vo *= 0.085 / (np.sqrt(np.mean(a[env_ > thr] ** 2)) + 1e-9)
    vo_env = np.abs(vo).mean(1)
    k = int(0.05 * SR)
    vo_env = np.convolve(vo_env, np.ones(k) / k, mode="same")
    duck = 1 - 0.72 * np.clip(vo_env / 0.02, 0, 1)
    r = int(0.3 * SR)
    duck = np.convolve(duck, np.ones(r) / r, mode="same")
    mus_d = mus * duck[:, None]
    fx_d = fx * (1 - 0.4 * (1 - duck))[:, None]

    def room(x, mix=0.12):
        y = np.copy(x)
        for d, g in [(0.023, 0.5), (0.037, 0.4), (0.051, 0.33), (0.079, 0.25), (0.113, 0.18)]:
            s = int(d * SR)
            y[s:] += x[:-s] * g * mix * 3
        return y

    mus_d = room(mus_d, 0.1)
    fx_d = room(fx_d, 0.06)
    vo = vo + 0.41 * bp(vo, 2000, 5000).astype(np.float32)
    vo_r = room(vo, 0.04)
    end = int(durata * SR)
    pre = (mus_d * MUS_GAIN + fx_d * FX_GAIN + vo_r * 1.15)[:end]
    CEIL = 10 ** (-1.6 / 20)
    g = 10 ** ((TARGET - lufs(pre)) / 20)
    for _ in range(4):
        mix = np.tanh(pre * g / CEIL) * CEIL
        g *= 10 ** ((TARGET - lufs(mix)) / 20)
    mix = np.tanh(pre * g / CEIL) * CEIL
    if VAR:
        cartella = os.path.join(cartella, VAR)
    os.makedirs(cartella, exist_ok=True)
    # stem come entrano nel mix (dopo ducking, stanza e guadagni): la loro somma, prima del limitatore, è il mix
    for name, x in [("musica", mus_d[:end] * MUS_GAIN * g), ("effetti", fx_d[:end] * FX_GAIN * g),
                    ("voce", vo_r[:end] * 1.15 * g), ("mix", mix)]:
        sf.write(os.path.join(cartella, f"{name}.flac"), x.astype(np.float32), SR, subtype="PCM_24")
    json.dump([{"t": round(t0, 3), "effetto": d} for t0, _, d in effetti], open(os.path.join(cartella, "effetti.json"), "w"), indent=1, ensure_ascii=False)
    return {"durata": durata, "lufs": round(lufs(mix), 2), "picco_vero": round(true_peak(mix), 2), "guadagno_db": round(20 * np.log10(g), 1)}


def gate(mus, t0, t1, fade=0.06):
    """Silenzio vero nella musica tra t0 e t1 (con sfumatura breve prima di t0)."""
    a, b, f = int(t0 * SR), int(t1 * SR), int(fade * SR)
    mus[a - f: a] *= np.linspace(1, 0, f)[:, None]
    mus[a:b] = 0


def sfuma(mus, t0, t1):
    a, b = int(t0 * SR), int(t1 * SR)
    mus[a:b] *= np.linspace(1, 0, b - a)[:, None]
    mus[b:] = 0
