// Episode (3D): What if gravity disappeared for five seconds?  Timings: episodes/gravity.py -> assets/timeline.js
import * as S from "./assets/js/studio3d.js";
const { THREE, box, cyl, ball, mesh, at, Card, drawHero, pen, camKeys, ease, eout, clamp, lerp, rng, toon, INK, ground, glow, stars } = S;

const SPACE = { top: "#02030d", bot: "#0d1640", fog: [400, 900], hemi: ["#ffffff", "#20263a", 1.4], sun: ["#fff6e6", 2.6] };
function tree(seed, h = 3) {
  const g = new THREE.Group(), r = rng(seed); g.add(at(cyl(.18, .26, h, "#7a5230"), 0, h / 2, 0));
  for (let i = 0; i < 3; i++) g.add(at(ball(1.1 + r() * .4, "#4caf50"), (r() - .5) * 1.2, h + (r() - .2) * .9, (r() - .5) * .6));
  return g;
}
// story-time clock for the slow-motion counter: a -> b over the first `e` of the shot
const clock = (a, b, e = 1) => (p) => `${lerp(a, b, clamp(p / e)).toFixed(2)} s`;

export function build(studio, TL) {
  const { scene } = studio, sets = {};
  const mk = (name) => { const g = new THREE.Group(); g.visible = false; scene.add(g); sets[name] = g; return g; };
  const cards = [];
  const card = (w, h, pw, ph) => { const c = new Card(w, h, pw, ph); c.group.userData.card = c; scene.add(c.group); cards.push(c); return c; };
  const person = (base) => { const c = card(2.4, 3.0, 800, 1000);
    return (x, z, o = {}, extra, y = 0, sc = 1) => { c.group.visible = true; c.group.position.set(x, y, z); c.group.scale.setScalar(sc);
      c.draw((ctx) => { const j = drawHero(ctx, { ...base, ...o }); if (extra) extra(ctx, j); }); }; };
  const H = person({}), F = person({ hood: "#8e5bd6", hat: "#ffc93c" });          // hero and his best friend (recurring cast)
  const W1 = person({ hood: "#2fb39a", hat: "#e64a3c" });

  // dog (original drawing): paddle = leg swing amount
  const dogC = card(1.6, 1.2, 400, 300);
  const DOG = (x, y, z, t, paddle = 0, face = "happy") => { dogC.group.visible = true; dogC.group.position.set(x, y, z); dogC.shadow.visible = y < .05;
    dogC.draw((c) => { const P = pen(c);
      for (let k = 0; k < 4; k++) { const a = paddle * Math.sin(t * 12 + k * 1.6), lx = 130 + k * 50; P.line([[lx, 200], [lx + 40 * Math.sin(a), 270 - 10 * Math.abs(Math.sin(a))]], 14, INK); }
      P.line([[110, 170], [60 - 10 * Math.sin(t * 10), 120]], 12, INK);
      P.ell(200, 180, 100, 55, "#c8894e", INK, 7); P.circle(300, 120, 52, "#c8894e", INK, 7);
      P.ell(272, 90, 18, 34, "#7a4a28", INK, 5); P.circle(318, 112, face === "shock" ? 11 : 8, INK); P.circle(350, 132, 10, INK);
      if (face === "shock") P.ell(320, 150, 9, 12, "#6e1423", INK, 3); else P.arc(318, 140, 16, 10, 20, 160, INK, 5); }); };
  // birds (original drawing): three flapping
  const birdC = card(3.2, 1.0, 640, 200);
  const BIRDS = (x, y, z, t) => { birdC.group.visible = true; birdC.shadow.visible = false; birdC.group.position.set(x, y, z);
    birdC.draw((c) => { const P = pen(c); [[120, 110], [300, 70], [480, 120]].forEach(([bx, by], i) => { const f = 30 * Math.sin(t * 14 + i * 2);
      P.line([[bx - 50, by - f], [bx - 18, by], [bx, by + 8], [bx + 18, by], [bx + 50, by - f]], 10, INK); }); }); };

  // ---------------- park with trampoline
  const PK = mk("park");
  PK.add(ground(800, 800, "#7cc46a"), at(ground(4, 400, "#e2c99a"), -6, .01, -100));
  [[-5, -5, 1], [5.5, -6, 2], [-9, -12, 3], [9, -14, 4], [0, -20, 5], [-2, -30, 6]].forEach(([x, z, s]) => PK.add(at(tree(s, 3), x, 0, z)));
  const TR = [1.3, -1.2], MAT = .8;
  const tramp = new THREE.Group(); at(tramp, TR[0], 0, TR[1]); PK.add(tramp);
  const rim = mesh(new THREE.TorusGeometry(1.35, .08, 12, 48), "#3d7fd6"); rim.rotation.x = Math.PI / 2; rim.position.y = MAT; tramp.add(rim);
  const mat = cyl(1.28, 1.28, .04, "#22252e", { outline: false }); mat.position.y = MAT; tramp.add(mat);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; tramp.add(at(cyl(.05, .05, MAT, "#3d7fd6", { outline: false }), 1.3 * Math.cos(a), MAT / 2, 1.3 * Math.sin(a))); }
  const BN = [-3.2, -2.2];
  PK.add(at(box(2.2, .12, .7, "#b07a4a"), BN[0], .55, BN[1]), at(box(2.2, .6, .1, "#b07a4a"), BN[0], .95, BN[1] - .35),
    at(box(.12, .55, .6, "#555"), BN[0] - .9, .27, BN[1]), at(box(.12, .55, .6, "#555"), BN[0] + .9, .27, BN[1]));
  const sun = glow(6, "#fff1b0"); PK.add(at(sun, 60, 70, -300));
  S.kit.park(PK, { avoid: [-4.5, 3, -3.2, 2] });

  // ---------------- space: the spinning Earth
  const W = mk("world"); W.add(stars());
  const cvL = document.createElement("canvas"); cvL.width = 1024; cvL.height = 512; const cl = cvL.getContext("2d"), r1 = rng(5);
  cl.fillStyle = "#58b85a";
  for (let c = 0; c < 7; c++) { const cx = r1() * 1024, cy = 110 + r1() * 290; for (let k = 0; k < 9; k++) { cl.beginPath(); cl.arc(cx + (r1() - .5) * 170, cy + (r1() - .5) * 110, 30 + r1() * 55, 0, 7); cl.fill(); } }
  const landTex = new THREE.CanvasTexture(cvL); landTex.colorSpace = THREE.SRGBColorSpace;
  const globe = new THREE.Group(); at(globe, 0, 0, 0); W.add(globe);
  globe.add(ball(6, "#2f7fd8"), new THREE.Mesh(new THREE.SphereGeometry(6.04, 64, 32), toon("#ffffff", { map: landTex, transparent: true, alphaTest: .5 })));
  const path = new THREE.Mesh(new THREE.BoxGeometry(9, .05, .05), new THREE.MeshBasicMaterial({ color: "#ffdc28" })); W.add(at(path, 3.5, 6.02, .4));
  W.add(at(glow(3, "#fff1b0"), -60, 30, -120));

  // ---------------- poses and props
  const UP = { ar: [120, 150] };                                   // hero arm up and out: hand beside the head, ~1.8 m up, 0.66 m right
  const GRAB = { dx: .76, dy: 1.8 };                              // friend's foot sits in that hand
  const cup = (c, j, blob, t, splat = 0) => { const P = j.P, [x, y] = j.ar, s = j.s;
    P.rrect(x - 16 * s, y - 34 * s, x + 16 * s, y + 4 * s, 5 * s, "#ffffff", INK, 3 * s);
    if (blob > 0) { const by = y - 40 * s - blob * 150 * s, w = 1 + .18 * Math.sin(t * 7);
      P.ell(x, by, 20 * s * w, 16 * s / w, "#7a4a28", INK, 3 * s); P.circle(x - 6 * s, by - 5 * s, 4 * s, "#a8744a");
      for (let k = 0; k < 3; k++) P.circle(x + (k - 1) * 30 * s, by - (30 + 20 * k) * s * blob, 6 * s, "#7a4a28", INK, 2 * s); }
    if (splat) for (let k = 0; k < 6; k++) P.circle(j.head[0] + (k - 2.5) * 22 * s, j.head[1] - j.r * .8 + (k % 2) * 14 * s, 13 * s, "#7a4a28"); };
  const frozen = .5;                                               // stopped-time pose (no blink, no bob)

  // ---------------- shots
  const SH = {};
  SH.hook = { set: "park", light: "day",
    cam: (p) => camKeys(p, { pos: [0, 2.3, 9.5], look: [.2, 1.9, -1], roll: -1 }, { pos: [.2, 2.1, 7.6], look: [.3, 2.0, -1], roll: 2 }),
    act: (p, t) => { const off = clamp((p - .55) / .45), up = off * off;
      F(TR[0], TR[1], { face: off ? "shock" : "joy", t, pose: { ar: [160, 200], al: [-160, -200] } }, null, MAT + (off ? 1.0 + 1.2 * up : 1.0 * Math.abs(Math.sin(t * 2.6))));
      W1(BN[0], BN[1] + .3, { face: off ? "shock" : "sip", t, pose: { ar: [80, 140] } }, (c, j) => cup(c, j, up, t), up * .3);
      DOG(-1.8, up * .6, .4, t, up);
      H(-.4, .6, { face: off ? "shock" : "happy", t, look: off ? [0, -1] : [1, -.5] }, null, up * .25); },
    shake: [[.55, .03, 6]] };
  SH.freeze = { set: "park", light: "day",
    cam: (p) => { const a = lerp(-.45, .45, ease(p)), d = 8; return { pos: [-.4 + d * Math.sin(a), 2.4, .2 + d * Math.cos(a)], look: [.2, 2.5, -.6], fov: 38, roll: lerp(-3, 3, ease(p)) }; },
    act: () => { const t = frozen;
      F(TR[0], TR[1], { face: "shock", t, pose: { ar: [160, 200], al: [-160, -200] } }, null, MAT + 1.5);
      W1(BN[0], BN[1] + .3, { face: "shock", t, pose: { ar: [80, 140] } }, (c, j) => cup(c, j, 1, t), .3);
      DOG(-1.8, .6, .4, t, 1, "shock"); H(-.4, .6, { face: "shock", t, look: [0, -1] }, null, .25); },
    count: clock(0, 0) };
  SH.lift = { set: "park", light: "day",
    cam: (p) => camKeys(p, { pos: [-.2, .9, 7.2], look: [-.4, 1.0, .6], roll: 2 }, { pos: [-.3, 1.5, 8.2], look: [-.4, 2.0, .6], roll: -2 }),
    act: (p, t) => H(-.4, .6, { face: "worried", t, look: [0, 1], pose: { ar: [40, 60], al: [-40, -60], lr: [10, 20], ll: [-10, -20] } }, null, lerp(.02, .45, ease(p))),
    count: clock(0, .5) };
  SH.globe = { set: "world", light: SPACE,
    cam: (p) => camKeys(p, { pos: [1.5, 6.2, 16], look: [1.5, 5.2, 0], roll: -2 }, { pos: [2.6, 6.6, 11.5], look: [2.6, 5.6, 0], roll: 2 }),
    act: (p, t) => { const k = ease(clamp((p - .2) / .75)); globe.rotation.z = -.6 * k;   // ground turns away under a straight path
      H(3.6 * k, .5, { face: k > .3 ? "shock" : "happy", t, look: [-1, .5], pose: { ar: [60, 90], al: [-60, -90] } }, null, 6.02, .45); },
    count: () => "1,600+ KM/H" };
  SH.bounce = { set: "park", light: "day",
    cam: (p) => camKeys(p, { pos: [.4, 1.8, 8.2], look: [.6, 2.0, -1], roll: -2 }, { pos: [.6, 2.8, 10.5], look: [.8, 3.9, -1], roll: 2 }),
    act: (p, t) => { const k = ease(p);
      F(TR[0], TR[1], { face: p > .45 ? "shock" : "joy", t, pose: { ar: [160, 200], al: [-160, -200] } }, null, MAT + lerp(.4, 2.4, k));
      H(-.6, .4, { face: "shock", t, look: [1, -1] }, null, lerp(.45, .55, k)); },
    count: clock(1, 1.6) };
  SH.grab = { set: "park", light: "day",
    cam: (p) => camKeys(p, { pos: [.6, 3.4, 14], look: [.8, 3.4, -1], roll: 2 }, { pos: [.7, 3.4, 13], look: [.8, 3.4, -1], roll: -2 }),
    act: (p, t) => { const k = ease(clamp(p / .55)), hy = lerp(.4, .9, k), fy = .9 + GRAB.dy, hx = .2;
      H(hx, -.6, { face: k < 1 ? "worried" : "joy", t, look: [.3, -1], pose: { ar: [lerp(60, 120, k), lerp(100, 150, k)] } }, null, hy);
      F(hx + GRAB.dx, -.7, { face: k < 1 ? "shock" : "happy", t, look: [-.3, 1], pose: { ar: [150, 190], al: [-150, -190] } }, null, fy + (1 - k) * .3); },
    count: clock(1.6, 2) };
  SH.coffee = { set: "park", light: "day",
    cam: (p) => camKeys(p, { pos: [BN[0] + .6, 2.0, 5.4], look: [BN[0] + .3, 1.95, BN[1]], roll: -2 }, { pos: [BN[0] + .5, 2.0, 4.4], look: [BN[0] + .3, 2.05, BN[1]], roll: 2 }),
    act: (p, t) => { W1(BN[0], BN[1] + .3, { face: p > .3 ? "joy" : "shock", t, look: [.3, -1], pose: { ar: [80, 140] } }, (c, j) => cup(c, j, .5 + .5 * ease(p), t), .3); },
    count: clock(2, 2.5) };
  SH.dog = { set: "park", light: "day",
    cam: (p) => camKeys(p, { pos: [-2.6, 2.0, 5.6], look: [-1.8, 1.9, .4], roll: 2 }, { pos: [-1.2, 2.2, 5.6], look: [-1.6, 2.1, .4], roll: -2 }),
    act: (p, t) => { DOG(-1.8, 1.2 + .1 * Math.sin(t * 2), .4, t, 1); BIRDS(lerp(-3, 0, p), 2.7 + .1 * Math.sin(t * 3), -.4, t); },
    count: clock(2.5, 3) };
  const pair = (y, t, fh = "happy", ff = "joy", o = {}) => { const hx = .2;
    H(hx, -.6, { face: fh, t, look: [.3, -1], pose: UP, ...o }, null, y); F(hx + GRAB.dx, -.7, { face: ff, t, look: [-.3, 1], pose: { ar: [150, 190], al: [-150, -190] }, ...o }, null, y + GRAB.dy); };
  SH.drift = { set: "park", light: "day",
    cam: (p) => camKeys(p, { pos: [.8, 3.4, 14], look: [.8, 3.4, -1], roll: -2 }, { pos: [.6, 4.5, 14.5], look: [.8, 4.5, -1], roll: 3 }),
    act: (p, t) => pair(lerp(.9, 2.0, ease(p)), t),
    count: clock(3, 4) };
  SH.switch = { set: "park", light: "day",
    cam: (p) => camKeys(p, { pos: [.6, 4.5, 14.5], look: [.8, 4.5, -1], roll: 3 }, { pos: [.6, 4.5, 13.5], look: [.8, 4.5, -1], roll: -2 }),
    act: (p, t) => pair(2.0, t, p > .3 ? "shock" : "happy", p > .3 ? "shock" : "joy", { sweat: p > .3 }),
    count: clock(4, 5, .3), shake: [[.3, .05, 5]] };
  SH.fall = { set: "park", light: "day",
    cam: (p) => camKeys(p, { pos: [.3, 3.4, 12.5], look: [.3, 2.6, -1], roll: -2 }, { pos: [.4, 2.4, 11], look: [.5, 1.9, -1], roll: 2 }),
    act: (p, t) => { const g = ease(clamp(p / .85)), y = lerp(3.0, MAT + .15, g);
      H(TR[0] - .35, TR[1], { face: "shock", t, look: [0, 1], pose: { ar: [160, 200], al: [-160, -200] } }, null, y);
      F(TR[0] + .35, TR[1] - .1, { face: "shock", t, look: [0, 1], pose: { ar: [160, 200], al: [-160, -200] } }, null, y + .25);
      const dy = clamp(p / .5); DOG(-1.8, .9 * (1 - dy * dy), .4, t, 1 - dy, dy < 1 ? "shock" : "happy");
      W1(BN[0], BN[1] + .3, { face: "shock", t, pose: { ar: [80, 140] } }, (c, j) => cup(c, j, 1 - clamp(p / .5), t, p > .5), .3); },
    count: clock(5, 5), shake: [[.5, .03, 6], [.9, .05, 5]] };
  SH.land = { set: "park", light: "day",
    cam: (p) => camKeys(p, { pos: [TR[0], 1.7, 7.6], look: [TR[0], 2.2, TR[1]], roll: 3 }, { pos: [TR[0], 1.9, 8.4], look: [TR[0], 2.3, TR[1]], roll: -2 }),
    act: (p, t) => { const dip = Math.exp(-p * 5) * Math.abs(Math.cos(p * 18)), bump = Math.exp(-p * 5) * Math.abs(Math.sin(p * 18)) * .6;
      mat.position.y = MAT - .25 * dip; const y = MAT - .25 * dip + bump;
      H(TR[0] - .4, TR[1], { face: "joy", t, pose: { ar: [150, 200], al: [-150, -200] } }, null, y);
      F(TR[0] + .4, TR[1] - .1, { face: "joy", t, pose: { ar: [150, 200], al: [-150, -200] } }, null, y); },
    count: (p) => p < .6 ? "BOING!" : "", shake: [[0, .05, 6]] };
  SH.outro = { set: "park", light: "day",
    cam: (p) => camKeys(p, { pos: [.6, 1.8, 6.4], look: [.4, 1.9, -1], roll: -2 }, { pos: [0, 2.3, 9.5], look: [.2, 1.9, -1], roll: -1 }),
    act: (p, t) => { H(-.4, .6, { face: p > .6 ? "wink" : "happy", wink: p > .6, t, look: [1, -.3] }); F(1.0, .2, { face: "joy", t, look: [-1, 0] });
      W1(BN[0], BN[1] + .3, { face: "sip", t, pose: { ar: [80, 140] } }, (c, j) => cup(c, j, 0, t, 1), .3); DOG(-1.8, 0, .4, t, 0); },
    button: (p) => eout(clamp((p - .35) / .12)) };

  const SHOTS = {};
  for (const [k, v] of Object.entries(SH)) SHOTS[k] = { ...v, act: (p, t, c) => {
    cards.forEach((c) => { c.group.visible = false; c.group.scale.setScalar(1); c.shadow.visible = true; });
    mat.position.y = MAT; globe.rotation.z = 0; v.act(p, t, c); } };
  return { SHOTS, sets };
}
