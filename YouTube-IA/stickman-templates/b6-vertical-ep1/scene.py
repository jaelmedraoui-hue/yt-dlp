"""Episode 1 - What if all water disappeared for 24 hours? Native 9:16 B6 scene (720x1280).

Plates (art/plates/*.png, 1672x941) are the world; one uniform camera per frame maps world -> screen.
Max is the registered per-view puppet (actor id 'milo', red top); the glass is a ContactTimeline prop
held by his near hand. Overlays (countdown, hologram, droplet, rain, bubbles, title) are painted into
the background before render_scene, so the compositor's beauty is returned unchanged.
"""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

PW, PH = 1672, 941
OW, OH = 720, 1280
BASE = OH / PH
INK = (58, 34, 38, 255)
_C = {}

def ss(v): v = min(max(v, 0.), 1.); return v * v * (3 - 2 * v)
def lerp(a, b, u): return a + (b - a) * u
def u_(t, a, b): return ss((t - a) / (b - a))

KITCHEN, STOOL_SINK, SHOWER, CRAB_SPOT, STREET, ROOF = (650, 775, 1.6), (600, 730, 1.6), (330, 905, 1.35), (300, 905, 1.15), (950, 920, 1.15), (820, 925, 1.3)
# id, start, end, plate, Max placement (x, y, K) or None ('walk' = computed per frame)
SHOTS = [
    ('glass', 0.0, 3.3, 'B1-kitchen', KITCHEN),
    ('thirsty', 3.3, 7.6, 'B1-kitchen', KITCHEN),
    ('what', 7.6, 9.1, 'B1-kitchen', KITCHEN),
    ('shower', 9.1, 10.2, 'B6-bathroom', SHOWER),
    ('toilet', 10.2, 11.7, 'B6-bathroom', None),
    ('sink', 11.7, 15.9, 'B6-bathroom', STOOL_SINK),
    ('run', 15.9, 19.0, 'B5-dry-coast', 'walk'),
    ('basin', 19.0, 21.0, 'B5-dry-coast', None),
    ('earth', 21.0, 22.6, 'B3-earth-ocean', None),
    ('jaw', 22.6, 25.0, 'B5-dry-coast', CRAB_SPOT),
    ('rush', 25.0, 27.3, 'B7-city-street', 'walk'),
    ('fridge', 27.3, 29.65, 'B2-fridge-open', (1000, 940, 1.8)),
    ('bottle', 29.65, 30.6, 'B2-fridge-open', None),
    ('empty', 30.6, 32.4, 'B2-fridge-open', (1000, 940, 1.8)),
    ('fire', 32.4, 35.3, 'B7-city-street', None),
    ('hands', 35.3, 38.0, 'B7-city-street', STREET),
    ('holo', 38.0, 42.7, 'B7-city-street', STREET),
    ('count', 42.7, 48.6, 'B8-night-rooftop', ROOF),
    ('refill', 48.6, 50.0, 'B4-earth-dry', None),
    ('rain', 50.0, 51.6, 'B8-night-rooftop', ROOF),
    ('end', 51.6, 57.524, 'B9-kitchen-morning', (650, 940, 1.25)),
]
THUMB = ('thumb', -10, -9, 'B5-dry-coast', (360, 925, 1.25))
PLATES = ['B1-kitchen', 'B2-fridge-open', 'B3-earth-ocean', 'B4-earth-dry', 'B5-dry-coast', 'B6-bathroom', 'B7-city-street', 'B8-night-rooftop', 'B9-kitchen-morning']
FAUCET, BOTTLE, HOSE = (790, 370), (1180, 255), (640, 830)
GLASS_SHOTS = ('glass', 'thirsty', 'what', 'end', 'thumb')
# words of the dialogue lines (mouth flaps): WHAT?!, Mom! The bathroom is broken!, IT'S EMPTY?!
TALK = [(7.94, 8.47), (14.05, 15.52), (30.73, 31.59)]
# countdown: (shot, seconds left at the shot start)
TIMER = {'what': 86400, 'shower': 83500, 'toilet': 83480, 'sink': 83440, 'run': 70800, 'basin': 70790, 'jaw': 70760,
         'rush': 57600, 'fridge': 57590, 'bottle': 57570, 'empty': 57560, 'fire': 21600, 'hands': 21590, 'holo': 21560}

