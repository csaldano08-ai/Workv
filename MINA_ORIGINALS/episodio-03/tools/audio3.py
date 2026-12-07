"""
Colonna sonora dell'EP03 «Il frigo pieno» con la configurazione audio approvata (EP01/EP02): stessi strumenti
sintetizzati (piano elettrico FM, pad, basso, corda pizzicata, glockenspiel del tema di Mina, cassa), stessa linea
temporale delle immagini (build/timeline.json, 100 BPM), stesso ducking sotto la voce e stessa stanza.

Differenze volute per l'EP03 (regole permanenti del brief):
- nessun rumore bianco: niente charleston, shaker, clap o rullante a rumore; il ritmo lo tengono cassa, un legnetto
  tonale (sinusoidi, nessun rumore) e la corda pizzicata;
- nessun effetto ripetitivo: quattro effetti in tutto, ognuno diverso e motivato da un'azione in scena;
- livelli più bassi preferiti dall'utente: musica 0,28, effetti 0,45; mix a −14 LUFS integrati, picco vero ≤ −1,5 dBTP.

    python audio3.py <timeline.json> <narratore.wav> <cartella uscita>

Uscite: musica.wav, effetti.wav, voce.wav (stems), mix.wav e effetti.json.
"""
import json
import os
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, lfilter, sosfilt, resample_poly

TL, VOCE, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(OUT, exist_ok=True)
tl = json.load(open(TL))
SR = 48000
DUR = tl["DUR"]
N = int(DUR * SR) + SR
BEAT, BAR = tl["BEAT"], tl["BAR"]
rng = np.random.default_rng(7)
T = {s["id"]: s["t0"] for s in tl["SHOTS"]}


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


# ─────────────────────────────── musica ───────────────────────────────
FMAJ7 = [53, 57, 60, 64]
DM7 = [50, 53, 57, 60]
BBMAJ7 = [46, 50, 53, 57]
C = [48, 52, 55, 60]
GM7 = [43, 50, 53, 58]
C7SUS = [48, 53, 55, 58]
AM7 = [45, 52, 55, 60]
MINA_THEME = [(0, 72), (0.5, 76), (1, 79), (1.5, 77), (2, 84)]
mus = buf()


