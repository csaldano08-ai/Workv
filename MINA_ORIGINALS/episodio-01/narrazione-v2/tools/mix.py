"""
Mix della narrazione v2: musica e effetti (stessa linea temporale del video approvato, nessuna immagine toccata) +
la voce scelta, con le frasi agganciate ai tagli e alle azioni. Sulla voce solo: taglio, dissolvenze di 12 ms, guadagno.
Nessun cambio di velocità o di tono.

    python mix.py <timeline.json> <scelta.json> <copione.json> <cartella prese> <uscita>
"""
import json
import os
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, lfilter, sosfilt

TL, SCELTA, COPIONE, TAKES, OUT = sys.argv[1:6]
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
        for i in range(8):  # indecisione: un tic-tac più rado e leggero (prima 16 colpi a battuta)
            put(mus, hat(0.045 + 0.02 * (i % 4 == 0)), t0 + i * BEAT / 2, pan=0.5)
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


# 0–4: mattina (groove) — 4–6.5: giornata (arpeggi che accelerano) — 6.5–11.5: sera (pad) — 11.5–13.75: ricerca
# (tensione, orologio) — 13.75–14: silenzio — 14–16.5: Mina (glockenspiel, caldo) — 16.5–20: cucina (groove pieno)
# 20–21: a tavola (leggero) — 21–21.75: crescendo e colpo sulla porta — 21.75–23.25: chiusura
for b in range(4):
    chord_bar(b, PROG_DAY[b % 4], "groove", 0.9 if b == 0 else 1.0)
    drums_bar(b, "groove", 0.7 if b == 0 else 1.0)
chord_bar(4, PROG_DAY[0], "arp16", 0.9)
chord_bar(5, PROG_DAY[1], "arp16", 1.0)
drums_bar(4, "light")
drums_bar(5, "light", 1.1)
# 6: transizione verso la sera (metà battuta)
chord_bar(6, PROG_DAY[2], "arp16", 0.7)
for b in range(7, 12):
    chord_bar(b, PROG_NIGHT[(b - 7) % 4], "pad", 0.9)
chord_bar(11.5, GM7, "tension", 0.55)
chord_bar(12, DM7, "tension", 0.6)
chord_bar(13, GM7, "tension", 0.65)
# taglio netto della musica sul tempo prima della notifica (at(13,3)): un tempo di silenzio vero
cut = int(at(13, 3) * SR)
fade = int(0.04 * SR)
mus[cut - fade : cut] *= np.linspace(1, 0, fade)[:, None]
mus[cut:] = 0
# Mina: tema di cinque note sul glockenspiel, poi accordo caldo che si apre
MINA_THEME = [(0, 72), (0.5, 76), (1, 79), (1.5, 77), (2, 84)]
for b, m in MINA_THEME:
    put(mus, glock(m, 1.4, 0.32), at(14) + 0.35 + b * BEAT, pan=0.15)
for k, m in enumerate(FMAJ7):
    put(mus, pad(m + 12, BAR * 1.1, 0.32), at(14, 2), pan=-0.3 + 0.2 * k)
for k, m in enumerate(AM7):
    put(mus, pad(m + 12, BAR, 0.3), at(15, 1), pan=-0.3 + 0.2 * k)
put(mus, bass(41, BAR, 0.4), at(15, 1))
chord_bar(16, C, "pad", 0.8)
# cucina
COOK = [FMAJ7, C, DM7, BBMAJ7, FMAJ7, C, DM7]
for i, b in enumerate([16.5, 17, 18, 19]):
    pass
for b in range(17, 20):
    chord_bar(b, COOK[b - 17], "cook", 1.0)
    drums_bar(b, "cook", 1.0)
chord_bar(16.5, FMAJ7, "cook", 0.8)
for i in range(8):
    put(mus, shaker(0.1 + 0.01 * i), at(16, 2) + i * BEAT / 4, pan=0.45)
# a tavola
chord_bar(20, FMAJ7, "groove", 0.8)
drums_bar(20, "light", 0.9)
# finale rilassato e positivo: nessun rullo di tamburo, solo un arpeggio morbido che si apre
chord_bar(21, C, "pad", 0.9)
for i in range(6):
    put(mus, pluck(C[i % 4] + 24, 0.4, 0.08 + 0.015 * i, 0.5), at(21) + 0.3 + i * BEAT / 2, pan=0.3 if i % 2 else -0.3)
