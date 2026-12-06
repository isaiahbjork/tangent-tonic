# Put the current tangent lockup on the generated can photographs.
# The photos were made before the round-3 mark: their cans carry a ring with a line through it that runs into
# the "t". For each can this erases the whole old lockup (mark + "tangent") by inpainting, puts the label's
# grain back, and sets the real lockup in its place: the mark from labels.js (a ring and one line touching
# it once at the lower right, rising to the right) and "tangent" in Bricolage Grotesque 800 condensed, as on
# the 3D can's label. It is fitted to the old word's ink box, on the photo's baseline angle, in the photo's
# own ink colour, softened to the photo's focus.
# usage: python3 remark.py <dir with the untouched 800 px originals> <out dir> [names...]   (800 + 400 px webp)
import sys, math
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter

DEBUG = True
FONT = __file__.rsplit('/', 2)[0] + '/theme/assets/bricolage-wdth.woff2'

# name: [(box x0, y0, x1, y1 round the whole old lockup, word start x (the "t"), baseline angle deg, blur px)]
# coordinates on the 800 px file
MARKS = {
    'pack-blood-orange-yuzu':   [(288, 356, 409, 402, 312, 0, 0.7)],
    'pack-grapefruit-rosemary': [(277, 332, 406, 378, 301, 0, 0.7)],
    'pack-lime-ginger':         [(263, 331, 391, 378, 287, 0, 0.7)],
    'pack-cherry-cola-bitters': [(250, 334, 381, 382, 278, 0, 0.8)],
    'feed-bar':                 [(250, 338, 329, 372, 266, 0, 0.8)],
    'feed-desk':                [(317, 283, 420, 319, 340, 0, 0.9)],
    'feed-ferry':               [(334, 358, 404, 389, 350, 0, 0.7)],
    'feed-picnic':              [(198, 346, 246, 369, 211, 1, 0.6), (314, 343, 362, 369, 327, 2, 0.6),
                                 (422, 328, 467, 357, 435, 4, 0.6), (543, 349, 590, 386, 556, 14, 0.6)],
    'feed-pour':                [(231, 358, 316, 394, 250, 0, 0.7)],
    'feed-rooftop':             [(281, 304, 359, 342, 300, 10, 0.8), (442, 302, 528, 344, 463, -18, 0.8)],
}

def lockup(word_h, word_w):
    """Render the lockup big, then squeeze it so the word's ink box is word_w x word_h. Returns an L image
    and the word's ink box origin inside it."""
    size = 200
    f = ImageFont.truetype(FONT, size)
    f.set_variation_by_axes([800, 75])
    s = size / 64  # labels.js draws at 64 px: ring r 17, line 6, ring centre 40 left of the word and 28 above its baseline
    pad = int(120 * s)
    tw = int(f.getlength('tangent')) + 2 * pad
    img = Image.new('L', (tw, int(size * 2.2)), 0)
    d = ImageDraw.Draw(img)
    base = int(size * 1.4)
    d.text((pad, base), 'tangent', font=f, fill=255, anchor='ls')
    word = np.asarray(img) > 0
    ys, xs = np.where(word)
    wx0, wx1, wy0, wy1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    r, lw = 17 * s, 6 * s
    cx, cy = pad - 40 * s, base - 28 * s
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=255, width=int(lw))
    a = math.pi / 6
    dd = r + lw
    px, py = cx + math.sin(a) * dd, cy + math.cos(a) * dd
    dx, dy = math.cos(a), -math.sin(a)
    p0 = (px - dx * r * 1.45, py - dy * r * 1.45); p1 = (px + dx * r * 1.35, py + dy * r * 1.35)
    d.line([p0, p1], fill=255, width=int(lw))
    for q in (p0, p1): d.ellipse([q[0] - lw / 2, q[1] - lw / 2, q[0] + lw / 2, q[1] + lw / 2], fill=255)
    sx, sy = word_w / (wx1 - wx0), word_h / (wy1 - wy0)
    out = img.resize((max(1, round(img.width * sx)), max(1, round(img.height * sy))), Image.LANCZOS)
    return out, (wx0 * sx, wy0 * sy)

