"""/yt studio engine: 2D cartoon renderer (moving camera, expressive character, props),
Kokoro voice, procedural music + SFX, one-word captions, -14 LUFS loudness, H.264/AAC 1080x1920 export.

An episode file does `from engine import *`, defines LINES, HILITE, scene functions and SCENES,
then calls render(...). See ../episodes/water.py for a complete example.
"""
import math, os, random, subprocess, wave, hashlib, json
import numpy as np
from PIL import Image, ImageDraw, ImageFont

W, H, FPS, SR = 1080, 1920, 30, 44100
FONT = "/usr/share/fonts/opentype/inter/Inter-Black.otf"
MODELS = os.environ.get("YT_MODELS", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "models"))

# ================================================================ voice

def to_wav(src, dst):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-ar", str(SR), "-ac", "1", dst], check=True)
    with wave.open(dst) as w:
        return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768

def energy(a, fr):
    m = len(a) // fr
    return np.sqrt((a[:m * fr].reshape(m, fr) ** 2).mean(1)) if m else np.zeros(0)

def trim(a, thr, fr=441):
    e = energy(a, fr); idx = np.where(e > thr)[0]
    if not len(idx): return a
    return a[max(0, (idx[0] - 3) * fr):min(len(a), (idx[-1] + 4) * fr)]

def split_voice(a, n):
    fr = int(0.02 * SR); e = energy(a, fr)
    thr = max(e.max() * 0.05, np.percentile(e, 15) * 2)
    sil = e < thr; gaps = []; i = 0
    while i < len(e):
        if sil[i]:
            j = i
            while j < len(e) and sil[j]: j += 1
            if i > 0 and j < len(e): gaps.append((j - i, i, j))
            i = j
        else: i += 1
    if len(gaps) < n - 1:
        raise SystemExit(f"Found only {len(gaps) + 1} phrases in the recording, need {n}. Add pauses between lines.")
    gaps = sorted(gaps, reverse=True)[:n - 1]
    cuts = sorted(((s + e2) // 2) * fr for _, s, e2 in gaps)
    b = [0] + cuts + [len(a)]
    return [trim(a[x:y], thr) for x, y in zip(b, b[1:])]


def kokoro_clips(texts, voice="am_michael", speed=1.2, cache=None):
    """One clip per line, cached by (text, voice, speed). Free local Kokoro (Apache-2.0)."""
    cache = cache or os.path.join(MODELS, "tts-cache"); os.makedirs(cache, exist_ok=True)
    k, out = None, []
    for t in texts:
        key = hashlib.sha1(f"{voice}|{speed}|{t}".encode()).hexdigest()[:16]
        p = os.path.join(cache, key + ".npy")
        if not os.path.exists(p):
            if k is None:
                from kokoro_onnx import Kokoro
                k = Kokoro(os.path.join(MODELS, "kokoro-v1.0.onnx"), os.path.join(MODELS, "voices-v1.0.bin"))
            a, sr = k.create(t, voice=voice, speed=speed, lang="en-gb" if voice.startswith("b") else "en-us")
            a = np.interp(np.arange(int(len(a) * SR / sr)) * sr / SR, np.arange(len(a)), a).astype(np.float32)
            np.save(p, a)
        out.append(trim(np.load(p), 0.01))
    return out


# Voice direction: (semitones, gain dB) per mood. Duration is kept, so timings and captions do not move.
MOODS = {"calm": (0, 0), "low": (-1, -1.5), "suspense": (-1.8, -3), "sad": (-2.2, -2.5), "whisper": (-1, -6),
         "rise": (1, 1), "joy": (1.5, 1.5), "excited": (2, 2.5), "big": (2.5, 3.5)}

def direct(a, mood):
    """Pitch-shift (formants kept, length kept) and re-level one line for its mood."""
    st, db = MOODS[mood]
    if st:
        p = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af",
                            f"rubberband=pitch={2 ** (st / 12):.5f}:formant=preserved", "-f", "f32le", "-"],
                           input=a.astype(np.float32).tobytes(), capture_output=True, check=True)
        b = np.frombuffer(p.stdout, np.float32); a = np.pad(b, (0, max(0, len(a) - len(b))))[:len(a)]
    return (a * 10 ** (db / 20)).astype(np.float32)


# ================================================================ drawing core
_f = {}
def F(sz):
    sz = max(6, int(sz))
    if sz not in _f: _f[sz] = ImageFont.truetype(FONT, sz)
    return _f[sz]
R = math.radians
clamp = lambda x, a=0.0, b=1.0: max(a, min(b, x))
ease = lambda x: (lambda c: c * c * (3 - 2 * c))(clamp(x))
eout = lambda x: 1 - (1 - clamp(x)) ** 3
lerp = lambda a, b, p: a + (b - a) * p
def lc(c1, c2, p): return tuple(int(lerp(a, b, clamp(p))) for a, b in zip(c1, c2))
INK = (22, 22, 30); WHITE = (255, 255, 255)

