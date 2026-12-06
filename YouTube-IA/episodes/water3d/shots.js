// Episode (3D): What if all the water on Earth vanished for one day?
// Shot names and timings come from episodes/water.py (LINES) through assets/timeline.js.
import * as S from "./assets/js/studio3d.js";
const { THREE, box, cyl, ball, cone, plane, at, Card, drawHero, pen, camKeys, ease, eout, clamp, lerp, col, rng, LIGHTS, sign, crackTexture, toon, INK } = S;

const ground = (w, d, c, o) => { const m = plane(w, d, c, o); m.rotation.x = -Math.PI / 2; return m; };
const SPACE = { top: "#02030d", bot: "#0d1640", fog: [400, 900], hemi: ["#ffffff", "#20263a", 1.4], sun: ["#fff6e6", 2.6] };
const pulse = (x, w = .12) => Math.exp(-Math.pow(x / w, 2));

function stars(n = 900, seed = 7) {
  const r = rng(seed), pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * Math.PI * 2, k = Math.sqrt(1 - u * u); pos.set([500 * k * Math.cos(a), 500 * Math.abs(u) + 20, 500 * k * Math.sin(a)], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ color: "#ffffff", size: 3, sizeAttenuation: false, fog: false }));
}
const glow = (r, c, op = 1) => new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), new THREE.MeshBasicMaterial({ color: c, fog: false, transparent: op < 1, opacity: op }));
function cloud(seed, s = 1) {
  const g = new THREE.Group(), r = rng(seed);
  for (let i = 0; i < 5; i++) g.add(at(ball((1.2 + r()) * s, "#ffffff"), (i - 2) * 1.3 * s, r() * .8 * s, r() * .6 * s));
  return g;
}
function tree(seed, h = 3, c = "#4caf50") {
  const g = new THREE.Group(), r = rng(seed), leaves = [];
  g.add(at(cyl(.18, .26, h, "#7a5230"), 0, h / 2, 0));
  for (let i = 0; i < 3; i++) { const b = at(ball(1 + r() * .4, c), (r() - .5) * 1.2, h + (r() - .2) * .9, (r() - .5) * .6); leaves.push(b); g.add(b); }
  g.userData.leaves = leaves; return g;
}
function pine(h, c) { const g = new THREE.Group(); g.add(at(cyl(.15, .2, h * .3, "#6b4a2b"), 0, h * .15, 0)); const c1 = at(cone(h * .28, h * .8, c), 0, h * .65, 0); g.add(c1); g.userData.leaves = [c1]; return g; }
function deadTree(seed) {
  const g = new THREE.Group(), r = rng(seed); g.add(at(cyl(.15, .25, 3, "#6d4c33"), 0, 1.5, 0));
  for (let i = 0; i < 3; i++) { const b = cyl(.06, .1, 1.4, "#6d4c33"); b.position.set(0, 1.8 + i * .45, 0); b.rotation.z = (i % 2 ? 1 : -1) * (.7 + r() * .3); b.translateY(.6); g.add(b); }
  return g;
}
// particles: pre-made balls, state is a pure function of time
function puffs(parent, n, color, r = .15, outline = false) {
  const ms = [...Array(n)].map(() => { const m = ball(r, color, { outline }); m.visible = false; parent.add(m); return m; });
  return (t, o, { spread = 1, rise = 1, life = 1.2, seed = 1, gravity = 0, vel = [0, 0, 0], loop = false, rate = 1, grow = 1 } = {}) => {
    const R = rng(seed);
    ms.forEach((m, i) => {
      const born = R() * life, dx = (R() - .5) * spread, dz = (R() - .5) * spread, up = (R() * .7 + .3) * rise, keep = R() < rate;
      let a = t - born; if (loop && a > 0) a %= life;
      if (a < 0 || a > life || !keep) { m.visible = false; return; }
      const k = a / life; m.visible = true;
      m.position.set(o[0] + dx * k * 2 + vel[0] * a, o[1] + up * k + vel[1] * a - gravity * a * a / 2, o[2] + dz * k * 2 + vel[2] * a);
      m.scale.setScalar(Math.max(.01, (.4 + k * grow) * (1 - k * k)));
    });
  };
}
// 2D props drawn on the hero card
function drawGlass(ctx, x, y, s, fill, rot = 0) {
  const P = pen(ctx), w = 24 * s, h = 62 * s, hw = (yy) => lerp(w, w * .78, (yy + h / 2) / h);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot * Math.PI / 180);
  P.poly([[-w, -h / 2], [w, -h / 2], [w * .78, h / 2], [-w * .78, h / 2]], "rgba(225,242,255,0.75)");
  if (fill > 0.01) { const fy = h / 2 - fill * h * .9; P.poly([[-hw(fy), fy], [hw(fy), fy], [w * .78, h / 2], [-w * .78, h / 2]], "#3d9bff"); P.line([[-hw(fy) + 3, fy], [hw(fy) - 3, fy]], 3 * s, "#bfe3ff"); }
  P.poly([[-w, -h / 2], [w, -h / 2], [w * .78, h / 2], [-w * .78, h / 2]], null, INK, 3.5 * s);
  P.line([[-w * .55, -h * .32], [-w * .45, h * .25]], 3 * s, "rgba(255,255,255,0.9)");
  ctx.restore();
}
function drawCarton(ctx, x, y, s, rot = 0) {
  const P = pen(ctx); ctx.save(); ctx.translate(x, y); ctx.rotate(rot * Math.PI / 180);
  P.rrect(-22 * s, -30 * s, 22 * s, 40 * s, 4 * s, "#ffffff", INK, 3.5 * s);
  P.poly([[-22 * s, -30 * s], [22 * s, -30 * s], [12 * s, -46 * s], [-12 * s, -46 * s]], "#3b82e0", INK, 3.5 * s);
  P.text(0, 8 * s, "MILK", 14 * s, "#3b82e0"); ctx.restore();
}

