"""Storyboard dai fotogrammi resi: un fotogramma per inquadratura (a metà, o all'istante indicato), con nome e tempo.
    python storyboard3.py <timeline.json> <cartella fotogrammi> <uscita.jpg>"""
import json, sys
from PIL import Image, ImageDraw, ImageFont
tl = json.load(open(sys.argv[1]))
D, OUT = sys.argv[2], sys.argv[3]
# istante scelto dentro l'inquadratura (frazione): dove l'azione si legge meglio
AT = {"apre": 0.55, "ripiani": 0.5, "indeciso": 0.7, "cerca": 0.45, "mancano": 0.75, "guarda": 0.75, "altra": 0.45,
      "stanco": 0.6, "idea": 0.8, "oggi": 0.6, "ricetta": 0.85, "prende": 0.3, "piatto": 0.5, "mangia": 0.3, "finale": 0.75}
cols, tw = 5, 300
th = int(tw * 1920 / 1080)
sh = tl["SHOTS"]
rows = (len(sh) + cols - 1) // cols
S = Image.new("RGB", (cols * (tw + 8) + 8, rows * (th + 40) + 8), (24, 24, 28))
dr = ImageDraw.Draw(S)
try:
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 15)
except OSError:
    font = ImageFont.load_default()
for i, s in enumerate(sh):
    t = s["t0"] + (s["t1"] - s["t0"]) * AT.get(s["id"], 0.5)
    f = min(int(round(t * tl["FPS"])), int(tl["DUR"] * tl["FPS"]) - 1)
    im = Image.open(f"{D}/f{f:05d}.png").convert("RGB").resize((tw, th), Image.LANCZOS)
    x, y = 8 + (i % cols) * (tw + 8), 8 + (i // cols) * (th + 40)
    S.paste(im, (x, y + 32))
    dr.text((x + 2, y + 8), f"{i + 1}. {s['id']}  {s['t0']:.1f}–{s['t1']:.1f} s", fill=(235, 235, 235), font=font)
S.save(OUT, quality=86)
print(OUT, S.size)