def shot_at(t):
    if t < 0: return THUMB
    for s in SHOTS:
        if s[1] <= t < s[2]: return s
    return SHOTS[-1]

def walk_x(sid, t):
    if sid == 'run': return lerp(170, 330, u_(t, 15.9, 18.6)), 905, 1.15
    return lerp(700, 1150, (t - 25.0) / 2.3), 925, 1.15  # rush

def _camera(sid, t):
    if sid == 'glass': k = u_(t, 0, 3.3); return lerp(3.2, 2.9, k), 934, 485
    if sid == 'thirsty': k2 = u_(t, 6.55, 6.9); return lerp(1.0, 1.05, k2), 752, 470
    if sid == 'what': k = u_(t, 7.75, 8.0); return lerp(1.5, 1.8, k), 705, lerp(450, 400, k)
    if sid == 'shower': return 1.35, 330, 520
    if sid == 'toilet': k = u_(t, 10.2, 11.7); return lerp(1.6, 1.75, k), 1260, 520
    if sid == 'sink': k = u_(t, 13.9, 14.15); return lerp(1.4, 1.7, k), lerp(640, 610, k), lerp(450, 400, k)
    if sid == 'run': x = walk_x(sid, t)[0]; return 1.25, x + 60, 640
    if sid == 'basin':
        k = u_(t, 19.0, 21.0); sh = 8 * math.sin(t * 70) * math.exp(-(t - 19.96) * 6) if t > 19.96 else 0
        return 1.15, lerp(300, 1250, k) + sh, 520
    if sid == 'earth': k = u_(t, 21, 22.6); return lerp(1.0, 1.08, k), 836, 470
    if sid == 'jaw': k = u_(t, 22.6, 23.3); return lerp(1.3, 1.7, k), 300, lerp(640, 560, k)
    if sid == 'rush': x = walk_x(sid, t)[0]; return 1.2, x + 40, 620
    if sid == 'fridge':
        return 1.2, 1040, 560
    if sid == 'bottle': k = u_(t, 29.65, 30.6); return lerp(2.6, 3.1, k), BOTTLE[0], BOTTLE[1]
    if sid == 'empty': k = u_(t, 30.6, 30.8); return lerp(1.75, 1.55, k), 1010, lerp(470, 520, u_(t, 31.6, 32.2))
    if sid == 'fire': k = u_(t, 32.4, 35.3); return lerp(1.5, 1.35, k), lerp(380, 560, k), 620
    if sid == 'hands': return 1.35, 900, 600
    if sid == 'holo': k = u_(t, 40.3, 42.6); return lerp(1.25, 1.55, k), lerp(840, 955, k), lerp(620, 560, k)
    if sid == 'count':
        k = u_(t, 43.9, 44.4) * (1 - u_(t, 47.2, 47.6)); return lerp(1.3, 1.6, k), lerp(820, 830, k), lerp(600, 560, k)
    if sid == 'refill': k = u_(t, 48.6, 50.0); return lerp(1.1, 1.0, k), 836, 470
    if sid == 'rain': return 1.3, 820, 640
    if sid == 'thumb': return 1.08, 400, 500
    k = u_(t, 51.6, 57.5); return lerp(1.0, 1.1, k), 772, lerp(470, 500, k)

def camera(sid, t):
    z, cx, cy = _camera(sid, t); s = BASE * z
    return s, min(max(cx, OW / 2 / s), PW - OW / 2 / s), min(max(cy, OH / 2 / s), PH - OH / 2 / s)