_g = {}
def gradient(c1, c2):
    k = (c1, c2)
    if k not in _g:
        if len(_g) > 64: _g.clear()
        a = np.linspace(0, 1, H, dtype=np.float32)[:, None]
        col = (np.array(c1, np.float32) * (1 - a) + np.array(c2, np.float32) * a).astype(np.uint8)
        _g[k] = Image.fromarray(np.repeat(col[:, None, :], W, axis=1), "RGB")
    return _g[k]

class Cam:
    def __init__(s, cx, cy, z): s.cx, s.cy, s.z, s.sx, s.sy = cx, cy, z, 0.0, 0.0
def camk(p, a, b, e=ease):
    q = e(p); return Cam(lerp(a[0], b[0], q), lerp(a[1], b[1], q), math.exp(lerp(math.log(a[2]), math.log(b[2]), q)))
def shake(c, t, t0, amp, decay=6.0):
    if t >= t0:
        a = amp * math.exp(-(t - t0) * decay); c.sx += a * math.sin(t * 83); c.sy += a * math.cos(t * 71)

class Dr:
    def __init__(s, img, cam): s.img, s.d, s.c = img, ImageDraw.Draw(img), cam
    def P(s, x, y): c = s.c; return ((x - c.cx) * c.z + W / 2 + c.sx, (y - c.cy) * c.z + H / 2 + c.sy)
    def L(s, v): return v * s.c.z
    def w(s, v): return max(1, int(round(v * s.c.z)))
    def box(s, x, y, rx, ry):
        X, Y = s.P(x, y); RX, RY = max(.5, s.L(rx)), max(.5, s.L(ry)); return [X - RX, Y - RY, X + RX, Y + RY]
    def ell(s, x, y, rx, ry, fill=None, outline=None, w=0):
        s.d.ellipse(s.box(x, y, rx, ry), fill=fill, outline=outline, width=s.w(w) if outline else 0)
    def circle(s, x, y, r, **k): s.ell(x, y, r, r, **k)
    def rect(s, x0, y0, x1, y1, fill=None, outline=None, w=0, r=0):
        X0, Y0 = s.P(x0, y0); X1, Y1 = s.P(x1, y1)
        b = [min(X0, X1), min(Y0, Y1), max(X0, X1), max(Y0, Y1)]
        if r: s.d.rounded_rectangle(b, max(1, s.L(r)), fill=fill, outline=outline, width=s.w(w) if outline else 0)
        else: s.d.rectangle(b, fill=fill, outline=outline, width=s.w(w) if outline else 0)
    def poly(s, pts, fill=None, outline=None, w=0):
        s.d.polygon([s.P(*p) for p in pts], fill=fill, outline=outline, width=s.w(w) if outline else 1)
    def line(s, pts, w, fill, caps=True):
        P = [s.P(*p) for p in pts]; ww = s.w(w)
        s.d.line(P, fill=fill, width=ww, joint="curve")
        if caps and ww > 2:
            for X, Y in (P[0], P[-1]): s.d.ellipse([X - ww / 2, Y - ww / 2, X + ww / 2, Y + ww / 2], fill=fill)
    def arc(s, x, y, rx, ry, a0, a1, fill, w): s.d.arc(s.box(x, y, rx, ry), a0, a1, fill=fill, width=s.w(w))
    def chord(s, x, y, rx, ry, a0, a1, fill=None, outline=None, w=0):
        s.d.chord(s.box(x, y, rx, ry), a0, a1, fill=fill, outline=outline, width=s.w(w) if outline else 0)
    def pie(s, x, y, rx, ry, a0, a1, fill=None, outline=None, w=0):
        s.d.pieslice(s.box(x, y, rx, ry), a0, a1, fill=fill, outline=outline, width=s.w(w) if outline else 0)
    def text(s, x, y, txt, size, fill, stroke=0, sfill=INK, anchor="mm"):
        if s.L(size) < 6: return
        s.d.text(s.P(x, y), txt, font=F(s.L(size)), fill=fill, anchor=anchor,
                 stroke_width=s.w(stroke) if stroke else 0, stroke_fill=sfill)

def sky(fr, c1, c2): fr.img.paste(gradient(c1, c2))
def ground(D, y, col): D.rect(-5000, y, 6000, y + 5000, fill=col)

# ================================================================ props
def drop(D, x, y, r, c=(70, 160, 255)):
    D.circle(x, y, r, fill=c); D.poly([(x - r * .86, y - r * .5), (x + r * .86, y - r * .5), (x, y - r * 2.3)], fill=c)

