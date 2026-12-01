"""
Colonna sonora dell'EP02 con la configurazione audio approvata dell'EP01: stessi strumenti sintetizzati
(piano elettrico FM, pad, basso, corda pizzicata, glockenspiel del tema di Mina, batteria leggera), stessa linea
temporale delle immagini (build/timeline.json, 100 BPM), stesso ducking e stesso mix (−14/−16 LUFS, picco ≤ −1 dBTP).

Differenze volute per l'EP02 (brief): pochi effetti, solo realistici e motivati (nessun «tin», nessun rumore
bianco, nessun fruscio, nessun effetto sulle spunte o sui tagli); percussioni metalliche ridotte.

    python audio2.py <timeline.json> <narratore.wav> <cartella uscita>

Uscite: musica.wav, effetti.wav, voce.wav (stems) e mix.wav.
"""
import json
import os
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, lfilter, sosfilt

TL, VOCE, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(OUT, exist_ok=True)
tl = json.load(open(TL))
SR = 48000
DUR = tl["DUR"]
N = int(DUR * SR) + SR
BEAT, BAR = tl["BEAT"], tl["BAR"]
rng = np.random.default_rng(7)


def at(bar, beat=0.0):
    return bar * BAR + beat * BEAT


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
    j = min(N, i + len(x))
    if i < 0:
        x = x[-i:]
        i = 0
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
    sos = butter(order, [lo, hi], btype="band", fs=SR, output="sos")
    return sosfilt(sos, x)


def lp(x, f, order=2):
    sos = butter(order, f, btype="low", fs=SR, output="sos")
    return sosfilt(sos, x)


def hp(x, f, order=2):
    sos = butter(order, f, btype="high", fs=SR, output="sos")
    return sosfilt(sos, x)


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def tt(dur):
    return np.arange(int(dur * SR)) / SR


# ─────────────────────────────── strumenti ───────────────────────────────

def ep(m, dur, vel=0.6):
    """Piano elettrico (FM): campanella sull'attacco, corpo caldo."""
    t = tt(dur + 0.6)
    f = mtof(m)
    idx = 1.6 * np.exp(-t * 6) + 0.25
    mod = np.sin(2 * np.pi * f * t) * idx
    x = np.sin(2 * np.pi * f * t + mod) + 0.12 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 3)
    e = env(len(t), 0.004, 1.2, hold=dur, r=0.25, s=0.25)
    return (x * e * vel * (1 + 0.04 * np.sin(2 * np.pi * 5 * t))).astype(np.float32)


def pad(m, dur, vel=0.25):
    t = tt(dur + 1.0)
    f = mtof(m)
    x = sum(np.sin(2 * np.pi * f * d * t + p) for d, p in [(1, 0), (1.004, 1.3), (0.996, 2.1), (2.002, 0.4)])
    x = lp(x, 1800)
    e = np.minimum(1, t / 0.6) * (1 - np.clip((t - dur) / 1.0, 0, 1))
    return (x * e * vel * 0.3).astype(np.float32)


def bass(m, dur, vel=0.7):
    t = tt(dur + 0.1)
    f = mtof(m)
    x = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t)
    x = np.tanh(1.6 * x)
    return (x * env(len(t), 0.006, 0.5, hold=dur, r=0.06, s=0.55) * vel * 0.55).astype(np.float32)


def pluck(m, dur=0.5, vel=0.4, bright=0.5):
    """Corda pizzicata (Karplus–Strong) come filtro a pettine: y[n] = x[n] + a·(y[n−p] + y[n−p−1]) / 2."""
    f = mtof(m)
    n = int((dur + 0.3) * SR)
    p = max(2, int(SR / f))
    x = np.zeros(n)
    x[:p] = lp(rng.uniform(-1, 1, p), 2000 + 6000 * bright)
    a = 0.995 + 0.004 * bright
    den = np.zeros(p + 2)
    den[0] = 1
    den[p] = -a / 2
    den[p + 1] = -a / 2
    y = lfilter([1.0], den, x)
    return (y * vel).astype(np.float32)


