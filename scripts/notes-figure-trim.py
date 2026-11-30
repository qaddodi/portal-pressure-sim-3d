# Trims a notes picture to the figure: the page's background color is cut away around it, with a margin, and the result is saved as WebP at most 1200 px wide.
# python3 -I scripts/notes-figure-trim.py <in.png> <out.webp>   (the PNG is removed afterward)
import os, sys
from PIL import Image, ImageChops

src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
# (the foot band holds the presenter bar and the credit line, which the page keeps in sight: the figure never needs it)
im = im.crop((0, 0, im.width, im.height - 96))
bg = Image.new('RGB', im.size, im.getpixel((2, im.height // 2)))
diff = ImageChops.difference(im, bg).convert('L').point(lambda v: 255 if v > 14 else 0)
box = diff.getbbox() or (0, 0, im.width, im.height)
pad = 28
x0, y0, x1, y1 = max(0, box[0] - pad), max(0, box[1] - pad), min(im.width, box[2] + pad), min(im.height, box[3] + pad)
im = im.crop((x0, y0, x1, y1))
if im.width > 1200:
    im = im.resize((1200, round(im.height * 1200 / im.width)), Image.LANCZOS)
im.save(dst, 'WEBP', quality=78, method=6)
os.remove(src)
