"""
Confronto Home: reference approvata ↔ screenshot reale dell'app.
  python3 scripts/screenshots/compare-home.py <reference> <screenshot app> <uscita.jpg> [misure.json]
Normalizza le due immagini alla stessa larghezza in punti (390 pt, 2 px per punto), le ritaglia alla stessa altezza e
produce: reference | app | sovrapposizione 50% | contorni della reference (rosso) sull'app.
Misura anche i bordi principali (banner, card, riga ingredienti, riquadri) cercando i cambi di colore lungo colonne
fisse e stampa le differenze in punti.
"""
import json
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont, ImageOps

W_PT = 390
K = 2  # px per punto nelle immagini normalizzate


def load(path):
    im = Image.open(path).convert('RGB')
    w = W_PT * K
    return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)


def edges(im):
    g = ImageOps.grayscale(im).filter(ImageFilter.FIND_EDGES)
    return g.point(lambda v: 255 if v > 28 else 0)


def runs(im, x, y0, y1, pred):
    """Intervalli verticali (in punti) lungo la colonna x dove pred(pixel) è vero, lunghi almeno 8 pt."""
    px = im.load()
    out, start = [], None
    for y in range(y0, min(y1, im.height)):
        ok = pred(px[x, y])
        if ok and start is None:
            start = y
        if not ok and start is not None:
            if y - start >= 8 * K:
                out.append((round(start / K), round(y / K)))
            start = None
    if start is not None and y1 - start >= 8 * K:
        out.append((round(start / K), round(min(y1, im.height) / K)))
    return out


def tinted(p):
    """Superfici verdi/pesca della Home (banner, riga ingredienti, riquadri), non il fondo crema."""
    r, g, b = p
    return (g >= r - 2 and b < g - 10) or (r > 245 and g < 240 and b < 215)


def main():
    ref_path, app_path, out = sys.argv[1:4]
    ref, app = load(ref_path), load(app_path)
    h = min(ref.height, app.height)
    ref, app = ref.crop((0, 0, ref.width, h)), app.crop((0, 0, app.width, h))
    blend = Image.blend(ref, app, 0.5)
    outline = app.copy()
    red = Image.new('RGB', app.size, (230, 30, 30))
    outline.paste(red, mask=edges(ref))
    gap = 24
    sheet = Image.new('RGB', (4 * ref.width + 5 * gap, h + 70), (255, 255, 255))
    d = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 26)
    except OSError:
        font = ImageFont.load_default()
    for i, (im, label) in enumerate([(ref, 'Reference'), (app, 'App reale'), (blend, 'Sovrapposizione 50%'), (outline, 'Contorni reference (rosso) su app')]):
        x = gap + i * (ref.width + gap)
        sheet.paste(im, (x, 60))
        d.text((x, 16), label, fill=(30, 30, 30), font=font)
    sheet.save(out, quality=88)

    # misure lungo colonne fisse (in punti): x=30 (lato sinistro), x=195 (centro), x=300 (destra)
    report = {}
    for name, im in (('reference', ref), ('app', app)):
        report[name] = {f'x{x}': runs(im, x * K, 0, h, tinted) for x in (30, 195, 300)}
    for col in ('x30', 'x195', 'x300'):
        print(col, 'reference', report['reference'][col])
        print(col, 'app      ', report['app'][col])
    if len(sys.argv) > 4:
        json.dump(report, open(sys.argv[4], 'w'), indent=2)


if __name__ == '__main__':
    main()