def star(D, x, y, r, c, rot=0.0):
    D.poly([(x + (r if i % 2 == 0 else r * .45) * math.sin(rot + i * math.pi / 5),
             y - (r if i % 2 == 0 else r * .45) * math.cos(rot + i * math.pi / 5)) for i in range(10)], fill=c)

def sun(D, x, y, r, t, c=(255, 215, 60)):
    for i in range(12):
        a = t * .5 + i * math.pi / 6
        D.line([(x + (r + 18) * math.cos(a), y + (r + 18) * math.sin(a)), (x + (r + 62) * math.cos(a), y + (r + 62) * math.sin(a))], 13, c)
    D.circle(x, y, r, fill=c)

def cloud(D, x, y, s, c=WHITE):
    for dx, dy, r in [(-70, 10, 55), (0, -20, 75), (75, 5, 60), (30, 30, 55), (-30, 30, 50)]:
        D.circle(x + dx * s, y + dy * s, r * s, fill=c)

def sign(D, x, y, lines, bw, bh, board=(250, 250, 245), ink=INK, post=(120, 90, 60), size=34, tilt_y=0):
    D.rect(x - 7, y - bh - 120, x + 7, y, fill=post)
    D.rect(x - bw / 2, y - bh - 160 + tilt_y, x + bw / 2, y - 160 + tilt_y, fill=board, outline=INK, w=5, r=12)
    n = len(lines)
    for i, ln in enumerate(lines):
        D.text(x, y - 160 - bh + (i + .5) * bh / n + tilt_y, ln, size, ink)

def glass(D, x, y, s, level, rot=0.0):
    a = R(rot)
    def rp(px, py): return (x + (px * math.cos(a) - py * math.sin(a)) * s, y + (px * math.sin(a) + py * math.cos(a)) * s)
    D.poly([rp(-30, -50), rp(30, -50), rp(24, 48), rp(-24, 48)], fill=(222, 238, 250))
    if level > .02:
        yt = 46 - 92 * level
        D.poly([rp(-24, 46), rp(24, 46), rp(24 + 6 * (46 - yt) / 96, yt), rp(-24 - 6 * (46 - yt) / 96, yt)], fill=(70, 160, 250))
        D.line([rp(-20 - 5 * (46 - yt) / 96, yt + 2), rp(20 + 5 * (46 - yt) / 96, yt + 2)], 4 * s, (170, 215, 255), caps=False)
    D.poly([rp(-30, -50), rp(30, -50), rp(24, 48), rp(-24, 48)], outline=INK, w=4 * s)
    D.line([rp(-18, -38), rp(-15, 30)], 5 * s, WHITE)

def ellpts(x, y, rx, ry, rot, n=22):
    a = R(rot); out = []
    for i in range(n):
        u = 2 * math.pi * i / n; px, py = rx * math.cos(u), ry * math.sin(u)
        out.append((x + px * math.cos(a) - py * math.sin(a), y + px * math.sin(a) + py * math.cos(a)))
    return out

def fish(D, x, y, s, rot, col=(255, 150, 50), dead=False):
    a = R(rot)
    def rp(px, py): return (x + (px * math.cos(a) - py * math.sin(a)) * s, y + (px * math.sin(a) + py * math.cos(a)) * s)
    D.poly([rp(-40, 0), rp(-75, -28), rp(-75, 28)], fill=col, outline=INK, w=3 * s)
    D.poly(ellpts(x, y, 52 * s, 30 * s, rot), fill=col, outline=INK, w=3 * s)
    ex, ey = rp(26, -8)
    if dead:
        D.line([(ex - 7 * s, ey - 7 * s), (ex + 7 * s, ey + 7 * s)], 3 * s, INK); D.line([(ex - 7 * s, ey + 7 * s), (ex + 7 * s, ey - 7 * s)], 3 * s, INK)
    else:
        D.circle(ex, ey, 8 * s, fill=WHITE, outline=INK, w=2.5 * s); D.circle(ex + 2 * s, ey, 4 * s, fill=INK)

def ship(D, cx, cy, rot, s=1.0):
    a = R(rot)
    def rp(px, py): return (cx + (px * math.cos(a) - py * math.sin(a)) * s, cy + (px * math.sin(a) + py * math.cos(a)) * s)
    D.poly([rp(-200, -25), rp(200, -25), rp(140, 60), rp(-150, 60)], fill=(210, 50, 50), outline=INK, w=5)
    D.poly([rp(-200, -25), rp(200, -25), rp(190, -5), rp(-192, -5)], fill=WHITE)
    D.poly([rp(-110, -25), rp(95, -25), rp(95, -95), rp(-110, -95)], fill=(245, 245, 245), outline=INK, w=5)
    D.poly([rp(10, -95), rp(55, -95), rp(55, -165), rp(10, -165)], fill=(40, 40, 55), outline=INK, w=5)
    for wx in (-75, -30, 15, 60):
        D.circle(*rp(wx, -60), 12 * s, fill=(90, 170, 235), outline=INK, w=3)

