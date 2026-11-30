"""
Narrazione V7: l'INTERO copione in una sola chiamata, con una sola istruzione vocale (un solo speaker).
Nessuna istruzione per blocco, nessun cambio di configurazione: l'identità resta quella di una sola generazione.
    python genera_v7.py <copione_v7.json> <uscita> [prese=4]
"""
import json, os, sys, time
import numpy as np, soundfile as sf, torch
COP, OUT = sys.argv[1], sys.argv[2]
N = int(sys.argv[3]) if len(sys.argv) > 3 else 4
os.makedirs(OUT, exist_ok=True)
torch.set_num_threads(4)
cop = json.load(open(COP))
testo = "\n\n".join(b["testo"] for b in cop["blocchi"])
from qwen_tts import Qwen3TTSModel
model = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign", device_map="cpu", dtype=torch.float32)
for k in range(N):
    p = os.path.join(OUT, f"intero_{k+1}.wav")
    if os.path.exists(p): continue
    torch.manual_seed(9100 + 53 * k)
    t0 = time.time()
    w, sr = model.generate_voice_design(text=testo, instruct=cop["istruzione_unica"], language="Italian", do_sample=True, temperature=0.8, top_p=0.92, max_new_tokens=900)
    sf.write(p, np.asarray(w[0], dtype=np.float32), sr)
    print(f"intero {k+1}: {len(w[0])/sr:.1f} s in {time.time()-t0:.0f} s", flush=True)
print("generato", flush=True)