put(mus, kick(0.35), at(21) + 1.3)  # la porta si chiude: un colpo morbido, non un colpo di scena
for k, m in enumerate(FMAJ7):
    put(mus, pad(m + 12, BAR * 1.5, 0.34), at(21, 3), pan=-0.3 + 0.2 * k)
    put(mus, ep(m + 12, BAR, 0.1), at(21, 3) + k * 0.012, pan=-0.2 + 0.13 * k)
put(mus, bass(41, BAR * 1.2, 0.45), at(21, 3))
for b, m in MINA_THEME:
    put(mus, glock(m + 12, 1.5, 0.2), at(22) + 0.3 + b * BEAT, pan=0.2)

# ─────────────────────────────── effetti ───────────────────────────────

fx = buf()


def noise(d):
    return rng.uniform(-1, 1, int(d * SR))


def sfx(name, ev):
    t = ev["t"]
    d = ev.get("dur", 0.3)
    if name == "vibra":
        x = tt(d)
        s = np.sign(np.sin(2 * np.pi * 170 * x)) * (0.5 + 0.5 * np.sin(2 * np.pi * 28 * x))
        put(fx, lp(s, 900) * np.minimum(1, x / 0.01) * np.minimum(1, (d - x) / 0.02) * 0.32, t)
    elif name == "tocco":
        x = tt(0.04)
        put(fx, np.sin(2 * np.pi * 2400 * x) * np.exp(-x * 140) * 0.25 + hp(noise(0.04), 3000) * np.exp(-x * 200) * 0.2, t)
    elif name == "sbadiglio_aria":
        x = tt(d)
        put(fx, lp(noise(d), 700) * np.sin(np.pi * x / d) ** 2 * 0.05, t)
    elif name == "spazzolino":
        x = tt(d)
        put(fx, bp(noise(d), 3500, 9000) * np.sin(np.pi * x / d) * 0.14, t, pan=0.3)
    elif name == "acqua":
        x = tt(d)
        y = bp(noise(d), 500, 4000) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * x))
        y += np.sin(2 * np.pi * (300 + 500 * x / d) * x) * 0.08
        # entra piano (0,35 s): l'acqua comincia mentre il narratore finisce la frase
        put(fx, y * np.minimum(1, x / 0.35) * np.minimum(1, (d - x) / 0.08) * 0.2, t)
    elif name == "libro":
        x = tt(0.18)
        put(fx, lp(noise(0.18), 500) * np.exp(-x * 30) * 0.7, t)
    elif name == "cerniera":
        x = tt(d)
        clicks = (np.sin(2 * np.pi * (60 + 40 * x / d) * x) > 0.6).astype(float)
        put(fx, bp(noise(d), 2000, 7000) * (0.3 + clicks) * np.sin(np.pi * x / d) * 0.3, t)
    elif name in ("porta_chiude", "porta_apre"):
        x = tt(0.5)
        latch = hp(noise(0.03), 2500) * np.exp(-tt(0.03) * 150) * 0.4
        if name == "porta_chiude":
            put(fx, (lp(noise(0.5), 180) * 3 + np.sin(2 * np.pi * 70 * x)) * np.exp(-x * 12) * 0.55, t)
            put(fx, latch, t + 0.01)
        else:
            put(fx, latch, t)
            put(fx, bp(noise(0.5), 300, 1500) * np.exp(-x * 6) * 0.08, t + 0.05)
    elif name == "pop":
        x = tt(0.12)
        f = 600 + 900 * (x / 0.12)
        put(fx, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 25) * 0.18, t, pan=-0.4)
    elif name == "zaino_terra":
        x = tt(0.3)
        put(fx, lp(noise(0.3), 260) * np.exp(-x * 18) * 0.9, t)
    elif name == "frigo_apre":
        x = tt(1.2)
        put(fx, bp(noise(0.06), 200, 1200) * np.exp(-tt(0.06) * 60) * 0.5, t)
        put(fx, (np.sin(2 * np.pi * 120 * x) * 0.5 + bp(noise(1.2), 80, 300)) * np.minimum(1, x / 0.3) * np.exp(-x * 1.5) * 0.08, t + 0.05)
    elif name == "frigo_chiude":
        x = tt(0.4)
        put(fx, lp(noise(0.4), 220) * np.exp(-x * 16) * 0.8, t)
    elif name == "divano":
        x = tt(0.5)
        put(fx, lp(noise(0.5), 160) * np.exp(-x * 9) * 1.1, t)
    elif name == "scorri":
        x = tt(0.12)
        put(fx, bp(noise(0.12), 1500, 6000) * np.sin(np.pi * x / 0.12) * 0.06, t, pan=0.2)
    elif name == "notifica_mina":
        for k, (m, dt) in enumerate([(79, 0), (84, 0.11)]):
            put(fx, glock(m, 1.4, 0.45), t + dt, pan=0.1)
    elif name == "bolle":
        for i in range(40):
            tb = t + rng.uniform(0, d)
            x = tt(0.05)
            f = rng.uniform(300, 900)
            put(fx, np.sin(2 * np.pi * np.cumsum(f * (1 + 2 * x / 0.05)) / SR) * np.exp(-x * 60) * 0.08, tb)
        put(fx, lp(noise(d), 600) * 0.05, t)
    elif name == "taglio":
        x = tt(0.12)
        put(fx, (hp(noise(0.12), 1500) * np.exp(-x * 80) * 0.35 + lp(noise(0.12), 300) * np.exp(-x * 40) * 0.6), t)
    elif name == "tuffo":
        x = tt(0.6)
        put(fx, bp(noise(0.6), 300, 3000) * np.exp(-x * 7) * 0.35, t)
    elif name == "sfrigola":
        x = tt(d)
        crack = (rng.uniform(0, 1, len(x)) > 0.9985).astype(float) * rng.uniform(0.3, 1, len(x))
        put(fx, (hp(noise(d), 4000) * 0.05 + lp(crack, 6000) * 0.6) * np.minimum(1, x / 0.1) * np.minimum(1, (d - x) / 0.2), t, pan=-0.1)
    elif name == "salto_padella":
        x = tt(0.35)
        put(fx, bp(noise(0.35), 400, 2500) * np.sin(np.pi * x / 0.35) * 0.25, t - 0.1)
        put(fx, (np.sin(2 * np.pi * 900 * x) + 0.5 * np.sin(2 * np.pi * 1530 * x)) * np.exp(-x * 25) * 0.1, t + 0.25)
    elif name in ("piatto", "forchetta"):
        x = tt(0.6)
        f0 = 2100 if name == "piatto" else 3400
        put(fx, sum(np.sin(2 * np.pi * f0 * r * x) * a for r, a in [(1, 1), (1.47, 0.5), (2.09, 0.3)]) * np.exp(-x * 14) * (0.1 if name == "piatto" else 0.06), t)
    elif name == "firma_mina":
        for k, m in enumerate([72, 76, 79, 84]):
            put(fx, glock(m, 1.6, 0.25), t + k * 0.09, pan=-0.2 + 0.13 * k)
    elif name == "passo":
        x = tt(0.12)
        g = 0.35 if ev.get("strada") else 0.5
        put(fx, (lp(noise(0.12), 400) * np.exp(-x * 45) + hp(noise(0.12), 2500) * np.exp(-x * 120) * 0.15) * g, t)


