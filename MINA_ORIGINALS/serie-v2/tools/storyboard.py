"""Storyboard da fotogrammi resi: un fotogramma per inquadratura (a metà), con nome e tempi.
Uso: python3 tools/storyboard.py ep07 <cartella fotogrammi f%05d.png> <uscita.jpg> [colonne] [larghezza]"""
import json, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont
ep, d, out = sys.argv[1:4]
cols = int(sys.argv[4]) if len(sys.argv) > 4 else 5
tw = int(sys.argv[5]) if len(sys.argv) > 5 else 300
here = os.path.dirname(os.path.abspath(__file__))
tl = json.loads(subprocess.check_output(['node', os.path.join(here, 'scheda.mjs'), ep, '--json']))
shots = tl['shots']
th = tw * 16 // 9
try:
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)
except OSError:
    font = ImageFont.load_default()
rows = (len(shots) + cols - 1) // cols
S = Image.new('RGB', (cols * (tw + 8) + 8, rows * (th + 34) + 8), 'white')
dr = ImageDraw.Draw(S)
for i, s in enumerate(shots):
    fr = int(round((s['t0'] + s['t1']) / 2 * 30))
    im = Image.open(os.path.join(d, f'f{fr:05d}.png')).convert('RGB').resize((tw, th), Image.LANCZOS)
    x, y = 8 + (i % cols) * (tw + 8), 8 + (i // cols) * (th + 34)
    S.paste(im, (x, y + 28))
    dr.text((x + 2, y + 6), f"{i + 1}. {s['id']}  {s['t0']:.1f}–{s['t1']:.1f} s", fill='black', font=font)
S.save(out, quality=88)
print(out, len(shots))
