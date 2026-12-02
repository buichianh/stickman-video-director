# Ghép ảnh tĩnh thành tờ soát (contact sheet)
import sys, glob
from PIL import Image, ImageDraw
files = sorted(glob.glob(sys.argv[1]))
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 2
ims = [Image.open(f).convert("RGB") for f in files]
w, h = ims[0].size
rows = (len(ims) + cols - 1) // cols
S = Image.new("RGB", (cols * w, rows * h), "white")
d = ImageDraw.Draw(S)
for i, (im, f) in enumerate(zip(ims, files)):
    x, y = (i % cols) * w, (i // cols) * h
    S.paste(im, (x, y)); d.rectangle([x, y, x + 150, y + 22], fill="black"); d.text((x + 4, y + 4), f.split("/")[-1], fill="white")
S.save(sys.argv[2])
