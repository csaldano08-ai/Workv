"""Foglio di provini: python sheet.py <cartella> <uscita.jpg> [colonne] [larghezza miniatura]"""
import sys, glob, os
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 6
tw = int(sys.argv[4]) if len(sys.argv) > 4 else 270
fs = sorted(glob.glob(os.path.join(d, 't*.png')))
im0 = Image.open(fs[0])
th = int(tw * im0.size[1] / im0.size[0])
rows = (len(fs) + cols - 1) // cols
S = Image.new('RGB', (cols * (tw + 6), rows * (th + 26)), 'white')
dr = ImageDraw.Draw(S)
for i, f in enumerate(fs):
    im = Image.open(f).convert('RGB').resize((tw, th))
    x, y = (i % cols) * (tw + 6), (i // cols) * (th + 26)
    S.paste(im, (x, y + 22))
    dr.text((x + 4, y + 4), os.path.basename(f)[1:-4] + ' s', fill='black')
S.save(out, quality=88)
