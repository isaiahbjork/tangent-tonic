# The can glass: etch the tangent mark near the base and the 12 oz pour line onto the photograph, as the
# copy describes them. Frosted (screen-blended white, soft), following the glass's curve.
# usage: python3 etch-glass.py <original glass.webp> <out dir>
import sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

src, dst = sys.argv[1], sys.argv[2]
img = Image.open(src).convert('RGB')
W, H = img.size
S = 4
lay = Image.new('L', (W * S, H * S), 0)
d = ImageDraw.Draw(lay)
L, R = 186, 418          # the glass's front edges at the 12 oz line
cx = (L + R) / 2
# 12 oz line: the front half of an ellipse (the glass seen a little from above)
y12, ry = 262, 9
pts = [((cx + (R - L) / 2 * math.cos(t)) * S, (y12 + ry * math.sin(t)) * S) for t in np.linspace(0.08 * math.pi, 0.92 * math.pi, 80)]
d.line(pts, fill=255, width=int(2.2 * S))
f = ImageFont.truetype(__file__.rsplit('/', 2)[0] + '/theme/assets/bricolage-wdth.woff2', 11 * S)
f.set_variation_by_axes([700, 75])
d.text(((R - 34) * S, (y12 + ry * 0.55 - 15) * S), '12 OZ', font=f, fill=255)
# the mark near the base: ring and the one line touching it at the lower right, rising to the right
r, lw = 13, 2.6
mx, my = cx - 6, 560
sx = 0.92  # a little narrower: it wraps round the glass
ring = [((mx + r * sx * math.cos(t)) * S, (my + r * math.sin(t)) * S) for t in np.linspace(0, 2 * math.pi, 100)]
d.line(ring + [ring[0]], fill=175, width=int(lw * S), joint='curve')
a = math.pi / 6; dd = r + lw
px, py = mx + math.sin(a) * dd * sx, my + math.cos(a) * dd
dx, dy = math.cos(a) * sx, -math.sin(a)
d.line([((px - dx * r * 1.45) * S, (py - dy * r * 1.45) * S), ((px + dx * r * 1.35) * S, (py + dy * r * 1.35) * S)], fill=175, width=int(lw * S))
lay = lay.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.5))
a = np.asarray(img).astype(np.float32) / 255
m = (np.asarray(lay).astype(np.float32) / 255 * 0.78)[..., None]
frost = 1 - (1 - a) * (1 - 0.85)          # screen with near-white
out = a * (1 - m) + frost * m
res = Image.fromarray((out * 255).clip(0, 255).astype(np.uint8))
res.save(f'{dst}/glass.webp', quality=86, method=6)
res.resize((120, 177), Image.LANCZOS).save(f'{dst}/glass-thumb.webp', quality=84, method=6)
