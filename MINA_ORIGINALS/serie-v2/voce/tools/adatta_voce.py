"""Posa una variante di voce sul montaggio già approvato, senza accelerare né cambiare intonazione.

Le inquadrature restano quelle della voce V7. Ogni frase che nella V7 partiva dopo una pausa (inizio di una presa o
sottotitolo staccato dal precedente) diventa un'àncora: nella presa nuova si taglia nel silenzio corrispondente e
la frase viene posata in modo che la voce attacchi nello stesso istante di prima. Così le battute restano sugli stacchi
e sulle azioni. Per ogni battuta si sceglie la presa con testo esatto che entra meglio negli spazi (nessuna
sovrapposizione con la frase seguente), poi la più mossa (escursione di intonazione).
I sottotitoli si ricalcolano dalle parole riconosciute (Whisper) e dai tratti di voce (VAD) della presa scelta.

    python adatta_voce.py <v7_epXX.json> <parole.json> <analisi.json> <uscita.json> [presa forzata: A1=A1_cont_2.wav,…]
uscita: {VOCE: [...], SOTTOTITOLI: [...], scelta: {...}, problemi: [...]}"""
import json, re, sys, unicodedata

V7, PAR, ANA, OUT = sys.argv[1:5]
FORZA = dict(x.split("=") for x in sys.argv[5].split(",")) if len(sys.argv) > 5 and sys.argv[5] else {}
v7, par, ana = json.load(open(V7)), json.load(open(PAR)), json.load(open(ANA))
GAP = 0.15      # silenzio minimo tra una frase e la seguente nel montaggio
PAUSA = 0.10    # pausa minima nella presa per poterla tagliare
CODA = 0.12     # aria dopo l'ultima parola di un ritaglio


def norm(s):
    s = unicodedata.normalize("NFKD", s.lower())
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.findall(r"[a-z0-9]+", s.replace("'", " ").replace("’", " "))


outro = next(s["t0"] for s in v7["shots"] if s["id"] == "outro")
subs = v7["SOTTOTITOLI"]
# frasi V7: sottotitoli raggruppati per presa e per pausa
voci = []
for v in v7["VOCE"]:
    fine = v["da"] + v["b"] - v["a"]
    mie = [s for s in subs if v["da"] - 0.1 <= s["t0"] <= fine + 0.1]
    frasi = []
    for s in mie:
        if not frasi or s["t0"] > frasi[-1][-1]["t1"] + 0.05:
            frasi.append([s])
        else:
            frasi[-1].append(s)
    voci.append({"id": v["id"], "frasi": frasi})
ancore = [(vi, fi, f[0]["t0"]) for vi, v in enumerate(voci) for fi, f in enumerate(v["frasi"])]


def taglia(nome, frasi):
    """Ritagli della presa `nome` per le frasi V7: [(frasi unite, a, b, attacco, fine voce, parole per sottotitolo)]."""
    d = par[nome]
    pw = d["parole"]
    attese = [norm(s["testo"]) for f in frasi for s in f]
    if [p["p"] for p in pw] != [w for a in attese for w in a]:
        return None
    # parole di ogni sottotitolo
    i, per_sub = 0, []
    for a in attese:
        per_sub.append(pw[i: i + len(a)])
        i += len(a)
    vad = d["vad"]
    pezzi, k, si = [], 0, 0
    tagli = []  # indici di frase dopo cui la presa ha una pausa tagliabile
    for fi in range(len(frasi) - 1):
        si += len(frasi[fi])
        ult, pri = per_sub[si - 1][-1], per_sub[si][0]
        buchi = [(vad[j][1], vad[j + 1][0]) for j in range(len(vad) - 1)
                 if vad[j + 1][0] - vad[j][1] >= PAUSA and ult["a"] < (vad[j][1] + vad[j + 1][0]) / 2 < pri["b"]]
        tagli.append(max(buchi, key=lambda g: g[1] - g[0]) if buchi else None)
    # gruppi: frasi unite quando la presa non ha pausa dove la V7 l'aveva
    gruppi, cur = [], [0]
    for fi, t in enumerate(tagli):
        if t is None:
            cur.append(fi + 1)
        else:
            gruppi.append((cur, t))
            cur = [fi + 1]
    gruppi.append((cur, None))
    out, prima = [], None
    s_idx = [0]
    for f in frasi:
        s_idx.append(s_idx[-1] + len(f))
    for g, buco in gruppi:
        a = (prima[0] + prima[1]) / 2 if prima else max(0.0, vad[0][0] - 0.06)
        inizio_voce = prima[1] if prima else vad[0][0]
        if buco:
            fine_voce = buco[0]
            b = (buco[0] + buco[1]) / 2
        else:
            fine_voce = vad[-1][1]
            b = min(d["durata"], fine_voce + CODA)
        ps = [per_sub[j] for j in range(s_idx[g[0]], s_idx[g[-1] + 1])]
        out.append({"frasi": g, "a": a, "b": b, "attacco": inizio_voce, "fine": fine_voce, "parole": ps})
        prima = buco
    return out


