// Episode (3D): What if you got one dollar every millisecond?  Shots and timings: episodes/dollar.py -> assets/timeline.js
import * as S from "./assets/js/studio3d.js";
const { THREE, box, cyl, ball, cone, plane, at, Card, drawHero, pen, camKeys, ease, eout, clamp, lerp, col, rng, LIGHTS, sign, toon, INK,
  ground, glow, stars, money, flutter, billTexture, drawBill } = S;

function cashTexture(seed, n = 70, size = 512) {
  const cv = document.createElement("canvas"); cv.width = cv.height = size; const c = cv.getContext("2d"), r = rng(seed);
  c.fillStyle = "#5fae5a"; c.fillRect(0, 0, size, size);
  for (let i = 0; i < n; i++) { c.save(); c.translate(r() * size, r() * size); c.rotate(r() * 6.3); drawBill(c, 0, 0, 1.6); c.restore(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function pile(tex, rep = 2) {   // unit cone of cash, base on y=0; scale the group to (radius, height, radius)
  const t = tex.clone(); t.repeat.set(rep, rep); t.needsUpdate = true;
  const g = new THREE.Group(), c = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 28), toon("#ffffff", { map: t })); c.position.y = .5; S.ink(c, .02); g.add(c); return g;
}
function textCard(w, h, pxW, pxH) { const c = new Card(w, h, pxW, pxH, 0); c.shadow.visible = false; c.group.userData.card = c; return c; }
function label(card, text, { bg = "#ffffff", fg = INK, size = 0.5, r = 22 } = {}) {
  card.draw((c) => { const P = pen(c), W = c.canvas.width, Hh = c.canvas.height; P.rrect(8, 8, W - 8, Hh - 8, r, bg, INK, 10); P.text(W / 2, Hh / 2 + 4, text, Hh * size, fg); });
}
function drawPhone(c, name, ring) {
  const P = pen(c), j = ring ? Math.sin(ring * 60) * 6 : 0; c.save(); c.translate(120 + j, 160);
  P.rrect(-70, -120, 70, 120, 20, "#2b2d3a", INK, 8); P.rrect(-58, -100, 58, 90, 8, "#8fd0ff");
  P.text(0, -40, name, 34, INK); P.circle(0, 30, 26, "#3ddc6a", INK, 5); P.text(0, 31, "☎", 30, "#ffffff");
  if (ring) for (const e of [-1, 1]) for (let k = 0; k < 2; k++) P.arc(e * 95, -60, 18 + k * 14, 18 + k * 14, e > 0 ? -60 : 120, e > 0 ? 60 : 240, INK, 6);
  c.restore();
}

export function build(studio, TL) {
  const { scene } = studio, sets = {};
  const mk = (name) => { const g = new THREE.Group(); g.visible = false; scene.add(g); sets[name] = g; return g; };
  const hero = new Card(2.4, 3.0, 800, 1000); hero.group.userData.card = hero; scene.add(hero.group);
  const H = (x, z, o, extra, y = 0) => { hero.group.visible = true; hero.group.position.set(x, y, z);
    hero.draw((ctx) => { const j = drawHero(ctx, o); if (extra) extra(ctx, j); }); };
  const BILL = billTexture(), CASH = cashTexture(3);

  // ---------------- living room (day and night)
  const RM = mk("room"); S.kit.room(RM);
  RM.add(ground(40, 40, "#c98f5a"), at(box(40, 12, .3, "#f1dfc0"), 0, 6, -3.2), at(cyl(2.2, 2.2, .04, "#d9534f", { outline: false }), 0, .02, -.6));
  RM.add(at(box(2.2, 1.6, .1, "#ffffff"), 1.2, 2.9, -3.0));
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.3), new THREE.MeshBasicMaterial({ color: "#9fd3ff" })); RM.add(at(pane, 1.2, 2.9, -2.94));
  RM.add(at(box(2.8, .7, 1.1, "#5b7fc7"), 3.6, .35, -2.4), at(box(2.8, .9, .3, "#5b7fc7"), 3.6, 1.0, -2.85), at(box(.3, .9, 1.1, "#4a6db3"), 2.2, .7, -2.4), at(box(.3, .9, 1.1, "#4a6db3"), 5.0, .7, -2.4));
  // bed (for awake / sleep)
  RM.add(at(box(3.2, .55, 2.1, "#8a5a3c"), -3.2, .275, -1.75), at(box(3.0, .3, 1.9, "#f4f4f4"), -3.2, .7, -1.75), at(box(.2, 1.4, 2.1, "#8a5a3c"), -4.8, .7, -1.75));
  RM.add(at(box(.8, .25, 1.2, "#ffffff"), -4.2, .95, -1.75));
  const blanket = box(2.1, .2, 2.0, "#6fbf8f"); RM.add(at(blanket, -2.55, .9, -1.9));
  const lamp = glow(.28, "#ffd76a"); RM.add(at(cyl(.05, .05, 1.2, "#444"), -5.6, .6, -2.6), at(lamp, -5.6, 1.35, -2.6));
  const roomPile = pile(CASH, 3); RM.add(at(roomPile, 0, 0, -1.2));
  const crackCv = document.createElement("canvas"); crackCv.width = crackCv.height = 512; { const c = crackCv.getContext("2d"), r = rng(4); c.strokeStyle = "#1a120c"; c.lineWidth = 9; c.lineCap = "round";
    for (let k = 0; k < 7; k++) { let x = 256, y = 256; c.beginPath(); c.moveTo(x, y); const a = k * .9 + r(); for (let s = 0; s < 6; s++) { x += Math.cos(a + (r() - .5)) * 40; y += Math.sin(a + (r() - .5)) * 40; c.lineTo(x, y); } c.stroke(); } }
  const crackTex = new THREE.CanvasTexture(crackCv);
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, depthWrite: false })); crack.rotation.x = -Math.PI / 2; RM.add(at(crack, .6, .03, .4));
  // kitchen scale with a growing stack
  RM.add(at(box(1.3, .25, 1.1, "#e7ecf2"), 2.0, .125, -.3), at(box(.9, .05, .8, "#c2cad4", { outline: false }), 2.0, .27, -.3));
  const stack = new THREE.Mesh(new THREE.BoxGeometry(.66, 1, .32), toon("#ffffff", { map: CASH })); S.ink(stack, .02); RM.add(at(stack, 2.0, .3, -.3));
  const readout = textCard(.9, .36, 300, 120); RM.add(at(readout.group, 2.0, .3, .3));
  const phones = ["BANK", "TAX", "MOM", "???"].map((n, i) => { const c = textCard(.8, 1.1, 240, 320); c.name = n; RM.add(c.group); return c; });
  const rainRoom = flutter(RM, 120, BILL), throwRoom = flutter(RM, 30, BILL);

  // ---------------- street, cash mountain, school and hospital
  const STR = mk("street"); S.kit.street(STR);
  STR.add(ground(800, 800, "#7cc46a"), at(ground(800, 8, "#4b4f58"), 0, .01, 3), at(box(800, .2, 3, "#c9c9c9", { outline: false }), 0, .1, -.4));
  for (let i = -30; i < 30; i++) STR.add(at(ground(2, .25, "#f2d14b"), i * 5, .02, 3));
  const r5 = rng(51), WIN = (() => { const c = document.createElement("canvas"); c.width = 128; c.height = 256; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 128, 256);
    for (let yy = 12; yy < 250; yy += 26) for (let xx = 10; xx < 120; xx += 28) { x.fillStyle = "#5c7ea8"; x.fillRect(xx, yy, 16, 16); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  for (let i = 0; i < 16; i++) { const w = 4 + r5() * 3, h = 5 + r5() * 10; STR.add(at(box(w, h, 4, toon(["#f2c6a0", "#b9d3ee", "#f4e3a1", "#d6c1e6"][i % 4], { map: WIN })), -40 + i * 6 + r5(), h / 2, -9 - r5() * 2)); }
  const car = new THREE.Group();
  car.add(at(box(3.6, .6, 1.6, "#e0262e"), 0, .55, 0), at(box(1.6, .45, 1.4, "#e0262e"), -.2, 1.05, 0), at(box(1.4, .36, 1.42, "#9fd3ff", { outline: false }), -.2, 1.06, 0));
  for (const [x, z] of [[-1.2, .8], [1.2, .8], [-1.2, -.8], [1.2, -.8]]) { const w = cyl(.32, .32, .25, "#222"); w.rotation.x = Math.PI / 2; car.add(at(w, x, .32, z)); }
  STR.add(at(car, 2, 0, -1.2)); car.rotation.y = -.15;
  const MX = -10, MZ = -3, mountain = pile(CASH, 8); STR.add(at(mountain, MX, 0, MZ));
  STR.add(at(sign(["86 TONNES", "OF CASH"], 2.4, 1.1, { size: 70 }), -4.2, 0, 2.2, .4));
  const school = new THREE.Group(); school.add(at(box(9, 5, 5, "#f2b066"), 0, 2.5, 0), at(cone(5.8, 2, "#b44b3c"), 0, 6, 0), at(sign(["SCHOOL"], 2.4, .8, { size: 100, bg: "#ffd23f" }), -3, 0, 3.2));
  STR.add(at(school, 40, 0, -12));
  const hosp = new THREE.Group(); hosp.add(at(box(8, 7, 5, "#f4f6f8"), 0, 3.5, 0), at(box(2.2, .6, .2, "#e61e2d"), 0, 6, 2.6), at(box(.6, 2.2, .2, "#e61e2d"), 0, 6, 2.62),
    at(sign(["HOSPITAL"], 2.6, .8, { size: 86, bg: "#e8f4ff" }), 3, 0, 3.2)); STR.add(at(hosp, 52, 0, -12));
  const fountain = new THREE.Group(); fountain.add(at(cyl(1.4, 1.6, .6, "#b9c3cf"), 0, .3, 0), at(cyl(1.2, 1.2, .1, "#46a0ff", { outline: false }), 0, .58, 0), at(cyl(.15, .2, 1.6, "#b9c3cf"), 0, 1.1, 0));
  const jet = ball(.45, "#7fc8ff"); fountain.add(at(jet, 0, 2.0, 0)); STR.add(at(fountain, 46, 0, -3));
  STR.add(at(sign(["CLEAN WATER"], 2.4, .8, { size: 70, bg: "#bfe3ff" }), 48.2, 0, -3.5));
  const rainStreet = flutter(STR, 90, BILL), throwStreet = flutter(STR, 60, BILL), sky2 = stars(500, 9); STR.add(sky2);

  // ---------------- store with price tags
  const ST = mk("store"); S.kit.indoor(ST);
  ST.add(ground(40, 40, "#dcdcd6"), at(box(40, 12, .3, "#eef0e6"), 0, 6, -4.2));
  const r2 = rng(21), PROD = ["#e74c3c", "#f1c40f", "#3498db", "#9b59b6", "#2ecc71", "#ffffff"];
  for (const sx of [-3.2, 0, 3.2]) {
    ST.add(at(box(2.8, 3.2, .12, "#c9ccd3"), sx, 1.6, -3.9), at(box(.1, 3.2, .9, "#9aa0aa"), sx - 1.4, 1.6, -3.5), at(box(.1, 3.2, .9, "#9aa0aa"), sx + 1.4, 1.6, -3.5));
    for (const sy of [.4, 1.2, 2.0, 2.8]) { ST.add(at(box(2.8, .08, .9, "#f2f2f2"), sx, sy, -3.5));
      for (let k = 0; k < 5; k++) ST.add(at(box(.38, .5, .32, PROD[Math.floor(r2() * 6)]), sx - 1.0 + k * .5, sy + .29, -3.4)); }
  }
  const tags = [["MILK", 4, -2.0], ["BREAD", 3, 0], ["EGGS", 5, 2.0]].map(([n, v, x]) => { const c = textCard(1.7, .75, 340, 150); ST.add(at(c.group, x, 3.35, -2.2)); return { c, n, v }; });

  // ---------------- shots
  const SH = {}, joyArms = { ar: [160, 205], al: [-160, -205] };
  const R = (lt, o) => rainRoom(lt, { center: [0, 0, -.6], area: [8, 4], top: 6, floor: 0, life: 2.6, ...o });
  SH.rain = { set: "room", light: "indoor",
    cam: (p) => camKeys(p, { pos: [0, 2.4, 8], look: [0, 2.2, 0], roll: -2 }, { pos: [.3, 2.3, 5], look: [0, 2.0, 0], roll: 2 }),
    act: (p, t) => { R(t + 1); H(0, 0, { face: p < .25 ? "shock" : "joy", t, pose: p < .25 ? {} : joyArms, look: [0, -1] }); } };
  SH.blink = { set: "room", light: "indoor",
    cam: (p) => camKeys(p, { pos: [0, 2.0, 4.2], look: [0, 1.75, 0], roll: 1 }, { pos: [0, 2.0, 3.4], look: [0, 1.75, 0], roll: -2 }),
    act: (p, t) => { R(t + 3, { rate: .6 }); H(0, 0, { face: "happy", closed: (t % 1.1) < .13, t, look: [0, -.4] }); },
    count: (p, t) => money(1000 * t) };
  SH.minute = { set: "room", light: "indoor",
    cam: (p) => camKeys(p, { pos: [-2.2, 2.8, 7], look: [.5, 1.5, -.3], roll: -2 }, { pos: [2.5, 3.0, 7], look: [.6, 1.5, -.3], roll: 2 }),
    act: (p, t) => { R(t + 5); const k = ease(p); roomPile.scale.set(.6 + 1.2 * k, .3 + .9 * k, .6 + 1.2 * k); H(.9, .6, { face: "joy", t, pose: joyArms }); },
    count: (p) => money(lerp(1000, 60000, ease(p))) };
  SH.counter = { set: "room", light: "indoor",
    cam: (p) => camKeys(p, { pos: [0, 2.1, 4.6], look: [0, 1.7, 0], roll: 2 }, { pos: [0, 2.0, 3.6], look: [0, 1.7, 0], roll: -2 }),
    act: (p, t) => { R(t + 7); roomPile.scale.set(1.8, 1.2, 1.8); H(0, .8, { face: "shock", t, look: [0, -1], pose: { ar: [150, 160], al: [-150, -160] } }); },
    count: (p) => money(lerp(60000, 3600000, eout(p))), shake: [[.0, .04, 3]] };
  SH.car = { set: "street", light: "day",
    cam: (p) => camKeys(p, { pos: [-1.5, 1.3, 9], look: [1, 1.5, -.5], roll: 3 }, { pos: [.6, 1.5, 7.2], look: [.8, 1.7, -.5], roll: -1 }),
    act: (p, t) => { car.position.x = lerp(14, 2, eout(clamp(p / .35))); mountain.visible = false;
      H(-.2, 1.0, { face: p > .5 ? "wink" : "happy", wink: p > .5, t, pose: { ar: [80, 140], al: [-30, -20] } }, (c, j) => drawBill(c, j.ar[0], j.ar[1] - 20 * j.s, j.s, -20));
      throwStreet(t - .5 * 3.17, { origin: [.6, 2.2, 1.0], vel: [1.2, 2.5, .3], spread: 2.5, life: 1.6, seed: 3, gravity: 3, stagger: .6 }); },
    count: (p, t) => money(3600000 + 1000 * t) };
  SH.scale = { set: "room", light: "indoor",
    cam: (p) => camKeys(p, { pos: [1.3, 2.2, 6.8], look: [1.25, 1.4, -.3], roll: -2 }, { pos: [1.3, 2.0, 5.6], look: [1.25, 1.3, -.3], roll: 2 }),
    act: (p, t) => { const kg = Math.min(1, t / 3.2); stack.visible = true; stack.scale.y = .02 + .7 * kg; stack.position.y = .3 + stack.scale.y / 2;
      readout.group.visible = true; label(readout, kg.toFixed(2) + " KG", { bg: "#16161e", fg: kg >= 1 ? "#ffdc28" : "#46e07a" });
      rainRoom(t, { center: [2.0, 0, -.3], area: [.5, .3], top: 3, floor: .3, life: 1.0, rate: .25, seed: 8 });
      H(.5, .3, { face: kg >= 1 ? "shock" : "deadpan", t, look: [1, .6], pose: { ar: [60, 80] } }); },
    shake: [[.66, .03, 6]] };
  SH.house = { set: "room", light: "indoor",
    cam: (p) => camKeys(p, { pos: [1.2, 2.6, 8], look: [1.0, 1.9, 0], roll: 2 }, { pos: [1.2, 3.2, 10], look: [1.0, 2.1, 0], roll: -3 }),
    act: (p, t) => { R(t + 11, { area: [10, 5], rate: 1 }); const k = ease(p); roomPile.scale.set(2.2 + 1.4 * k, 1.4 + 1.8 * k, 2.2 + 1.4 * k);
      crack.visible = p > .62; crack.scale.setScalar(.3 + .7 * eout(clamp((p - .62) / .1)));
      H(2.0, 1.8, { face: p > .62 ? "shock" : "worried", t, sweat: true, look: [-1, -.5] }, null, p > .62 ? -.35 : 0); },
    shake: [[.62, .12, 4]] };
  SH.mountain = { set: "street", light: "day",
    cam: (p) => camKeys(p, { pos: [2.5, 2.2, 8], look: [-2, 1.4, -1], roll: -1 }, { pos: [5, 4, 18], look: [-6, 5, -2], roll: 2 }),
    act: (p, t) => { car.position.x = 7; mountain.visible = true; mountain.scale.set(7, 9, 7); rainStreet(t, { center: [MX, 0, MZ], area: [8, 6], top: 14, floor: 4, life: 3, seed: 4 });
      H(-1.2, 1.4, { face: "shock", t, look: [-.4, -1], pose: { ar: [150, 160], al: [-150, -160] } }); },
    count: (p, t) => money(86400000 + 1000 * t) };
  SH.phones = { set: "room", light: "indoor",
    cam: (p) => camKeys(p, { pos: [0, 2.3, 8.0], look: [0, 1.9, 0], roll: -2 }, { pos: [0, 2.2, 7.0], look: [0, 1.9, 0], roll: 2 }),
    act: (p, t) => { roomPile.scale.set(1.8, 1.2, 1.8);
      phones.forEach((c, i) => { const t0 = [.05, .3, .55, .7][i]; const k = eout(clamp((p - t0) / .06)); c.group.visible = k > 0;
        const [x, y] = [[-.85, 3.0], [.85, 3.1], [-.95, 1.5], [.95, 1.4]][i]; c.group.position.set(x, y, .8); c.group.scale.setScalar(k * (1 + .05 * Math.sin(t * 30)));
        c.draw((cx) => drawPhone(cx, c.name, t + i)); });
      H(0, 0, { face: "worried", t, sweat: p > .4, look: [Math.sin(t * 5), 0], pose: { ar: [30, 20], al: [-30, -20] } }); } };
  SH.prices = { set: "store", light: "indoor",
    cam: (p) => camKeys(p, { pos: [0, 2.6, 7.4], look: [0, 2.3, -1.5], roll: 2 }, { pos: [0, 2.5, 6.2], look: [0, 2.3, -1], roll: -2 }),
    act: (p, t) => { const step = p < .3 ? 1 : p < .6 ? 2 : 4; tags.forEach(({ c, n, v }) => label(c, `${n} $${v * step}`, { bg: step > 1 ? "#ffe08a" : "#ffffff", fg: step > 2 ? "#e61e2d" : INK, size: .38 }));
      H(0, .2, { face: step > 2 ? "shock" : step > 1 ? "worried" : "happy", t, look: [0, -1] }); },
    shake: [[.3, .03, 8], [.6, .05, 8]] };
  SH.billion = { set: "street", light: "dusk",
    cam: (p) => camKeys(p, { pos: [6, 6, 30], look: [MX, 12, MZ], roll: -2 }, { pos: [-4, 18, 12], look: [MX, 16.6, MZ], roll: 3 }),
    act: (p, t) => { mountain.visible = true; mountain.scale.set(16, 15, 16); car.visible = false; rainStreet(t, { center: [MX, 8, MZ], area: [20, 14], top: 14, floor: 0, life: 3, seed: 5 });
      H(MX, MZ, { face: "joy", t, pose: joyArms }, null, 14.6); },
    count: (p, t) => money(31536000000 + 1000 * t) };
  SH.awake = { set: "room", light: "night",
    cam: (p) => camKeys(p, { pos: [-1.5, 2.4, 6], look: [-1.6, 1.6, -1.2], roll: 2 }, { pos: [-1.2, 2.2, 4.4], look: [-1.4, 1.8, -.8], roll: -2 }),
    act: (p, t) => { pane.material.color.set("#1a2350"); lamp.visible = true; R(t + 13, { rate: .5 });
      H(-1.0, -.2, { face: "tired", t, shiver: .2, look: [0, -1] }, (c, j) => { j.P.text(j.head[0], j.head[1] - 130 * j.s, "3:00 AM", 26 * j.s, "#ffdc28", 8 * j.s); }); } };
  SH.give = { set: "street", light: "day",
    cam: (p) => camKeys(p, { pos: [40, 2.6, 9], look: [42, 2.2, -4], roll: -2 }, { pos: [50, 2.8, 9], look: [48, 2.6, -4], roll: 2 }),
    act: (p, t) => { mountain.visible = false; jet.scale.setScalar(1 + .15 * Math.sin(t * 9));
      H(lerp(41.5, 47.5, ease(p)), 1, { face: "joy", t, walk: t * 7, pose: { ar: [150, 200] } }, (c, j) => drawBill(c, j.ar[0], j.ar[1] - 20 * j.s, j.s, 20));
      for (let k = 0; k < 3; k++) throwStreet(t - (.2 + k * 1.3), { origin: [lerp(41.5, 47.5, ease(p)), 3, 1], vel: [0, 3, -2], spread: 3, life: 1.6, seed: 20 + k, gravity: 3 }); } };
  SH.sleep = { set: "room", light: "night",
    cam: (p) => camKeys(p, { pos: [-3.4, 3.8, 3.6], look: [-3.5, 1.0, -1.6], roll: -2 }, { pos: [-3.6, 3.4, 2.6], look: [-3.7, 1.0, -1.6], roll: 1 }),
    act: (p, t) => { pane.material.color.set("#1a2350"); lamp.visible = false; hero.shadow.visible = false; hero.mesh.rotation.z = Math.PI / 2;
      H(-1.85, -1.55, { face: "happy", closed: true, t, pose: { ar: [10, 0], al: [-10, 0] } }, (c, j) => {
        for (let k = 0; k < 3; k++) { const a = ((t * .6 + k / 3) % 1); c.save(); c.translate(j.head[0] + (90 + a * 150) * j.s, j.head[1] - (20 + a * 40) * j.s); c.rotate(-Math.PI / 2);
          j.P.text(0, 0, "Z", (18 + a * 22) * j.s, "#ffffff", 6 * j.s); c.restore(); } }, .85); } };
  SH.outro = { set: "room", light: "indoor",
    cam: (p) => camKeys(p, { pos: [.3, 2.3, 5], look: [0, 2.0, 0], roll: 2 }, { pos: [0, 2.4, 8], look: [0, 2.2, 0], roll: -2 }),
    act: (p, t) => { R(t + 1, { rate: .6 }); H(0, 0, { face: p > .6 ? "wink" : "happy", wink: p > .6, t, pose: { ar: [80, 140] } }, (c, j) => drawBill(c, j.ar[0], j.ar[1] - 22 * j.s, j.s * 1.3, -15)); },
    button: (p) => eout(clamp((p - .3) / .12)) };

  const SHOTS = {};
  for (const [k, v] of Object.entries(SH)) SHOTS[k] = { ...v, act: (p, t, c) => {
    hero.group.visible = false; hero.mesh.scale.setScalar(1); hero.mesh.rotation.z = 0; hero.shadow.visible = true;
    roomPile.scale.set(.001, .001, .001); crack.visible = false; stack.visible = false; readout.group.visible = false; phones.forEach((c) => (c.group.visible = false));
    pane.material.color.set("#9fd3ff"); lamp.visible = false; mountain.visible = true; mountain.scale.set(7, 9, 7); car.position.x = 2; car.visible = true; sky2.visible = false;
    rainRoom(-1); throwRoom(-1); rainStreet(-1); throwStreet(-1); v.act(p, t, c); } };
  return { SHOTS, sets };
}