def tree(D, x, y, s, col, trunk=(110, 75, 45)):
    D.rect(x - 16 * s, y - 170 * s, x + 16 * s, y, fill=trunk, outline=INK, w=4)
    for dx, dy, r in [(0, -230, 95), (-75, -180, 70), (75, -185, 72), (0, -160, 70)]:
        D.circle(x + dx * s, y + dy * s, r * s, fill=col, outline=INK, w=4)
    for dx, dy, r in [(0, -230, 95), (-75, -180, 70), (75, -185, 72), (0, -160, 70)]:
        D.circle(x + dx * s, y + dy * s, r * s - 4, fill=col)

def puffs(D, x, y, age, n, seed, col, spread=120, rise=60, life=1.0, size=40):
    if age < 0 or age > life: return
    rr = random.Random(seed); k = eout(age / life)
    for _ in range(n):
        a = rr.uniform(0, 2 * math.pi); sp = rr.uniform(.4, 1) * spread
        D.circle(x + math.cos(a) * sp * k, y + math.sin(a) * sp * k * .5 - rise * k, size * rr.uniform(.6, 1.2) * (1 - .6 * k) + 2, fill=col)

def cracks(D, y0, seed, col, n=16, x0=-400, x1=1500):
    rr = random.Random(seed)
    for _ in range(n):
        x, y = rr.uniform(x0, x1), y0 + rr.uniform(30, 600); pts = [(x, y)]
        for _ in range(4): x += rr.uniform(-70, 70); y += rr.uniform(8, 45); pts.append((x, y))
        D.line(pts, 5, col)

# ================================================================ character
BROW = {"happy": (-3, -3), "joy": (-8, -5), "shock": (-13, -12), "angry": (9, -7), "worried": (-10, 3), "tired": (3, 3),
        "deadpan": (1, 1), "sip": (-4, -4), "dizzy": (-6, 3), "pain": (10, -6), "sad": (-9, 4), "wink": (-6, -3)}