def posa(vi, pezzi):
    """Ogni pezzo attacca all'istante V7 della sua prima frase."""
    res = []
    for p in pezzi:
        t = voci[vi]["frasi"][p["frasi"][0]][0]["t0"]
        res.append(dict(p, da=t - (p["attacco"] - p["a"]), on=t, off=t + p["fine"] - p["attacco"]))
    return res


def limite(vi, fi):
    """Istante entro cui deve finire la voce della frase (vi, fi): prossima àncora o chiusura."""
    k = ancore.index(next(x for x in ancore if x[0] == vi and x[1] == fi))
    return (ancore[k + 1][2] if k + 1 < len(ancore) else outro) - GAP


scelta, problemi, VOCE, SOTT = {}, [], [], []
for vi, v in enumerate(voci):
    cand = []
    for nome in par:
        if not nome.startswith(v["id"] + "_"):
            continue
        if FORZA.get(v["id"]) and nome != FORZA[v["id"]]:
            continue
        m = ana.get(nome, {})
        if not m.get("esatto"):
            continue
        pz = taglia(nome, v["frasi"])
        if pz is None:
            continue
        pz = posa(vi, pz)
        sfora = sum(max(0.0, p["off"] - limite(vi, p["frasi"][-1])) for p in pz)
        unite = sum(len(p["frasi"]) - 1 for p in pz)
        cand.append((round(sfora, 2), unite, -(m.get("escursione_st") or 0), -(m.get("id_ref") or 0), nome, pz))
    if not cand:
        problemi.append(f"{v['id']}: nessuna presa con testo esatto")
        continue
    cand.sort(key=lambda c: (c[0] > 0.05, c[0], c[1], c[2]))
    sfora, unite, esc, idr, nome, pz = cand[0]
    scelta[v["id"]] = {"presa": nome, "sfora_s": sfora, "frasi_unite": unite, "escursione_st": -esc, "id_ref": -idr,
                       "candidate": [(c[4], c[0], c[1], -c[2]) for c in cand]}
    if sfora > 0:
        problemi.append(f"{v['id']}: la presa scelta ({nome}) sfora di {sfora:.2f} s sulla frase seguente")
    if unite:
        problemi.append(f"{v['id']}: {unite} pausa/e della V7 senza pausa nella presa: frasi posate insieme")
    for p in pz:
        VOCE.append({"id": v["id"], "file": nome, "a": round(p["a"], 3), "b": round(p["b"], 3), "da": round(p["da"], 3)})
        sh = p["da"] - p["a"]
        subs_g = [s for fi in p["frasi"] for s in v["frasi"][fi]]
        for j, (s, ws) in enumerate(zip(subs_g, p["parole"])):
            t0 = p["on"] if j == 0 else ws[0]["a"] + sh
            SOTT.append(dict(s, t0=round(t0, 2), _fine=ws[-1]["b"] + sh, _off=p["off"]))
# fine dei sottotitoli: fino al successivo se la voce continua, altrimenti fine voce + aria
for i, s in enumerate(SOTT):
    nx = SOTT[i + 1]["t0"] if i + 1 < len(SOTT) else outro
    fine = max(s["_fine"], min(s["_off"], s["_fine"] + 0.25)) + 0.1
    s["t1"] = round(min(nx, fine) if nx - fine > 0.05 else nx, 2)
for s in SOTT:
    s.pop("_fine"), s.pop("_off")
json.dump({"VOCE": VOCE, "SOTTOTITOLI": SOTT, "scelta": scelta, "problemi": problemi}, open(OUT, "w"),
          ensure_ascii=False, indent=1)
for k, c in scelta.items():
    print(k, c["presa"], "sfora", c["sfora_s"], "unite", c["frasi_unite"], "esc", c["escursione_st"])
print("\n".join(problemi) or "nessun problema")
