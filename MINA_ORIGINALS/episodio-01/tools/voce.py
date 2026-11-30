"""
Narrazione dell'episodio con una voce PROGETTATA da descrizione (Qwen3-TTS VoiceDesign): non imita nessuna persona reale.
Tutta la narrazione si genera in un'unica chiamata per presa, così la voce resta la stessa in ogni battuta; poi
Whisper (tempi delle parole) la taglia nelle battute. Si generano più prese e si sceglie con misure oggettive.

    python voce.py <narrazione.json> <cartella uscita> [prese=3]
"""
import json
import os
import re
import sys
import time

import numpy as np
import soundfile as sf
import torch

SRC, OUT = sys.argv[1], os.path.abspath(sys.argv[2])
TAKES = int(sys.argv[3]) if len(sys.argv) > 3 else 3
os.makedirs(OUT, exist_ok=True)
torch.set_num_threads(4)
cop = json.load(open(SRC))
# Le battute si uniscono con una pausa marcata (punto e a capo): il modello le legge come un racconto continuo.
testo = "\n\n".join(b["testo"] for b in cop["battute"])

from qwen_tts import Qwen3TTSModel  # noqa: E402

t0 = time.time()
model = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign", device_map="cpu", dtype=torch.float32)
print(f"modello caricato in {time.time() - t0:.0f} s", flush=True)
for k in range(TAKES):
    path = os.path.join(OUT, f"presa_{k + 1}.wav")
    if os.path.exists(path):
        continue
    torch.manual_seed(1000 + k)
    t1 = time.time()
    wavs, sr = model.generate_voice_design(text=testo, instruct=cop["istruzione"], language="Italian", do_sample=True, temperature=0.8, top_p=0.9, max_new_tokens=1400)
    a = np.asarray(wavs[0], dtype=np.float32)
    sf.write(path, a, sr)
    print(f"presa {k + 1}: {len(a) / sr:.1f} s di audio in {time.time() - t1:.0f} s", flush=True)
print("fatto", flush=True)