def glock(m, dur=1.2, vel=0.35):
    t = tt(dur)
    f = mtof(m)
    x = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6) + 0.15 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 12)
    return (x * np.exp(-t * 2.8) * np.minimum(1, t / 0.002) * vel).astype(np.float32)


def kick(vel=0.9):
    t = tt(0.45)
    f = 45 + 80 * np.exp(-t * 30)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) * np.exp(-t * 7) * vel).astype(np.float32)


def snare(vel=0.5, rim=False):
    t = tt(0.3)
    nz = bp(rng.uniform(-1, 1, len(t)), 1500 if rim else 900, 7000)
    tone = np.sin(2 * np.pi * (330 if rim else 190) * t) * np.exp(-t * 30)
    return ((nz * np.exp(-t * (40 if rim else 18)) * 0.7 + tone * 0.5) * vel).astype(np.float32)


def clap(vel=0.45):
    t = tt(0.35)
    nz = bp(rng.uniform(-1, 1, len(t)), 900, 5000)
    e = np.zeros(len(t))
    for k, d in enumerate([0, 0.011, 0.022]):
        i = int(d * SR)
        e[i:] += np.exp(-(t[: len(t) - i]) * (60 if k < 2 else 14))
    return (nz * e * vel * 0.6).astype(np.float32)


def hat(vel=0.25, open_=False):
    t = tt(0.25 if open_ else 0.06)
    nz = hp(rng.uniform(-1, 1, len(t)), 7000)
    return (nz * np.exp(-t * (14 if open_ else 70)) * vel).astype(np.float32)


def shaker(vel=0.18):
    t = tt(0.09)
    nz = bp(rng.uniform(-1, 1, len(t)), 3000, 9000)
    return (nz * np.sin(np.pi * np.minimum(1, t / 0.09)) * vel).astype(np.float32)


# ─────────────────────────────── musica ───────────────────────────────
# Accordi (note MIDI) per battuta. Fa maggiore: luminoso al mattino e in cucina, più scuro e sospeso la sera.
FMAJ7 = [53, 57, 60, 64]
DM7 = [50, 53, 57, 60]
BBMAJ7 = [46, 50, 53, 57]
C = [48, 52, 55, 60]
GM7 = [43, 50, 53, 58]
C7SUS = [48, 53, 55, 58]
AM7 = [45, 52, 55, 60]
PROG_DAY = [FMAJ7, DM7, BBMAJ7, C]
PROG_NIGHT = [DM7, BBMAJ7, GM7, C7SUS]

mus = buf()


