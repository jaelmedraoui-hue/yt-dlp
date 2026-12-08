"""Episode: What if all the water on Earth vanished for one day?"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "scripts"))  # YouTube-IA/scripts
from engine import *


LINES = [
    ("What if all the water on Earth vanished for one day?", [("glass", .55), ("ocean", .45)], None),
    ("In one second, every ocean, lake and river is gone.", [("world", 1)], "SECOND 1"),
    ("Ships drop four kilometers to the sea floor.", [("ship", 1)], "SECOND 1"),
    ("Hour one. You turn on the tap, and get dust.", [("tap", .62), ("tapface", .38)], "HOUR 1"),
    ("Hour three. The stores are empty, and your milk is powder.", [("store", 1)], "HOUR 3"),
    ("Hour six. Every cloud is gone, and the sun feels brutal.", [("sun", 1)], "HOUR 6"),
    ("Your mouth is dry. Your head is pounding.", [("head", 1)], "HOUR 8"),
    ("Plants droop. Forests turn brown.", [("wilt", 1)], "HOUR 10"),
    ("Power plants can't cool down, so cities go dark.", [("plant", .5), ("blackout", .5)], "HOUR 12"),
    ("Hour fourteen. With no water vapor to trap heat, the night gets freezing.", [("night", 1)], "HOUR 14"),
    ("Hour twenty four. You're dizzy, weak, and barely moving.", [("crawl", 1)], "HOUR 24"),
    ("Then... drip.", [("drop", 1)], "HOUR 24"),
    ("The water is back!", [("wave", 1)], "DAY 2"),
    ("So next time you waste a glass, remember this day. Follow for more!", [("outro", 1)], None),
]
HILITE = {"vanished", "gone.", "four", "kilometers", "dust.", "powder.", "brutal.", "pounding.", "brown.", "dark.",
          "freezing.", "dizzy,", "drip.", "back!", "one", "day?", "remember"}



def sc_glass(fr):
    t, p, t0 = fr.t, fr.p, .45 * fr.dur
    sky(fr, (120, 195, 255), (225, 242, 255))
    after = t >= t0
    if not after: cam = camk(t / t0, (545, 1225, 2.0), (545, 1215, 2.3))
    else: cam = Cam(545, 1210, 2.6 + .25 * eout((t - t0) / .3)); shake(cam, t, t0, 30, 7)
    D = Dr(fr.img, cam)
    D.circle(860, 1010, 55, fill=(255, 225, 90))
    D.rect(-3000, 1390, 4000, 1462, fill=(50, 140, 230)); ground(D, 1460, (240, 212, 150))
    j = char(D, 540, GY, 1.0, "shock" if after else "happy", pose={"ar": (115, 175)}, closed=not after, t=t, look=(1, -.6) if after else (0, 0))
    hx, hy = j["ar"]; gx, gy = hx + 8, hy - 52
    glass(D, gx, gy, 1.0, 0 if after else 1.0, rot=-8 if not after else 0)
    if after:
        age = t - t0
        puffs(D, gx, gy, age, 9, 3, (225, 242, 255), 85, 30, .6, 26)
        for i in range(5):
            k = eout(age / .5); a = i * 1.26
            if k < 1: star(D, gx + math.cos(a) * 95 * k, gy + math.sin(a) * 95 * k, 12 * (1 - k) + 3, (255, 240, 120), a)
fr_sfx = {}

def sc_ocean(fr):
    t, p = fr.t, fr.p
    sky(fr, (120, 195, 255), (225, 242, 255))
    cam = camk(p, (330, 1240, 1.8), (620, 1450, .78), eout)
    D = Dr(fr.img, cam)
    D.circle(900, 700, 70, fill=(255, 225, 90))
    D.rect(380, 1500, 5000, 5000, fill=(125, 88, 58)); D.rect(380, 2300, 5000, 5000, fill=(100, 70, 45))
    wl = lerp(1470, 2500, ease(p * 1.25))
    pts = [(380 + (wl - 1500) * .13, wl)] + [(x, wl + 9 * math.sin(x / 55 + t * 5)) for x in range(420, 4200, 50)] + [(4200, 5000), (380, 5000)]
    D.poly(pts, fill=(45, 135, 228))
    for k in range(5):
        rx = 260 - k * 48; a0 = (t * 300 + k * 50) % 360
        D.arc(1100, wl + 40, rx, rx * .22, a0, a0 + 200, (150, 210, 255) if k % 2 else (25, 100, 200), 8)
    ship(D, 1100 + 160 * math.cos(t * 2.4), wl - 30 + 20 * math.sin(t * 2.4), 25 * math.sin(t * 2.4), .55)
    D.poly([(-3000, 1500), (380, 1500), (530, 3000), (-3000, 3000)], fill=(240, 212, 150))
    char(D, 220, GY, 1.0, "shock", pose={"ar": (160, 178), "al": (-160, -178)}, t=t, shiver=.6, look=(1, .4))

def sc_world(fr):
    t, p = fr.t, fr.p
    sky(fr, (110, 185, 250), (210, 235, 255))
    cam = camk(p, (330, 1350, 1.15), (760, 1560, .9))
    D = Dr(fr.img, cam)
    cloud(D, 300 + t * 20, 800, .9); cloud(D, 1100 + t * 15, 950, .7)
    D.rect(-3000, 1900, 5000, 5000, fill=(115, 80, 50)); cracks(D, 1900, 4, (85, 58, 36), 12, -200, 1800)
    D.poly([(-3000, 1150), (420, 1150), (520, 1900), (-3000, 1900)], fill=(215, 180, 120)); D.rect(-3000, 1900, 520, 5000, fill=(215, 180, 120))
    D.poly([(-3000, 1150), (420, 1150), (430, 1180), (-3000, 1180)], fill=(110, 170, 80))
    sign(D, 370, 1150, ["SWIM", "ZONE"], 150, 110, size=38)
    D.poly([(370, 1050), (395, 1050), (395, 1090), (410, 1090), (382, 1120), (355, 1090), (370, 1090)], fill=(220, 40, 40))
    char(D, 200, 1150, .85, "worried", t=t, look=(1, .6), pose={"ar": (60, 30)})
    for i, fx in enumerate((700, 1000, 1350)):
        hop = abs(math.sin(t * 6 + i * 1.7)) * 60
        fish(D, fx, 1870 - hop, .9, 25 * math.sin(t * 9 + i), [(255, 150, 50), (120, 200, 255), (255, 210, 60)][i])
    D.line([(1550, 1900), (1550, 1700)], 10, (90, 90, 100)); D.arc(1550, 1700, 45, 45, 180, 360, (90, 90, 100), 10)
    D.line([(1505, 1700), (1595, 1700)], 10, (90, 90, 100))

def sc_ship(fr):
    t, p = fr.t, fr.p; t0 = .42 * fr.dur
    sky(fr, (130, 200, 255), (200, 230, 255))
    cam = Cam(640, 1560, 1.0 + .08 * p); shake(cam, t, t0, 45, 4.5)
    D = Dr(fr.img, cam)
    D.rect(-3000, 1900, 5000, 5000, fill=(105, 72, 45)); cracks(D, 1900, 7, (80, 55, 35), 10)
    D.poly([(-3000, 800), (60, 800), (160, 1900), (-3000, 1900)], fill=(160, 118, 75))
    fp = clamp(t / t0); sy = lerp(450, 1830, fp * fp)
    ship(D, 650, sy, 22 * fp, 1.0)
    if t >= t0:
        age = t - t0
        for i in range(3): puffs(D, 650 + (i - 1) * 180, 1880, age - i * .05, 8, 10 + i, (185, 155, 115), 260, 120, 1.6, 70)
        rr = random.Random(5)
        for _ in range(14):
            vx, vy = rr.uniform(-500, 500), rr.uniform(-900, -400); k = age
            if k < 1.4: D.circle(650 + vx * k, 1860 + vy * k + 900 * k * k, rr.uniform(8, 18), fill=(90, 65, 40))
        crab_x = lerp(420, 120, clamp(age / 1.2))
        D.ell(crab_x, 1880, 30, 18, fill=(230, 70, 50), outline=INK, w=3)
        for e in (-1, 1): D.circle(crab_x + e * 14, 1858, 6, fill=WHITE, outline=INK, w=2)
    D.line([(1010, 820), (1010, 1880)], 8, WHITE)
    D.poly([(990, 845), (1030, 845), (1010, 810)], fill=WHITE); D.poly([(990, 1855), (1030, 1855), (1010, 1890)], fill=WHITE)
    D.text(940, 1350, "4 KM", 70, WHITE, 7)

def kitchen(D):
    D.rect(-3000, 0, 5000, 1560, fill=(235, 240, 245))
    for yy in range(700, 1560, 90):
        D.line([(-500, yy), (1700, yy)], 3, (210, 218, 228), caps=False)
    for xx in range(-500, 1700, 90):
        D.line([(xx, 700), (xx, 1560)], 3, (210, 218, 228), caps=False)
    D.rect(-3000, 1540, 5000, 1600, fill=(150, 150, 165)); D.rect(-3000, 1600, 5000, 5000, fill=(200, 200, 212))

def faucet(D, cough=0.0):
    D.rect(330, 1500, 830, 1580, fill=(120, 130, 150), outline=INK, w=4, r=25)
    D.line([(640, 1520), (640, 1130)], 46, (175, 180, 195)); D.arc(540, 1130, 100, 85, 180, 360, (175, 180, 195), 46)
    D.line([(440, 1125), (440, 1185 + cough)], 46, (175, 180, 195))
    D.rect(408, 1180 + cough, 472, 1200 + cough, fill=(140, 145, 160))

def sc_tap(fr):
    t, p = fr.t, fr.p
    cam = camk(p, (560, 1300, 1.25), (500, 1240, 1.55)); shake(cam, t, .45 * fr.dur, 10, 8)
    D = Dr(fr.img, cam); kitchen(D)
    ha = -90 * ease(p / .3)
    hx, hy = 720, 1450
    D.line([(hx, hy), (hx + 70 * math.cos(R(ha)), hy + 70 * math.sin(R(ha)) * .45)], 26, (220, 60, 60))
    D.line([(hx, hy), (hx - 70 * math.cos(R(ha)), hy - 70 * math.sin(R(ha)) * .45)], 26, (220, 60, 60))
    D.circle(hx, hy, 18, fill=(200, 50, 50), outline=INK, w=3)
    cough = 6 * math.sin(t * 60) if .4 < p < .8 else 0
    faucet(D, cough)
    D.line([(1300, 1250), (hx + 70 * math.cos(R(ha)) + 10, hy + 70 * math.sin(R(ha)) * .45)], 16, INK)
    D.circle(hx + 70 * math.cos(R(ha)) + 10, hy + 70 * math.sin(R(ha)) * .45, 20, fill=WHITE, outline=INK, w=5)
    for i, tp in enumerate((.42, .58)):
        puffs(D, 440, 1210, t - tp * fr.dur, 7, 20 + i, (170, 150, 120), 70, -60, .8, 26)
    if p > .45: D.text(270, 1150, "*pfft*", 46, (120, 100, 80))

def sc_tapface(fr):
    t, p = fr.t, fr.p
    cam = camk(p, (540, 1210, 2.7), (540, 1205, 3.0))
    D = Dr(fr.img, cam); kitchen(D)
    char(D, 540, GY, 1.0, "deadpan", t=t, look=(0, 0))
    k = p
    puffs(D, 470 + 120 * k, 1180, k * .9, 6, 31, (175, 155, 125), 40, 10, 1.0, 22)

def sc_store(fr):
    t, p = fr.t, fr.p
    cam = camk(p, (430, 1240, 1.15), (520, 1290, 1.45))
    D = Dr(fr.img, cam)
    D.rect(-3000, 0, 5000, 5000, fill=(245, 245, 238)); ground(D, GY, (205, 200, 190))
    for i, sy in enumerate((1000, 1180, 1360)):
        D.rect(-400, sy, 1500, sy + 22, fill=(160, 115, 70), outline=INK, w=3)
        if i == 0:
            for bx in range(-300, 1400, 120): D.rect(bx, sy - 110, bx + 80, sy, fill=(240, 200, 60), outline=INK, w=3)
    for bx in (150, 700, 1150):
        D.rect(bx - 90, 1110, bx + 90, 1165, fill=(225, 40, 40), outline=INK, w=3, r=8); D.text(bx, 1138, "SOLD OUT", 30, WHITE)
    D.rect(240, 760, 840, 860, fill=(255, 235, 80), outline=INK, w=5, r=14); D.text(540, 810, "WATER  $999", 54, INK)
    D.line([(300, 760), (300, 600)], 4, INK); D.line([(780, 760), (780, 600)], 4, INK)
    tip = ease((p - .2) / .2) * 115
    j = char(D, 380, GY, 1.0, "worried" if p < .55 else "deadpan", pose={"ar": (115, 105)}, t=t, look=(1, .5))
    hx, hy = j["ar"]; a = R(tip)
    def rp(px, py): return (hx + 10 + px * math.cos(a) - py * math.sin(a), hy - 20 + px * math.sin(a) + py * math.cos(a))
    D.poly([rp(-28, -70), rp(28, -70), rp(28, 40), rp(-28, 40)], fill=WHITE, outline=INK, w=4)
    D.poly([rp(-28, -70), rp(0, -100), rp(28, -70)], fill=(80, 150, 230), outline=INK, w=4)
    D.text(*rp(0, -15), "MILK", 22, (60, 120, 220))
    if tip > 80:
        sx, sy = rp(0, -100); rr = random.Random(int(t * 30))
        for _ in range(26):
            k = rr.random(); D.circle(sx + rr.uniform(-8, 8) + k * 15, sy + k * (GY - sy), rr.uniform(3, 6), fill=(235, 225, 200))
        pile = 30 * ease((p - .45) / .5)
        D.ell(sx + 15, GY, pile * 2.2 + 1, pile * .6 + 1, fill=(235, 225, 200))

def sc_sun(fr):
    t, p = fr.t, fr.p
    sky(fr, lc((120, 190, 250), (255, 235, 170), p * 2), lc((200, 230, 255), (255, 250, 225), p * 2))
    cx = lerp(250, 640, p)
    cam = Cam(cx + 100, 1220, 1.15)
    D = Dr(fr.img, cam)
    r = lerp(90, 150, ease(p / .6))
    for i in range(4, 0, -1): D.circle(cx + 400, 760, r + i * 34, fill=lc((255, 240, 190), (255, 250, 230), i / 4))
    sun(D, cx + 400, 760, r, t, (255, 205, 40))
    for i, (ox, oy) in enumerate([(-250, 850), (150, 700), (520, 900)]):
        s = .9 * (1 - ease((p - i * .06) / .3))
        if s > .03: cloud(D, cx + ox, oy, s)
    ground(D, GY, (215, 160, 95)); cracks(D, GY, 9, (165, 110, 60), 18, -400, 1600)
    char(D, cx, GY, 1.0, "tired", walk=t * 5, t=t, sweat=True, blush=True, lean=8)

def sc_head(fr):
    t, p = fr.t, fr.p
    sky(fr, (255, 150, 70), (255, 205, 130))
    per = fr.dur / 3.2; ph = (t % per) / per; pulse = math.exp(-ph * 9)
    cam = Cam(540, 1215, 3.0 + .25 * pulse); cam.sy += 10 * pulse * math.sin(t * 90)
    D = Dr(fr.img, cam); ground(D, GY, (215, 160, 95))
    j = char(D, 540, GY, 1.0, "pain", t=t, sweat=True, blush=True)
    hx, hy = j["head"]
    if pulse > .25:
        for e in (-1, 1):
            for i in range(3):
                a = R(-90 + e * (40 + i * 22)); r1, r2 = 100, 100 + 40 * pulse
                D.line([(hx + r1 * math.cos(a), hy + r1 * math.sin(a)), (hx + r2 * math.cos(a), hy + r2 * math.sin(a))], 7, (225, 30, 30))

def sc_wilt(fr):
    t, p = fr.t, fr.p; k = ease(p / .85)
    sky(fr, lc((140, 200, 250), (230, 215, 170), k), lc((215, 235, 255), (245, 230, 190), k))
    cam = camk(p, (560, 1230, 1.05), (600, 1260, 1.2))
    D = Dr(fr.img, cam)
    for i, tx in enumerate((-150, 150, 980, 1250)):
        tree(D, tx, 1450, .9 + .15 * (i % 2), lc((60, 160, 70), (165, 110, 50), k - i * .05))
    ground(D, 1450, lc((110, 180, 80), (195, 165, 95), k))
    rr = random.Random(11)
    for _ in range(14):
        x0 = rr.choice((-150, 150, 980, 1250)) + rr.uniform(-80, 80); sp = rr.uniform(.2, .5); ph = rr.random()
        q = (t * sp + ph) % 1
        if k > .2: D.ell(x0 + 40 * math.sin(q * 9), 1200 + q * 260, 12, 7, fill=(185, 120, 45))
    bx, by = 800, GY; pts = [(bx, by)]
    for i in range(1, 21):
        u = i / 20; ang = R(lerp(0, 110, k) * u * u); px, py = pts[-1]; pts.append((px - 13 * math.sin(ang), py - 13 * math.cos(ang)))
    D.line(pts, 12, lc((40, 160, 60), (130, 115, 50), k))
    fx, fy = pts[-1]; pc = lc((255, 90, 150), (140, 90, 55), k)
    for i in range(6):
        a = i * math.pi / 3 + k; D.circle(fx + 30 * math.cos(a), fy + 30 * math.sin(a), 24 * (1 - .3 * k), fill=pc, outline=INK, w=3)
    D.circle(fx, fy, 20, fill=lc((255, 210, 0), (140, 110, 40), k), outline=INK, w=3)
    j = char(D, 430, GY, 1.0, "sad", pose={"ar": (100, 120)}, t=t, look=(1, .5))
    hx, hy = j["ar"]
    D.poly([(hx - 10, hy - 30), (hx + 80, hy - 30), (hx + 70, hy + 40), (hx, hy + 40)], fill=(90, 170, 110), outline=INK, w=4)
    D.line([(hx + 75, hy - 10), (hx + 150, hy + 20)], 12, (90, 170, 110))
    puffs(D, hx + 160, hy + 30, (t % .9), 4, int(t / .9), (175, 155, 125), 30, -60, .9, 12)

def sc_plant(fr):
    t, p = fr.t, fr.p
    sky(fr, (110, 90, 150), (250, 160, 120))
    cam = camk(p, (560, 1180, .95), (640, 1220, 1.2))
    D = Dr(fr.img, cam)
    for tx in (300, 620):
        D.poly([(tx - 130, GY), (tx + 130, GY), (tx + 80, 1150), (tx + 100, 980), (tx - 100, 980), (tx - 80, 1150)], fill=(190, 190, 205), outline=INK, w=5)
        if p < .3:
            for i in range(4):
                q = (t * .7 + i / 4) % 1; D.circle(tx + 15 * math.sin(i + t), 940 - q * 300, 50 + 45 * q, fill=(240, 240, 248))
    D.rect(780, 1180, 1150, GY, fill=(150, 150, 170), outline=INK, w=5)
    bx, by = 965, 1150; D.rect(bx - 25, by - 10, bx + 25, by + 30, fill=(60, 60, 70))
    on = (t * 4) % 1 < .5
    D.circle(bx, by - 20, 28, fill=(255, 50, 40) if on else (140, 30, 30), outline=INK, w=4)
    ground(D, GY, (90, 95, 90))
    gx, gy = 560, 1700
    D.circle(gx, gy, 170, fill=WHITE, outline=INK, w=8)
    for i, c in enumerate([(70, 190, 90), (250, 200, 50), (230, 50, 40)]): D.arc(gx, gy, 130, 130, 180 + i * 60, 240 + i * 60, c, 34)
    na = R(lerp(200, 345, ease(p / .7)) + 4 * math.sin(t * 40))
    D.line([(gx, gy), (gx + 120 * math.cos(na), gy + 120 * math.sin(na))], 10, INK); D.circle(gx, gy, 16, fill=INK)
    D.text(gx, gy + 70, "TEMP", 40, INK)

def city(D, p_off, seed=3, dark=0.0):
    rnd = random.Random(seed); x = -300
    while x < 1400:
        bw, bh = rnd.randint(120, 190), rnd.randint(400, 950)
        D.rect(x, GY - bh, x + bw, GY, fill=lc((60, 55, 85), (22, 22, 34), dark), outline=INK, w=3)
        for wy in range(GY - bh + 30, GY - 40, 62):
            for wx in range(x + 18, x + bw - 30, 44):
                on = (wx + 300) / 1700 > p_off + rnd.uniform(-.08, .08)
                D.rect(wx, wy, wx + 24, wy + 34, fill=(255, 225, 110) if on else (40, 40, 55))
        x += bw + rnd.randint(10, 30)

def sc_blackout(fr):
    t, p = fr.t, fr.p
    k = ease((p - .1) / .5)
    sky(fr, lc((70, 60, 120), (8, 8, 20), k), lc((140, 90, 120), (20, 20, 35), k))
    cam = camk(p, (540, 1300, 1.0), (500, 1380, 1.12)); shake(cam, t, .1 * fr.dur, 14, 3)
    D = Dr(fr.img, cam)
    city(D, k * 1.15, dark=k); ground(D, GY, (30, 30, 38))
    j = char(D, 330, 1700, 1.25, "shock" if p < .55 else "worried", pose={"ar": (100, 95)}, t=t, look=(1, -.3))
    hx, hy = j["ar"]
    D.rect(hx - 5, hy - 14, hx + 45, hy + 14, fill=(80, 80, 90), outline=INK, w=3)
    if p > .45:
        ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
        X, Y = D.P(hx + 45, hy); sw = math.sin(t * 2) * 120
        od.polygon([(X, Y - 10), (X + 900, Y - 300 + sw), (X + 900, Y + 250 + sw), (X, Y + 10)], fill=(255, 240, 160, 70))
        fr.img.paste(Image.alpha_composite(fr.img.convert("RGBA"), ov).convert("RGB"))

def sc_night(fr):
    t, p = fr.t, fr.p
    sky(fr, (8, 12, 40), (40, 50, 105))
    cam = camk(p, (560, 1280, 1.05), (520, 1250, 1.4))
    D = Dr(fr.img, cam)
    rr = random.Random(2)
    for _ in range(90):
        x, y, r, ph = rr.uniform(-300, 1500), rr.uniform(300, 1300), rr.uniform(2, 5), rr.uniform(0, 6)
        D.circle(x, y, r * (.6 + .4 * math.sin(t * 4 + ph)), fill=(255, 255, 230))
    D.circle(860, 650, 70, fill=(240, 240, 210)); D.circle(890, 630, 64, fill=(12, 18, 50))
    ground(D, GY, (55, 70, 110))
    char(D, 470, GY, 1.0, "worried", pose={"ar": (35, -78), "al": (-35, 78)}, t=t, shiver=4, cold=True, hood=(200, 110, 40))
    tx, ty0, ty1 = 820, 1050, 1400
    D.rect(tx - 30, ty0, tx + 30, ty1, fill=WHITE, outline=INK, w=5, r=30)
    D.circle(tx, ty1 + 25, 50, fill=(220, 40, 40), outline=INK, w=5)
    lv = lerp(.85, .05, ease(p / .75))
    D.rect(tx - 14, lerp(ty1, ty0 + 30, lv), tx + 14, ty1 + 10, fill=(220, 40, 40))
    D.text(tx, 990, "-20°", 54, (190, 225, 255), 5)

def sc_crawl(fr):
    t, p = fr.t, fr.p
    sky(fr, (200, 120, 90), (245, 185, 130))
    cx = lerp(300, 560, p)
    cam = Cam(cx + 60, 1260, 1.2)
    D = Dr(fr.img, cam)
    D.circle(cx + 420, 1150, 120, fill=(255, 200, 120))
    ground(D, GY, (180, 120, 80)); cracks(D, GY, 13, (130, 85, 55), 18, -400, 1700)
    sign(D, 780, GY, ["NEXT WATER", "??? KM"], 260, 120, board=(60, 140, 80), ink=WHITE, size=34)
    j = char(D, cx, GY, 1.0, "dizzy", walk=t * 2.6, lean=18 * math.sin(t * 2.1), t=t)
    hx, hy = j["head"]
    for i in range(3):
        a = t * 3 + i * 2.09; star(D, hx + 95 * math.cos(a), hy - 95 + 25 * math.sin(a), 18, (255, 220, 40), a)

def sc_drop(fr):
    t, p = fr.t, fr.p; t0 = .55 * fr.dur
    sky(fr, (90, 95, 110), (150, 145, 140))
    cam = Cam(540, 1215, 2.8 + .2 * p); shake(cam, t, t0, 12, 8)
    D = Dr(fr.img, cam); ground(D, GY, (150, 110, 80))
    face = "tired" if t < t0 else ("shock" if t < t0 + .5 else "joy")
    j = char(D, 540, GY, 1.0, face, t=t, look=(0, -1) if t < t0 else (0, -.5))
    hx, hy = j["head"]
    if t < t0:
        k = clamp((t - t0 + .55) / .55); drop(D, hx + 10, lerp(hy - 420, hy - 75, k * k), 14)
    else:
        age = t - t0
        for i in range(6):
            a = R(200 + i * 28); k = eout(age / .4)
            if k < 1: D.circle(hx + 10 + math.cos(a) * 60 * k, hy - 75 + math.sin(a) * 50 * k, 7 * (1 - k) + 1, fill=(90, 175, 255))

def sc_wave(fr):
    t, p = fr.t, fr.p; t0 = .22 * fr.dur
    k = ease(p / .5)
    sky(fr, lc((90, 95, 120), (90, 175, 245), k), lc((150, 150, 160), (195, 230, 255), k))
    cam = Cam(600, 1330, .92); shake(cam, t, t0, 35, 4)
    D = Dr(fr.img, cam)
    if p > .45:
        q = ease((p - .45) / .3)
        for i, c in enumerate([(240, 70, 70), (250, 160, 60), (250, 230, 80), (90, 200, 100), (80, 150, 240), (150, 90, 220)]):
            D.arc(900, 1450, 620 - i * 24, 620 - i * 24, 180, 180 + 180 * q, c, 24)
    for i, (cx, cy) in enumerate([(250, 700), (650, 600), (1000, 760)]): cloud(D, cx, cy, 1.0, (235, 238, 245))
    D.rect(430, 1500, 5000, 5000, fill=(120, 85, 55))
    front = lerp(1700, 430, eout(t / t0)); top = lerp(700, 1520, ease((t - t0 * .6) / (fr.dur * .5)))
    pts = [(front, top + 60)] + [(x, top + 14 * math.sin(x / 60 + t * 6)) for x in range(int(front) + 40, 2400, 50)] + [(2400, 5000), (front, 5000)]
    D.poly(pts, fill=(45, 135, 230))
    for i in range(8): D.circle(front + 20 + 25 * math.sin(i * 1.3 + t * 8), top + 40 + i * 70, 34, fill=(225, 245, 255))
    D.poly([(-3000, 1450), (430, 1450), (470, 3000), (-3000, 3000)], fill=(110, 170, 80))
    rr = random.Random(int(t * 30))
    for _ in range(60):
        x, y = rr.uniform(-200, 1500), rr.uniform(300, 1900); D.line([(x, y), (x - 12, y + 50)], 4, (150, 190, 255), caps=False)
    for i in range(3):
        q = ((t - t0) * .9 + i / 3) % 1
        if t > t0: fish(D, 750 + i * 220 + q * 180, 1520 - 380 * math.sin(q * math.pi), .7, -60 + 120 * q, [(255, 150, 50), (120, 200, 255), (255, 210, 60)][i])
    hop = abs(math.sin(t * 7)) * 80 if t > t0 else 0
    char(D, 230, 1450 - hop, 1.05, "joy" if t > t0 else "shock", pose={"ar": (160, 178), "al": (-160, -178)}, t=t)

def sc_outro(fr):
    t, p = fr.t, fr.p
    sky(fr, (120, 195, 255), (225, 242, 255))
    cam = camk(p, (545, 1225, 2.0), (545, 1215, 2.2))
    D = Dr(fr.img, cam)
    D.circle(860, 1010, 55, fill=(255, 225, 90))
    D.rect(-3000, 1390, 4000, 1462, fill=(50, 140, 230)); ground(D, 1460, (240, 212, 150))
    j = char(D, 540, GY, 1.0, "wink" if p > .35 else "happy", wink=p > .35, pose={"ar": (115, 175)}, t=t, look=(.6, -.2))
    hx, hy = j["ar"]; glass(D, hx + 8, hy - 52, 1.0, 1.0, rot=-8)
    if p > .55:
        s = eout((p - .55) / .1) * (1 + .05 * math.sin(t * 8))
        d = ImageDraw.Draw(fr.img); bw, bh = 330 * s, 72 * s
        d.rounded_rectangle([540 - bw, 560 - bh, 540 + bw, 560 + bh], int(bh), fill=(230, 30, 45), outline=INK, width=6)
        if s > .3: d.text((540, 560), "FOLLOW FOR MORE", font=F(62 * s), fill=WHITE, anchor="mm")

SCENES = {
    "glass": (sc_glass, [("pop", .45)], None), "ocean": (sc_ocean, [("drain", 0)], None), "world": (sc_world, [], None),
    "ship": (sc_ship, [("fall", .05), ("crash", .42)], None), "tap": (sc_tap, [("squeak", .1), ("puff", .42), ("puff", .58)], None),
    "tapface": (sc_tapface, [], None), "store": (sc_store, [("pour", .35)], None), "sun": (sc_sun, [], "sizzle"),
    "head": (sc_head, [("pound", 0), ("pound", 1 / 3.2), ("pound", 2 / 3.2)], None), "wilt": (sc_wilt, [], None),
    "plant": (sc_plant, [("alarm", .15)], None), "blackout": (sc_blackout, [("powerdown", .1)], None),
    "night": (sc_night, [("chatter", .2)], "wind"), "crawl": (sc_crawl, [], None), "drop": (sc_drop, [("drip", .55)], None),
    "wave": (sc_wave, [("splash", .05)], "rain"), "outro": (sc_outro, [("ding", .55)], None),
}


if __name__ == "__main__":
    render(LINES, SCENES, HILITE, out=os.environ.get("OUT", "output/what_if_water.mp4"),
           voice=os.environ.get("VOICE", "am_michael"), speed=float(os.environ.get("SPEED", "1.2")),
           voice_file=os.environ.get("VOICE_FILE"), pause={11: 0.6, 0: 0.3}, mood={0: "rise", 1: "big", 2: "excited", 3: "low", 4: "low", 5: "suspense", 6: "sad", 7: "sad", 8: "suspense", 9: "suspense", 10: "whisper", 11: "whisper", 12: "big", 13: "rise"},
           mode=os.environ.get("MODE", "2d"))
