// Episode (3D): What if every phone on Earth disappeared for one day?  Timings: episodes/phones.py -> assets/timeline.js
import * as S from "./assets/js/studio3d.js";
const { THREE, box, cyl, ball, cone, at, Card, drawHero, pen, camKeys, ease, eout, clamp, lerp, rng, sign, toon, INK, ground, glow, stars, textTexture } = S;

function puffs(parent, n, color, r = .12) {
  const ms = [...Array(n)].map(() => { const m = ball(r, color, { outline: false }); m.visible = false; parent.add(m); return m; });
  return (t, o = [0, 0, 0], life = .7, seed = 1) => { const R = rng(seed);
    ms.forEach((m) => { const dx = R() - .5, dy = R(), dz = R() - .5, k = t / life;
      if (t < 0 || k > 1) { m.visible = false; return; } m.visible = true;
      m.position.set(o[0] + dx * k * 1.4, o[1] + dy * k * .9, o[2] + dz * k * 1.0); m.scale.setScalar((.5 + k) * (1 - k * k)); }); };
}
function tree(seed, h = 3) {
  const g = new THREE.Group(), r = rng(seed); g.add(at(cyl(.18, .26, h, "#7a5230"), 0, h / 2, 0));
  for (let i = 0; i < 3; i++) g.add(at(ball(1.1 + r() * .4, "#4caf50"), (r() - .5) * 1.2, h + (r() - .2) * .9, (r() - .5) * .6));
  return g;
}
function drawPhoneHand(c, x, y, s, rot = 0, lit = false) {
  const P = pen(c); c.save(); c.translate(x, y); c.rotate(rot * Math.PI / 180);
  P.rrect(-16 * s, -28 * s, 16 * s, 28 * s, 6 * s, "#20222c", INK, 3 * s); P.rrect(-12 * s, -23 * s, 12 * s, 21 * s, 3 * s, lit ? "#8fd0ff" : "#3a3f55"); c.restore();
}
function bubble(c, x, y, text, s = 1) {
  const P = pen(c); c.font = `900 ${30 * s}px Inter`; const w = c.measureText(text).width / 2 + 18 * s;
  P.poly([[x - 10 * s, y + 22 * s], [x - 30 * s, y + 46 * s], [x + 6 * s, y + 22 * s]], "#ffffff", INK, 4 * s);
  P.rrect(x - w, y - 26 * s, x + w, y + 26 * s, 20 * s, "#ffffff", INK, 4 * s); P.text(x, y + 1, text, 30 * s, INK);
}

