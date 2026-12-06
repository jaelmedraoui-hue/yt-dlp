"""Thumbnail: one video frame (1080x1920) with big outlined text at the top.
usage: python3 scripts/thumbnail.py VIDEO_OR_PNG SECONDS "TEXT" OUT.jpg   (a .png still is used as is; SECONDS is then ignored)"""
import subprocess, sys
from PIL import Image, ImageDraw, ImageFont

video, sec, text, out = sys.argv[1], float(sys.argv[2]), sys.argv[3].upper(), sys.argv[4]
frame = None if video.lower().endswith(".png") else subprocess.run(["ffmpeg", "-v", "error", "-ss", str(sec), "-i", video, "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "-"],
                       capture_output=True, check=True).stdout
img = Image.open(__import__("io").BytesIO(frame) if frame else video).convert("RGB")
d, W = ImageDraw.Draw(img), img.width
size = 170
font = ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-Black.otf", size)
while d.textlength(text, font=font) > W - 100 and size > 60:  # shrink to fit the width
    size -= 8; font = ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-Black.otf", size)
d.text((W // 2, 300), text, font=font, fill="#ffdc28", stroke_width=size // 7, stroke_fill="#16161e", anchor="mm")
img.save(out, quality=92)
assert Image.open(out).size == img.size
print("thumbnail", out, img.size)