for ev in tl["SFX"]:
    sfx(ev["name"], ev)

# ─────────────────────────────── voce ───────────────────────────────
# Ogni blocco è la presa scelta (generata intera); si taglia nelle frasi ai punti di silenzio trovati da Whisper e ogni
# frase si posa all'istante d'inizio indicato (o dopo la precedente). Solo tagli, dissolvenze e guadagno.
cop = json.load(open(COPIONE))
scelta = json.load(open(SCELTA))
vo = buf()
piano = []
SEGMENTI = os.path.join(OUT, "segmenti")
os.makedirs(SEGMENTI, exist_ok=True)
MARGINE_PRE, MARGINE_POST = 0.09, 0.16
for blk in cop["blocchi"]:
    sc = scelta[blk["id"]]
    a, sr = sf.read(os.path.join(TAKES, sc["file"] + ".wav"), dtype="float32")
    if a.ndim > 1:
        a = a.mean(1)
    if sr != SR:
        idx = np.arange(int(len(a) * SR / sr)) * sr / SR
        a = np.interp(idx, np.arange(len(a)), a).astype(np.float32)
    # livello uniforme tra i blocchi (solo guadagno): RMS delle parti con voce
    hop = int(0.02 * SR)
    r = np.array([np.sqrt(np.mean(a[i:i + hop] ** 2)) for i in range(0, len(a) - hop, hop)])
    g = 0.085 / (np.sqrt(np.mean(r[r > 0.3 * r.max()] ** 2)) + 1e-9)
    a = a * g
    fr = sc["frasi"]
    # segmento intero del blocco (consegna): dall'inizio della prima parola alla fine dell'ultima, con margine
    s0 = max(0, int((fr[0]["a"] - 0.12) * SR)); s1 = min(len(a), int((fr[-1]["b"] + 0.25) * SR))
    seg = a[s0:s1].copy(); f = int(0.012 * SR); seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
    sf.write(os.path.join(SEGMENTI, f"{blk['id']}.wav"), seg, SR, subtype="PCM_24")
    prev_end = None
    for i, (f_def, f_t) in enumerate(zip(blk["frasi"], fr)):
        lo = (fr[i - 1]["b"] + f_t["a"]) / 2 if i else max(0, f_t["a"] - 0.3)
        hi = (f_t["b"] + fr[i + 1]["a"]) / 2 if i + 1 < len(fr) else f_t["b"] + 0.3
        c0 = max(lo, f_t["a"] - MARGINE_PRE); c1 = min(hi, f_t["b"] + MARGINE_POST)
        clip = a[int(c0 * SR):int(c1 * SR)].copy()
        fd = int(0.012 * SR); clip[:fd] *= np.linspace(0, 1, fd); clip[-fd:] *= np.linspace(1, 0, fd)
        onset = f_t["a"] - c0
        want = f_def["ancora"] if "ancora" in f_def else prev_end + f_def["dopo"]
        start = want - onset
        if prev_end is not None and start + onset < prev_end + 0.08:
            start = prev_end + 0.08 - onset  # mai una frase sopra l'altra
        put(vo, clip, start)
        prev_end = start + onset + (f_t["b"] - f_t["a"])
        piano.append({"blocco": blk["id"], "testo": f_def["testo"], "inizio": round(start + onset, 3), "fine": round(prev_end, 3), "ancora": f_def.get("ancora"), "spostata_s": round(start + onset - want, 3)})
