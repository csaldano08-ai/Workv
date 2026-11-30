"""Prova con VoxCPM2: tutto il racconto in UNA chiamata, una sola descrizione di voce (stessa regola della V7).
    python genera_vox.py <copione_v7.json> <cartella uscita> <numero prese>"""
import json, os, sys, time
import numpy as np, soundfile as sf, torch
from voxcpm import VoxCPM
COP, OUT, N = sys.argv[1], sys.argv[2], int(sys.argv[3])
os.makedirs(OUT, exist_ok=True)
cop = json.load(open(COP))
descr = ("Voce maschile italiana di circa trent'anni, timbro caldo e leggermente roco, tono confidenziale e amichevole, "
         "ritmo spedito e disinvolto da chiacchierata tra amici: un narratore che racconta con simpatia la giornata di un amico; "
         "passa con naturalezza dalla vivacità all'ironia, dalla curiosità alle domande vere, dalla sorpresa al sollievo, "
         "ma resta sempre la stessa persona; vocali finali complete, mai da doppiatore o da televendita")
testo = "\n".join(b["testo"] for b in cop["blocchi"])
model = VoxCPM.from_pretrained("openbmb/VoxCPM2", load_denoiser=False, optimize=False)
for k in range(1, N + 1):
    torch.manual_seed(7700 + 41 * k); t0 = time.time()
    w = model.generate(text=f"({descr}){testo}", cfg_value=2.0, inference_timesteps=10, max_len=4096)
    sf.write(os.path.join(OUT, f"intero_{k}.wav"), np.asarray(w, np.float32), model.tts_model.sample_rate)
    print(f"intero {k}: {len(w) / model.tts_model.sample_rate:.1f} s in {time.time() - t0:.0f} s", flush=True)
print("generato", flush=True)