def remark(img, x0, y0, x1, y1, tx, ang, blur):
    full = np.asarray(img).astype(np.float32)
    H, W = full.shape[:2]
    c = ((x0 + x1) / 2, (y0 + y1) / 2)
    # straighten the text: rotate the photo about the box centre so the baseline is level
    M = cv2.getRotationMatrix2D(c, ang, 1.0)
    Mi = cv2.getRotationMatrix2D(c, -ang, 1.0)
    a = cv2.warpAffine(full, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT) if ang else full.copy()
    box = a[y0:y1, x0:x1]
    bg = np.median(box.reshape(-1, 3), axis=0)
    lum = box @ np.array([0.3, 0.59, 0.11]); bl = bg @ np.array([0.3, 0.59, 0.11])
    dev = lum - bl
    dark = abs(np.percentile(dev, 3)) > abs(np.percentile(dev, 97))  # dark ink on a light label, or the reverse
    ink = (-dev if dark else dev)
    top = np.percentile(ink, 99.5)
    inkm = ink > max(14.0, 0.42 * top)
    inkcol = np.median(box[ink > 0.7 * top], axis=0)
    # the old word's ink box (columns from the "t" on)
    # (rows and columns with real ink, the longest run of them: droplets and stray edges don't count)
    def run(v, k):
        best, st, cur = (0, 0), None, None
        for i, on in enumerate(list(v >= k) + [False]):
            if on and st is None: st = i
            if not on and st is not None:
                if i - st > best[1] - best[0]: best = (st, i)
                st = None
        return best
    wm = inkm[:, tx - x0 - 1:]
    r0, r1 = run(wm.sum(axis=1), 2)
    cols = np.where(wm[r0:r1].sum(axis=0) >= 2)[0]
    gap = max(2, 0.35 * (r1 - r0))
    groups, g0 = [], cols[0]
    for p, q in zip(cols[:-1], cols[1:]):
        if q - p > gap: groups.append((g0, p + 1)); g0 = q
    groups.append((g0, cols[-1] + 1))
    c0, c1 = max(groups, key=lambda g: g[1] - g[0])
    wx0, wx1 = c0 + tx - 1, c1 + tx - 1
    wy0, wy1 = r0 + y0, r1 + y0
    if DEBUG: print('  word', wx0, wy0, wx1, wy1, 'ink', inkcol.round(), 'dark' if dark else 'light')
    # erase: every ink pixel in the box, grown a little, inpainted, with the label's grain put back
    mask = np.zeros((H, W), np.uint8)
    mask[y0:y1, x0:x1] = inkm.astype(np.uint8) * 255
    mask = cv2.dilate(mask, np.ones((3, 3), np.uint8), iterations=2 if (y1 - y0) > 30 else 1)
    bgr = cv2.cvtColor(np.clip(a, 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR)
    clean = cv2.cvtColor(cv2.inpaint(bgr, mask, 4, cv2.INPAINT_TELEA), cv2.COLOR_BGR2RGB).astype(np.float32)
    m = mask > 0
    sd = float(np.clip(box[~inkm].std(axis=0).mean() * 0.35, 1.0, 6.0))
    clean[m] += np.random.default_rng(7).normal(0, sd, (m.sum(), 1))
    # the new lockup, fitted to the old word's box
    lay, (ox, oy) = lockup(wy1 - wy0, wx1 - wx0)
    lay = lay.filter(ImageFilter.GaussianBlur(blur))
    al = np.zeros((H, W), np.float32)
    X0, Y0 = int(round(wx0 - ox)), int(round(wy0 - oy))
    L = np.asarray(lay).astype(np.float32) / 255 * 0.96
    ys0, xs0 = max(0, Y0), max(0, X0)
    ys1, xs1 = min(H, Y0 + L.shape[0]), min(W, X0 + L.shape[1])
    al[ys0:ys1, xs0:xs1] = L[ys0 - Y0:ys1 - Y0, xs0 - X0:xs1 - X0]
    res = clean * (1 - al[..., None]) + inkcol * al[..., None]
    # only what changed goes back, through the inverse rotation
    touched = np.maximum(m.astype(np.float32), al)
    touched = cv2.dilate(touched, np.ones((3, 3), np.uint8))
    if ang:
        res = cv2.warpAffine(res, Mi, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
        touched = cv2.warpAffine(touched, Mi, (W, H), flags=cv2.INTER_LINEAR)
    touched = cv2.GaussianBlur(touched, (0, 0), 0.8)[..., None].clip(0, 1)
    out = full * (1 - touched) + res * touched
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))

if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]
    for name in sys.argv[3:] or list(MARKS):
        img = Image.open(f'{src}/{name}.webp').convert('RGB')
        for mk in MARKS[name]:
            img = remark(img, *mk)
        img.save(f'{dst}/{name}.webp', quality=86, method=6)
        small = '-sm' if name.startswith('pack-') else '-400'
        img.resize((400, int(img.height * 400 / img.width + 0.5)), Image.LANCZOS).save(f'{dst}/{name}{small}.webp', quality=84, method=6)
        print(name, len(MARKS[name]))