def char(D, x, y, s=1.0, face="happy", pose=None, look=(0, 0), t=0.0, walk=None, lean=0.0, closed=False,
         wink=False, sweat=False, blush=False, shiver=0.0, hood=(250, 125, 35), hat=(40, 105, 225), cold=False):
    P = {"ar": (22, 10), "al": (-22, -10), "lr": (5, 0), "ll": (-5, 0)}
    bob = 2.5 * s * math.sin(t * 3.2)
    if walk is not None:
        a = 24 * math.sin(walk)
        P.update(lr=(a, a + max(0, -a) * 1.4), ll=(-a, -a + max(0, a) * 1.4), ar=(-a * .8 + 14, -a * .8 + 6), al=(a * .8 - 14, a * .8 - 6))
    if pose: P.update(pose)
    x += shiver * math.sin(t * 70) * s
    hipy = y - 98 * s - (abs(math.cos(walk)) * 6 * s if walk is not None else 0)
    def limb(ox, oy, a, l1, l2):
        x1, y1 = ox + l1 * s * math.sin(R(a[0])), oy + l1 * s * math.cos(R(a[0]))
        x2, y2 = x1 + l2 * s * math.sin(R(a[1])), y1 + l2 * s * math.cos(R(a[1]))
        D.line([(ox, oy), (x1, y1), (x2, y2)], 7 * s, INK); return x2, y2
    for dx, k in ((11, "lr"), (-11, "ll")):
        fx, fy = limb(x + dx * s, hipy, P[k], 50, 48)
        D.ell(fx + 5 * s * (1 if dx > 0 else -1), fy + 2 * s, 13 * s, 6.5 * s, fill=INK)
    ub = 0 if walk is not None else bob * .6
    lx = lean * s; top = hipy - 122 * s + ub
    D.rect(x - 37 * s + lx * .3, top, x + 37 * s + lx * .3, hipy + 10 * s, fill=hood, outline=INK, w=4 * s, r=30 * s)
    dk = tuple(int(c * .78) for c in hood)
    D.rect(x - 22 * s + lx * .3, hipy - 48 * s, x + 22 * s + lx * .3, hipy - 16 * s, outline=dk, w=3.5 * s, r=8 * s)
    for e in (-1, 1): D.line([(x + e * 11 * s + lx * .3, top + 12 * s), (x + e * 12 * s + lx * .3, top + 38 * s)], 3.5 * s, dk)
    hands = {}
    for dx, k in ((31, "ar"), (-31, "al")):
        hx2, hy2 = limb(x + dx * s + lx * .5, top + 22 * s, P[k], 48, 45)
        D.circle(hx2, hy2, 9.5 * s, fill=WHITE, outline=INK, w=3 * s); hands[k] = (hx2, hy2)
    hx, hy = x + lx, top - 62 * s; r = 78 * s
    D.circle(hx, hy, r, fill=(205, 225, 255) if cold else WHITE, outline=INK, w=5 * s)
    if blush:
        for e in (-1, 1): D.ell(hx + e * 50 * s, hy + 30 * s, 14 * s, 8 * s, fill=(255, 150, 150))
    ey = hy + 6 * s
    blink = (t % 3.3) < .1
    for e in (-1, 1):
        ex = hx + e * 27 * s
        if face == "dizzy":
            for k in range(3):
                rr = (5 + k * 5) * s; a0 = (t * 500 + k * 120) % 360
                D.arc(ex, ey, rr, rr, a0, a0 + 250, INK, 3 * s)
        elif face == "pain":
            D.line([(ex + e * 12 * s, ey - 9 * s), (ex - e * 10 * s, ey), (ex + e * 12 * s, ey + 9 * s)], 4.5 * s, INK)
        elif closed or (wink and e == 1) or blink:
            D.arc(ex, ey + 5 * s, 14 * s, 11 * s, 200, 340, INK, 4.5 * s)
        else:
            big = face == "shock"; rx, ry = (20, 25) if big else (16, 20)
            D.ell(ex, ey, rx * s, ry * s, fill=WHITE, outline=INK, w=3.5 * s)
            px, py = ex + look[0] * 6 * s, ey + look[1] * 8 * s
            D.circle(px, py, (6 if big else 8.5) * s, fill=INK); D.circle(px + 2.5 * s, py - 3 * s, 2.2 * s, fill=WHITE)
            if face in ("tired", "deadpan"):
                D.chord(ex, ey, rx * s + 1, ry * s + 1, 180, 360, fill=(200, 205, 218), outline=INK, w=3 * s)
        bi, bo = BROW.get(face, (0, 0)); by = ey - 31 * s
        D.line([(ex - e * 13 * s, by + bi * s), (ex + e * 13 * s, by + bo * s)], 5 * s, INK)
    mx, my = hx, hy + 44 * s
    if face in ("happy", "wink"): D.arc(mx, my - 8 * s, 20 * s, 14 * s, 20, 160, INK, 4.5 * s)
    elif face == "joy":
        D.pie(mx, my - 10 * s, 26 * s, 24 * s, 0, 180, fill=(130, 25, 40), outline=INK, w=4 * s); D.ell(mx, my + 7 * s, 10 * s, 5 * s, fill=(240, 110, 120))
    elif face == "shock": D.ell(mx, my + 2 * s, 13 * s, 17 * s, fill=(110, 20, 35), outline=INK, w=3.5 * s)
    elif face in ("angry", "sad"): D.arc(mx, my + 8 * s, 18 * s, 11 * s, 200, 340, INK, 4.5 * s)
    elif face in ("worried", "pain", "dizzy"):
        ch = 4 if not cold else 6
        D.line([(mx - 18 * s + i * 6 * s, my + ((ch if (i + int(t * 20 * (cold))) % 2 else -ch) * s)) for i in range(7)], 4 * s, INK)
    elif face == "sip": D.circle(mx, my, 6 * s, fill=(110, 20, 35), outline=INK, w=3 * s)
    else: D.line([(mx - 12 * s, my), (mx + 12 * s, my + s)], 4.5 * s, INK)
    if sweat:
        for i, e in enumerate((-1, 1, -1)):
            k = (t * 1.1 + i * .37) % 1
            drop(D, hx + e * (r + 8 * s), hy - 25 * s + k * 90 * s, 8 * s, (90, 180, 255))
    D.chord(hx, hy - 22 * s, 80 * s, 80 * s, 198, 342, fill=hat, outline=INK, w=4 * s)
    D.rect(hx - 78 * s, hy - 60 * s, hx + 78 * s, hy - 40 * s, fill=tuple(int(c * .75) for c in hat), outline=INK, w=3.5 * s, r=9 * s)
    D.circle(hx, hy - 104 * s, 15 * s, fill=WHITE, outline=INK, w=3.5 * s)
    drop(D, hx, hy - 74 * s, 8 * s, (160, 220, 255))
    return {"head": (hx, hy), "r": r, "ar": hands["ar"], "al": hands["al"]}

class Fr: pass
GY = 1500

rng = np.random.default_rng(3)
def env_exp(m, d): return np.exp(-np.arange(m) / SR * d)
def noise(m): return rng.standard_normal(m).astype(np.float32)
def lp(x, k): return np.convolve(x, np.ones(k, np.float32) / k, mode="same")
def sweep(f0, f1, dur):
    m = int(dur * SR); f = np.linspace(f0, f1, m); return np.sin(2 * np.pi * np.cumsum(f) / SR).astype(np.float32)
