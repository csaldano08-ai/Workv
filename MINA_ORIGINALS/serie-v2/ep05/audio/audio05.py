"""
EP05 «Sono solo le 19:42» — musica ed effetti. Niente musica sentimentale: l'arrivo a casa è quasi muto (lo zaino,
la porta), la giornata è un battito che accelera con i tagli (vibrazioni, clic, post-it) e si spegne di colpo
sull'interruttore; poi la cucina: pochi accordi caldi e bassi, i suoni veri della cena (sale, coltello, cucchiaio,
forchetta). Il campo largo finale non ha musica. La chiusura ha il tema di Mina. Effetti solo per azioni reali.

    python audio05.py   (legge ../src/timeline.js e le prese in ../../voce/prese, scrive gli stem qui)
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../../tools"))
import suono as s  # noqa: E402
from suono import BEAT, BAR, put, pad, ep, bass, pluck, glock, kick, wood, lp, tt, rng  # noqa: E402
import numpy as np  # noqa: E402

T, DUR, VOCE = s.leggi_timeline(os.path.join(HERE, "../src/timeline.js"))
s.prepara(DUR)
mus = s.buf()

FMAJ7 = [53, 57, 60, 64]
BBMAJ7 = [46, 50, 53, 57]
DM7 = [50, 53, 57, 60]
MINA_THEME = [(0, 72), (0.5, 76), (1, 79), (1.5, 77), (2, 84)]

# 1 · la giornata: un battito sordo e un pizzico ripetuto che accelerano con i tagli (da 96 a ~170 al minuto)
CLIC = T["interruttore"] + 1.02
t = T["messaggi"]
i = 0
while t < CLIC - 0.02:
    k = (t - T["messaggi"]) / (CLIC - T["messaggi"])
    dt = (60 / 96) / 2 * (1 - 0.45 * k)
    m = [62, 65, 69, 65][i % 4]
    put(mus, pluck(m + 12, 0.18, 0.09 + 0.05 * k, 0.4), t, pan=0.3 if i % 2 else -0.3)
    if i % 2 == 0:
        put(mus, kick(0.28 + 0.2 * k), t)
    t += dt
    i += 1
put(mus, pad(50 + 12, CLIC - T["messaggi"], 0.12), T["messaggi"], pan=-0.2)
s.gate(mus, CLIC - 0.01, CLIC + 0.6, fade=0.02)
# 2 · la cucina: due accordi caldi, bassi, lunghi (nessuna melodia che spinge)
tappe = [(T["cucina"] + 0.4, FMAJ7), (T["telefono"], BBMAJ7), (T["acqua"] + 0.6, FMAJ7), (T["padella"], DM7), (T["siede"] + 0.5, FMAJ7)]
for j, (t0, ch) in enumerate(tappe):
    t1 = tappe[j + 1][0] if j + 1 < len(tappe) else T["finale"] + 0.6
    for q, mm in enumerate(ch):
        put(mus, pad(mm + 12, t1 - t0 + 0.6, 0.16), t0, pan=-0.25 + 0.17 * q)
    put(mus, ep(ch[1] + 24, 1.6, 0.06), t0 + 0.35, pan=0.2)
s.sfuma(mus, T["finale"] - 0.1, T["finale"] + 0.9)
# 3 · chiusura: il tema di Mina e l'accordo finale (come negli altri episodi)
for q, mm in enumerate(FMAJ7):
    put(mus, pad(mm + 12, BAR * 1.1, 0.3), T["outro"], pan=-0.3 + 0.2 * q)
    put(mus, ep(mm + 12, BAR * 0.9, 0.1), T["outro"] + q * 0.012, pan=-0.2 + 0.13 * q)
put(mus, bass(41, BAR, 0.42), T["outro"])
for bt, mm in MINA_THEME:
    put(mus, glock(mm + 12, 1.4, 0.2), T["outro"] + 0.15 + bt * BEAT * 0.6, pan=0.2)
endi = int(DUR * s.SR)
f = int(0.35 * s.SR)
mus[endi - f: endi] *= np.linspace(1, 0, f)[:, None]
mus[endi:] = 0

# ─────────────────────────────── effetti: solo azioni vere, ognuno diverso ───────────────────────────────
fx = s.buf()


def tonfo(vel=0.3, f=150, dur=0.16):
    """Qualcosa di morbido e pesante che tocca terra (lo zaino) o la seduta della sedia."""
    x = tt(dur)
    body = np.sin(2 * np.pi * f * x) * np.exp(-x * 26)
    knock = lp(rng.uniform(-1, 1, len(x)), 600, 4) * np.exp(-x * 55)
    return ((body * 0.7 + knock * 1.3) * vel).astype(np.float32)


def scatto(vel=0.3, f=1100, dec=220):
    """Scatto meccanico corto (serratura della porta, interruttore, tasto)."""
    x = tt(0.05)
    c = (np.sin(2 * np.pi * f * x) * 0.5 + lp(rng.uniform(-1, 1, len(x)), 3500, 4)) * np.exp(-x * dec)
    return (c * vel).astype(np.float32)


def vibra(vel=0.12):
    """Il telefono che vibra in mano: ronzio basso e breve, modulato."""
    x = tt(0.11)
    c = np.sin(2 * np.pi * 165 * x) * (0.6 + 0.4 * np.sin(2 * np.pi * 32 * x)) * np.minimum(1, x / 0.01) * np.exp(-np.maximum(0, x - 0.07) * 60)
    return (c * vel).astype(np.float32)


def carta(vel=0.1):
    """Un post-it attaccato: piccolo schiocco di carta."""
    x = tt(0.03)
    return (lp(rng.uniform(-1, 1, len(x)), 2800, 4) * np.exp(-x * 170) * vel).astype(np.float32)


def stoffa(vel=0.2):
    """La felpa che cade sullo schienale: tonfo di stoffa, sordo."""
    x = tt(0.14)
    return (lp(rng.uniform(-1, 1, len(x)), 500, 4) * np.minimum(1, x / 0.015) * np.exp(-x * 30) * vel).astype(np.float32)


def vetro(vel=0.12, f=2200):
    """Polpastrello sul vetro del telefono."""
    x = tt(0.03)
    return ((np.sin(2 * np.pi * f * x) * 0.3 + lp(rng.uniform(-1, 1, len(x)), 3000, 4)) * np.exp(-x * 200) * vel).astype(np.float32)


def bolla(vel=0.05, f=420):
    """Una bolla che scoppia in superficie: un «plop» breve (niente fruscio continuo)."""
    x = tt(0.06)
    fr = f * (1 + 1.5 * x / 0.06)
    return (np.sin(2 * np.pi * np.cumsum(fr) / s.SR) * np.exp(-x * 70) * vel).astype(np.float32)


def granelli(vel=0.05):
    """Il sale che cade nell'acqua: una manciata di tic minuscoli."""
    out = np.zeros(int(0.6 * s.SR), np.float32)
    for k in range(14):
        x = tt(0.012)
        c = lp(rng.uniform(-1, 1, len(x)), 4000, 2) * np.exp(-x * 400)
        i0 = int(rng.uniform(0, 0.55) * s.SR)
        out[i0: i0 + len(c)] += c.astype(np.float32)
    return out * vel