def cam_matrix(cam, vs):
    s, cx, cy = cam; s *= vs
    return np.array([[s, 0, OW / 2 * vs - s * cx], [0, s, OH / 2 * vs - s * cy], [0, 0, 1.]])

def setup(c):
    f = lambda n: ImageFont.truetype(str(c.base / 'fonts/ArchivoBlack.ttf'), n)
    return dict(rt=c.puppet_runtime, f=f, shot=None,
                plates={n: Image.open(c.base / f'art/plates/{n}.png').convert('RGBA') for n in PLATES},
                glass=Image.open(c.base / 'art/glass.png').convert('RGBA'), empty=Image.open(c.base / 'art/glass-empty.png').convert('RGBA'),
                milo=c.puppet_runtime.Puppet(c.character_packages['milo'], 'three_quarter', 'milo'))

def paste(world, im, xy, scale=1., alpha=1.):
    if scale != 1: im = im.resize((max(1, int(im.width * scale)), max(1, int(im.height * scale))), Image.Resampling.LANCZOS)
    if alpha < 1: im = im.copy(); im.putalpha(im.getchannel('A').point(lambda v: int(v * alpha)))
    world.alpha_composite(im, (int(xy[0] - im.width / 2), int(xy[1] - im.height / 2)))

def overlay(w, fn):
    L = Image.new('RGBA', w.size); fn(ImageDraw.Draw(L)); w.alpha_composite(L)

def stool(d, x0, top):
    o = x0 - 505; b = top + 140
    for x in (530, 690): d.rectangle((x + o, top + 22, x + o + 22, b), fill=(150, 96, 60, 255), outline=INK, width=5)
    d.rounded_rectangle((505 + o, top, 735 + o, top + 30), 8, fill=(190, 128, 80, 255), outline=INK, width=6)
    d.line((548 + o, top + 82, 692 + o, top + 82), fill=INK, width=6); d.line((515 + o, top + 8, 725 + o, top + 8), fill=(225, 170, 115, 255), width=3)

# ---------- world (plate space) overlays ----------
def world_layer(s, sid, plate, t):
    w = s['plates'][plate].copy(); d = ImageDraw.Draw(w)
    if plate == 'B1-kitchen': stool(d, 535, 768)
    if sid == 'sink': stool(d, 485, 723)
    if sid == 'earth' and t > 21.2: paste(w, s['plates']['B4-earth-dry'], (PW / 2, PH / 2), alpha=ss((t - 21.2) / .6))
    if sid == 'refill' and t > 48.7: paste(w, s['plates']['B3-earth-ocean'], (PW / 2, PH / 2), alpha=ss((t - 48.7) / .5))
    if sid == 'fire' and 33.3 < t < 34.6:  # the hose coughs dust
        u = (t - 33.3) / 1.3; mx, my = HOSE
        overlay(w, lambda d: [d.ellipse((mx + 40 * u + ox - r, my - 10 * u + oy - r, mx + 40 * u + ox + r, my - 10 * u + oy + r), fill=(190, 170, 150, int(220 * (1 - u))))
                              for ox, oy, r in ((0, 0, 8 + 30 * u), (20, -12, 6 + 22 * u), (35, 8, 5 + 18 * u))])
    if sid in ('hands', 'holo') and t > 38.2: hologram(s, w, t)
    if sid in ('count', 'rain'): twinkle(w, t)
    if sid == 'rain': puddles(w, t)
    return w

def twinkle(w, t):
    def f(d):
        for i, (x, y) in enumerate(((700, 120), (980, 90), (880, 230), (600, 60), (1050, 300))):
            k = .5 + .5 * math.sin(t * 5 + i * 1.7); r = 4 + 6 * k; c = (255, 245, 200, int(255 * k))
            d.line((x - r * 2, y, x + r * 2, y), fill=c, width=3); d.line((x, y - r * 2, x, y + r * 2), fill=c, width=3)
    overlay(w, f)

