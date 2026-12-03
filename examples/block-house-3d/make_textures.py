#!/usr/bin/env python3
"""Cut textures for the block houses out of a reference image.

Usage:
  python3 make_textures.py                      # use refs/crops.json
  python3 make_textures.py --config my.json     # another crop config
  python3 make_textures.py --make-sample        # draw a sample reference sheet first

crops.json:
{
  "source": "refs/sample_reference.jpg",
  "outputs": [
    {"name": "facade_a", "quad": [[x,y],[x,y],[x,y],[x,y]], "size": [512, 512]},
    {"name": "wall_a",   "quad": [...], "size": [256, 256], "seamless": true}
  ]
}
quad = 4 corners of the surface in the photo, in order
top-left, top-right, bottom-right, bottom-left. The surface is
straightened (perspective removed) into a flat `size` texture.
`seamless: true` blends the edges so the texture can repeat on a wall.
"""
import argparse
import json
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent


# ---------------------------------------------------------------- cropping
def rectify(img, quad, size):
    (tl, tr, br, bl) = quad
    # PIL QUAD wants: upper-left, lower-left, lower-right, upper-right
    data = (*tl, *bl, *br, *tr)
    return img.transform(tuple(size), Image.QUAD, data, resample=Image.BICUBIC)


def make_seamless(img):
    a = np.asarray(img).astype(np.float32)
    h, w = a.shape[:2]
    rolled = np.roll(a, (h // 2, w // 2), axis=(0, 1))
    y = 1 - np.abs(np.linspace(-1, 1, h))
    x = 1 - np.abs(np.linspace(-1, 1, w))
    m = np.clip(np.minimum.outer(y, x) * 3, 0, 1)[..., None]
    return Image.fromarray((a * m + rolled * (1 - m)).astype(np.uint8))


def surface_maps(tex, strength=2.5):
    """Guess a normal map (from brightness = height) and a roughness map
    (bluish pixels = glass = shiny) so the flat photo reacts to light."""
    a = np.asarray(tex.convert("RGB")).astype(np.float32) / 255
    h = np.asarray(tex.convert("L").filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32) / 255
    # wrap-around gradient so seamless textures stay seamless
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * strength
    n = np.dstack([-dx, dy, np.ones_like(h)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    normal = Image.fromarray(((n * 0.5 + 0.5) * 255).astype(np.uint8))
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    glass = np.clip((b - np.maximum(r, g) - 0.04) * 8, 0, 1)
    rough = 0.92 - 0.12 * h - 0.65 * glass
    rough_img = Image.fromarray((np.clip(rough, 0.05, 1) * 255).astype(np.uint8)).convert("RGB")
    return normal, rough_img


def cut(config_path):
    cfg = json.loads(Path(config_path).read_text())
    src = Image.open(HERE / cfg["source"]).convert("RGB")
    out_dir = HERE / "textures"
    out_dir.mkdir(exist_ok=True)
    for o in cfg["outputs"]:
        tex = rectify(src, o["quad"], o.get("size", [512, 512]))
        if o.get("seamless"):
            tex = make_seamless(tex)
        path = out_dir / f'{o["name"]}.png'
        tex.save(path)
        normal, rough = surface_maps(tex)
        normal.save(out_dir / f'{o["name"]}_normal.png')
        rough.save(out_dir / f'{o["name"]}_rough.png')
        print("wrote", path.relative_to(HERE), "+ _normal + _rough")


# ------------------------------------------------- sample reference sheet
def homography(src, dst):
    """3x3 H with dst ~ H * src."""
    A = []
    for (x, y), (u, v) in zip(src, dst):
        A.append([x, y, 1, 0, 0, 0, -u * x, -u * y, -u])
        A.append([0, 0, 0, x, y, 1, -v * x, -v * y, -v])
    _, _, vt = np.linalg.svd(np.array(A, dtype=np.float64))
    H = vt[-1].reshape(3, 3)
    return H / H[2, 2]


def paste_in_perspective(sheet, flat, quad):
    w, h = flat.size
    corners = [(0, 0), (w, 0), (w, h), (0, h)]
    # PIL PERSPECTIVE maps output(sheet) -> input(flat)
    Hinv = homography(quad, corners)
    coeffs = (Hinv / Hinv[2, 2]).flatten()[:8]
    warped = flat.convert("RGBA").transform(sheet.size, Image.PERSPECTIVE, tuple(coeffs), Image.BICUBIC)
    sheet.alpha_composite(warped)


def noise(img, amount=10, seed=0):
    rng = np.random.default_rng(seed)
    a = np.asarray(img.convert("RGB")).astype(np.int16)
    a = a + rng.integers(-amount, amount + 1, a.shape[:2])[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def draw_window(d, x, y, w, h, frame, glass, shutter=None):
    if shutter:
        sw = w // 2
        for sx in (x - sw - 4, x + w + 4):
            d.rectangle([sx, y, sx + sw, y + h], fill=shutter, outline=(40, 40, 40), width=2)
            for ly in range(y + 8, y + h - 4, 10):
                d.line([sx + 4, ly, sx + sw - 4, ly], fill=(0, 0, 0, 60), width=2)
    d.rectangle([x - 6, y - 6, x + w + 6, y + h + 6], fill=frame)
    d.rectangle([x, y, x + w, y + h], fill=glass)
    d.line([x + w // 2, y, x + w // 2, y + h], fill=frame, width=5)
    d.line([x, y + h // 2, x + w, y + h // 2], fill=frame, width=5)
    d.polygon([(x + 6, y + h - 6), (x + w // 2 - 8, y + 6), (x + w // 2 - 2, y + 6), (x + 12, y + h - 6)], fill=(255, 255, 255, 70))
    d.rectangle([x - 12, y + h + 6, x + w + 12, y + h + 14], fill=(225, 220, 205))


def facade_cream():
    W, H = 600, 600
    im = Image.new("RGB", (W, H), (236, 220, 180))
    d = ImageDraw.Draw(im, "RGBA")
    random.seed(1)
    for _ in range(400):  # plaster stains
        x, y, r = random.randint(0, W), random.randint(0, H), random.randint(4, 26)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(150, 120, 80, 12))
    d.rectangle([0, H - 60, W, H], fill=(170, 160, 145))  # plinth
    d.rectangle([0, 0, W, 16], fill=(205, 190, 155))
    for x in (90, 420):
        draw_window(d, x, 80, 90, 120, (245, 245, 240), (70, 110, 140), shutter=(60, 120, 160))
    draw_window(d, 420, 320, 90, 120, (245, 245, 240), (70, 110, 140), shutter=(60, 120, 160))
    d.rectangle([150, 300, 290, H - 60], fill=(250, 248, 240))  # door
    d.rectangle([162, 312, 278, H - 60], fill=(110, 70, 40))
    d.line([220, 312, 220, H - 60], fill=(80, 50, 30), width=4)
    d.ellipse([200, 420, 210, 430], fill=(220, 190, 90))
    d.rectangle([140, 285, 300, 300], fill=(180, 60, 50))  # awning strip
    for pot in (60, 330):
        d.rectangle([pot, H - 90, pot + 50, H - 60], fill=(170, 80, 50))
        d.ellipse([pot - 10, H - 130, pot + 60, H - 80], fill=(60, 130, 60))
    return noise(im, 8, 1).convert("RGBA")


def facade_shop():
    W, H = 600, 600
    im = Image.new("RGB", (W, H), (196, 104, 74))
    d = ImageDraw.Draw(im, "RGBA")
    for y in range(0, H - 220, 22):  # brick courses
        off = 0 if (y // 22) % 2 else 22
        for x in range(-off, W, 44):
            c = random.randint(-14, 14)
            d.rectangle([x + 2, y + 2, x + 42, y + 20], fill=(190 + c, 98 + c, 68 + c))
    for x in (80, 260, 440):
        draw_window(d, x, 70, 80, 120, (240, 235, 225), (60, 80, 100))
    d.rectangle([0, H - 230, W, H - 190], fill=(40, 70, 60))  # sign
    d.text((W // 2 - 70, H - 222), "CAFE  &  BAKERY", fill=(240, 220, 160))
    for i in range(10):  # striped awning
        d.polygon([(i * 60, H - 190), (i * 60 + 60, H - 190), (i * 60 + 70, H - 150), (i * 60 + 10, H - 150)],
                  fill=(230, 230, 220) if i % 2 else (40, 110, 90))
    d.rectangle([0, H - 150, W, H], fill=(55, 45, 40))
    d.rectangle([30, H - 140, 360, H - 10], fill=(240, 200, 120))  # lit shop window
    for x in range(30, 360, 66):
        d.line([x, H - 140, x, H - 10], fill=(55, 45, 40), width=6)
    d.rectangle([420, H - 140, 540, H], fill=(90, 60, 40))
    d.rectangle([435, H - 125, 525, H - 60], fill=(240, 200, 120))
    return noise(im, 8, 2).convert("RGBA")


def patch_plaster(c=(236, 220, 180), size=300, seed=3):
    im = Image.new("RGB", (size, size), c)
    d = ImageDraw.Draw(im, "RGBA")
    rnd = random.Random(seed)
    for _ in range(300):
        x, y, r = rnd.randint(0, size), rnd.randint(0, size), rnd.randint(3, 20)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(140, 110, 70, 14))
    return noise(im, 10, seed).convert("RGBA")


def patch_brick(size=300):
    im = Image.new("RGB", (size, size), (120, 110, 100))
    d = ImageDraw.Draw(im, "RGBA")
    rnd = random.Random(4)
    for row, y in enumerate(range(0, size, 25)):
        off = 0 if row % 2 else 25
        for x in range(-off, size, 50):
            c = rnd.randint(-18, 18)
            d.rectangle([x + 2, y + 2, x + 48, y + 23], fill=(190 + c, 98 + c, 68 + c))
    return noise(im, 8, 4).convert("RGBA")


def patch_roof(size=300):
    im = Image.new("RGB", (size, size), (90, 40, 30))
    d = ImageDraw.Draw(im, "RGBA")
    rnd = random.Random(5)
    for row, y in enumerate(range(-10, size, 30)):
        off = 0 if row % 2 else 20
        for x in range(-off, size + 40, 40):
            c = rnd.randint(-15, 15)
            d.rounded_rectangle([x + 1, y, x + 39, y + 34], radius=14, fill=(165 + c, 70 + c, 45 + c))
            d.line([x + 4, y + 30, x + 36, y + 30], fill=(80, 30, 20), width=3)
    return noise(im, 8, 5).convert("RGBA")


def make_sample():
    """Fake 'reference photo': surfaces seen at an angle, like a real street shot."""
    sheet = Image.new("RGBA", (1600, 1100), (175, 200, 215, 255))
    d = ImageDraw.Draw(sheet)
    d.rectangle([0, 720, 1600, 1100], fill=(110, 110, 112))
    crops = {
        "facade_a": [[80, 120], [640, 170], [640, 690], [80, 730]],
        "facade_b": [[860, 160], [1500, 100], [1500, 720], [860, 680]],
        "wall_a":   [[100, 790], [420, 800], [420, 1060], [100, 1070]],
        "wall_b":   [[560, 790], [880, 790], [880, 1060], [560, 1060]],
        "roof":     [[1020, 800], [1460, 790], [1500, 1070], [980, 1070]],
    }
    flats = {
        "facade_a": facade_cream(), "facade_b": facade_shop(),
        "wall_a": patch_plaster(), "wall_b": patch_brick(), "roof": patch_roof(),
    }
    for name, quad in crops.items():
        paste_in_perspective(sheet, flats[name], quad)
    sheet = sheet.convert("RGB").filter(ImageFilter.GaussianBlur(0.6))
    sheet = noise(sheet, 6, 9)
    refs = HERE / "refs"
    refs.mkdir(exist_ok=True)
    sheet.save(refs / "sample_reference.jpg", quality=90)

    # quads sit slightly inside the drawn corners to avoid edge bleed
    def inset(q, px=4):
        cx = sum(p[0] for p in q) / 4
        cy = sum(p[1] for p in q) / 4
        return [[round(x + (px if x < cx else -px)), round(y + (px if y < cy else -px))] for x, y in q]

    cfg = {"source": "refs/sample_reference.jpg", "outputs": [
        {"name": "facade_a", "quad": inset(crops["facade_a"]), "size": [512, 512]},
        {"name": "facade_b", "quad": inset(crops["facade_b"]), "size": [512, 512]},
        {"name": "wall_a", "quad": inset(crops["wall_a"]), "size": [256, 256], "seamless": True},
        {"name": "wall_b", "quad": inset(crops["wall_b"]), "size": [256, 256], "seamless": True},
        {"name": "roof", "quad": inset(crops["roof"]), "size": [256, 256], "seamless": True},
    ]}
    (refs / "crops.json").write_text(json.dumps(cfg, indent=2))
    print("wrote refs/sample_reference.jpg and refs/crops.json")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default=str(HERE / "refs" / "crops.json"))
    ap.add_argument("--make-sample", action="store_true")
    a = ap.parse_args()
    if a.make_sample:
        make_sample()
    cut(a.config)
