#!/usr/bin/env python3
"""Contact sheet: sheet.py out.png cols a.png b.png ..."""
import sys
from PIL import Image
out, cols, fs = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
ims = [Image.open(f).convert('RGB') for f in fs]
w, h = ims[0].size
rows = -(-len(ims) // cols)
s = Image.new('RGB', (w * cols, h * rows))
for i, im in enumerate(ims):
    s.paste(im.resize((w, h)), ((i % cols) * w, (i // cols) * h))
if s.width > 1920: s = s.resize((1920, round(s.height * 1920 / s.width)), Image.LANCZOS)
s.save(out)
