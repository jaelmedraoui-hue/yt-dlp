#!/usr/bin/env python3
"""1080x1920 thumbnail: shocked Max with an empty glass on the dried-up coast, title 'NO WATER?!'."""
import sys, types
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFont
B = Path(__file__).resolve().parent; sys.path.insert(0, str(B)); sys.dont_write_bytecode = True
import b6_puppet as bp, scene

c = types.SimpleNamespace(base=B, fingerprint='thumb', puppet_runtime=bp, character_packages={'milo': bp.load_character(str(B / 'characters/milo'))})
im = scene.render(-9.5, c, 1.5).beauty.convert('RGB')
assert im.size == (1080, 1920), im.size
im = ImageEnhance.Color(ImageEnhance.Contrast(im).enhance(1.12)).enhance(1.2)
d = ImageDraw.Draw(im, 'RGBA')
f = ImageFont.truetype(str(B / 'fonts/ArchivoBlack.ttf'), 150)
d.polygon([(0, 120), (1080, 90), (1080, 340), (0, 370)], fill=(215, 25, 35, 235))  # red banner behind the title
d.text((540, 232), 'NO WATER?!', font=f, fill=(255, 222, 40), anchor='mm', stroke_width=12, stroke_fill=(30, 10, 15))
f2 = ImageFont.truetype(str(B / 'fonts/ArchivoBlack.ttf'), 64)
d.text((540, 1700), '24 HOURS', font=f2, fill=(255, 255, 255), anchor='mm', stroke_width=8, stroke_fill=(215, 25, 35))
out = B / 'outputs/thumbnail.png'; out.parent.mkdir(exist_ok=True); im.save(out); print(out)