export function build(studio, TL) {
  const { scene } = studio, sets = {};
  const mk = (name) => { const g = new THREE.Group(); g.visible = false; scene.add(g); sets[name] = g; return g; };
  const hero = new Card(2.4, 3.0, 800, 1000); hero.group.userData.card = hero; scene.add(hero.group);
  const H = (x, z, o, extra, y = 0) => { hero.group.visible = true; hero.group.position.set(x, y, z);
    hero.draw((ctx) => { const j = drawHero(ctx, o); if (extra) extra(ctx, j); }); };

  // ---------------- kitchen
  const K = mk("kitchen"); S.kit.room(K, { floor: "#d9ab72", wall: "#f6e7c8", floorTex: "tiles", ftile: 1.2, frames: [[.3, 3.3]], shelfAt: null });
  K.add(ground(40, 40, "#d9ab72"), at(box(40, 12, .3, "#f6e7c8"), 0, 6, -3.2));
  K.add(at(box(3.2, 1.25, 1.2, "#6fa3c9"), 2.6, .625, -2.4), at(box(3.4, .12, 1.3, "#f4f4f4"), 2.6, 1.31, -2.4));
  K.add(at(box(1.1, .04, .7, "#9aa7b3", { outline: false }), 2.6, 1.38, -2.3), at(box(3.2, 1.0, .6, "#5d8fb8"), 2.6, 3.7, -2.85));
  K.add(at(cyl(.06, .06, .7, "#c9d3dc"), 2.6, 1.72, -2.85), at(box(.3, .07, .07, "#c9d3dc"), 2.6, 2.1, -2.85));
  const spout = at(cyl(.05, .05, .5, "#c9d3dc"), 2.6, 2.03, -2.62); spout.rotation.x = Math.PI / 2; K.add(spout);
  K.add(at(box(2.2, 1.6, .1, "#ffffff"), -1.8, 2.8, -3.0));
  const pane = plane(1.9, 1.3, "#9fd3ff", { outline: false }); pane.material = new THREE.MeshBasicMaterial({ color: "#9fd3ff" }); K.add(at(pane, -1.8, 2.8, -2.94));
  K.add(at(box(1.3, 2.9, 1.1, "#eef3f6"), -4.4, 1.45, -2.5), at(box(.08, .7, .08, "#9aa7b3"), -3.85, 1.9, -1.9));
  K.add(at(cyl(.22, .16, .35, "#c8643c"), 1.6, 1.55, -2.4), at(ball(.32, "#4caf50"), 1.6, 1.9, -2.4));
  K.add(at(box(1.6, .9, .9, "#b77b45"), -1.2, .45, 1.6));
  const dust = puffs(K, 40, "#b08a5a", .09);

  // ---------------- beach and sea floor (the drop is 40 m: a cartoon "4 km")
  const B = mk("beach"); B.add(S.skin("sand", "#ecd29b", 600, 300, { z: 145, tile: 3 }), S.pebbles("#f4efe6", 80, [-20, 20, -4, 12], { avoid: [-5, 5, -3, 3], seed: 7 }));
  B.add(at(box(600, 40, 300, "#ecd29b", { outline: false }), 0, -20, 145));
  const bed = ground(600, 400, "#c19a6b"); const bedTex = crackTexture("#c9a274", "#9c7a52", 3); bedTex.repeat.set(60, 40);
  bed.material.map = bedTex; at(bed, 0, -40, -205); B.add(bed);
  const water = ground(600, 300, "#2f86d6"); at(water, 0, -.05, -155); B.add(water);
  const r0 = rng(11);
  for (let i = 0; i < 40; i++) B.add(at(ball(.6 + r0() * 1.4, "#8d7a68"), (r0() - .5) * 120, -40 + .2, -10 - r0() * 120));
  for (let i = 0; i < 30; i++) B.add(at(cone(.3, 1.5 + r0() * 2, "#3f8f5a"), (r0() - .5) * 100, -39.2, -8 - r0() * 90));
  const palm = new THREE.Group(); const trunk = cyl(.15, .25, 4.2, "#9b6b3d"); trunk.rotation.z = .15; at(trunk, 0, 2.1, 0); palm.add(trunk);
  for (let i = 0; i < 5; i++) { const lf = ball(1, "#3ea055"); lf.scale.set(1.8, .25, .6); lf.position.set(-.3, 4.2, 0); lf.rotation.y = i * 1.26; lf.rotateZ(-.35); lf.translateX(1.2); palm.add(lf); }
  B.add(at(palm, -3.4, 0, -1.6));
  const umb = new THREE.Group(); umb.add(at(cyl(.05, .05, 2.6, "#eeeeee"), 0, 1.3, 0), at(cone(1.5, .7, "#e64a3c"), 0, 2.7, 0)); B.add(at(umb, 3.6, 0, -.8));
  B.add(at(sign(["SEA FLOOR", "↓ 4 KM"], 1.6, .8, { size: 70 }), -1.6, 0, -4.2));
  [[-20, 16, -60, 1], [14, 20, -90, 1.4], [40, 15, -70, 1.1], [-50, 22, -120, 1.6]].forEach(([x, y, z, s], i) => B.add(at(cloud(30 + i, s), x, y, z)));
  const ship = new THREE.Group();
  ship.add(at(box(5, 1.3, 1.6, "#d33b2f"), 0, .65, 0), at(box(5.2, .25, 1.7, "#f2f2f2"), 0, 1.4, 0), at(box(1.8, 1.1, 1.2, "#f4f4f4"), -.6, 2.05, 0),
    at(cyl(.28, .32, 1.2, "#2a2a33"), .8, 2.1, 0), at(box(.5, .3, 1.25, "#7fc8ff", { outline: false }), -.6, 2.2, .01));
  B.add(at(ship, 3, 0, -22, -.35));
  const splash = puffs(B, 60, "#e8f6ff", .35, true), sand = puffs(B, 30, "#c9a274", .6, true);

  // ---------------- planet
  const W = mk("world"); W.add(stars());
  const cvL = document.createElement("canvas"); cvL.width = 1024; cvL.height = 512; const cl = cvL.getContext("2d"), r1 = rng(5);
  cl.fillStyle = "#58b85a"; cl.strokeStyle = "#2f7a3b"; cl.lineWidth = 6;
  for (let c = 0; c < 7; c++) { const cx = r1() * 1024, cy = 110 + r1() * 290; for (let k = 0; k < 9; k++) { cl.beginPath(); cl.arc(cx + (r1() - .5) * 170, cy + (r1() - .5) * 110, 30 + r1() * 55, 0, 7); cl.fill(); } }
  const landTex = new THREE.CanvasTexture(cvL); landTex.colorSpace = THREE.SRGBColorSpace;
  const cvC = document.createElement("canvas"); cvC.width = 1024; cvC.height = 512; const cc = cvC.getContext("2d"); cc.fillStyle = "#fff";
  for (let k = 0; k < 60; k++) { cc.beginPath(); cc.ellipse(r1() * 1024, 60 + r1() * 400, 40 + r1() * 60, 12 + r1() * 14, 0, 0, 7); cc.fill(); }
  const cloudTex = new THREE.CanvasTexture(cvC);
  const globe = new THREE.Group(); at(globe, 0, 6, 0); W.add(globe);
  const sea = ball(6, "#2f7fd8"); globe.add(sea);
  const land = new THREE.Mesh(new THREE.SphereGeometry(6.04, 64, 32), toon("#ffffff", { map: landTex, transparent: true, alphaTest: .5 })); globe.add(land);
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(6.25, 64, 32), new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, depthWrite: false })); globe.add(clouds);
  W.add(at(glow(3, "#fff1b0"), -60, 30, -120));

  // ---------------- store
  const ST = mk("store"); S.kit.indoor(ST);
  ST.add(ground(40, 40, "#dcdcd6"), at(box(40, 12, .3, "#eef0e6"), 0, 6, -4.2));
  const r2 = rng(21), PROD = ["#e74c3c", "#f1c40f", "#3498db", "#9b59b6", "#2ecc71"];
  for (const sx of [-3.2, 0, 3.2]) {
    ST.add(at(box(2.8, 3.2, .12, "#c9ccd3"), sx, 1.6, -3.9), at(box(.1, 3.2, .9, "#9aa0aa"), sx - 1.4, 1.6, -3.5), at(box(.1, 3.2, .9, "#9aa0aa"), sx + 1.4, 1.6, -3.5));
    for (const sy of [.4, 1.2, 2.0, 2.8]) {
      ST.add(at(box(2.8, .08, .9, "#f2f2f2"), sx, sy, -3.5));
      if (r2() < .35) ST.add(at(box(.35, .45, .3, PROD[Math.floor(r2() * 5)]), sx + (r2() - .5) * 2, sy + .26, -3.4));
    }
  }
  ST.add(at(sign(["WATER"], 2.2, .7, { size: 110, bg: "#3d9bff", fg: "#ffffff" }), 0, 2.0, -4.0));
  ST.add(at(sign(["SOLD OUT"], 1.8, .6, { size: 86, bg: "#e61e2d", fg: "#ffffff" }), 3.2, .2, -2.6));
  ST.add(at(box(.4, .5, .35, "#3498db"), -2.4, .25, -1.6, .6));

  // ---------------- desert (sun, head, night, crawl, drop)
  const DS = mk("desert"); DS.add(S.tufts("#a98a52", 500, [-30, 30, -60, 6], { avoid: [-4, 4, -3, 3], seed: 5, s: [.5, 1] }), S.pebbles("#b58b5c", 120, [-30, 30, -60, 6], { avoid: [-4, 4, -3, 3], seed: 6 }));
  const dg = ground(800, 800, "#e0b97c"); const crack = crackTexture("#e3bd82", "#a9804e", 9); crack.repeat.set(70, 70); dg.material.map = crack; DS.add(dg);
  [[-5, -9], [7, -16], [-14, -30], [16, -40]].forEach(([x, z], i) => DS.add(at(deadTree(40 + i), x, 0, z)));
  const r3 = rng(31); for (let i = 0; i < 25; i++) DS.add(at(ball(.3 + r3() * .7, "#b58b5c"), (r3() - .5) * 60, .1, -4 - r3() * 60));
  DS.add(at(sign(["NO WATER", "999 KM"], 1.5, .75, { size: 68 }), 2.6, 0, -3.5, -.3));
  const sunM = glow(16, "#ffd84a"), sunG = glow(26, "#ffe680", .35); DS.add(at(sunM, -40, 80, -300), at(sunG, -40, 80, -300.5));
  const moon = glow(9, "#e8eeff"); DS.add(at(moon, 50, 70, -300)); const sky2 = stars(700, 3); DS.add(sky2);
  const dclouds = [cloud(51, 1.4), cloud(52, 1.1), cloud(53, 1.6)]; [[-18, 18, -70], [10, 22, -90], [30, 16, -60]].forEach((p, i) => DS.add(at(dclouds[i], ...p)));
  const breath = puffs(DS, 18, "#ffffff", .12), dropCard = new Card(.6, .9, 120, 180, 0); DS.add(dropCard.group); dropCard.group.userData.card = dropCard;
  dropCard.draw((c) => pen(c).drop(60, 120, 38, "#3d9bff")); dropCard.shadow.visible = false;
  const drip = puffs(DS, 24, "#7fc8ff", .1);

  // ---------------- garden and forest
  const G = mk("garden");
  const grass = ground(600, 600, "#6cc04a"); G.add(grass); const gTufts = S.kit.park(G, { grass: "#6cc04a", base: grass, hills: false, avoid: [-4, 4, -3, 2] });
  const trees = [[-3.5, -3, 1], [3.8, -4, 2], [-7, -9, 3], [6, -10, 4], [0, -14, 5]].map(([x, z, s]) => { const t = tree(s, 2.6); G.add(at(t, x, 0, z)); return t; });
  const pines = []; const r4 = rng(41);
  for (let i = 0; i < 46; i++) { const p = pine(4 + r4() * 3, "#2e8b45"); G.add(at(p, (r4() - .5) * 90, 0, -22 - r4() * 50)); pines.push(p); }
  const flowers = [-1.6, -.9, .9, 1.7].map((x, i) => { const f = new THREE.Group(); f.add(at(cyl(.03, .03, .9, "#2f8a3a"), 0, .45, 0), at(ball(.16, ["#ff6b8b", "#ffd23f", "#ff8c42", "#c77dff"][i]), 0, .95, 0));
    G.add(at(f, x, 0, -.8)); return f; });
  G.add(at(box(4, 2.6, 3, "#f1d6b0"), -9, 1.3, -18), at(cone(3.2, 1.6, "#c0504d"), -9, 3.4, -18));
  for (let i = 0; i < 12; i++) G.add(at(box(.12, .9, .12, "#ffffff"), -6 + i * 1.1, .45, -2.2)); G.add(at(box(13, .1, .08, "#ffffff"), .05, .7, -2.2));

  // ---------------- city and power plant
  const C = mk("city"); C.add(S.skin("asphalt", "#4b4f58", 600, 600, { y: .004, tile: 3 }));
  C.add(ground(600, 600, "#4b4f58"), at(ground(600, 6, "#3a3d44"), 0, .01, 2));
  for (let i = -10; i < 10; i++) C.add(at(ground(1.6, .2, "#f2d14b"), i * 4, .02, 2));
  const wcv = (lit) => { const c = document.createElement("canvas"); c.width = 128; c.height = 256; const x = c.getContext("2d"), r = rng(lit ? 2 : 1);
    x.fillStyle = lit ? "#000" : "#ffffff"; x.fillRect(0, 0, 128, 256);
    for (let yy = 12; yy < 250; yy += 26) for (let xx = 10; xx < 120; xx += 28) { x.fillStyle = lit ? (r() < .8 ? "#ffd878" : "#000") : "#33415c"; x.fillRect(xx, yy, 16, 16); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const wallTex = wcv(false), litTex = wcv(true), bldgs = [], r5 = rng(51);
  for (let i = 0; i < 18; i++) {
    const w = 3 + r5() * 3, h = 6 + r5() * 18, d = 3 + r5() * 2;
    const m = box(w, h, d, toon(["#c7ccd8", "#d9c7b0", "#a9b8c9", "#c9b6c9"][i % 4], { map: wallTex, emissive: "#ffffff", emissiveMap: litTex, emissiveIntensity: 0 }));
    C.add(at(m, -4 + (i % 9) * 5.2 + r5(), h / 2, -10 - Math.floor(i / 9) * 9 - r5() * 3)); bldgs.push(m);
  }
  const tower = new THREE.Mesh(new THREE.LatheGeometry([...Array(12)].map((_, i) => new THREE.Vector2(3.4 - 1.4 * Math.sin(i / 11 * Math.PI * .9), i)), 40), toon("#b9bcc4", { side: THREE.DoubleSide }));
  S.ink(tower); C.add(at(tower, -12, 0, -26));
  const tower2 = tower.clone(); C.add(at(tower2, -20, 0, -34));
  const beacon = glow(.35, "#ff2a2a"); C.add(at(beacon, -12, 11.4, -26));
  C.add(at(sign(["COOLING", "FAILED"], 1.6, .8, { size: 70, bg: "#ffd23f" }), -5.5, 0, -6, .4));
  const steam = puffs(C, 50, "#ffffff", .9, true);

  // ---------------- shots
  const SH = {};
  SH.glass = { set: "kitchen", light: "indoor",
    cam: (p) => camKeys(p, { pos: [0, 2.3, 6.2], look: [0, 1.9, 0], roll: -1 }, { pos: [.2, 2.25, 4.6], look: [0, 2.0, 0], roll: 1 }),
    act: (p, t) => { const after = p > .45; H(0, 0, { face: after ? "shock" : "sip", closed: !after, t, pose: { ar: after ? [80, 140] : [150, 250] }, look: [.6, -.7] },
      (c, j) => drawGlass(c, j.ar[0] + (after ? 0 : 8) * j.s, j.ar[1] - (after ? 30 : 12) * j.s, j.s, after ? 0 : .85 - p * .4, after ? 0 : -30)); },
    shake: [[.45, .08, 7]] };
  SH.ocean = { set: "beach", light: "day",
    cam: (p) => camKeys(p, { pos: [3, 10, 6], look: [0, -14, -30], roll: -2 }, { pos: [1, 14, 4], look: [0, -30, -34], roll: 2 }),
    act: (p, t) => { water.position.y = lerp(-.05, -40, ease(clamp((p - .1) / .8))); water.visible = true; ship.position.y = water.position.y;
      H(-1.2, -3.2, { face: "shock", t, look: [0, .5], pose: { ar: [150, 160], al: [-150, -160] } }); } };
  SH.world = { set: "world", light: SPACE,
    cam: (p) => camKeys(p, { pos: [0, 7, 30], look: [0, 6, 0], roll: -4 }, { pos: [3, 6.5, 17], look: [0, 6, 0], roll: 3 }),
    act: (p, t) => { const k = ease(clamp(p / .7)); globe.rotation.y = t * .25; sea.material.color = col("#2f7fd8", "#c9a36d", k);
      land.material.color = col("#ffffff", "#c99a62", k); clouds.material.opacity = 1 - k; } };
  SH.ship = { set: "beach", light: "day",
    cam: (p) => { const f = clamp((p - .12) / .45), y = -40 * f * f; return camKeys(p, { pos: [14, 3, -2], look: [3, y + 1, -22], roll: 3 }, { pos: [16, -18, 0], look: [3, y + 1, -22], roll: -2 }); },
    act: (p, t) => { water.visible = false; const f = clamp((p - .12) / .45); ship.position.y = -40 * f * f; ship.rotation.z = -.25 * f;
      sand(t - .57 * 3.85, [3, -40, -22], { spread: 8, rise: 4, life: 1.6, seed: 4 }); },
    shake: [[.57, .9, 3.5]] };
  SH.tap = { set: "kitchen", light: "indoor",
    cam: (p) => camKeys(p, { pos: [0, 2.4, 4.2], look: [2.0, 1.8, -2], roll: -1 }, { pos: [1.5, 2.3, 1.8], look: [2.4, 1.9, -2.3], roll: 1 }),
    act: (p, t) => { H(1.7, -1.4, { face: p < .4 ? "happy" : "worried", t, pose: { ar: [80, 140] }, look: [1, 0] },
      (c, j) => drawGlass(c, j.ar[0], j.ar[1] - 30 * j.s, j.s, 0));
      dust(t - .9, [2.6, 1.98, -2.36], { spread: .25, rise: -1.2, life: .9, seed: 2, gravity: 2, loop: true }); } };
  SH.tapface = { set: "kitchen", light: "indoor",
    cam: (p) => camKeys(p, { pos: [1.8, 2.15, 1.6], look: [1.7, 2.0, -1.4] }, { pos: [1.75, 2.1, 1.1], look: [1.7, 2.0, -1.4], roll: 2 }),
    act: (p, t) => { H(1.7, -1.4, { face: "deadpan", t, pose: { ar: [80, 140] }, look: [0, 0] },
      (c, j) => { drawGlass(c, j.ar[0], j.ar[1] - 30 * j.s, j.s, 0); for (let i = 0; i < 4; i++) j.P.circle(j.ar[0] + (i - 1.5) * 9 * j.s, j.ar[1] - 52 * j.s, 6 * j.s, "#b08a5a", INK, 2 * j.s); });
      dust(t, [2.6, 1.98, -2.36], { spread: .5, rise: .4, life: 1.4, seed: 3, loop: true }); } };
  SH.store = { set: "store", light: "indoor",
    cam: (p) => camKeys(p, { pos: [-1, 2.5, 6.5], look: [0, 1.7, -2], roll: 2 }, { pos: [.6, 2.3, 3.2], look: [.6, 1.9, -1], roll: -2 }),
    act: (p, t, c) => { const w = clamp(p / .45), x = lerp(-3, .6, ease(w)), tip = clamp((p - .55) / .2);
      H(x, -1, { face: p < .55 ? "worried" : "deadpan", t, walk: w < 1 ? t * 9 : undefined, pose: p > .5 ? { ar: [80, 140] } : {}, look: [p < .5 ? -1 : 0, 0] },
        (cx, j) => { if (p > .5) { const hx = j.ar[0], hy = j.ar[1] - 30 * j.s; drawCarton(cx, hx, hy, j.s, 110 * tip);
          if (tip > .5) for (let i = 0; i < 14; i++) { const k = ((c.lt * 1.4 + i * .13) % 1); j.P.circle(hx + 40 * j.s + k * 20 * j.s + Math.sin(i * 3) * 10 * j.s, hy + k * 260 * j.s, (5 + k * 9) * j.s, "rgba(255,255,255,0.95)", INK, 1.5 * j.s); } } }); } };
  SH.sun = { set: "desert", light: "harsh",
    cam: (p) => camKeys(p, { pos: [0, 1.2, 7], look: [-2, 9, -40], roll: -3 }, { pos: [0, 1.9, 6], look: [0, 1.9, 0], roll: 2 }),
    act: (p, t) => { moon.visible = sky2.visible = false; sunM.visible = sunG.visible = true; sunG.scale.setScalar(1 + .08 * Math.sin(t * 6));
      dclouds.forEach((g, i) => { g.visible = true; g.scale.setScalar(Math.max(.001, 1 - ease(clamp(p * 1.6 - i * .15)))); });
      H(0, 0, { face: p > .5 ? "tired" : "worried", t, sweat: p > .4, look: [-.5, -1], pose: { ar: [160, 210] } }); } };
  SH.head = { set: "desert", light: "harsh",
    cam: (p, t) => camKeys(p, { pos: [0, 2.0, 3.6], look: [0, 1.95, 0], roll: -2 }, { pos: [0, 2.0, 2.9], look: [0, 1.95, 0], roll: 2 }),
    act: (p, t) => { moon.visible = sky2.visible = false; sunM.visible = sunG.visible = true; dclouds.forEach((g) => (g.visible = false));
      const beat = pulse(((t + .2) % .8) - .05, .07); hero.mesh.scale.setScalar(1 + .04 * beat);
      H(0, 0, { face: t < 1.6 ? "sip" : "pain", t, sweat: true, pose: t > 1.6 ? { ar: [165, 200], al: [-165, -200] } : {} },
        (c, j) => { if (t > 1.6) for (let i = 0; i < 4; i++) { const a = -150 + i * 40, rr = j.r + (12 + beat * 14) * j.s;
          j.P.line([[j.head[0] + Math.cos(a * Math.PI / 180) * rr, j.head[1] + Math.sin(a * Math.PI / 180) * rr], [j.head[0] + Math.cos(a * Math.PI / 180) * (rr + 22 * j.s), j.head[1] + Math.sin(a * Math.PI / 180) * (rr + 22 * j.s)]], 6 * j.s, "#e61e2d"); } }); } };
  SH.wilt = { set: "garden", light: "harsh",
    cam: (p) => camKeys(p, { pos: [0, 1.4, 4], look: [0, .9, -1], roll: 2 }, { pos: [0, 5, 14], look: [0, 2.5, -14], roll: -2 }),
    act: (p) => { const k = ease(clamp(p / .55)), k2 = ease(clamp((p - .4) / .5));
      flowers.forEach((f, i) => { f.rotation.z = (i % 2 ? -1 : 1) * 1.2 * k; f.children[1].material.color = col(["#ff6b8b", "#ffd23f", "#ff8c42", "#c77dff"][i], "#8a6a45", k); });
      trees.forEach((t) => t.userData.leaves.forEach((l) => { l.material.color = col("#4caf50", "#9a6a35", k2); l.scale.y = 1 - .3 * k2; }));
      pines.forEach((t, i) => (t.userData.leaves[0].material.color = col("#2e8b45", "#8b5a2b", ease(clamp(k2 * 1.6 - (i % 5) * .12)))));
      grass.material.color = col("#6cc04a", "#b59a5a", k2); gTufts.material.color = col("#3f8a2e", "#8a6a3a", k2); } };
  SH.plant = { set: "city", light: "dusk",
    cam: (p) => camKeys(p, { pos: [2, 3, 14], look: [-10, 7, -26], roll: -2 }, { pos: [-2, 4, 6], look: [-12, 8, -26], roll: 2 }),
    act: (p, t) => { bldgs.forEach((b) => (b.material.emissiveIntensity = .8)); beacon.visible = (t % .6) < .3;
      steam(t, [-12, 11, -26], { spread: 3, rise: 6, life: 2.4, seed: 8, loop: true, rate: 1 - ease(p), grow: 2 }); } };
  SH.blackout = { set: "city", light: (p) => (p < .35 ? LIGHTS.dusk : LIGHTS.night),
    cam: (p) => camKeys(p, { pos: [14, 3, 12], look: [14, 8, -14], roll: 1 }, { pos: [14, 4, 18], look: [14, 9, -14], roll: -3 }),
    act: (p, t) => { beacon.visible = false; steam(-99, [0, 0, 0]);
      bldgs.forEach((b, i) => { const off = .25 + (i % 9) * .06 + Math.floor(i / 9) * .05; const fl = p > off - .06 && p < off && ((t * 30) | 0) % 2;
        b.material.emissiveIntensity = p < off - .06 ? .9 : fl ? .9 : 0; }); },
    shake: [[.3, .05, 6]] };
  SH.night = { set: "desert", light: "night",
    cam: (p) => camKeys(p, { pos: [0, 4, 12], look: [0, 3.5, -10], roll: 2 }, { pos: [0, 2.5, 5.2], look: [0, 1.25, 0], roll: -1 }),
    act: (p, t) => { sunM.visible = sunG.visible = false; moon.visible = sky2.visible = true; dclouds.forEach((g) => (g.visible = false));
      crack.offset.set(0, 0); dg.material.color = col("#ffffff", "#b9cfff", p);
      H(0, 0, { face: "worried", cold: p > .4, shiver: p > .3 ? .9 : 0, t, pose: { ar: [-30, -150], al: [30, 150] } });
      for (let i = 0; i < 3; i++) breath(t - .5 - i * 1.5, [.25, 2.0, .3], { spread: .3, rise: .4, life: 1.3, seed: 9 + i, vel: [.3, .1, .2] }); } };
  SH.crawl = { set: "desert", light: "gloom",
    cam: (p) => camKeys(p, { pos: [-4, 1.4, 6], look: [-1, 1.4, 0], roll: -3 }, { pos: [2, 1.7, 5], look: [1.5, 1.4, 0], roll: 3 }),
    act: (p, t) => { sunM.visible = sunG.visible = moon.visible = sky2.visible = false; dg.material.color.set("#ffffff");
      hero.mesh.rotation.z = -.18 + .04 * Math.sin(t * 2);
      H(lerp(-2, 1.5, p), 0, { face: "dizzy", t, walk: t * 3.2, lean: 18, sweat: true }); } };
  SH.drop = { set: "desert", light: "gloom",
    cam: (p) => camKeys(p, { pos: [0, 2.6, 5.4], look: [0, 2.2, 0], roll: 2 }, { pos: [0, 2.5, 4.4], look: [0, 1.45, 0], roll: -2 }),
    act: (p, t) => { sunM.visible = sunG.visible = moon.visible = sky2.visible = false;
      const f = clamp(p / .55); dropCard.group.visible = p < .55; dropCard.group.position.set(.1, lerp(9, 2.5, f * f), .3);
      const hit = p >= .55;
      H(0, 0, { face: hit ? "shock" : "tired", closed: !hit, t, look: [0, -1], lean: hit ? 0 : 10 });
      drip(t - .55 * 3.05, [.1, 2.5, .3], { spread: 1.2, rise: 1.2, life: .8, seed: 6, gravity: 5 }); },
    shake: [[.55, .05, 8]] };
  SH.wave = { set: "beach", light: "day",
    cam: (p) => camKeys(p, { pos: [0, 2.4, 6], look: [0, 1.4, -6], roll: -3 }, { pos: [0, 3, 9], look: [0, 1, -10], roll: 3 }),
    act: (p, t) => { water.visible = true; const k = eout(clamp(p / .55)); water.position.y = lerp(-40, -.05, k); ship.position.y = water.position.y + .4; ship.rotation.z = 0;
      splash(t - .45, [0, 0, -6], { spread: 14, rise: 5, life: 1.2, seed: 5, gravity: 4 });
      H(0, 0, { face: p > .45 ? "joy" : "shock", t, pose: p > .45 ? { ar: [160, 200], al: [-160, -200] } : {} }, null, p > .45 ? .5 * Math.abs(Math.sin(t * 7)) : 0); } };
  SH.outro = { set: "kitchen", light: "indoor",
    cam: (p) => camKeys(p, { pos: [.2, 2.25, 4.6], look: [0, 2.0, 0], roll: 1 }, { pos: [0, 2.3, 6.2], look: [0, 2.15, 0], roll: -1 }),
    act: (p, t) => { const sip = p > .6;
      H(0, 0, { face: p > .85 ? "wink" : sip ? "sip" : "happy", wink: p > .85, closed: sip && p <= .85, t, pose: { ar: sip ? [150, 250] : [80, 140] } },
        (c, j) => drawGlass(c, j.ar[0] + (sip ? 8 : 0) * j.s, j.ar[1] - (sip ? 12 : 30) * j.s, j.s, sip ? .85 - (p - .6) * .5 : .9, sip ? -30 : 0)); },
    button: (p) => eout(clamp((p - .35) / .12)) };

  // reset shared state before each shot so frames stay pure functions of t
  const SHOTS = {};
  for (const [k, v] of Object.entries(SH)) SHOTS[k] = { ...v, act: (p, t, c) => { hero.group.visible = false; hero.mesh.scale.setScalar(1); hero.mesh.rotation.z = 0;
    dropCard.group.visible = false; water.visible = true; ship.position.y = 0; ship.rotation.z = 0; water.position.y = -.05;
    dust(-99, [0, 0, 0]); splash(-99, [0, 0, 0]); sand(-99, [0, 0, 0]); drip(-99, [0, 0, 0]); breath(-99, [0, 0, 0]); v.act(p, t, c); } };
  return { SHOTS, sets };
}