def sfx(name):
    if name == "pop": return .7 * sweep(900, 250, .12) * env_exp(int(.12 * SR), 25) + .3 * lp(noise(int(.12 * SR)), 4) * env_exp(int(.12 * SR), 40)
    if name == "drain":
        m = int(2.2 * SR); return .35 * lp(noise(m), 60) * (1 + .6 * np.sin(np.arange(m) / SR * 2 * np.pi * 7)) * np.minimum(1, np.arange(m)[::-1] / SR)
    if name == "fall": m = int(.9 * SR); return .35 * lp(noise(m), 20) * np.linspace(0, 1, m) ** 2
    if name == "crash":
        m = int(1.6 * SR); return .9 * lp(noise(m), 25) * env_exp(m, 3) + .9 * np.sin(2 * np.pi * 55 * np.arange(m) / SR) * env_exp(m, 5)
    if name == "squeak": return .35 * sweep(1100, 1700, .3) * np.sin(np.linspace(0, np.pi, int(.3 * SR)))
    if name == "puff": m = int(.3 * SR); return .45 * lp(noise(m), 12) * env_exp(m, 12)
    if name == "pour": m = int(1.6 * SR); return .25 * (noise(m) - lp(noise(m), 3)) * np.sin(np.linspace(0, np.pi, m))
    if name == "pound": m = int(.25 * SR); return .9 * np.sin(2 * np.pi * 65 * np.arange(m) / SR) * env_exp(m, 14)
    if name == "alarm":
        m = int(1.6 * SR); tt = np.arange(m) / SR; f = np.where((tt * 3) % 1 < .5, 700, 920)
        return .18 * np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)).astype(np.float32)
    if name == "powerdown": return .5 * sweep(420, 35, 1.1) * np.linspace(1, 0, int(1.1 * SR))
    if name == "chatter":
        m = int(1.5 * SR); x = np.zeros(m, np.float32)
        for i in range(0, m, int(.07 * SR)): x[i:i + 300] += noise(300) * .6
        return x
    if name == "drip": return .7 * sweep(500, 1500, .15) * env_exp(int(.15 * SR), 18)
    if name == "splash": m = int(2.0 * SR); return .8 * lp(noise(m), 8) * np.minimum(1, np.arange(m) / (.15 * SR)) * env_exp(m, 1.6)
    if name == "ding":
        m = int(1.2 * SR); tt = np.arange(m) / SR; return .4 * (np.sin(2 * np.pi * 1320 * tt) + .5 * np.sin(2 * np.pi * 1980 * tt)) * env_exp(m, 4)
    if name == "whoosh": m = int(.35 * SR); return .35 * lp(noise(m), 30) * np.sin(np.linspace(0, np.pi, m)) ** 2
    if name == "cash":  # register "cha-ching": rattle, then two bright bells
        m = int(1.0 * SR); tt = np.arange(m) / SR; x = .35 * (noise(m) - lp(noise(m), 2)) * env_exp(m, 30)
        for t0, f in ((.08, 2093), (.2, 2637)):
            k = int(t0 * SR); x[k:] += .35 * np.sin(2 * np.pi * f * tt[:m - k]) * env_exp(m - k, 6)
        return x
    if name == "ring":  # old phone bell, two bursts
        m = int(1.4 * SR); tt = np.arange(m) / SR; gate = ((tt % .7) < .45).astype(np.float32)
        return .22 * gate * np.sin(2 * np.pi * 1200 * tt) * (1 + np.sign(np.sin(2 * np.pi * 22 * tt))) / 2
    if name == "snore": m = int(1.6 * SR); return .25 * lp(noise(m), 40) * np.sin(np.linspace(0, np.pi, m)) ** 2
    return np.zeros(1, np.float32)
def bed(name, m):
    if name == "rain": return .22 * (noise(m) - lp(noise(m), 2))
    if name == "wind": return .4 * lp(noise(m), 120) * (1 + .5 * np.sin(np.arange(m) / SR * 2 * np.pi * .4))
    if name == "sizzle": return .06 * (noise(m) - lp(noise(m), 3))
    return np.zeros(m, np.float32)


def chip(img, txt):
    d = ImageDraw.Draw(img); f = F(46); tw = d.textlength(txt, font=f)
    d.rounded_rectangle([540 - tw / 2 - 66, 222, 540 + tw / 2 + 36, 302], 40, fill=INK)
    D = Dr(img, Cam(W / 2, H / 2, 1)); drop(D, 540 - tw / 2 - 30, 274, 14)
    d.text((540 - tw / 2 + 4, 262), txt, font=f, fill=WHITE, anchor="lm")