def chord_bar(bar, ch, style, vel=1.0):
    t0 = at(bar)
    root = ch[0] - 12
    if style == "groove":
        for b in [0.5, 1.5, 2.5, 3.5]:
            for k, m in enumerate(ch):
                put(mus, ep(m + 12, BEAT * 0.45, 0.16 * vel), t0 + b * BEAT + k * 0.004, pan=-0.2 + 0.13 * k)
        put(mus, bass(root, BEAT * 0.9, 0.8 * vel), t0)
        put(mus, bass(root, BEAT * 0.4, 0.6 * vel), t0 + 1.5 * BEAT)
        put(mus, bass(root + 7, BEAT * 0.9, 0.6 * vel), t0 + 2 * BEAT)
        put(mus, bass(root + 12, BEAT * 0.4, 0.5 * vel), t0 + 3.5 * BEAT)
        for i in range(8):
            m = ch[(i * 2 + (i // 4)) % 4] + 24
            put(mus, pluck(m, 0.35, 0.13 * vel, 0.6), t0 + i * BEAT / 2, pan=0.35 if i % 2 else -0.35)
    elif style == "arp16":
        for k, m in enumerate(ch):
            put(mus, ep(m + 12, BAR * 0.9, 0.12 * vel), t0 + k * 0.006, pan=-0.2 + 0.13 * k)
        put(mus, bass(root, BAR * 0.95, 0.7 * vel), t0)
        for i in range(16):
            m = ch[i % 4] + 24 + (12 if i % 8 >= 4 else 0)
            put(mus, pluck(m, 0.25, (0.08 + 0.06 * i / 16) * vel, 0.7), t0 + i * BEAT / 4, pan=0.4 if i % 2 else -0.4)
    elif style == "pad":
        for k, m in enumerate(ch):
            put(mus, pad(m + 12, BAR, 0.3 * vel), t0, pan=-0.3 + 0.2 * k)
        put(mus, ep(ch[1] + 24, BEAT * 1.5, 0.09 * vel), t0 + 0.5 * BEAT, pan=0.3)
        put(mus, ep(ch[3] + 12, BEAT * 1.5, 0.08 * vel), t0 + 2.5 * BEAT, pan=-0.3)
        put(mus, bass(root, BAR, 0.45 * vel), t0)
    elif style == "tension":
        for k, m in enumerate(ch):
            put(mus, pad(m + 12, BAR, 0.22 * vel), t0, pan=-0.3 + 0.2 * k)
        put(mus, bass(38, BAR, 0.5 * vel), t0)
        for i in range(16):
            put(mus, hat(0.07 + 0.03 * (i % 4 == 0)), t0 + i * BEAT / 4, pan=0.5)
    elif style == "cook":
        for b in [0.5, 1.5, 2.5, 3.5]:
            for k, m in enumerate(ch):
                put(mus, ep(m + 12, BEAT * 0.4, 0.17 * vel), t0 + b * BEAT + k * 0.003, pan=-0.2 + 0.13 * k)
        for b in [0, 0.75, 1.5, 2, 2.75, 3.5]:
            put(mus, bass(root + (12 if b in (0.75, 2.75) else 0), BEAT * 0.35, 0.75 * vel), t0 + b * BEAT)
        riff = [0, 2, 3, 2, 1, 2, 3, 1]
        for i in range(8):
            put(mus, pluck(ch[riff[i]] + 24, 0.3, 0.14 * vel, 0.8), t0 + i * BEAT / 2, pan=0.3)


def drums_bar(bar, style, vel=1.0):
    t0 = at(bar)
    if style == "groove":
        for b in [0, 2]:
            put(mus, kick(0.8 * vel), t0 + b * BEAT)
        put(mus, kick(0.45 * vel), t0 + 2.5 * BEAT)
        for b in [1, 3]:
            put(mus, snare(0.33 * vel, rim=True), t0 + b * BEAT, pan=0.1)
        for i in range(8):
            put(mus, hat(0.16 * vel if i % 2 else 0.1 * vel), t0 + i * BEAT / 2, pan=0.4)
    elif style == "cook":
        for b in range(4):
            put(mus, kick(0.85 * vel), t0 + b * BEAT)
        for b in [1, 3]:
            put(mus, clap(0.5 * vel), t0 + b * BEAT, pan=-0.1)
        for i in range(16):
            put(mus, shaker(0.13 * vel + 0.05 * (i % 2)), t0 + i * BEAT / 4, pan=0.45)
        put(mus, hat(0.14 * vel, open_=True), t0 + 3.5 * BEAT, pan=0.4)
    elif style == "light":
        put(mus, kick(0.6 * vel), t0)
        put(mus, kick(0.4 * vel), t0 + 2 * BEAT)
        for i in range(8):
            put(mus, hat(0.1 * vel), t0 + i * BEAT / 2, pan=0.4)




# ─────────────────────────────── arrangiamento EP02 ───────────────────────────────
# Prima spesa: groove sicuro che cresce con l'accumulo (arpeggi, poi batteria piena sul carrello colmo).
# Cassa: la musica si assottiglia e si ferma quando il display completa il totale (silenzio vero fino all'«Ah!»).
# Casa: pad della sera, quasi fermo sul primo piano sconsolato. Svolta: accordo che si apre e tema di Mina sul piano
# vero. Seconda spesa: lo stesso groove, ordinato e regolare. Cucina: groove leggero. Chiusura: tema di Mina.
T = {s["id"]: s["t0"] for s in tl["SHOTS"]}
B = lambda t: t / BAR  # secondi → battute

chord_bar(0, PROG_DAY[0], "pad", 0.7)
drums_bar(0.5, "light", 0.5)
for i, b in enumerate([1, 2]):
    chord_bar(b, PROG_DAY[i + 1], "groove", 0.85)
    drums_bar(b, "light", 0.8)
chord_bar(3, PROG_DAY[3], "groove", 0.95)
drums_bar(3, "groove", 0.8)
chord_bar(4, PROG_DAY[0], "groove", 1.0)
drums_bar(4, "groove", 0.9)
chord_bar(5, PROG_DAY[1], "arp16", 1.0)
drums_bar(5, "groove", 1.0)
chord_bar(6, PROG_DAY[2], "arp16", 1.1)
drums_bar(6, "cook", 0.85)
# cassa: solo pad e basso, poi stop netto un attimo prima del totale completo
chord_bar(7, C, "pad", 0.8)
chord_bar(8, GM7, "pad", 0.6)
stop = T["display"] + 0.95  # il totale si completa a 0,95 s dall'inizio del dettaglio del display
cut = int(stop * SR)
fade = int(0.06 * SR)
mus[cut - fade : cut] *= np.linspace(1, 0, fade)[:, None]
mus[cut:] = 0
# dopo l'«Ah!»: una nota bassa e un pad che rientra piano (ironia contenuta, niente colpi)
put(mus, bass(41, BEAT * 2, 0.45), T["incredulo"])
for k, m in enumerate(DM7):
    put(mus, pad(m + 12, BAR * 0.8, 0.22), T["incredulo"] + 0.1, pan=-0.3 + 0.2 * k)
# casa, la sera
for i, t0 in enumerate([T["borsa"], T["borsa"] + BAR, T["borsa"] + 2 * BAR]):
    chord_bar(B(t0), PROG_NIGHT[i % 4], "pad", 0.85)
for k, m in enumerate(GM7):
    put(mus, pad(m + 12, T["solleva"] - T["sconsolato"] + 0.4, 0.2), T["sconsolato"] - 0.3, pan=-0.3 + 0.2 * k)
# svolta: accordo che si apre e il tema di Mina sul piano vero
MINA_THEME = [(0, 72), (0.5, 76), (1, 79), (1.5, 77), (2, 84)]
chord_bar(B(T["solleva"]), FMAJ7, "pad", 0.8)
for bt, m in MINA_THEME:
    put(mus, glock(m, 1.4, 0.3), T["settimana"] + 0.2 + bt * BEAT, pan=0.15)
chord_bar(B(T["settimana"]) + 0.25, AM7, "pad", 0.8)
# seconda spesa: groove ordinato
t = T["lista2"]
i = 0
while t < T["piano"] - 0.1:
    chord_bar(B(t), PROG_DAY[i % 4], "groove", 0.9)
    drums_bar(B(t), "light", 0.9)
    t += BAR
    i += 1
# cucina e tavola: groove leggero
t = T["piano"]
i = 0
while t < T["finale"] - 0.1:
    chord_bar(B(t), [FMAJ7, C][i % 2], "cook", 0.75)
    drums_bar(B(t), "light", 0.8)
    t += BAR
    i += 1
# chiusura: tema di Mina e accordo finale
for k, m in enumerate(FMAJ7):
    put(mus, pad(m + 12, BAR * 1.2, 0.32), T["finale"], pan=-0.3 + 0.2 * k)
    put(mus, ep(m + 12, BAR, 0.1), T["finale"] + k * 0.012, pan=-0.2 + 0.13 * k)
put(mus, bass(41, BAR * 1.2, 0.45), T["finale"])
for bt, m in MINA_THEME:
    put(mus, glock(m + 12, 1.5, 0.2), T["finale"] + 0.3 + bt * BEAT, pan=0.2)
# la musica non va oltre la fine e sfuma nell'ultimo mezzo secondo
endi = int(DUR * SR)
f = int(0.5 * SR)
mus[endi - f : endi] *= np.linspace(1, 0, f)[:, None]
mus[endi:] = 0

# ─────────────────────────────── effetti (pochi, realistici, motivati) ───────────────────────────────

fx = buf()


def thump(dur=0.12, f=320, vel=0.5):
    """Confezione o borsa appoggiata: colpo sordo, solo basse frequenze (nessun fruscio)."""
    x = tt(dur)
    body = np.sin(2 * np.pi * (f * 0.45) * x) * np.exp(-x * 40)
    knock = lp(rng.uniform(-1, 1, len(x)), f, 4) * np.exp(-x * 55)
    return ((body * 0.6 + knock * 2.2) * vel).astype(np.float32)


def beep(vel=0.22):
    """Un solo bip dello scanner: sinusoide pulita con attacco e rilascio morbidi."""
    x = tt(0.13)
    e = np.minimum(1, x / 0.005) * np.minimum(1, (0.13 - x) / 0.03)
    return (np.sin(2 * np.pi * 2093 * x) * e * vel).astype(np.float32)


def seal(vel=0.35):
    """Guarnizione del frigo che si stacca: un piccolo «tac» sordo."""
    x = tt(0.09)
    return ((lp(rng.uniform(-1, 1, len(x)), 700, 4) * 2 + np.sin(2 * np.pi * 140 * x)) * np.exp(-x * 45) * vel).astype(np.float32)


def board(vel=0.3):
    """Coltello sul tagliere di legno: colpo breve e sordo."""
    x = tt(0.07)
    return ((lp(rng.uniform(-1, 1, len(x)), 900, 4) * 1.6 + 0.4 * np.sin(2 * np.pi * 210 * x)) * np.exp(-x * 70) * vel).astype(np.float32)


EFFETTI = [
    (T["dentro"] + 0.5, thump(0.12, 300, 0.45), "biscotti nel carrello"),
    (T["scanner"] + 0.28, beep(0.2), "un solo bip dello scanner"),
    (T["tavolo"] + 0.62, thump(0.18, 260, 0.55), "borse sul tavolo"),
    (T["frigo"] + 0.16, seal(0.3), "guarnizione del frigo"),
    (T["prende"] + 1.0, thump(0.1, 280, 0.35), "broccolo nel carrello"),
    (T["cuoce"] + 0.11, board(0.28), "coltello sul tagliere"),
    (T["cuoce"] + 0.33, board(0.28), "coltello sul tagliere"),
    (T["cuoce"] + 0.55, board(0.24), "coltello sul tagliere"),
]
for t0, x, _ in EFFETTI:
    put(fx, x, t0, pan=0.05)

# ─────────────────────────────── voce (la traccia del narratore, già posata) ───────────────────────────────

a, sr0 = sf.read(VOCE, dtype="float32")
if a.ndim > 1:
    a = a.mean(1)
if sr0 != SR:
    from math import gcd
    from scipy.signal import resample_poly
    g_ = gcd(SR, sr0)
    a = resample_poly(a, SR // g_, sr0 // g_).astype(np.float32)
vo = buf()
n_ = min(N, len(a))
vo[:n_, 0] = a[:n_]
vo[:n_, 1] = a[:n_]
env_ = np.abs(a)
thr = 0.2 * np.percentile(env_, 99)
vo *= 0.085 / (np.sqrt(np.mean(a[env_ > thr] ** 2)) + 1e-9)

# ─────────────────────────────── mix (come l'EP01) ───────────────────────────────


def rms_db(x):
    return 20 * np.log10(np.sqrt(np.mean(x**2)) + 1e-9)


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
MUS_GAIN = float(os.environ.get("MUS_GAIN", "0.5"))  # volume della musica
FX_GAIN = float(os.environ.get("FX_GAIN", "0.8"))  # volume degli effetti
mix = mus_d * MUS_GAIN + fx_d * FX_GAIN + vo_r * 1.15
end = int(DUR * SR)
mix = mix[:end]
g = 10 ** ((-16.0 - rms_db(mix)) / 20)
mix = mix * g
peak = 10 ** (-1.2 / 20)
mix = np.tanh(mix / peak) * peak
os.makedirs(OUT, exist_ok=True)
for name, x in [("musica", mus[:end]), ("effetti", fx[:end]), ("voce", vo[:end]), ("mix", mix)]:
    sf.write(os.path.join(OUT, f"{name}.wav"), x.astype(np.float32), SR, subtype="PCM_24")
json.dump([{"t": round(t0, 3), "effetto": d} for t0, _, d in EFFETTI], open(os.path.join(OUT, "effetti.json"), "w"), indent=1, ensure_ascii=False)
print("ok", DUR)