json.dump(piano, open(os.path.join(OUT, "voce_tempi.json"), "w"), indent=1, ensure_ascii=False)
plan = piano

# ─────────────────────────────── mix ───────────────────────────────


def rms_db(x):
    return 20 * np.log10(np.sqrt(np.mean(x**2)) + 1e-9)


# la musica si abbassa sotto la voce (con attacco e rilascio morbidi)
vo_env = np.abs(vo).mean(1)
k = int(0.05 * SR)
vo_env = np.convolve(vo_env, np.ones(k) / k, mode="same")
duck = 1 - 0.68 * np.clip(vo_env / 0.02, 0, 1)
r = int(0.25 * SR)
duck = np.convolve(duck, np.ones(r) / r, mode="same")
mus_d = mus * duck[:, None]
# anche gli effetti si abbassano sotto la voce (fino a −9 dB): la voce deve restare intelligibile
fx_d = fx * (1 - 0.42 * (1 - duck))[:, None]

# riverbero leggero di stanza su musica ed effetti (ritardi sparsi)
def room(x, mix=0.12):
    y = np.copy(x)
    for d, g in [(0.023, 0.5), (0.037, 0.4), (0.051, 0.33), (0.079, 0.25), (0.113, 0.18)]:
        s = int(d * SR)
        y[s:] += x[:-s] * g * mix * 3
    return y

mus_d = room(mus_d, 0.1)
fx_d = room(fx_d, 0.08)
# voce un po' più presente (+3 dB tra 2 e 5 kHz) per la comprensione sopra musica ed effetti
vo = vo + 0.41 * bp(vo, 2000, 5000).astype(np.float32)
vo_r = room(vo, 0.04)
mix = mus_d * 0.5 + fx_d * 1.3 + vo_r * 1.15
end = int(DUR * SR)
mix = mix[:end]
# loudness approssimata (RMS a finestre) poi limitatore morbido
target = -15.5
g = 10 ** ((target - rms_db(mix)) / 20)
mix = mix * g
peak = 10 ** (-1.0 / 20)
mix = np.tanh(mix / peak) * peak
for name, x in [("musica", mus[:end]), ("effetti", fx[:end]), ("voce", vo[:end]), ("mix", mix)]:
    sf.write(os.path.join(OUT, f"{name}.wav"), x.astype(np.float32), SR, subtype="PCM_24")
print("ok", {"durata": DUR, "voce": plan})

# sottotitoli (SRT) dalle frasi
def srt_t(x):
    ms = int(round(x * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


with open(os.path.join(OUT, "sottotitoli.srt"), "w") as fh:
    for i, p in enumerate(plan):
        fh.write(f"{i + 1}\n{srt_t(p['inizio'])} --> {srt_t(min(DUR, p['fine'] + 0.25))}\n{p['testo']}\n\n")