def metallo(vel=0.08, f=2900):
    """La forchetta che tocca il piatto: un tintinnio corto."""
    x = tt(0.35)
    c = (np.sin(2 * np.pi * f * x) + 0.4 * np.sin(2 * np.pi * f * 2.7 * x)) * np.exp(-x * 18)
    return (c * vel).astype(np.float32)


ARRIVI = []
ta, g = 0.12, 0.36
for _ in range(10):
    ARRIVI.append(ta)
    ta += g
    g *= 0.8
POSTIT = []
tp, g = 0.02, 0.2
while tp < T["interruttore"] - T["ricordi"] and len(POSTIT) < 30:
    POSTIT.append(tp)
    tp += g
    g = max(0.03, g * 0.8)
EFFETTI = [
    (T["zaino"] + 0.55, scatto(0.22, 800, 160), "la porta che si chiude (serratura)"),
    (T["zaino"] + 0.62, tonfo(0.42, 110, 0.2), "lo zaino a terra"),
]
EFFETTI += [(T["messaggi"] + a, vibra(0.11), "vibrazione: messaggio") for a in ARRIVI if a < T["decidi"] - T["messaggi"]]
EFFETTI += [(T["decidi"] + a - 0.05, scatto(0.12, 2600, 400), "clic sul tasto della finestra") for a in [0.42, 0.74, 1.02]]
EFFETTI += [(T["ricordi"] + a, carta(0.09 * (1 - 0.5 * k / max(1, len(POSTIT)))), "post-it") for k, a in enumerate(POSTIT)]
EFFETTI += [
    (CLIC, scatto(0.32, 900, 180), "interruttore della cucina"),
    (T["felpa"] + 0.42, stoffa(0.24), "la felpa sullo schienale"),
    (T["telefono"] + 0.55, vetro(0.13), "dito sullo schermo (si accende)"),
    (T["telefono"] + 2.05, vetro(0.15, 2000), "dito su «Cucina ora»"),
    (T["acqua"] + 0.8, granelli(0.06), "il sale nell'acqua"),
]
for q, a in enumerate([0.15, 0.4, 0.62, 0.9, 1.25, 1.5, 1.7, 1.95]):
    EFFETTI.append((T["acqua"] + a, bolla(0.04 + 0.004 * q, 380 + 40 * (q % 3)), "bolla"))
for c in [0.2, 0.52, 0.84, 1.16, 1.48, 1.8, 2.12]:
    EFFETTI.append((T["tagliere"] + c + 0.13, wood(0.14, 560), "coltello sul tagliere"))
EFFETTI += [
    (T["padella"] + 0.7, wood(0.06, 420), "cucchiaio di legno sul bordo della padella"),
    (T["padella"] + 1.85, wood(0.05, 400), "cucchiaio di legno sul bordo della padella"),
    (T["siede"] + 0.8, tonfo(0.2, 90, 0.18), "si siede"),
    (T["siede"] + 1.5, scatto(0.08, 2400, 380), "tasto del portatile (parte il video)"),
    (T["siede"] + 2.45, metallo(0.05, 3100), "prende la forchetta"),
    (T["mangia"] + 0.12, metallo(0.07), "forchetta nel piatto"),
    (T["finale"] + 0.6, metallo(0.05, 2700), "forchetta nel piatto"),
]
for t0, x, _ in EFFETTI:
    put(fx, x, t0, pan=0.05)

voce = s.traccia_voce(VOCE, os.path.join(HERE, "../../voce/prese"), DUR)
r = s.mixa(mus, fx, voce, DUR, HERE, EFFETTI)
print(r)
