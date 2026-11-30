"""
Generazione delle interpretazioni: ogni blocco da solo (mai l'intero copione in un colpo), in tre stili
(naturale / espressiva / ironica) e più semi. Motore: Qwen3-TTS VoiceDesign (già nel progetto). Controllo realmente
supportato: istruzione in linguaggio naturale su timbro, emozione e prosodia (`instruct`), separata dal testo:
le indicazioni di recitazione NON vengono pronunciate. Nessun tag emozionale inventato.
    python genera.py <copione.json> <uscita> [semi=2]
"""
import json, os, sys, time
import numpy as np, soundfile as sf, torch

COP, OUT = sys.argv[1], sys.argv[2]
SEEDS = int(sys.argv[3]) if len(sys.argv) > 3 else 2
ONLY = os.environ.get("ONLY", "").split(",") if os.environ.get("ONLY") else None
os.makedirs(OUT, exist_ok=True)
torch.set_num_threads(4)
cop = json.load(open(COP))
from qwen_tts import Qwen3TTSModel
t0 = time.time()
model = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign", device_map="cpu", dtype=torch.float32)
print(f"modello caricato in {time.time()-t0:.0f} s", flush=True)
for b in cop["blocchi"]:
    if ONLY and b["id"] not in ONLY: continue
    for stile, desc in cop["stili"].items():
        instruct = f"{cop['voce_base']} {desc} Come va detta questa battuta: {cop['regia_per_blocco'][b['id']]}."
        for s in range(SEEDS):
            p = os.path.join(OUT, f"{b['id']}_{stile}_{s+1}.wav")
            if os.path.exists(p): continue
            torch.manual_seed(7000 + 31 * s + int(b["id"][1:]))
            t1 = time.time()
            w, sr = model.generate_voice_design(text=b["testo"], instruct=instruct, language="Italian", do_sample=True, temperature=0.8, top_p=0.92, max_new_tokens=450)
            sf.write(p, np.asarray(w[0], dtype=np.float32), sr)
            print(f"{b['id']} {stile} {s+1}: {len(w[0])/sr:.1f} s in {time.time()-t1:.0f} s", flush=True)
print("generato", flush=True)
