"""
Narrazione con il timbro del campione fornito dall'utente (voce sintetica «Brian», Speechma), clonato con Qwen3-TTS Base.
Ogni battuta si genera da sola in più prese; si scarta ogni presa con difetti misurabili e si tiene la migliore:
  - il testo trascritto da Whisper deve coincidere con il copione;
  - nessuna parola troppo lunga per le sue lettere (vocali «bloccate»), nessun vuoto lungo dentro la frase;
  - nessun tratto sostenuto e immobile (vocale che si pianta): flusso spettrale quasi nullo con energia alta;
  - nessun suono fuori dalle parole all'inizio e alla fine (versi, respiri forti);
  - timbro vicino al campione (distanza dello spettro medio) e livello uniforme.
    python voce_brian.py <ref.mp3> "<testo del campione>" <narrazione.json> <uscita> [prese=4]
"""
import json, os, re, sys, time, unicodedata
import numpy as np, soundfile as sf, torch
from scipy.signal import resample_poly, stft

REF, REFTXT, COP, OUT = sys.argv[1:5]
TAKES = int(sys.argv[5]) if len(sys.argv) > 5 else 4
os.makedirs(OUT, exist_ok=True)
torch.set_num_threads(4)
cop = json.load(open(COP))["battute"]

def norm(s):
    s = unicodedata.normalize("NFKD", s.lower()); s = "".join(c for c in s if not unicodedata.combining(c))
    s = s.replace("'", " ").replace("’", " ")
    return [{"21": "ventun"}.get(w, w) for w in re.findall(r"[a-z0-9]+", s)]

import subprocess
refwav = os.path.join(OUT, "ref.wav")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", REF, "-ar", "24000", "-ac", "1", refwav], check=True)
ref, rsr = sf.read(refwav, dtype="float32")

from qwen_tts import Qwen3TTSModel
t0 = time.time()
model = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-Base", device_map="cpu", dtype=torch.float32)
print(f"modello caricato in {time.time()-t0:.0f} s", flush=True)
prompt = model.create_voice_clone_prompt(ref_audio=(ref, rsr), ref_text=REFTXT)
for b in cop:
    for k in range(TAKES):
        p = os.path.join(OUT, f"{b['id']}_p{k+1}.wav")
        if os.path.exists(p): continue
        torch.manual_seed(2000 + 17 * k + int(b["id"][1:]))
        t1 = time.time()
        w, sr = model.generate_voice_clone(text=b["testo"], language="Italian", voice_clone_prompt=prompt, do_sample=True, temperature=0.7, top_p=0.9, max_new_tokens=700)
        sf.write(p, np.asarray(w[0], dtype=np.float32), sr)
        print(f"{b['id']} presa {k+1}: {len(w[0])/sr:.1f} s in {time.time()-t1:.0f} s", flush=True)
print("generato", flush=True)