def caption(img, word, age, HILITE=()):
    d = ImageDraw.Draw(img); sz = int(lerp(84, 104, eout(age / .07)))
    col = (255, 220, 40) if word in HILITE else WHITE
    d.text((540, 1330), word, font=F(sz), fill=col, anchor="mm", stroke_width=11, stroke_fill=INK)


def loudnorm_wav(src, dst, I=-14.0, TP=-1.5, LRA=11.0):
    """Gentle compression + limiting, then two-pass EBU R128 normalisation (about -14 LUFS, true peak under -1 dBTP)."""
    pre = dst + ".pre.wav"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-af",
                    "acompressor=threshold=-20dB:ratio=3:attack=5:release=120:makeup=2,alimiter=limit=0.5:level=false",
                    pre], check=True)
    src = pre
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", src, "-af", f"loudnorm=I={I}:TP={TP}:LRA={LRA}:print_format=json",
                        "-f", "null", "-"], capture_output=True, text=True).stderr
    m = json.loads(r[r.rindex("{"):r.rindex("}") + 1])
    af = (f"loudnorm=I={I}:TP={TP}:LRA={LRA}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
          f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-af", af, "-ar", "48000", dst], check=True)
    return dst

def align_lines(clips, texts, tmp):
    """Word start times per line from ../.venv-asr + align_words.py (free local ASR). None if unavailable."""
    here = os.path.dirname(os.path.abspath(__file__))
    py = os.path.join(here, "..", ".venv-asr", "bin", "python")
    if not os.path.exists(py): return None
    items = []
    for i, (c, t) in enumerate(zip(clips, texts)):
        pth = os.path.join(tmp, f"line{i:02d}.wav")
        with wave.open(pth, "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(c, -1, 1) * 32767).astype(np.int16).tobytes())
        items.append({"wav": pth, "text": t})
    r = subprocess.run([py, "-I", os.path.join(here, "align_words.py")], input=json.dumps(items), capture_output=True, text=True)
    if r.returncode: print("alignment failed, estimating:", r.stderr[-300:]); return None
    return json.loads(r.stdout)

def render(LINES, SCENES, HILITE=(), out="output/final.mp4", voice="am_michael", speed=1.2,
           voice_file=None, target=59.0, pause=None, preset="medium", mode="2d", mood=None):
    """LINES: [(narration, [(scene_name, share_of_line)], chip_text_or_None)].
    SCENES: {name: (draw_fn(fr), [(sfx_name, fraction_of_shot)], bed_name_or_None)}."""
    out = os.path.abspath(out); os.makedirs(os.path.dirname(out), exist_ok=True)
    tmp = os.path.join(os.path.dirname(out), "work"); os.makedirs(tmp, exist_ok=True)
    if voice_file: clips = split_voice(to_wav(voice_file, os.path.join(tmp, "voice_in.wav")), len(LINES))
    else: clips = kokoro_clips([l[0] for l in LINES], voice, speed)
    clips = [direct(c, (mood or {}).get(i, "calm")) for i, c in enumerate(clips)]
    PAUSE = pause or {}

    LEAD, TAIL = 0.12, 0.22
    speech = sum(len(c) for c in clips) / SR
    base = speech + len(LINES) * (LEAD + TAIL) + sum(PAUSE.values())
    extra = max(0.0, (target - base) / len(LINES))
    LT, SHOTS = [], []                  # line timing; shots (name, start, dur, line)
    t = 0.0
    for i, c in enumerate(clips):
        sd = len(c) / SR
        dur = LEAD + sd + TAIL + extra + PAUSE.get(i, 0)
        LT.append((t, dur, t + LEAD, sd))
        s0 = t
        for name, share in LINES[i][1]:
            SHOTS.append((name, s0, dur * share, i)); s0 += dur * share
        t += dur
    TOTAL = t; NF = int(round(TOTAL * FPS))
    print(f"speech {speech:.1f}s total {TOTAL:.2f}s shots {len(SHOTS)}")

    # word timings for one-word captions: measured by local ASR when available, else estimated
    starts = align_lines(clips, [l[0] for l in LINES], tmp)
    WORDS = []
    for li, ((txt, _, _), (st, dur, ss, sd)) in enumerate(zip(LINES, LT)):
        ws = txt.split()
        if starts and len(starts[li]) == len(ws):
            ts = [ss + x for x in starts[li]]
        else:
            wt = [len(w) + 2 for w in ws]; tot = sum(wt); ts = [ss + sd * sum(wt[:i]) / tot for i in range(len(ws))]
        for i, w in enumerate(ws):
            end = st + dur - 0.05 if i == len(ws) - 1 else ts[i + 1]
            WORDS.append((ts[i], end, w))
    print("captions:", "measured word timings (sherpa-onnx)" if starts else "estimated word timings")
    n = int((TOTAL + 1) * SR)
    voice = np.zeros(n, np.float32)
    for c, (st, dur, ss, sd) in zip(clips, LT):
        i = int(ss * SR); voice[i:i + len(c)] += c
    voice *= .92 / max(1e-6, np.abs(voice).max())
    fx = np.zeros(n, np.float32)
    def add(buf, x, t0):
        i = int(t0 * SR); m = min(len(x), n - i)
        if m > 0 and i >= 0: buf[i:i + m] += x[:m]
    for k, (name, st, dur, li) in enumerate(SHOTS):
        _, evs, bd = SCENES[name]
        if k: add(fx, sfx("whoosh"), st - .12)
        for e, fr_ in evs: add(fx, sfx(e), st + fr_ * dur)
        if bd: add(fx, bed(bd, int(dur * SR)) * np.minimum(1, np.minimum(np.arange(int(dur * SR)), np.arange(int(dur * SR))[::-1]) / (.1 * SR)), st)
    music = np.zeros(n, np.float32)
    def pluck(f, t0, vol, length=.5):
        i = int(t0 * SR); m = min(int(length * SR), n - i)
        if m <= 0: return
        tt = np.arange(m) / SR
        music[i:i + m] += vol * np.exp(-tt * 7) * (np.sin(2 * np.pi * f * tt) + .4 * np.sin(4 * np.pi * f * tt) + .15 * np.sin(6 * np.pi * f * tt))
    mid = lambda m_: 440 * 2 ** ((m_ - 69) / 12)
    prog = [(60, 64, 67), (57, 60, 64), (53, 57, 60), (55, 59, 62)]
    beat = 60 / 112 / 2; k = 0; tm = 0.0
    while tm < TOTAL:
        ch = prog[(k // 8) % 4]; pat = [0, 2, 1, 2, 0, 2, 1, 2][k % 8]
        pluck(mid(ch[pat] + 12), tm, .06)
        if k % 4 == 0: pluck(mid(ch[0] - 12), tm, .11, 1.0)
        tm += beat; k += 1
    venv = lp(np.abs(voice), int(.15 * SR)); duck = 1 - .55 * np.clip(venv / .05, 0, 1)
    mix = voice + music * duck + fx * .8
    end = int(TOTAL * SR); mix = mix[:end]
    fl = int(1.0 * SR); mix[-fl:] *= np.linspace(1, 0, fl)
    mix *= .95 / max(1e-6, np.abs(mix).max())
    wav_path = os.path.join(tmp, "mix.wav")
    with wave.open(wav_path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
    wav_path = loudnorm_wav(wav_path, os.path.join(tmp, "mix_norm.wav"))
    TLJ = {"total": TOTAL, "fps": FPS, "mix": wav_path,
           "lines": [{"text": l[0], "chip": l[2], "start": a, "dur": b, "speech_start": c, "speech_dur": d} for l, (a, b, c, d) in zip(LINES, LT)],
           "shots": [{"name": nm, "start": a, "dur": b, "line": li} for nm, a, b, li in SHOTS],
           "words": [{"start": round(a, 3), "end": round(b, 3), "word": w, "hi": w in HILITE} for a, b, w in WORDS]}
    json.dump(TLJ, open(os.path.join(tmp, "timeline.json"), "w"), indent=1)
    if mode == "audio": return TLJ

    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    vig = (256 * (1 - .28 * np.clip(((xx - W / 2) / (W * .75)) ** 2 + ((yy - H / 2) / (H * .7)) ** 2, 0, 1))).astype(np.uint16)[..., None]
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
                           "-i", "-", "-i", wav_path, "-c:v", "libx264", "-preset", preset, "-crf", "19", "-pix_fmt", "yuv420p",
                           "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    si = 0
    for fi in range(NF):
        tg = fi / FPS
        while si + 1 < len(SHOTS) and SHOTS[si + 1][1] <= tg + 1e-9: si += 1
        name, st, dur, li = SHOTS[si]
        fr = Fr(); fr.img = Image.new("RGB", (W, H), (255, 255, 255)); fr.t = tg - st; fr.dur = dur; fr.p = clamp(fr.t / dur)
        SCENES[name][0](fr)
        img = fr.img
        if LINES[li][2]: chip(img, LINES[li][2])
        for a, b, wd in WORDS:
            if a <= tg < b: caption(img, wd, tg - a, HILITE); break
        arr = ((np.asarray(img).astype(np.uint16) * vig) >> 8).astype(np.uint8)
        ff.stdin.write(arr.tobytes())
        if fi % 300 == 0: print("frame", fi, name, flush=True)
    ff.stdin.close(); ff.wait()
    print("wrote", out)

    return out