export function build(studio, TL) {
  const { scene } = studio, sets = {};
  const mk = (name) => { const g = new THREE.Group(); g.visible = false; scene.add(g); sets[name] = g; return g; };
  const cards = [];
  const person = (base) => { const c = new Card(2.4, 3.0, 800, 1000); c.group.userData.card = c; scene.add(c.group); cards.push(c);
    return (x, z, o = {}, extra, y = 0, sc = 1) => { c.group.visible = true; c.group.position.set(x, y, z); c.group.scale.setScalar(sc);
      c.draw((ctx) => { const j = drawHero(ctx, { ...base, ...o }); if (extra) extra(ctx, j); }); }; };
  const H = person({}), F = person({ hood: "#8e5bd6", hat: "#ffc93c" });          // hero and his friend (original designs)
  const W1 = person({ hood: "#2fb39a", hat: "#e64a3c" }), W2 = person({ hood: "#d95f8e", hat: "#7a7f8c" }), W3 = person({ hood: "#5b8fe0", hat: "#2f9e5a" });
  const K1 = person({ hood: "#ff8c42", hat: "#3ddc97" }), K2 = person({ hood: "#c77dff", hat: "#ff6b8b" });

  // ---------------- bedroom / living room
  const RM = mk("room"); S.kit.room(RM, { wall: "#dfe8f2" });
  RM.add(ground(40, 40, "#c98f5a"), at(box(40, 12, .3, "#dfe8f2"), 0, 6, -3.2), at(cyl(2.2, 2.2, .04, "#4a6db3", { outline: false }), 0, .02, -.4));
  RM.add(at(box(2.2, 1.6, .1, "#ffffff"), 2.2, 2.9, -3.0));
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.3), new THREE.MeshBasicMaterial({ color: "#9fd3ff" })); RM.add(at(pane, 2.2, 2.9, -2.94));
  RM.add(at(box(3.2, .55, 2.1, "#8a5a3c"), -3.2, .275, -1.75), at(box(3.0, .3, 1.9, "#f4f4f4"), -3.2, .7, -1.75), at(box(.2, 1.4, 2.1, "#8a5a3c"), -4.8, .7, -1.75),
    at(box(.8, .25, 1.2, "#ffffff"), -4.2, .95, -1.75), at(box(2.1, .2, 2.0, "#f2a65a"), -2.55, .9, -1.9));
  RM.add(at(box(.8, .8, .7, "#a8774f"), -1.0, .4, -2.3));                                        // nightstand
  const lamp = glow(.25, "#ffd76a"); RM.add(at(cyl(.04, .04, .5, "#444"), -1.2, 1.05, -2.4), at(lamp, -1.2, 1.35, -2.4));
  const phone = new THREE.Group(); phone.add(box(.34, .05, .64, "#20222c", { outline: true }));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(.28, .56), new THREE.MeshBasicMaterial({ color: "#3a3f55" })); screen.rotation.x = -Math.PI / 2; screen.position.y = .03; phone.add(screen);
  RM.add(at(phone, -.9, .83, -2.2, .3));
  const table = new THREE.Group(); table.add(at(box(2.4, .12, 1.3, "#b07a4a"), 0, 1.0, 0));
  for (const [x, z] of [[-1, -.5], [1, -.5], [-1, .5], [1, .5]]) table.add(at(box(.1, 1, .1, "#8a5a3c"), x, .5, z));
  const cardTex = textTexture(["♠ 7"], { w: 128, h: 180, size: 50, border: 8 });
  for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.PlaneGeometry(.22, .3), new THREE.MeshBasicMaterial({ map: cardTex })); c.rotation.set(-Math.PI / 2, 0, i * .5); table.add(at(c, -.4 + i * .25, 1.07, .1)); }
  RM.add(at(table, 1.6, 0, .2));
  const clock = new Card(.9, .9, 200, 200, 0); clock.shadow.visible = false; clock.group.userData.card = clock; RM.add(at(clock.group, .4, 3.0, -3.0));
  const drawClock = (h, m, unknown) => clock.draw((c) => { const P = pen(c); P.circle(100, 100, 90, "#ffffff", INK, 10);
    if (unknown) { P.text(100, 104, "??", 80, "#e61e2d"); return; }
    const a = (m / 60) * 6.283, b = ((h % 12) / 12 + m / 720) * 6.283; P.line([[100, 100], [100 + 62 * Math.sin(a), 100 - 62 * Math.cos(a)]], 8, INK); P.line([[100, 100], [100 + 42 * Math.sin(b), 100 - 42 * Math.cos(b)]], 11, INK); });
  const poof = puffs(RM, 16, "#ffffff", .1), notifPop = puffs(RM, 14, "#8fd0ff", .06);

  // ---------------- street (day and night)
  const STR = mk("street"); const lamps = S.kit.street(STR);
  STR.add(ground(800, 800, "#7cc46a"), at(ground(800, 8, "#4b4f58"), 0, .01, 3), at(box(800, .2, 3, "#c9c9c9", { outline: false }), 0, .1, -.4));
  for (let i = -30; i < 30; i++) STR.add(at(ground(2, .25, "#f2d14b"), i * 5, .02, 3));
  const r5 = rng(61), wall = (() => { const c = document.createElement("canvas"); c.width = 128; c.height = 256; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 128, 256);
    for (let yy = 12; yy < 250; yy += 26) for (let xx = 10; xx < 120; xx += 28) { x.fillStyle = "#5c7ea8"; x.fillRect(xx, yy, 16, 16); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const bldgs = [];
  for (let i = 0; i < 16; i++) { const w = 4 + r5() * 3, h = 5 + r5() * 10, b = box(w, h, 4, toon(["#f2c6a0", "#b9d3ee", "#f4e3a1", "#d6c1e6"][i % 4], { map: wall })); bldgs.push(b); STR.add(at(b, -40 + i * 6 + r5(), h / 2, -11 - r5() * 2)); }
  [["THIS WAY →", -2.2, .3], ["← NO, THIS WAY", 2.0, -.3], ["↑ MAYBE?", .2, .1]].forEach(([t, x, ry], i) => STR.add(at(sign([t], 2.2, .7, { size: 54, w: 640, h: 200 }), x, 0, -1.6 - i * .4, ry)));
  // friend's house with a real doorway
  const house = new THREE.Group(); house.add(at(box(2.5, 4, .4, "#e9b7a1"), -1.75, 2, 0), at(box(2.5, 4, .4, "#e9b7a1"), 1.75, 2, 0), at(box(1.0, 1.6, .4, "#e9b7a1"), 0, 3.2, 0),
    at(new THREE.Mesh(new THREE.PlaneGeometry(1, 2.4), new THREE.MeshBasicMaterial({ color: "#3b2a22" })), 0, 1.2, -.15), at(cone(3.8, 1.8, "#b44b3c"), 0, 4.9, 0));
  const doorPivot = new THREE.Group(); doorPivot.add(at(box(1.0, 2.4, .08, "#3d7fd6"), .5, 1.2, 0), at(ball(.06, "#ffd23f"), .85, 1.2, .08)); house.add(at(doorPivot, -.5, 0, .2));
  STR.add(at(house, 30, 0, -3));
  const sky2 = stars(700, 5), moon = glow(8, "#eef2ff"); STR.add(sky2, at(moon, 40, 80, -300));

  // ---------------- office
  const OF = mk("office"); S.kit.indoor(OF, { floor: "carpet", fc: "#b9c4d0", wall: "#eef1f5", wallZ: -3.45, tile: .8 });
  OF.add(ground(40, 40, "#b9c4d0"), at(box(40, 12, .3, "#eef1f5"), 0, 6, -3.6));
  const board = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), new THREE.MeshBasicMaterial({ map: textTexture(["MEETING", "5 MIN ONLY"], { w: 640, h: 320, size: 90 }) }));
  OF.add(at(board, 0, 3.6, -3.42));
  for (const [x, z] of [[-3, -1.6], [3, -1.6], [-3, 1.6], [3, 1.6]]) { OF.add(at(box(2.2, .9, 1.0, "#c9a27a"), x, .45, z), at(box(.9, .6, .08, "#2a2d38"), x, 1.25, z - .2)); }
  OF.add(at(cyl(.3, .35, .6, "#c8643c"), -5, .3, -2.8), at(ball(.6, "#3f9e5a"), -5, 1.0, -2.8));

  // ---------------- park
  const PK = mk("park"); S.kit.park(PK, { avoid: [-4.5, 4.5, -3.5, 2] });
  PK.add(ground(800, 800, "#7cc46a"), at(ground(4, 400, "#e2c99a"), 0, .01, -100));
  [[-4, -4, 1], [4.5, -6, 2], [-8, -12, 3], [9, -14, 4], [0, -20, 5]].forEach(([x, z, s]) => PK.add(at(tree(s, 3), x, 0, z)));
  PK.add(at(box(.15, 3.0, .15, "#d9534f"), -2.6, 1.5, -2.4), at(box(.15, 3.0, .15, "#d9534f"), 2.6, 1.5, -2.4), at(box(5.4, .15, .15, "#d9534f"), 0, 3.0, -2.4));
  const swings = [-1.2, 1.2].map((x) => { const g = new THREE.Group(); g.add(at(cyl(.02, .02, 2.0, "#555"), -.25, -1.0, 0), at(cyl(.02, .02, 2.0, "#555"), .25, -1.0, 0), at(box(.6, .06, .3, "#3d7fd6"), 0, -2.0, 0));
    PK.add(at(g, x, 3.0, -2.4)); return g; });
  const leaves = puffs(PK, 10, "#5fbf5f", .1);

  // ---------------- shots
  const SH = {};
  const lampNight = (on) => { pane.material.color.set(on ? "#1a2350" : "#9fd3ff"); lamp.visible = on; if (on) drawClock(0, 0); };
  SH.vanish = { set: "room", light: "indoor",
    cam: (p) => camKeys(p, { pos: [-.3, 2.2, 6.5], look: [-.4, 1.6, -1], roll: -1 }, { pos: [-.4, 1.9, 4.8], look: [-.4, 1.4, -1.4], roll: 2 }),
    act: (p, t) => { const gone = p > .45; phone.visible = !gone; poof(t - .45 * 4.16, [-.9, .9, -2.2]);
      H(.2, -.9, { face: gone ? "shock" : "tired", t, look: [-1, .6], pose: { ar: [30, 20], al: gone ? [-150, -160] : [-70, -100] } }); },
    shake: [[.45, .03, 7]] };
  SH.late = { set: "room", light: "indoor",
    cam: (p) => camKeys(p, { pos: [-2, 2.3, 7], look: [-1, 1.8, -1], roll: 2 }, { pos: [2.5, 2.2, 7], look: [2, 1.8, -1], roll: -2 }),
    act: (p, t) => { drawClock(9, 40); phone.visible = false; H(lerp(-2.5, 3.5, ease(p)), 0, { face: "shock", t, walk: t * 14, sweat: true, lean: 14 }); },
    shake: [[0, .04, 5]] };
  SH.pocket = { set: "room", light: "indoor",
    cam: (p) => camKeys(p, { pos: [0, 2.0, 5.8], look: [0, 1.5, 0], roll: -2 }, { pos: [0, 1.9, 5.0], look: [0, 1.45, 0], roll: 2 }),
    act: (p, t) => { phone.visible = false; const pat = Math.sin(t * 9) > 0;
      H(0, 0, { face: "worried", t, look: [0, 1], pose: pat ? { ar: [-10, 30], al: [10, -30] } : { ar: [25, 40], al: [-25, -40] } },
        (c, j) => { for (let k = 0; k < 3; k++) { const a = (t * .8 + k / 3) % 1; j.P.text(j.head[0] + (k - 1) * 120 * j.s, j.head[1] - j.r - (10 + a * 40) * j.s, "?", (34 + 10 * a) * j.s, "#ffdc28", 8 * j.s); } }); },
    count: (p) => `CHECKS: ${Math.max(1, Math.round(40 * ease(p)))}` };
  SH.lost = { set: "street", light: "day",
    cam: (p) => camKeys(p, { pos: [-3, 2.4, 6.5], look: [0, 1.6, -1], roll: -3 }, { pos: [3, 2.6, 6.5], look: [0, 1.6, -1], roll: 3 }),
    act: (p, t) => H(.2, .6, { face: "dizzy", t, look: [Math.sin(t * 4), 0], pose: { ar: [80, 100], al: [-80, -100] }, walk: t * 4 }) };
  SH.office = { set: "office", light: "indoor",
    cam: (p) => camKeys(p, { pos: [0, 2.6, 10.5], look: [0, 1.9, 0], roll: 2 }, { pos: [0, 2.4, 9.2], look: [0, 1.9, 0], roll: -2 }),
    act: (p, t) => { const talk = p > .7, idle = { ar: [-40, -110], al: [40, 110] };
      W1(-1.5, -.4, { face: talk ? "joy" : "deadpan", t, look: talk ? [1, 0] : [0, 1], pose: talk ? {} : idle }, talk ? (c) => bubble(c, 610, 120, "Hi!", 1.6) : null);
      W2(1.5, -.4, { face: talk ? "happy" : "deadpan", t, look: talk ? [-1, 0] : [0, 1], pose: talk ? {} : idle }, talk ? (c) => bubble(c, 190, 110, "Hello?", 1.5) : null);
      H(0, .8, { face: talk ? "joy" : "worried", t, look: talk ? [0, 0] : [0, 1], pose: talk ? {} : idle }); } };
  SH.meeting = { set: "office", light: "indoor",
    cam: (p) => camKeys(p, { pos: [-1.5, 2.6, 10], look: [0, 2.5, -1.5], roll: -2 }, { pos: [1.2, 2.8, 10.5], look: [0, 2.5, -1.5], roll: 2 }),
    act: (p, t) => { const done = p > .5, arms = done ? { ar: [160, 205], al: [-160, -205] } : {};
      W1(-1.9, 0, { face: done ? "joy" : "happy", t, pose: arms }); W3(1.9, 0, { face: done ? "joy" : "happy", t, pose: arms }); W2(-1.0, -1.2, { face: done ? "joy" : "happy", t, pose: arms });
      H(1.0, -1.0, { face: done ? "joy" : "happy", t, pose: arms }); } };
  SH.park = { set: "park", light: "day",
    cam: (p) => camKeys(p, { pos: [0, 2.0, 9.5], look: [0, 1.8, -2], roll: 2 }, { pos: [-1, 2.4, 8], look: [-1.5, 2.8, -3], roll: -3 }),
    act: (p, t) => { swings.forEach((g, i) => { const a = .55 * Math.sin(t * 2.6 + i * 1.7); g.rotation.x = a;
      (i ? K2 : K1)(g.position.x, -2.4 + 2.0 * Math.sin(a), { face: "joy", t, pose: { ar: [175, 180], al: [-175, -180] } }, null, 3.0 - 2.0 * Math.cos(a) - .55, .55); });
      leaves(((t % 1.6)), [-4, 4.2, -4], 1.6, 7);
      H(-1.9, .6, { face: p > .45 ? "joy" : "happy", t, look: p > .45 ? [-1, -1] : [1, 0] }); } };
  SH.door = { set: "street", light: "day",
    cam: (p) => camKeys(p, { pos: [33, 2.2, 6], look: [30, 1.8, -2.5], roll: -2 }, { pos: [31.5, 2.0, 4.6], look: [30, 1.8, -2.8], roll: 2 }),
    act: (p, t) => { const open = eout(clamp((p - .75) / .15)); doorPivot.rotation.y = -1.4 * open; const knock = p > .2 && p < .62 && Math.sin(t * 16) > 0;
      if (open > 0) F(30, -3.5, { face: "joy", t });
      H(30.9, -1.4, { face: open > 0 ? "joy" : "happy", t, look: [-1, 0], pose: { ar: knock ? [150, 130] : [120, 110] } }); } };
  SH.cards = { set: "room", light: "dusk",
    cam: (p) => camKeys(p, { pos: [1.6, 2.8, 9.5], look: [1.6, 1.8, 0], roll: 2 }, { pos: [2.2, 2.6, 8.4], look: [1.6, 1.8, 0], roll: -2 }),
    act: (p, t) => { lampNight(true); drawClock(0, 0, true); table.visible = true;
      const fan = (c, j) => { for (let k = 0; k < 3; k++) { c.save(); c.translate(j.ar[0], j.ar[1] - 20 * j.s); c.rotate((k - 1) * .3); pen(c).rrect(-12 * j.s, -36 * j.s, 12 * j.s, 0, 3 * j.s, "#ffffff", INK, 3 * j.s); c.restore(); } };
      H(.6, -.6, { face: "joy", t, pose: { ar: [100, 160] }, look: [1, 0] }, fan); F(2.6, -.6, { face: "joy", t, pose: { ar: [100, 160] }, look: [-1, 0] }, fan); } };
  SH.stars = { set: "street", light: "night",
    cam: (p) => camKeys(p, { pos: [0, 1.6, 7], look: [0, 1.6, 0], roll: -1 }, { pos: [0, 1.2, 7.5], look: [0, 6, -20], roll: 2 }),
    act: (p, t) => { sky2.visible = moon.visible = true; lamps.forEach((l) => l.userData.set(true)); bldgs.forEach((b) => b.material.color.set("#4a5378"));
      H(-.9, 0, { face: "happy", t, look: [.3, -1] }); F(.9, 0, { face: "joy", t, look: [-.3, -1] }); } };
  SH.buzz = { set: "room", light: "night",
    cam: (p) => camKeys(p, { pos: [-.4, 1.8, 2.6], look: [-.9, .9, -2.2], roll: -2 }, { pos: [-.6, 1.6, 1.6], look: [-.9, .85, -2.2], roll: 2 }),
    act: (p, t) => { lampNight(true); lamp.visible = false; const back = p > .45; phone.visible = back; poof(t - .45 * 3.46, [-.9, .9, -2.2]);
      if (back) { screen.material.color.set("#bfe6ff"); phone.rotation.y = .3 + .08 * Math.sin(t * 70); phone.position.x = -.9 + .015 * Math.sin(t * 90); } },
    shake: [[.45, .025, 3]] };
  SH.notifs = { set: "room", light: "night",
    cam: (p) => camKeys(p, { pos: [0, 2.0, 5.6], look: [0, 1.5, 0], roll: 2 }, { pos: [0, 1.9, 4.8], look: [0, 1.45, 0], roll: -2 }),
    act: (p, t) => { lampNight(true);
      H(0, 0, { face: "shock", t, look: [0, .6], pose: { ar: [80, 140] } }, (c, j) => { drawPhoneHand(c, j.ar[0], j.ar[1] - 30 * j.s, j.s * 1.4, -10, true);
        const n = Math.floor(clamp(p / .7) * 8); for (let k = 0; k < n; k++) { const P = j.P, x = j.head[0] + ((k % 2) ? 150 : -150) * j.s, y = j.head[1] - j.r + k * 40 * j.s;
          P.rrect(x - 60 * j.s, y - 14 * j.s, x + 60 * j.s, y + 14 * j.s, 8 * j.s, "#ffffff", INK, 3 * j.s); P.circle(x - 44 * j.s, y, 7 * j.s, "#e61e2d"); P.line([[x - 30 * j.s, y], [x + 44 * j.s, y]], 5 * j.s, "#9aa3b5"); } }); },
    count: (p) => `${Math.round(400 * eout(clamp(p / .8)))} NEW` };
  SH.choice = { set: "room", light: "night",
    cam: (p) => camKeys(p, { pos: [1, 2.2, 8], look: [1, 1.7, 0], roll: -2 }, { pos: [1, 2.1, 7.0], look: [1, 1.7, 0], roll: 2 }),
    act: (p, t) => { lampNight(true); table.visible = true; const look = p > .5;
      H(0, 0, { face: look ? "happy" : "deadpan", t, look: look ? [1, 0] : [.3, 1], pose: { ar: [80, 140] } }, (c, j) => drawPhoneHand(c, j.ar[0], j.ar[1] - 30 * j.s, j.s * 1.4, -10, true));
      F(2.0, -.3, { face: "happy", t, look: [-1, 0] }); } };
  SH.outro = { set: "room", light: "night",
    cam: (p) => camKeys(p, { pos: [-.4, 1.9, 4.8], look: [-.4, 1.4, -1.4], roll: 2 }, { pos: [.4, 2.3, 8], look: [.6, 1.8, -1], roll: -1 }),
    act: (p, t) => { lampNight(true); phone.visible = true; phone.rotation.set(Math.PI, .3, 0); screen.material.color.set("#3a3f55");
      H(.2, -.9, { face: p > .6 ? "wink" : "happy", wink: p > .6, t, look: [-1, .5] }); F(2.0, -.9, { face: "joy", t, look: [-1, 0] }); },
    button: (p) => eout(clamp((p - .35) / .12)) };

  const SHOTS = {};
  for (const [k, v] of Object.entries(SH)) SHOTS[k] = { ...v, act: (p, t, c) => {
    cards.forEach((c) => { c.group.visible = false; c.group.scale.setScalar(1); c.mesh.rotation.z = 0; });
    table.visible = false; phone.visible = true; phone.rotation.set(0, .3, 0); phone.position.set(-.9, .83, -2.2); screen.material.color.set("#3a3f55");
    lampNight(false); drawClock(7, 0); doorPivot.rotation.y = 0; sky2.visible = moon.visible = false; bldgs.forEach((b) => b.material.color.set(b.userData.c || (b.userData.c = "#" + b.material.color.getHexString())));
    lamps.forEach((l) => l.userData.set(false)); poof(-1); notifPop(-1); leaves(-1); v.act(p, t, c); } };
  return { SHOTS, sets };
}
