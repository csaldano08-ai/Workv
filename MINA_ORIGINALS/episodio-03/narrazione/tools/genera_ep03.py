"""Voce EP03 con la configurazione approvata (VoxCPM2): tutto il copione in UNA chiamata, timbro clonato dalla presa
di riferimento della «voce V7» (episodio-02/audio/voce-v7/riferimento_voce_v7.wav, modo «continuazione»). Le note di recitazione non vanno al motore.
    python genera_ep03.py <copione.json> <riferimento.wav> <testo riferimento> <uscita> <modo: ref|cont> <prese>"""
import json, os, sys, time
import numpy as np, soundfile as sf, torch
from voxcpm import VoxCPM
COP, REF, REFTXT, OUT, MODO, N = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5], int(sys.argv[6])
os.makedirs(OUT, exist_ok=True)
testo = " ".join(b["testo"] for b in json.load(open(COP))["blocchi"])
model = VoxCPM.from_pretrained("openbmb/VoxCPM2", load_denoiser=False, optimize=False)
kw = dict(reference_wav_path=REF) if MODO == "ref" else dict(reference_wav_path=REF, prompt_wav_path=REF, prompt_text=open(REFTXT).read().strip())
for k in range(1, N + 1):
    f = os.path.join(OUT, f"{MODO}_{k}.wav")
    if os.path.exists(f): continue          # ripresa dopo un riavvio
    torch.manual_seed(7700 + 41 * k); t0 = time.time()
    w = model.generate(text=testo, cfg_value=2.0, inference_timesteps=10, max_len=4096, **kw)
    sf.write(f, np.asarray(w, np.float32), model.tts_model.sample_rate)
    print(f"{MODO} {k}: {len(w) / model.tts_model.sample_rate:.1f} s in {time.time() - t0:.0f} s", flush=True)
print("generato", flush=True)
