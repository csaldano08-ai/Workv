"""Voce serie V2 (VoxCPM2): una presa per battuta, timbro della voce V7.
modo «ctl»: clonazione controllabile, (istruzione di stile) + testo, solo riferimento audio;
modo «cont»: continuazione dal riferimento (prompt_wav + prompt_text), senza istruzioni (riserva per l'identità).
    python genera_v2.py <copione.json> <riferimento.wav> <testo riferimento> <uscita> <ctl:N> <cont:N> [id,id…]"""
import json, os, sys, time
import numpy as np, soundfile as sf, torch
from voxcpm import VoxCPM
COP, REF, REFTXT, OUT = sys.argv[1:5]
NCTL, NCONT = int(sys.argv[5].split(":")[1]), int(sys.argv[6].split(":")[1])
SOLO = sys.argv[7].split(",") if len(sys.argv) > 7 else None
os.makedirs(OUT, exist_ok=True)
model = VoxCPM.from_pretrained("openbmb/VoxCPM2", load_denoiser=False, optimize=False)
sr = model.tts_model.sample_rate
ptxt = open(REFTXT).read().strip()
for b in json.load(open(COP))["blocchi"]:
    if SOLO and b["id"] not in SOLO: continue
    lav = [("ctl", k) for k in range(1, NCTL + 1)] + [("cont", k) for k in range(1, NCONT + 1)]
    for modo, k in lav:
        f = os.path.join(OUT, f"{b['id']}_{modo}_{k}.wav")
        if os.path.exists(f): continue
        torch.manual_seed(9100 + 37 * k + (0 if modo == "ctl" else 500)); t0 = time.time()
        if modo == "ctl":
            w = model.generate(text=f"({b['stile']}){b['testo']}", reference_wav_path=REF, cfg_value=2.0, inference_timesteps=10, max_len=1200)
        else:
            w = model.generate(text=b["testo"], reference_wav_path=REF, prompt_wav_path=REF, prompt_text=ptxt, cfg_value=2.0, inference_timesteps=10, max_len=1200)
        sf.write(f, np.asarray(w, np.float32), sr)
        print(f"{b['id']} {modo} {k}: {len(w) / sr:.1f} s in {time.time() - t0:.0f} s", flush=True)
print("generato", flush=True)
