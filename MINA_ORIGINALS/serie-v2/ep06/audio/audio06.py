"""
EP06 «Domenica sera contro lunedì mattina» — musica ed effetti.
La domenica ha un motivo luminoso e saltellante (corda pizzicata e piano elettrico, Fa maggiore); al primo stacco sul
lunedì la musica si spegne di colpo e resta solo la sveglia vera del telefono (suoneria e vibrazione) fino allo
schiaffo su «Posticipa». La mattina del lunedì è un passo basso e trascinato (Re minore, lento); il motivo della
domenica torna per due secondi con «il Luca della domenica» e si spegne sul Luca del lunedì contro la porta. La sera:
pochi accordi caldi e bassi, i suoni veri della cucina. La chiusura ha il tema di Mina. Effetti solo per azioni vere;
lo sbadiglio è muto (Luca non ha voce).

    python audio06.py   (legge ../src/timeline.js e le prese in ../../voce/prese, scrive gli stem qui)
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../../tools"))
import suono as s  # noqa: E402
from suono import BAR, BEAT, put, pad, ep, bass, pluck, glock, kick, wood, lp, tt, rng  # noqa: E402
import numpy as np  # noqa: E402

T, DUR, VOCE = s.leggi_timeline(os.path.join(HERE, "../src/timeline.js"))
s.prepara(DUR)
mus = s.buf()

FMAJ7 = [53, 57, 60, 64]
GM7 = [55, 58, 62, 65]
AM7 = [57, 60, 64, 67]
BBMAJ7 = [46, 50, 53, 57]
DM7 = [50, 53, 57, 60]
MINA_THEME = [(0, 72), (0.5, 76), (1, 79), (1.5, 77), (2, 84)]
B = 60 / 108  # la domenica: un po' più svelta del tema


def domenica(t0, t1, gain=1.0):
    """Motivo della domenica: crome pizzicate che salgono, un accordo di piano elettrico per battuta."""
    giro = [FMAJ7, GM7, AM7, BBMAJ7]
    fig = [0, 2, 3, 2, 1, 2, 3, 4]
    t, i = t0, 0
    while t < t1 - 0.05:
        ch = giro[(i // 8) % 4]
        note = ch + [ch[0] + 12]
        put(mus, pluck(note[fig[i % 8]] + 12, 0.22, 0.12 * gain, 0.55), t, pan=0.28 if i % 2 else -0.22)
        if i % 8 == 0:
            for q, mm in enumerate(ch):
                put(mus, ep(mm + 12, B * 3.6, 0.05 * gain), t + q * 0.01, pan=-0.2 + 0.13 * q)
            put(mus, bass(ch[0] - 12, B * 3.5, 0.22 * gain), t)
        if i % 4 == 2:
            put(mus, wood(0.035 * gain, 1300), t)
        t += B / 2
        i += 1


# 1 · domenica: dal primo fotogramma al piano della settimana
domenica(0.0, T["lun_sveglia"])
s.gate(mus, T["lun_sveglia"] - 0.005, T["lun_letto"], fade=0.012)
# 2 · lunedì mattina: passo basso e trascinato (Re minore, 70 al minuto), un pizzico stanco che scende
LENTO = 60 / 70
t, i = T["lun_letto"] + 0.3, 0
while t < T["dom_porta2"] - 0.05:
    put(mus, kick(0.16), t)
    put(mus, bass([38, 38, 36, 33][i % 4], LENTO * 0.9, 0.22), t)
    if i % 2 == 1:
        put(mus, pluck([69, 65, 64, 62][(i // 2) % 4], 0.3, 0.07, 0.25), t + LENTO * 0.5, pan=0.25)
    t += LENTO
    i += 1
for q, mm in enumerate([50, 53, 57]):
    put(mus, pad(mm + 12, T["dom_porta2"] - T["lun_letto"] - 0.3, 0.07), T["lun_letto"] + 0.3, pan=-0.2 + 0.2 * q)
s.gate(mus, T["dom_porta2"] - 0.005, T["dom_porta2"] + 0.01, fade=0.012)
# 3 · «E il Luca della domenica»: torna il motivo, si spegne di colpo sul Luca del lunedì
domenica(T["dom_porta2"], T["lun_porta"], 0.9)
s.gate(mus, T["lun_porta"] - 0.005, T["lun_porta"] + 0.9, fade=0.012)
put(mus, pad(38 + 12, T["lun_frigo"] - T["lun_porta"] - 0.6, 0.07, rel=0.8), T["lun_porta"] + 0.9)
# 4 · la sera: accordi caldi e bassi, lunghi (nessuna melodia che spinge)
tappe = [(T["lun_frigo"], FMAJ7), (T["padella"], BBMAJ7), (T["finale"], DM7), (T["finale"] + 2.4, FMAJ7)]
for j, (t0, ch) in enumerate(tappe):
    t1 = tappe[j + 1][0] if j + 1 < len(tappe) else T["outro"] - 0.2
    for q, mm in enumerate(ch):
        put(mus, pad(mm + 12, t1 - t0 + 0.6, 0.15 if j < 3 else 0.1), t0, pan=-0.25 + 0.17 * q)
    put(mus, ep(ch[1] + 24, 1.6, 0.06), t0 + 0.35, pan=0.2)
s.sfuma(mus, T["outro"] - 0.5, T["outro"] + 0.05)
# 5 · chiusura: il tema di Mina e l'accordo finale (come negli altri episodi)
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


def tonfo(vel=0.3, f=150, dur=0.16):
    """Qualcosa di morbido e pesante che tocca: la schiena contro la porta, il telefono sul comodino."""
    x = tt(dur)
    body = np.sin(2 * np.pi * f * x) * np.exp(-x * 26)
    knock = lp(rng.uniform(-1, 1, len(x)), 600, 4) * np.exp(-x * 55)
    return ((body * 0.7 + knock * 1.3) * vel).astype(np.float32)


def scatto(vel=0.3, f=1100, dec=220):
    """Scatto meccanico corto (serratura, interruttore della sveglia)."""
    x = tt(0.05)
    c = (np.sin(2 * np.pi * f * x) * 0.5 + lp(rng.uniform(-1, 1, len(x)), 3500, 4)) * np.exp(-x * dec)
    return (c * vel).astype(np.float32)


def vetro(vel=0.12, f=2200):
    """Polpastrello sul vetro del telefono."""
    x = tt(0.03)
    return ((np.sin(2 * np.pi * f * x) * 0.3 + lp(rng.uniform(-1, 1, len(x)), 3000, 4)) * np.exp(-x * 200) * vel).astype(np.float32)


def tic(vel=0.03):
    """Lo scatto leggero della rotella della sveglia (una tacca)."""
    x = tt(0.012)
    return (np.sin(2 * np.pi * 3400 * x) * np.exp(-x * 500) * vel).astype(np.float32)


def ronzio(dur, vel=0.12):
    """Il telefono che vibra sul legno del comodino: ronzio basso con il tremolio del contatto."""
    x = tt(dur)
    c = np.sin(2 * np.pi * 150 * x) * (0.55 + 0.45 * np.sign(np.sin(2 * np.pi * 75 * x))) * np.minimum(1, x / 0.01)
    c *= np.minimum(1, (dur - x) / 0.02)
    return (lp(c, 1800, 2) * vel).astype(np.float32)


def suoneria(vel=0.1):
    """La sveglia del telefono: quattro note di marimba che si ripetono (Do maggiore, brillante)."""
    out = np.zeros(int(0.5 * s.SR), np.float32)
    for k, m in enumerate([84, 88, 91, 88]):
        x = tt(0.3)
        c = (np.sin(2 * np.pi * s.mtof(m) * x) + 0.25 * np.sin(2 * np.pi * s.mtof(m) * 4 * x) * np.exp(-x * 60)) * np.exp(-x * 14)
        i0 = int(k * 0.11 * s.SR)
        out[i0: i0 + len(c)] += c[: len(out) - i0].astype(np.float32)
    return out * vel


def stoffa(vel=0.2, dur=0.14):
    """Stoffa: il calzino strappato via, le dita che fanno scivolare il paio."""
    x = tt(dur)
    return (lp(rng.uniform(-1, 1, len(x)), 500, 4) * np.minimum(1, x / 0.015) * np.exp(-x * (4.2 / dur)) * vel).astype(np.float32)


def plastica(vel=0.08):
    """La confezione sottovuoto posata sul ripiano di vetro: un tocco secco, chiaro."""
    x = tt(0.07)
    c = (np.sin(2 * np.pi * 1700 * x) * 0.4 + lp(rng.uniform(-1, 1, len(x)), 2600, 4)) * np.exp(-x * 120)
    return (c * vel).astype(np.float32)


def chiavi(vel=0.06):
    """Il mazzo che si solleva dalla ciotola: tintinnii brevi e chiari, irregolari."""
    out = np.zeros(int(0.75 * s.SR), np.float32)
    for k in range(7):
        x = tt(0.18)
        f = rng.uniform(3200, 5200)
        c = (np.sin(2 * np.pi * f * x) + 0.5 * np.sin(2 * np.pi * f * 1.48 * x)) * np.exp(-x * 34)
        i0 = int((0.02 + k * 0.05 + rng.uniform(0, 0.03)) * s.SR)
        out[i0: i0 + len(c)] += (c * (1 - k / 9)).astype(np.float32)
    return out * vel


EFFETTI = [
    # domenica: la porta chiusa con la schiena (colpo e serratura)
    (T["dom_porta"] + 0.28, tonfo(0.24, 105, 0.2), "la schiena chiude la porta"),
    (T["dom_porta"] + 0.31, scatto(0.18, 820, 170), "la serratura scatta"),
    (T["dom_frigo"] + 0.95, plastica(0.08), "il tempeh posato sul ripiano"),
    (T["dom_sveglia"] + 0.42, vetro(0.11), "dito sulla rotella delle ore"),
    (T["dom_sveglia"] + 0.62, tic(0.03), "una tacca: 07 → 06"),
    (T["dom_sveglia"] + 1.12, scatto(0.06, 2600, 420), "interruttore «Attiva»"),
    (T["dom_vestiti"] + 0.44, stoffa(0.05, 0.42), "le dita raddrizzano il paio"),
    (T["dom_piano"] + 0.38, vetro(0.1), "dito sul calendario (scorre)"),
]
# lunedì 06:30: suoneria e vibrazione insieme, fino allo schiaffo su «Posticipa»
SLAP = T["lun_sveglia"] + 1.36
for k in range(4):
    t0 = T["lun_sveglia"] + k * 0.5
    if t0 < SLAP - 0.05:
        EFFETTI.append((t0, ronzio(min(0.25, SLAP - t0), 0.12), "vibrazione sul comodino"))
        EFFETTI.append((t0 + 0.01, suoneria(0.05), "suoneria della sveglia"))
fx_gate = SLAP
EFFETTI += [
    (SLAP, vetro(0.2, 1800), "la mano cade su «Posticipa»"),
    (SLAP + 0.005, tonfo(0.12, 160, 0.1), "il telefono batte sul comodino"),
    (T["lun_calzino"] + 0.38, stoffa(0.16, 0.2), "il calzino strappato via"),
    # le chiavi: la porta si chiude, si riapre, il mazzo esce dalla ciotola, la porta si richiude
    (T["lun_chiavi"] + 0.22, tonfo(0.26, 95, 0.18), "la porta si chiude"),
    (T["lun_chiavi"] + 0.24, scatto(0.16, 820, 170), "serratura"),
    (T["lun_chiavi"] + 0.93, scatto(0.14, 760, 150), "la maniglia: la porta si riapre"),
    (T["lun_chiavi"] + 1.43, chiavi(0.035), "il mazzo di chiavi preso dalla ciotola"),
    (T["lun_chiavi"] + 2.12, tonfo(0.22, 95, 0.18), "la porta si richiude"),
    (T["dom_porta2"] + 0.18, tonfo(0.3, 105, 0.2), "la schiena chiude la porta"),
    (T["dom_porta2"] + 0.21, scatto(0.15, 820, 170), "la serratura scatta"),
    (T["lun_porta"] + 0.25, stoffa(0.05, 0.9), "la schiena scivola giù lungo la porta"),
    (T["lun_frigo"] + 0.8, plastica(0.07), "la mano prende il tempeh"),
    (T["padella"] + 0.7, wood(0.06, 420), "cucchiaio di legno sul bordo della padella"),
    (T["padella"] + 1.85, wood(0.05, 400), "cucchiaio di legno sul bordo della padella"),
    (T["finale"] + 1.62, vetro(0.1), "dito sulle ore"),
    (T["finale"] + 1.85, tic(0.03), "una tacca: 06 → 07"),
    (T["finale"] + 2.26, vetro(0.1), "dito sui minuti"),
]
for q in range(6):
    EFFETTI.append((T["finale"] + 2.3 + q * 0.055, tic(0.025), "tacche dei minuti: 30 → 00"))
for t0, x, _ in EFFETTI:
    put(fx, x, t0, pan=0.05)

voce = s.traccia_voce(VOCE, os.path.join(HERE, "../../voce/prese"), DUR)
r = s.mixa(mus, fx, voce, DUR, HERE, EFFETTI)
print(r)