def hologram(s, w, t):  # glowing body scan beside Max, water particles circulating inside
    a = ss((t - 38.2) / .35) * (.55 if int(t * 20) % 7 == 0 and t < 39 else 1)
    cx, top, bot = 745, 470, 900
    sil = Image.new('L', w.size); m = ImageDraw.Draw(sil)
    m.ellipse((cx - 46, top, cx + 46, top + 92), fill=255); m.rounded_rectangle((cx - 58, top + 100, cx + 58, top + 300), 30, fill=255)
    for dx in (-30, 30): m.rounded_rectangle((cx + dx - 18, top + 280, cx + dx + 18, bot - 5), 16, fill=255)
    for dx in (-1, 1): m.line((cx + dx * 50, top + 115, cx + dx * 92, top + 270), fill=255, width=24)
    lvl = ss((t - 38.8) / 1.2) * .6; y = bot - (bot - top) * lvl
    water = Image.new('L', w.size); wd = ImageDraw.Draw(water)
    if lvl > 0: wd.polygon([(cx - 120, bot)] + [(x, y + 6 * math.sin(x / 14 + t * 7)) for x in range(cx - 120, cx + 121, 8)] + [(cx + 120, bot)], fill=255)
    L = Image.new('RGBA', w.size, (90, 210, 255, 0)); L.putalpha(sil.point(lambda v: int(v * .28 * a)))
    W2 = Image.new('RGBA', w.size, (40, 130, 255, 0)); W2.putalpha(Image.fromarray((np.asarray(sil) // 255 * np.asarray(water) * .7 * a).astype(np.uint8)))
    edge = sil.filter(ImageFilter.FIND_EDGES).filter(ImageFilter.MaxFilter(5))
    E = Image.new('RGBA', w.size, (170, 245, 255, 0)); E.putalpha(edge.point(lambda v: int(min(255, v * 3) * a)))
    G = E.filter(ImageFilter.GaussianBlur(10))
    for im in (G, G, L, W2, E): w.alpha_composite(im)
    sa = np.asarray(sil)
    def f(d):
        d.ellipse((cx - 110, bot - 14, cx + 110, bot + 18), fill=(120, 230, 255, int(150 * a)), outline=(200, 250, 255, int(230 * a)), width=4)
        for yy in range(top, bot, 9): d.line((cx - 95, yy, cx + 95, yy), fill=(200, 250, 255, int(28 * a)), width=2)
        for i in range(40):  # particles flow up the body and loop
            ph = (t * .35 + i / 40) % 1; px = cx + 45 * math.sin(i * 2.3 + t * 2) * (1 - ph * .4); py = bot - 10 - ph * (bot - top - 30)
            if 0 <= int(py) < PH and 0 <= int(px) < PW and sa[int(py), int(px)] > 0:
                r = 4 + 2 * math.sin(i + t * 6); d.ellipse((px - r, py - r, px + r, py + r), fill=(200, 245, 255, int(230 * a)))
        if t > 39.2:
            k = ss((t - 39.2) / .2); d.text((cx, top - 45), '60%', font=s['f'](70), fill=(225, 252, 255, int(255 * a * k)), anchor='mm', stroke_width=5, stroke_fill=(30, 110, 200, int(230 * a * k)))
    overlay(w, f)

HOPS = (50.15, 50.85)
def hop(t):
    for h in HOPS:
        if h <= t < h + .55: return math.sin(math.pi * (t - h) / .55)
    return 0.

def puddles(w, t):
    def f(d):
        for x, y, rx in ((820, 930, 150), (560, 915, 90), (1080, 925, 110)):
            d.ellipse((x - rx, y - rx * .16, x + rx, y + rx * .16), fill=(110, 150, 210, 210), outline=(190, 215, 250, 230), width=4)
            for j in range(2):
                u = (t * 1.3 + j * .5 + x * .001) % 1; q = rx * .25 + rx * .6 * u
                d.ellipse((x - q, y - q * .16, x + q, y + q * .16), outline=(230, 240, 255, int(200 * (1 - u))), width=3)
        for h in HOPS:
            u = (t - h - .55) / .5
            if 0 <= u < 1:
                for i in range(9):
                    an = math.pi * (.1 + .8 * i / 8); dist = 40 + 120 * u
                    x, y = 820 + math.cos(an) * dist * 1.4, 930 - math.sin(an) * dist * (1.2 - u) + 140 * u * u
                    d.ellipse((x - 9, y - 12, x + 9, y + 12), fill=(170, 210, 255, int(255 * (1 - u))), outline=INK, width=3)
    overlay(w, f)

# ---------- screen-space overlays ----------
def hms(sec): sec = max(0, int(sec)); return '%02d:%02d:%02d' % (sec // 3600, sec % 3600 // 60, sec % 60)

def pill_text(d, xy, text, font, fill, bg=(25, 18, 30, 215), pad=(18, 10)):
    x, y = xy; b = d.textbbox((x, y), text, font=font, anchor='mm')
    d.rounded_rectangle((b[0] - pad[0], b[1] - pad[1], b[2] + pad[0], b[3] + pad[1]), 18, fill=bg, outline=(255, 220, 90, 255), width=4)
    d.text((x, y), text, font=font, fill=fill, anchor='mm')

def screen_fx(s, sid, t, bg, vs, info):
    W, H = bg.size; d = ImageDraw.Draw(bg, 'RGBA'); S = lambda v: int(v * vs)
    if sid in TIMER and (sid != 'what' or t > 8.6):
        pill_text(d, (W / 2, S(78)), hms(TIMER[sid] - (t - shot_at(t)[1])), s['f'](S(40)), (255, 80, 70, 255))
    if sid == 'thirsty' and t > 7.0:
        k = ss((t - 7.0) / .25); pill_text(d, (W / 2, S(78 + 40 * (1 - k))), '24:00:00', s['f'](S(40 + 18 * (1 - k))), (255, 80, 70, int(255 * k)))
    if sid == 'what' and t < 8.6: pill_text(d, (W / 2, S(78)), '24:00:00', s['f'](S(40)), (255, 80, 70, 255))
    if sid == 'count':
        n = 3 if t < 44.5 else 2 if t < 46.0 else 1 if t < 48.3 else 0
        tk = {3: 42.8, 2: 44.5, 1: 46.0, 0: 48.3}[n]; pop = 1 + .25 * math.exp(-(t - tk) * 8) if t > tk else 1
        if t > 42.8: pill_text(d, (W / 2, S(170)), '00:00:0%d' % n, s['f'](S(int(64 * pop))), (255, 70, 60, 255) if n else (120, 230, 255, 255))
        if 46.55 < t < 47.25:  # a single droplet falls onto Max's nose
            u = (t - 46.55) / .65; nx, ny = info['nose']; y = lerp(-S(40), ny, u * u)
            d.ellipse((nx - S(11), y - S(16), nx + S(11), y + S(14)), fill=(120, 190, 255, 255), outline=INK, width=S(3))
        if 47.25 < t < 47.7:
            u = (t - 47.25) / .45; nx, ny = info['nose']
            for i in range(6):
                an = math.pi * (1.1 + .8 * i / 5); r = S(10 + 40 * u)
                d.ellipse((nx + math.cos(an) * r - S(5), ny + math.sin(an) * r - S(5), nx + math.cos(an) * r + S(5), ny + math.sin(an) * r + S(5)), fill=(150, 210, 255, int(255 * (1 - u))))
    if sid in ('what', 'empty') or (sid == 'basin' and t > 19.96) or (sid == 'jaw' and t > 23.3) or sid == 'rush' or (sid == 'fridge' and 28.3 < t < 29.6) or sid == 'bottle':
        r = np.random.default_rng(int(t * 30)); col = (255, 255, 255, 170) if sid != 'fridge' else (255, 230, 120, 170)
        for i in range(40):  # meme speed lines
            a = r.random() * 6.283; r0 = (.36 + .12 * r.random()) * W
            d.line([(W / 2 + math.cos(a) * r0, H * .42 + math.sin(a) * r0), (W / 2 + math.cos(a) * H, H * .42 + math.sin(a) * H)], fill=col, width=max(1, int((2 + 5 * r.random()) * vs)))
    if sid == 'glass' or (sid == 'thirsty' and 6.5 < t < 7.4):  # shimmer, then magic vanish sparkles around the glass
        gx, gy, gw, gh = info.get('glass', (0, 0, 0, 0))
        r = np.random.default_rng(7)
        for i in range(14):
            ph = (t * 1.5 + r.random()) % 1; vanish = sid == 'thirsty'
            x = gx + (r.random() - .5) * gw * (1.6 if vanish else 1.1); y = gy + (r.random() - .5) * gh * (1.4 if vanish else 1) - (ph * gh * .6 if vanish else 0)
            k = math.sin(math.pi * ph) * (1 - ss((t - 7.0) / .4) if vanish else .7); rr = S(6 + 10 * k)
            col = (180, 235, 255, int(255 * k))
            d.line((x - rr, y, x + rr, y), fill=col, width=S(3)); d.line((x, y - rr, x, y + rr), fill=col, width=S(3))
    if sid == 'rain':
        r = np.random.default_rng(int(t * 30))
        for i in range(150):
            x, y = r.random() * (W + 200) - 100, r.random() * H; L = (24 + 30 * r.random()) * vs
            d.line((x, y, x - L * .3, y + L), fill=(215, 230, 255, 170), width=max(1, int(3 * vs)))
    if sid == 'end':
        for i, (tt, txt, x, y) in enumerate(((53.7, 'Showers!', 190, 300), (54.3, 'Swimming!!', 520, 390), (54.9, 'Cold drinks!', 210, 470))):
            if t > tt:
                k = ss((t - tt) / .2) * (1 + .15 * math.exp(-(t - tt - .2) * 9) if t > tt + .2 else ss((t - tt) / .2)); f = s['f'](S(int(30 * k)) or 1)
                b = d.textbbox((S(x), S(y)), txt, font=f, anchor='mm'); p = S(16)
                d.rounded_rectangle((b[0] - p, b[1] - p, b[2] + p, b[3] + p), S(22), fill=(255, 255, 255, 240), outline=INK, width=S(4))
                d.polygon([(S(x) - S(14), b[3] + p - 2), (S(x) + S(8), b[3] + p - 2), (S(x) - S(4) + (S(30) if x < 360 else -S(30)), b[3] + p + S(26))], fill=(255, 255, 255, 240), outline=INK)
                d.text((S(x), S(y)), txt, font=f, fill=(40, 30, 40, 255), anchor='mm')
        if t > 54.55:
            k = ss((t - 54.55) / .25); f = s['f'](S(int(54 * (1.4 - .4 * k))))
            for j, line in enumerate(('COULD YOU SURVIVE', '24 HOURS?')):
                d.text((W / 2, S(120 + 66 * j)), line, font=f, fill=(255, 215, 40, int(255 * k)), anchor='mm', stroke_width=S(7), stroke_fill=(200, 30, 40, int(255 * k)))

def background(s, sid, plate, t, cam, vs, info):
    size = (int(OW * vs), int(OH * vs)); inv = np.linalg.inv(cam_matrix(cam, vs))
    bg = world_layer(s, sid, plate, t).transform(size, Image.Transform.AFFINE, tuple(inv[:2].flatten()), resample=Image.Resampling.BILINEAR)
    screen_fx(s, sid, t, bg, vs, info)
    return bg

# ---------- Max ----------
def talking(t):
    return any(a <= t < b for a, b in TALK) and int(t * 9) % 2 == 0

def gait(rt, milo, P, t, speed):
    """Planted-foot walk/run: stance foot slides back at body speed, swing foot arcs forward."""
    view = milo.character.views['three_quarter']; out = {}
    stride, lift = 40., 5.; ph = t * speed / stride
    for side, off in (('left', 0.), ('right', .5)):
        u = (ph + off) % 1; la = np.asarray(view.legs[side]['ankle'], float)
        if u < .5: rel, up = stride * (.25 - u), 0.
        else: q = (u - .5) / .5; rel, up = stride * (-.25 + .5 * ss(q)), lift * math.sin(math.pi * q)
        out[side] = list((P @ np.r_[la[0] + rel, la[1] - up, 1])[:2])
    return out

def milo_pose(s, sid, t, P, M, fi, cut, info):
    rt, milo = s['rt'], s['milo']; arm = milo.character.views['three_quarter'].arms['right']
    sock = (P @ np.r_[arm.socket, 1])[:2]
    def rest_xy(): p = rt.forward_kinematics(arm, rt.PoseLibrary.sample(arm, 'rest', 1))[2]; return (P @ np.r_[p, 1])[:2]
    def scr(p): return (M @ np.r_[p, 1])[:2]
    def swing(a, b, u):
        va, vb = np.asarray(a) - sock, np.asarray(b) - sock
        ra, rb = np.hypot(*va), np.hypot(*vb); aa, ab = math.atan2(va[1], va[0]), math.atan2(vb[1], vb[0])
        r, an = lerp(ra, rb, u), lerp(aa, ab, u); return list(sock + r * np.array([math.cos(an), math.sin(an)]))
    head, nod, act, ph, targets, paper, ankles = 'blank', 0., 'rest', 1., {}, None, None
    if sid in ('glass', 'thirsty'): head = 'shock' if t > 6.9 else 'sleepy'; nod = 3 * math.sin(t * 1.6) if t < 6.9 else 0
    elif sid == 'what': head = 'scream' if talking(t) or 8.47 < t < 8.9 else 'shock'; nod = 4 * math.sin(t * 38) if t > 7.94 else 0
    elif sid == 'shower': head = 'blank'; nod = 6 * math.sin(t * 7)  # impatient head bobbing
    elif sid == 'sink':
        head = ('scream' if talking(t) else 'shock') if t > 13.6 else 'blank'
        u = u_(t, 11.85, 12.5) * (1 - u_(t, 13.45, 13.9))
        if u > 0:
            jig = 7 * math.sin(t * 30) * u_(t, 12.5, 12.6)
            targets = {'right': swing(rest_xy(), scr((FAUCET[0] + jig, FAUCET[1] + 6)), u)}; act, ph = 'reach', max(u, 1e-3)
    elif sid in ('run', 'rush'): head = 'happy' if sid == 'run' else 'shock'; nod = 3 * math.sin(t * 16)
    elif sid == 'jaw': head = 'scream' if t > 23.3 else 'shock'
    elif sid == 'fridge':
        head = 'happy' if 27.5 < t < 29.9 else 'blank'
        u = math.sin(math.pi * u_(t, 28.3, 29.6)); act, ph = ('reach', max(u, 1e-3)) if u > 0 else ('rest', 1.)
    elif sid == 'empty': head = 'scream' if talking(t) or 31.59 < t < 31.9 else 'shock' if t < 31.9 else 'sleepy'; nod = -10 * u_(t, 31.9, 32.3)
    elif sid == 'hands':
        head = 'shock' if t > 36.1 else 'blank'; nod = -9 * u_(t, 35.5, 36.0)
        u = u_(t, 35.4, 35.9); act, ph = ('receive', max(u, 1e-3))
    elif sid == 'holo': head = 'shock'; act, ph = 'receive', 1. - u_(t, 38.1, 38.6) * .999
    elif sid == 'count': head = 'shock' if t > 47.25 else 'sleepy'; nod = 8 * u_(t, 47.3, 47.6) - 5 * (1 - u_(t, 47.3, 47.6))
    elif sid == 'rain': head = 'happy'
    elif sid in ('end',): head = 'happy'; nod = 3 * math.sin(t * 2.2)
    elif sid == 'thumb': head = 'scream'
    if sid in ('run', 'rush'): ankles = gait(rt, milo, P, t, 260 if sid == 'run' else 300)
    if sid in GLASS_SHOTS:
        p = rt.forward_kinematics(arm, rt.PoseLibrary.sample(arm, 'offer', 1))[2]; wr = (P @ np.r_[p, 1])[:2]
        size, grip = (80, 92), (.26, .62); g = 2.3 if sid == 'end' else 1.25
        sc = P[0, 0]; w, h = size[0] * sc / 1.15 * g, size[1] * sc / 1.15 * g
        sip = u_(t, 5.4, 5.9) * (1 - u_(t, 6.6, 7.0)) if sid == 'thirsty' else u_(t, 52.1, 52.6) * (1 - u_(t, 53.2, 53.7)) if sid == 'end' else 0
        bob = 4 * sc * math.sin(t * 2.2) - 45 * sc * sip
        cx, cy = wr[0] + (.5 - grip[0]) * w, wr[1] + (.5 - grip[1]) * h + bob
        t0, t1 = shot_at(t)[1], shot_at(t)[2]
        tl = rt.ContactTimeline([dict(t0=t0, t1=t1 + 1, state='owner', holders=[dict(actor_id='milo', arm='right', grip=list(grip))], paper_start=[cx, cy, 0])], paper_size=(w, h))
        paper = tl.sample(t); targets = dict(paper.targets['milo']); act, ph = 'offer', 1.
        k = 1. if sid in ('what', 'thumb') else u_(t, 6.55, 6.95) if sid == 'thirsty' else 0.
        s['prop_art'] = s['glass'] if k <= 0 else s['empty'] if k >= 1 else Image.blend(s['glass'], s['empty'], k)
        info['glass'] = (cx, cy, w, h)
    nose = P @ np.r_[38, -300, 1]; info['nose'] = (float(nose[0]), float(nose[1]))
    pose = milo.pose(action=act, phase=ph, placement=P, wrist_targets=targets, arm_actions={'left': {'action': 'rest', 'phase': 1}},
                     head_variant=head, head_angle_deg=nod, frame_index=fi, allow_cut=cut, ankle_targets=ankles)
    return pose, paper

def render(t, c, vs):
    key = (str(c.base), c.fingerprint)
    if key not in _C: _C.clear(); _C[key] = setup(c)
    s = _C[key]; rt = s['rt']; fi = max(0, round(t * 30))
    sid, t0, t1, plate, place = shot_at(t); cut = s['shot'] != sid; s['shot'] = sid
    cam = camera(sid, t); M = cam_matrix(cam, vs)
    actors, paper, info = [], None, {}
    if place:
        x, y, K = walk_x(sid, t) if place == 'walk' else place
        if sid == 'rain': y -= 55 * hop(t)
        if sid == 'fridge': y -= 240 * math.sin(math.pi * u_(t, 28.3, 29.6))  # slow-motion jump toward the bottle
        P = M @ np.array([[K, 0, x], [0, K, y], [0, 0, 1.]])
        pose, paper = milo_pose(s, sid, t, P, M, fi, cut, info); actors.append(pose)
    bg = background(s, sid, plate, t, cam, vs, info)
    if paper is not None:
        return rt.render_scene(bg.size, actors, background=bg, frame_index=fi, paper=paper, paper_art=s['prop_art'])
    return rt.render_scene(bg.size, actors, background=bg, frame_index=fi)

def frame(t, context): return render(t, context, 1.0)
def draft_frame(t, context): return render(t, context, context.viewport.scale)
