"""
EP04 «La spesa da adulto responsabile» — musica ed effetti. Genere: commedia leggera. La musica fa il «finto serio»
sul confronto, sorride sullo stacco degli snack, cammina con la spesa, si ferma di colpo quando Luca si ferma davanti
ai dolci (il silenzio è la battuta), torna morbida sulla tentazione e calda a casa. Il campo largo finale è in silenzio
vero; la chiusura ha il tema di Mina. Effetti solo per azioni reali, ognuno diverso.

    python audio04.py   (legge ../src/timeline.js e le prese in ../../voce/prese, scrive gli stem qui)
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

DM = [50, 53, 57, 60]
GM7 = [43, 50, 53, 58]
C = [48, 52, 55, 60]
FMAJ7 = [53, 57, 60, 64]
BBMAJ7 = [46, 50, 53, 57]
CSUS = [48, 53, 55, 58]
MINA_THEME = [(0, 72), (0.5, 76), (1, 79), (1.5, 77), (2, 84)]


def groove(t0, ch, beats=4, vel=1.0, legno=True):
    root = ch[0] - 12
    for b in np.arange(0.5, beats, 1.0):
        for k, m in enumerate(ch):
            put(mus, ep(m + 12, BEAT * 0.45, 0.15 * vel), t0 + b * BEAT + k * 0.004, pan=-0.2 + 0.13 * k)
    put(mus, bass(root, BEAT * 0.9, 0.75 * vel), t0)
    if beats >= 3:
        put(mus, bass(root + 7, BEAT * 0.9, 0.55 * vel), t0 + 2 * BEAT)
    for i in range(int(beats * 2)):
        m = ch[(i * 2 + (i // 4)) % 4] + 24
        put(mus, pluck(m, 0.35, 0.12 * vel, 0.6), t0 + i * BEAT / 2, pan=0.35 if i % 2 else -0.35)
    for b in range(beats):
        if b % 2 == 0:
            put(mus, kick(0.6 * vel), t0 + b * BEAT)
        elif legno:
            put(mus, wood(0.16 * vel), t0 + b * BEAT, pan=0.1)


def tappeto(t0, ch, dur, vel=1.0):
    for k, m in enumerate(ch):
        put(mus, pad(m + 12, dur, 0.28 * vel), t0, pan=-0.3 + 0.2 * k)
    put(mus, bass(ch[0] - 12, dur, 0.4 * vel), t0)


# 1 · confronto e primo piano serio: «finto solenne» (re minore, basso lungo e una cassa lenta)
tappeto(0, DM, T["snack"] - 0.05, 0.9)
for i, b in enumerate([0, 2, 4]):
    put(mus, kick(0.45), b * BEAT)
put(mus, ep(62 + 12, BEAT * 1.5, 0.1), 0.8 * BEAT, pan=0.2)
put(mus, ep(65 + 12, BEAT * 1.5, 0.1), 2.8 * BEAT, pan=-0.2)
s.gate(mus, T["snack"] - 0.02, T["snack"] + 0.01, fade=0.08)
# 2 · stacco sugli snack: un accordo che sorride (fa maggiore), poi la spesa cammina
for k, m in enumerate(FMAJ7):
    put(mus, pluck(m + 24, 0.6, 0.18, 0.7), T["snack"] + k * 0.03, pan=-0.3 + 0.2 * k)
put(mus, glock(84, 0.8, 0.12), T["snack"] + 0.02, pan=0.2)
t, i = T["corsia"], 0
prog = [FMAJ7, BBMAJ7, C, FMAJ7]
while t < T["dolci"] + 2.6:
    groove(t, prog[i % 4], 4, 0.9 if i else 0.8)
    t += BAR
    i += 1
# 3 · si ferma davanti ai dolci: la musica si ferma con lui (silenzio vero), poi un solo pizzico mentre torna indietro
STOP = T["dolci"] + 2.72
s.gate(mus, STOP, T["guarda"], fade=0.05)
put(mus, pluck(55, 0.6, 0.16, 0.3), T["dolci"] + 3.2, pan=-0.1)
put(mus, pluck(53, 0.6, 0.14, 0.3), T["dolci"] + 3.65, pan=0.1)
# 4 · la tentazione: accordo sospeso, morbido; la presa dei biscotti con calma (note lente)
tappeto(T["guarda"], CSUS, T["prende"] - T["guarda"] + 0.4, 0.8)
for j, m in enumerate([72, 74, 77, 76]):
    put(mus, ep(m, BEAT * 1.2, 0.09), T["guarda"] + 0.3 + j * BEAT * 0.8, pan=0.25)
tappeto(T["prende"], FMAJ7, T["lista"] - T["prende"], 0.7)
for j, m in enumerate([69, 72, 76, 74]):
    put(mus, pluck(m, 0.6, 0.1, 0.4), T["prende"] + 0.2 + j * BEAT, pan=-0.2)
# 5 · la lista vera (il tema di Mina, appena accennato) e il carrello che si completa
for bt, m in MINA_THEME:
    put(mus, glock(m, 1.3, 0.18), T["lista"] + 0.3 + bt * BEAT, pan=0.15)
tappeto(T["lista"], FMAJ7, T["completa"] - T["lista"], 0.6)
groove(T["completa"], BBMAJ7, 4, 0.85)
groove(T["completa"] + BAR, C, round((T["casa"] - T["completa"] - BAR) / BEAT), 0.85)
s.gate(mus, T["casa"] - 0.03, T["casa"] + 0.01, fade=0.08)
# 6 · a casa: caldo e leggero sotto la frase; una scintilla quando si apre la finestrella dei biscotti
tappeto(T["casa"], FMAJ7, T["biscotto"] - T["casa"] + 0.3, 0.75)
for j, m in enumerate([69, 72, 74, 77, 76, 72]):
    put(mus, pluck(m, 0.5, 0.09, 0.4), T["casa"] + 0.3 + j * BEAT * 0.75, pan=0.25)
tappeto(T["biscotto"], BBMAJ7, T["largo"] - T["biscotto"], 0.7)
# la scintilla arriva dopo «Per fortuna» (che cade sulla finestrella aperta): non copre la voce
put(mus, glock(81, 1.0, 0.1), T["biscotto"] + 1.72, pan=0.2)
put(mus, glock(84, 1.0, 0.08), T["biscotto"] + 1.87, pan=0.25)
# 7 · campo largo: la musica se ne va, silenzio vero (solo la stanza della voce, che qui tace)
s.sfuma(mus, T["largo"] - 0.2, T["largo"] + 0.6)
# 8 · chiusura: il tema di Mina e l'accordo finale (come EP02/EP03)
for k, m in enumerate(FMAJ7):
    put(mus, pad(m + 12, BAR * 1.1, 0.3), T["outro"], pan=-0.3 + 0.2 * k)
    put(mus, ep(m + 12, BAR * 0.9, 0.1), T["outro"] + k * 0.012, pan=-0.2 + 0.13 * k)
put(mus, bass(41, BAR, 0.42), T["outro"])
for bt, m in MINA_THEME:
    put(mus, glock(m + 12, 1.4, 0.2), T["outro"] + 0.15 + bt * BEAT * 0.6, pan=0.2)
endi = int(DUR * s.SR)
f = int(0.35 * s.SR)
mus[endi - f: endi] *= np.linspace(1, 0, f)[:, None]
mus[endi:] = 0

# ─────────────────────────────── effetti: solo azioni vere, ognuno diverso ───────────────────────────────
fx = s.buf()


def tocco(vel=0.2, f=1500):
    """Polpastrello sul cartellino di carta: tocco brevissimo, secco."""
    x = tt(0.04)
    return ((np.sin(2 * np.pi * f * x) * 0.3 + lp(rng.uniform(-1, 1, len(x)), 2500, 4) * 1.2) * np.exp(-x * 160) * vel).astype(np.float32)


def cartone(vel=0.25, dur=0.18, f=1800):
    """Scatola di cartone che scivola sul ripiano o sul tavolo: sfregamento breve e sordo (non un rumore continuo)."""
    x = tt(dur)
    e = np.minimum(1, x / 0.02) * np.exp(-np.maximum(0, x - 0.03) * 14)
    return (lp(rng.uniform(-1, 1, len(x)), f, 4) * e * vel).astype(np.float32)


def tonfo(vel=0.3, f=180):
    """Un prodotto che cade nel carrello o nel cestello: colpo morbido e basso."""
    x = tt(0.14)
    body = np.sin(2 * np.pi * f * x) * np.exp(-x * 30)
    knock = lp(rng.uniform(-1, 1, len(x)), 700, 4) * np.exp(-x * 60)
    return ((body * 0.7 + knock * 1.4) * vel).astype(np.float32)


def strappo(vel=0.3):
    """La finestrella perforata che si stacca: tre piccoli scatti di cartoncino ravvicinati."""
    out = np.zeros(int(0.22 * s.SR), np.float32)
    for k, d in enumerate([0.0, 0.06, 0.13]):
        x = tt(0.03)
        c = lp(rng.uniform(-1, 1, len(x)), 3200, 4) * np.exp(-x * 140) * (1 - 0.2 * k)
        i = int(d * s.SR)
        out[i: i + len(c)] += c.astype(np.float32)
    return out * vel


def morso(vel=0.35):
    """Il morso del frollino: uno scrocchio breve con qualche briciola."""
    out = np.zeros(int(0.25 * s.SR), np.float32)
    for k, d in enumerate([0.0, 0.025, 0.05, 0.09, 0.14]):
        x = tt(0.035)
        c = lp(rng.uniform(-1, 1, len(x)), 2600 - 300 * k, 4) * np.exp(-x * 120) * (1 - 0.15 * k)
        i = int(d * s.SR)
        out[i: i + len(c)] += c.astype(np.float32)
    return out * vel


EFFETTI = [
    (T["prezzi"] + 0.36, tocco(0.18, 1500), "dito sul primo cartellino"),
    (T["prezzi"] + 1.08, tocco(0.2, 1700), "dito sul secondo cartellino (primo tocco)"),
    (T["prezzi"] + 1.29, tocco(0.16, 1650), "dito sul secondo cartellino (secondo tocco)"),
    (T["pasta"] + 0.75, cartone(0.22, 0.2, 1600), "confezione di pasta che esce dallo scaffale"),
    (T["prende"] + 1.1, cartone(0.2, 0.22, 1400), "scatola di biscotti che esce dallo scaffale"),
    (T["completa"] + 0.15, tonfo(0.22, 210), "limone nel cestello"),
    (T["completa"] + 0.33, tonfo(0.2, 230), "secondo limone"),
    (T["completa"] + 0.53, tonfo(0.26, 160), "carciofo"),
    (T["completa"] + 0.69, tonfo(0.24, 170), "secondo carciofo"),
    (T["completa"] + 0.93, tonfo(0.22, 260), "cioccolato"),
    (T["completa"] + 1.98, tonfo(0.3, 140), "patatine, dopo l'esitazione"),
    (T["casa"] + 0.62, cartone(0.18, 0.4, 1200), "pasta trascinata sul tavolo"),
    (T["casa"] + 2.85, cartone(0.16, 0.36, 1100), "biscotti tirati verso di sé"),
    (T["biscotto"] + 0.55, strappo(0.28), "finestrella perforata che si stacca"),
    (T["morso"] + 0.78, morso(0.34), "morso del frollino"),
]
for t0, x, _ in EFFETTI:
    put(fx, x, t0, pan=0.05)

voce = s.traccia_voce(VOCE, os.path.join(HERE, "../../voce/prese"), DUR)
# musica più bassa sotto la voce (misura voce/fondo della prima versione: mediana 9,5 dB, troppo poco)
r = s.mixa(mus, fx, voce, DUR, HERE, EFFETTI, MUS_GAIN=0.15)
print(r)
