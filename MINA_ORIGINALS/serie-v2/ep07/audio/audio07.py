"""
EP07 «Ma tu come fai?» — musica ed effetti.
Pausa pranzo: un motivo leggero e saltellante (corda pizzicata, legnetto, Do maggiore) che si ferma di colpo sullo
sguardo sospettoso dell'amico («No,») e riparte con Luca che alza le spalle. Sul telefono di Luca restano solo
accordi caldi e tranquilli (la settimana organizzata). Sull'idea dell'amico una nota di glockenspiel; quando si tira il
telefono davanti torna il motivo, più pieno, fino al tema di Mina. Effetti solo per azioni vere.

    python audio07.py   (legge ../src/timeline.js e le prese in ../../voce/prese, scrive gli stem qui)
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../../tools"))
import suono as s  # noqa: E402
from suono import BAR, BEAT, put, pad, ep, bass, pluck, glock, wood, lp, tt, rng  # noqa: E402
import numpy as np  # noqa: E402

T, DUR, VOCE = s.leggi_timeline(os.path.join(HERE, "../src/timeline.js"))
s.prepara(DUR)
mus = s.buf()

CMAJ7 = [48, 52, 55, 59]
AM7 = [45, 48, 52, 55]
DM7 = [50, 53, 57, 60]
G7 = [43, 47, 50, 53]
FMAJ7 = [53, 57, 60, 64]
MINA_THEME = [(0, 72), (0.5, 76), (1, 79), (1.5, 77), (2, 84)]
B = 60 / 112


def motivo(t0, t1, gain=1.0, pieno=False):
    """Pausa pranzo: crome pizzicate a salti, legnetto sul controtempo, basso a ogni battuta."""
    giro = [CMAJ7, AM7, DM7, G7]
    fig = [0, 3, 1, 4, 2, 3, 1, 3]
    t, i = t0, 0
    while t < t1 - 0.05:
        ch = giro[(i // 8) % 4]
        note = ch + [ch[0] + 12]
        put(mus, pluck(note[fig[i % 8]] + 12, 0.2, 0.11 * gain, 0.6), t, pan=0.3 if i % 2 else -0.25)
        if i % 2 == 1:
            put(mus, wood(0.03 * gain, 1500), t)
        if i % 8 == 0:
            put(mus, bass(ch[0] - 12, B * 3.6, 0.22 * gain), t)
            if pieno:
                for q, mm in enumerate(ch):
                    put(mus, ep(mm + 12, B * 3.6, 0.045 * gain), t + q * 0.01, pan=-0.2 + 0.13 * q)
        t += B / 2
        i += 1


# 1 · pranzo: il motivo dal primo fotogramma
motivo(0.0, T["amico"] + 0.3)
# 2 · «No,»: la musica si ferma sullo sguardo dell'amico, resta una nota tenuta
STOP = T["amico"] + 0.3
s.gate(mus, STOP, T["luca"], fade=0.015)
put(mus, pad(55 + 12, T["luca"] - STOP - 0.2, 0.06, rel=0.4), STOP + 0.02)
# 3 · Luca alza le spalle: il motivo riparte, più leggero
motivo(T["luca"] + 0.15, T["settimana"], 0.75)
# 4 · il telefono: accordi caldi, lunghi
tappe = [(T["settimana"], FMAJ7), (T["settimana"] + 2.5, AM7), (T["oggi_spesa"], DM7), (T["oggi_spesa"] + 2.0, G7)]
for j, (t0, ch) in enumerate(tappe):
    t1 = tappe[j + 1][0] if j + 1 < len(tappe) else T["amico2"]
    for q, mm in enumerate(ch):
        put(mus, pad(mm + 12, t1 - t0 + 0.5, 0.085), t0, pan=-0.25 + 0.17 * q)
    put(mus, ep(ch[1] + 24, 1.4, 0.035), t0 + 0.3, pan=0.2)
s.sfuma(mus, T["amico2"] - 0.3, T["amico2"] + 0.2)
# 5 · l'idea dell'amico: una nota di glockenspiel; poi il motivo pieno fino alla chiusura
put(mus, glock(84, 1.2, 0.12), T["amico2"] + 1.0, pan=0.25)
motivo(T["prende"], T["outro"], 0.9, pieno=True)
a = int(T["outro"] * s.SR)
f = int(0.06 * s.SR)
mus[a - f: a] *= np.linspace(1, 0, f)[:, None]
mus[a:] = 0
# 6 · chiusura: il tema di Mina e l'accordo finale (come negli altri episodi)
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

# ─────────────────────────────── effetti: solo azioni vere ───────────────────────────────
fx = s.buf()


def clip(vel=0.1, f=1900):
    """Il coperchio che si stacca dalla guarnizione: schiocco di plastica morbida."""
    x = tt(0.06)
    c = (np.sin(2 * np.pi * f * x) * 0.35 + lp(rng.uniform(-1, 1, len(x)), 2400, 4)) * np.exp(-x * 110)
    return (c * vel).astype(np.float32)


def posa(vel=0.12, f=260):
    """Il coperchio posato sul tavolo: tocco sordo di plastica."""
    x = tt(0.1)
    c = (np.sin(2 * np.pi * f * x) * 0.6 + lp(rng.uniform(-1, 1, len(x)), 900, 4)) * np.exp(-x * 45)
    return (c * vel).astype(np.float32)


def pellicola(vel=0.05):
    """La pellicola del tramezzino tirata: piccoli scricchiolii brevi (nessun fruscio continuo)."""
    out = np.zeros(int(0.3 * s.SR), np.float32)
    for k in range(6):
        x = tt(0.02)
        c = lp(rng.uniform(-1, 1, len(x)), 5000, 2) * np.exp(-x * 260)
        i0 = int((0.02 + k * 0.035 + rng.uniform(0, 0.02)) * s.SR)
        out[i0: i0 + len(c)] += (c * (1 - k / 8)).astype(np.float32)
    return out * vel


def vetro(vel=0.12, f=2200):
    """Polpastrello sul vetro del telefono."""
    x = tt(0.03)
    return ((np.sin(2 * np.pi * f * x) * 0.3 + lp(rng.uniform(-1, 1, len(x)), 3000, 4)) * np.exp(-x * 200) * vel).astype(np.float32)


def scivola(dur, vel=0.03):
    """Il telefono trascinato sul tavolo: attrito basso e breve, che sale e scende con il movimento."""
    x = tt(dur)
    e = np.sin(np.pi * np.clip(x / dur, 0, 1)) ** 1.5
    return (lp(rng.uniform(-1, 1, len(x)), 380, 4) * e * vel).astype(np.float32)


EFFETTI = [
    (T["pranzo"] + 0.34, clip(0.1), "il coperchio si stacca"),
    (T["pranzo"] + 1.45, posa(0.12), "il coperchio posato sul tavolo"),
]
for a_ in [0.55, 1.15, 1.75]:
    EFFETTI.append((T["pranzo"] + a_ + 0.05, pellicola(0.05), "strattone alla pellicola del tramezzino"))
EFFETTI += [
    (T["pranzo"] + 3.0, pellicola(0.035), "la linguetta ripresa"),
    (T["pranzo"] + 3.03, scivola(0.6, 0.02), "il tramezzino trascinato sul tavolo"),
    (T["settimana"] + 2.48, vetro(0.1), "dito sul pranzo di giovedì"),
    (T["oggi_spesa"] + 0.3, vetro(0.1), "dito su «Oggi»"),
    (T["oggi_spesa"] + 1.42, vetro(0.1), "dito su «Lista della spesa»"),
    (T["oggi_spesa"] + 2.25, vetro(0.07), "dito sulla lista (scorre)"),
    (T["prende"] + 0.55, vetro(0.1, 2000), "le dita dell'amico sul vetro"),
    (T["prende"] + 0.63, scivola(0.82, 0.035), "il telefono trascinato sul tavolo"),
]
for t0, x, _ in EFFETTI:
    put(fx, x, t0, pan=0.05)

voce = s.traccia_voce(VOCE, os.path.join(HERE, "../../voce/prese"), DUR)
r = s.mixa(mus, fx, voce, DUR, HERE, EFFETTI)
print(r)