def chord_at(t0, ch, style, vel=1.0, beats=4):
    """Un accordo per `beats` tempi a partire da t0 (secondi), nello stile indicato."""
    root = ch[0] - 12
    L = beats * BEAT
    if style == "groove":  # piano elettrico in levare, basso, corda pizzicata a crome
        for b in np.arange(0.5, beats, 1.0):
            for k, m in enumerate(ch):
                put(mus, ep(m + 12, BEAT * 0.45, 0.16 * vel), t0 + b * BEAT + k * 0.004, pan=-0.2 + 0.13 * k)
        put(mus, bass(root, BEAT * 0.9, 0.8 * vel), t0)
        if beats >= 2:
            put(mus, bass(root, BEAT * 0.4, 0.6 * vel), t0 + 1.5 * BEAT)
        if beats >= 3:
            put(mus, bass(root + 7, BEAT * 0.9, 0.6 * vel), t0 + 2 * BEAT)
        if beats >= 4:
            put(mus, bass(root + 12, BEAT * 0.4, 0.5 * vel), t0 + 3.5 * BEAT)
        for i in range(int(beats * 2)):
            m = ch[(i * 2 + (i // 4)) % 4] + 24
            put(mus, pluck(m, 0.35, 0.13 * vel, 0.6), t0 + i * BEAT / 2, pan=0.35 if i % 2 else -0.35)
    elif style == "arp16":  # la ricerca frenetica: semicrome che salgono
        for k, m in enumerate(ch):
            put(mus, ep(m + 12, L * 0.9, 0.12 * vel), t0 + k * 0.006, pan=-0.2 + 0.13 * k)
        put(mus, bass(root, L * 0.95, 0.7 * vel), t0)
        for i in range(int(beats * 4)):
            m = ch[i % 4] + 24 + (12 if i % 8 >= 4 else 0)
            put(mus, pluck(m, 0.25, (0.08 + 0.06 * i / (beats * 4)) * vel, 0.7), t0 + i * BEAT / 4, pan=0.4 if i % 2 else -0.4)
    elif style == "pad":
        for k, m in enumerate(ch):
            put(mus, pad(m + 12, L, 0.3 * vel), t0, pan=-0.3 + 0.2 * k)
        put(mus, ep(ch[1] + 24, BEAT * 1.5, 0.09 * vel), t0 + 0.5 * BEAT, pan=0.3)
        if beats >= 3:
            put(mus, ep(ch[3] + 12, BEAT * 1.5, 0.08 * vel), t0 + 2.5 * BEAT, pan=-0.3)
        put(mus, bass(root, L, 0.45 * vel), t0)


def drums_at(t0, style, vel=1.0, beats=4):
    if style == "groove":
        for b in range(beats):
            if b % 2 == 0:
                put(mus, kick(0.8 * vel), t0 + b * BEAT)
            else:
                put(mus, wood(0.22 * vel), t0 + b * BEAT, pan=0.1)
        if beats >= 3:
            put(mus, kick(0.4 * vel), t0 + 2.5 * BEAT)
    elif style == "light":
        put(mus, kick(0.6 * vel), t0)
        if beats >= 3:
            put(mus, kick(0.4 * vel), t0 + 2 * BEAT)
        for b in range(1, beats, 2):
            put(mus, wood(0.12 * vel, 1040), t0 + b * BEAT + BEAT / 2, pan=0.35)


def gate(t0, t1, fade=0.06):
    """Silenzio vero nella musica tra t0 e t1 (con sfumatura breve prima di t0)."""
    a, b, f = int(t0 * SR), int(t1 * SR), int(fade * SR)
    mus[a - f : a] *= np.linspace(1, 0, f)[:, None]
    mus[a:b] = 0


# Scena 1 — aggancio immediato: groove ironico, «indeciso» (re minore → si bemolle), già dal primo fotogramma.
chord_at(0, DM7, "groove", 0.85)
drums_at(0, "light", 0.7)
chord_at(BAR, BBMAJ7, "groove", 0.9)
drums_at(BAR, "groove", 0.75)
# Scena 2 — la ricerca: semicrome sempre più fitte (cerca, mancano).
chord_at(2 * BAR, GM7, "arp16", 1.0)
drums_at(2 * BAR, "groove", 0.85)
chord_at(3 * BAR, C7SUS, "arp16", 1.05, beats=1)  # fino a «guarda»
# «guarda»: la musica si ferma sullo sguardo impassibile al frigo pieno; resta una nota di basso.
# «altra»: riparte più fitta e più alta; «stanco»: si spegne di nuovo (silenzio, la testa sullo sportello).
chord_at(T["altra"], [c + 2 for c in GM7], "arp16", 1.1, beats=3)
drums_at(T["altra"], "groove", 0.9, beats=3)
gate(T["guarda"], T["altra"])
gate(T["stanco"], T["idea"], fade=0.12)
put(mus, bass(38, BEAT * 1.2, 0.5), T["guarda"])
for k, m in enumerate(GM7):
    put(mus, pad(m + 12, BEAT * 1.0, 0.13, rel=0.5), T["stanco"] + 0.05, pan=-0.3 + 0.2 * k)
# Scena 3 — l'idea: l'accordo si apre (fa maggiore); il tema di Mina quando compare l'app.
chord_at(T["idea"], FMAJ7, "pad", 0.7, beats=2)
chord_at(T["oggi"], FMAJ7, "pad", 0.8, beats=3)
for bt, m in MINA_THEME:
    put(mus, glock(m, 1.4, 0.28), T["oggi"] + 0.05 + bt * BEAT, pan=0.15)
chord_at(T["oggi"] + 3 * BEAT, AM7, "pad", 0.75, beats=3)
# app e frigo: groove ordinato e sicuro (la stessa formula della scena 1, ora in maggiore)
t, i = T["oggi"] + 6 * BEAT, 0  # 16,2 s → fino alla chiusura dello sportello
while t < T["piatto"] - 0.1:
    beats = min(4, round((T["piatto"] - t) / BEAT))
    chord_at(t, [BBMAJ7, C, FMAJ7][i % 3], "groove", 0.85, beats=beats)
    drums_at(t, "light", 0.85, beats=beats)
    t += beats * BEAT
    i += 1
# Scena 4 — mangia tranquillo: pad caldo, corda leggera, poi dominante che risolve sulla chiusura.
chord_at(T["piatto"], FMAJ7, "pad", 0.8, beats=4)
chord_at(T["piatto"] + BAR, BBMAJ7, "pad", 0.75, beats=round((T["finale"] - T["piatto"] - BAR) / BEAT) - 1)
put(mus, pad(C[0] + 12, BEAT, 0.12, rel=0.4), T["finale"] - BEAT)
for i, m in enumerate([69, 72, 74, 77, 76, 72]):
    put(mus, pluck(m, 0.5, 0.09, 0.4), T["mangia"] + 0.3 + i * BEAT * 0.75, pan=0.25)
# Chiusura: tema di Mina e accordo finale (come EP02).
for k, m in enumerate(FMAJ7):
    put(mus, pad(m + 12, BAR * 1.2, 0.32), T["finale"], pan=-0.3 + 0.2 * k)
    put(mus, ep(m + 12, BAR, 0.1), T["finale"] + k * 0.012, pan=-0.2 + 0.13 * k)
put(mus, bass(41, BAR * 1.2, 0.45), T["finale"])
for bt, m in MINA_THEME:
    put(mus, glock(m + 12, 1.5, 0.2), T["finale"] + 0.3 + bt * BEAT, pan=0.2)
endi = int(DUR * SR)
f = int(0.5 * SR)
mus[endi - f : endi] *= np.linspace(1, 0, f)[:, None]
mus[endi:] = 0

# ─────────────────────────────── effetti: quattro, diversi, motivati ───────────────────────────────
fx = buf()


def seal(vel=0.35, f=700):
    """Guarnizione del frigo che si stacca: un piccolo «tac» sordo (solo basse frequenze)."""
    x = tt(0.09)
    return ((lp(rng.uniform(-1, 1, len(x)), f, 4) * 2 + np.sin(2 * np.pi * 140 * x)) * np.exp(-x * 45) * vel).astype(np.float32)


def tray(vel=0.2, f=420):
    """Vaschetta sollevata dal ripiano di vetro: tocco breve e sordo."""
    x = tt(0.07)
    body = np.sin(2 * np.pi * f * x) * np.exp(-x * 70)
    knock = lp(rng.uniform(-1, 1, len(x)), 900, 4) * np.exp(-x * 80)
    return ((body * 0.5 + knock * 1.6) * vel).astype(np.float32)


def door(vel=0.5):
    """Sportello che si chiude: colpo pieno e basso, con il risucchio della guarnizione."""
    x = tt(0.3)
    body = np.sin(2 * np.pi * 62 * x) * np.exp(-x * 16) + 0.5 * np.sin(2 * np.pi * 118 * x) * np.exp(-x * 26)
    knock = lp(rng.uniform(-1, 1, len(x)), 380, 4) * np.exp(-x * 40)
    return ((body * 0.8 + knock * 2.4) * vel).astype(np.float32)


EFFETTI = [
    (T["apre"] + 0.03, seal(0.32), "guarnizione dello sportello che si apre"),
    (T["prende"] + 0.34, tray(0.2, 420), "vaschetta della salsiccia sollevata"),
    (T["prende"] + 0.60, tray(0.15, 560), "vaschetta dei funghi sollevata"),
    (T["prende"] + 1.60, door(0.5), "sportello che si chiude"),
]
for t0, x, _ in EFFETTI:
    put(fx, x, t0, pan=0.05)

# ─────────────────────────────── voce (la traccia del narratore, già posata) ───────────────────────────────
a, sr0 = sf.read(VOCE, dtype="float32")
if a.ndim > 1:
    a = a.mean(1)
if sr0 != SR:
    from math import gcd
    g_ = gcd(SR, sr0)
    a = resample_poly(a, SR // g_, sr0 // g_).astype(np.float32)
vo = buf()
n_ = min(N, len(a))
vo[:n_, 0] = a[:n_]
vo[:n_, 1] = a[:n_]
env_ = np.abs(a)
thr = 0.2 * np.percentile(env_, 99)
vo *= 0.085 / (np.sqrt(np.mean(a[env_ > thr] ** 2)) + 1e-9)

# ─────────────────────────────── mix (come EP01/EP02) ───────────────────────────────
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
MUS_GAIN = float(os.environ.get("MUS_GAIN", "0.28"))
FX_GAIN = float(os.environ.get("FX_GAIN", "0.45"))
end = int(DUR * SR)
pre = (mus_d * MUS_GAIN + fx_d * FX_GAIN + vo_r * 1.15)[:end]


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


TARGET = float(os.environ.get("LUFS", "-14"))
CEIL = 10 ** (-1.6 / 20)
g = 10 ** ((TARGET - lufs(pre)) / 20)
for _ in range(4):  # guadagno → limitatore morbido → misura, finché la sonorità integrata è sul bersaglio
    mix = np.tanh(pre * g / CEIL) * CEIL
    g *= 10 ** ((TARGET - lufs(mix)) / 20)
mix = np.tanh(pre * g / CEIL) * CEIL
for name, x in [("musica", mus[:end]), ("effetti", fx[:end]), ("voce", vo[:end]), ("mix", mix)]:
    sf.write(os.path.join(OUT, f"{name}.wav"), x.astype(np.float32), SR, subtype="PCM_24")
json.dump([{"t": round(t0, 3), "effetto": d} for t0, _, d in EFFETTI], open(os.path.join(OUT, "effetti.json"), "w"), indent=1, ensure_ascii=False)
print(f"durata {DUR} s | sonorità {lufs(mix):.2f} LUFS | picco vero {true_peak(mix):.2f} dBTP | guadagno {20 * np.log10(g):.1f} dB")
