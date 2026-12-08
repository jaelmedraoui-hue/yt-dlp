// studio3d.js - /yt 3D library for HyperFrames + three.js.
// 2D cartoon cards (Canvas2D) in a toon-shaded 3D world with ink outlines, sky gradient, fog,
// light presets, smooth camera keys with roll and shake, one-word captions and a time chip (DOM).
// Every frame is a pure function of time t (HyperFrames seek protocol); randomness is seeded.
import * as THREE from "../lib/three.module.js";
export { THREE };

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, p) => a + (b - a) * p;
export const ease = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };   // smootherstep
export const eout = (x) => 1 - Math.pow(1 - clamp(x), 3);
export const lerp3 = (a, b, p) => [lerp(a[0], b[0], p), lerp(a[1], b[1], p), lerp(a[2], b[2], p)];
export const col = (a, b, p) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(p));
export function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const R = Math.PI / 180;

// ------------------------------------------------------------------ renderer, sky, light presets
export function createStudio(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(1080, 1920, false); renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1080 / 1920, 0.1, 900);
  const skyU = { top: { value: new THREE.Color("#5e93d9") }, bot: { value: new THREE.Color("#cfe6ff") } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: "varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "uniform vec3 top; uniform vec3 bot; varying float h; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.05, 0.55, h)), 1.0); }",
  }));
  sky.renderOrder = -1; scene.add(sky);
  scene.fog = new THREE.Fog("#cfe6ff", 60, 420);
  const hemi = new THREE.HemisphereLight("#ffffff", "#8a7a6a", 1.6); scene.add(hemi);
  const sun = new THREE.DirectionalLight("#fff3e0", 2.2); sun.position.set(30, 50, 25); scene.add(sun);
  const studio = { renderer, scene, camera, sky, skyU, hemi, sun };
  studio.light = (L) => {          // L: {top, bot, fog:[near,far], hemi:[sky, ground, I], sun:[color, I]}
    skyU.top.value.set(L.top); skyU.bot.value.set(L.bot);
    scene.fog.color.set(L.bot); scene.fog.near = (L.fog || [60, 420])[0]; scene.fog.far = (L.fog || [60, 420])[1];
    hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2];
    sun.color.set(L.sun[0]); sun.intensity = L.sun[1];
  };
  studio.cam = (k) => {            // k: {pos, look, fov, roll}
    camera.position.set(...k.pos); camera.up.set(0, 1, 0); camera.lookAt(...k.look);
    camera.rotateZ((k.roll || 0) * R); camera.fov = k.fov || 38; camera.updateProjectionMatrix();
    sky.position.copy(camera.position);
  };
  return studio;
}

export const LIGHTS = {
  day:    { top: "#5e93d9", bot: "#d8ecff", fog: [70, 420], hemi: ["#ffffff", "#9a8a70", 1.7], sun: ["#fff3e0", 2.3] },
  harsh:  { top: "#f5d27a", bot: "#fff6dc", fog: [40, 300], hemi: ["#fff4d0", "#c08850", 2.0], sun: ["#ffe7a8", 3.2] },
  dusk:   { top: "#6b5a9e", bot: "#f2a07a", fog: [40, 300], hemi: ["#ffd2b0", "#4a3a5a", 1.3], sun: ["#ffb070", 1.6] },
  night:  { top: "#070b26", bot: "#26305f", fog: [30, 260], hemi: ["#8ea2ff", "#1a1c30", 0.9], sun: ["#9fb4ff", 0.6] },
  gloom:  { top: "#5a5f6e", bot: "#a7a39c", fog: [25, 200], hemi: ["#c9c9d0", "#5a4c40", 1.2], sun: ["#d8d8e0", 0.8] },
  indoor: { top: "#e9eef4", bot: "#f4f1ea", fog: [80, 500], hemi: ["#ffffff", "#b8b0a0", 2.0], sun: ["#fff6e8", 1.6] },
};

// ------------------------------------------------------------------ materials and ink
let _grad;
function gradMap() {
  if (_grad) return _grad;
  _grad = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
  _grad.minFilter = _grad.magFilter = THREE.NearestFilter; _grad.needsUpdate = true; return _grad;
}
export const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: gradMap(), ...extra });
const inkMat = new THREE.MeshBasicMaterial({ color: "#0b0a0c", side: THREE.BackSide });
inkMat.onBeforeCompile = (sh) => {
  sh.uniforms.th = { value: 0.035 };
  sh.vertexShader = "uniform float th;\n" + sh.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position + normal * th;");
};
const inkBox = new THREE.MeshBasicMaterial({ color: "#0b0a0c", side: THREE.BackSide });
export function ink(mesh, th = 0.035) {           // inverted-hull outline: about 3 px at mid distance
  const g = mesh.geometry, p = g.parameters || {};
  if (g.type === "BoxGeometry") {                 // flat normals split at corners: scale the hull instead
    const o = new THREE.Mesh(g, inkBox); o.scale.set(1 + 2 * th / p.width, 1 + 2 * th / p.height, 1 + 2 * th / p.depth); mesh.add(o);
  } else { const o = new THREE.Mesh(g, inkMat); mesh.add(o); }
  return mesh;
}
export function mesh(geo, color, { outline = true, ...extra } = {}) {
  const m = new THREE.Mesh(geo, typeof color === "object" && color.isMaterial ? color : toon(color, extra));
  return outline ? ink(m) : m;
}
export const box = (w, h, d, c, o) => mesh(new THREE.BoxGeometry(w, h, d), c, o);
export const cyl = (rt, rb, h, c, o, seg = 20) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), c, o);
export const ball = (r, c, o) => mesh(new THREE.SphereGeometry(r, 24, 16), c, o);
export const cone = (r, h, c, o) => mesh(new THREE.ConeGeometry(r, h, 20), c, o);
export function plane(w, h, c, o = {}) { const m = mesh(new THREE.PlaneGeometry(w, h), c, { outline: false, ...o }); return m; }
export function at(obj, x, y, z, ry = 0) { obj.position.set(x, y, z); obj.rotation.y = ry; return obj; }

// ------------------------------------------------------------------ cards: Canvas2D drawings on camera-facing planes
export class Card {
  constructor(widthM, heightM, pxW = 600, pxH = 1000, footFrac = 0.025) {
    this.cv = document.createElement("canvas"); this.cv.width = pxW; this.cv.height = pxH;
    this.ctx = this.cv.getContext("2d");
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const g = new THREE.PlaneGeometry(widthM, heightM); g.translate(0, heightM / 2 - heightM * footFrac, 0);
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, fog: true });
    this.mesh = new THREE.Mesh(g, this.mat);
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(widthM * 0.33, 32), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.28, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2; this.shadow.scale.y = 0.45; this.shadow.position.y = 0.01;
    this.group = new THREE.Group(); this.group.add(this.mesh, this.shadow);
  }
  draw(fn) { this.ctx.clearRect(0, 0, this.cv.width, this.cv.height); fn(this.ctx); this.tex.needsUpdate = true; }
  face(camera) { const p = this.group.getWorldPosition(new THREE.Vector3()); this.mesh.rotation.y = Math.atan2(camera.position.x - p.x, camera.position.z - p.z); }
  tint(c) { this.mat.color.set(c); }
}

// ------------------------------------------------------------------ Canvas2D pen (ported from the 2D engine)
export const INK = "#16161e", WHITE = "#ffffff";
export function pen(ctx) {
  const P = {
    line(pts, w, c) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); },
    ell(x, y, rx, ry, fill, stroke, w) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(.5, rx), Math.max(.5, ry), 0, 0, Math.PI * 2); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.stroke(); } },
    circle(x, y, r, fill, stroke, w) { P.ell(x, y, r, r, fill, stroke, w); },
    arc(x, y, rx, ry, a0, a1, c, w) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, a0 * R, a1 * R); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = "round"; ctx.stroke(); },
    chord(x, y, rx, ry, a0, a1, fill, stroke, w) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, a0 * R, a1 * R); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.stroke(); } },
    pie(x, y, rx, ry, a0, a1, fill, stroke, w) { ctx.beginPath(); ctx.moveTo(x, y); ctx.ellipse(x, y, rx, ry, 0, a0 * R, a1 * R); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.stroke(); } },
    poly(pts, fill, stroke, w) { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.lineJoin = "round"; ctx.stroke(); } },
    rrect(x0, y0, x1, y1, r, fill, stroke, w) { ctx.beginPath(); ctx.roundRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0), r); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.stroke(); } },
    text(x, y, s, size, fill, stroke = 0, sfill = INK) { ctx.font = `900 ${size}px Inter`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; if (stroke) { ctx.lineWidth = stroke; ctx.strokeStyle = sfill; ctx.lineJoin = "round"; ctx.strokeText(s, x, y); } ctx.fillStyle = fill; ctx.fillText(s, x, y); },
    drop(x, y, r, c = "#46a0ff") { P.circle(x, y, r, c); P.poly([[x - r * .86, y - r * .5], [x + r * .86, y - r * .5], [x, y - r * 2.3]], c); },
    star(x, y, r, c, rot = 0) { const p = []; for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * .45 : r, a = rot + i * Math.PI / 5; p.push([x + rr * Math.sin(a), y - rr * Math.cos(a)]); } P.poly(p, c); },
  };
  return P;
}

// ------------------------------------------------------------------ the hero (original design): beanie, hoodie, bean head
const BROW = { happy: [-3, -3], joy: [-8, -5], shock: [-13, -12], angry: [9, -7], worried: [-10, 3], tired: [3, 3], deadpan: [1, 1],
  sip: [-4, -4], dizzy: [-6, 3], pain: [10, -6], sad: [-9, 4], wink: [-6, -3] };
export function drawHero(ctx, o = {}) {
  // canvas 600x1000, feet on y=975. o: face, pose{ar,al,lr,ll}, look[x,y], t, walk, lean, closed, wink, sweat, blush, shiver, cold, hood, hat
  const P = pen(ctx), s = o.s || 2.3, t = o.t || 0;
  let x = (o.cx || ctx.canvas.width / 2) + (o.shiver || 0) * Math.sin(t * 70) * s; const y = ctx.canvas.height - 25;
  const pose = { ar: [22, 10], al: [-22, -10], lr: [5, 0], ll: [-5, 0] };
  if (o.walk !== undefined) { const a = 24 * Math.sin(o.walk);
    Object.assign(pose, { lr: [a, a + Math.max(0, -a) * 1.4], ll: [-a, -a + Math.max(0, a) * 1.4], ar: [-a * .8 + 14, -a * .8 + 6], al: [a * .8 - 14, a * .8 - 6] }); }
  Object.assign(pose, o.pose || {});
  const hood = o.hood || "#fa7d23", hat = o.hat || "#2869e1", face = o.face || "happy", look = o.look || [0, 0];
  const bob = 2.5 * s * Math.sin(t * 3.2), hipy = y - 98 * s - (o.walk !== undefined ? Math.abs(Math.cos(o.walk)) * 6 * s : 0);
  const limb = (ox, oy, a, l1, l2) => { const x1 = ox + l1 * s * Math.sin(a[0] * R), y1 = oy + l1 * s * Math.cos(a[0] * R);
    const x2 = x1 + l2 * s * Math.sin(a[1] * R), y2 = y1 + l2 * s * Math.cos(a[1] * R); P.line([[ox, oy], [x1, y1], [x2, y2]], 7 * s, INK); return [x2, y2]; };
  for (const [dx, k] of [[11, "lr"], [-11, "ll"]]) { const [fx, fy] = limb(x + dx * s, hipy, pose[k], 50, 48); P.ell(fx + 5 * s * Math.sign(dx), fy + 2 * s, 13 * s, 6.5 * s, INK); }
  const ub = o.walk !== undefined ? 0 : bob * .6, lx = (o.lean || 0) * s, top = hipy - 122 * s + ub;
  P.rrect(x - 37 * s + lx * .3, top, x + 37 * s + lx * .3, hipy + 10 * s, 30 * s, hood, INK, 4 * s);
  const dk = "rgba(0,0,0,0.22)";
  P.rrect(x - 22 * s + lx * .3, hipy - 48 * s, x + 22 * s + lx * .3, hipy - 16 * s, 8 * s, null, dk, 3.5 * s);
  for (const e of [-1, 1]) P.line([[x + e * 11 * s + lx * .3, top + 12 * s], [x + e * 12 * s + lx * .3, top + 38 * s]], 3.5 * s, dk);
  const hands = {};
  for (const [dx, k] of [[31, "ar"], [-31, "al"]]) { const h = limb(x + dx * s + lx * .5, top + 22 * s, pose[k], 48, 45); P.circle(h[0], h[1], 9.5 * s, WHITE, INK, 3 * s); hands[k] = h; }
  const hx = x + lx, hy = top - 62 * s, r = 78 * s;
  P.circle(hx, hy, r, o.cold ? "#cde1ff" : WHITE, INK, 5 * s);
  if (o.blush) for (const e of [-1, 1]) P.ell(hx + e * 50 * s, hy + 30 * s, 14 * s, 8 * s, "#ff9696");
  const ey = hy + 6 * s, blink = (t % 3.3) < .1;
  for (const e of [-1, 1]) {
    const ex = hx + e * 27 * s;
    if (face === "dizzy") for (let k = 0; k < 3; k++) { const rr = (5 + k * 5) * s, a0 = (t * 500 + k * 120) % 360; P.arc(ex, ey, rr, rr, a0, a0 + 250, INK, 3 * s); }
    else if (face === "pain") P.line([[ex + e * 12 * s, ey - 9 * s], [ex - e * 10 * s, ey], [ex + e * 12 * s, ey + 9 * s]], 4.5 * s, INK);
    else if (o.closed || (o.wink && e === 1) || blink) P.arc(ex, ey + 5 * s, 14 * s, 11 * s, 200, 340, INK, 4.5 * s);
    else { const big = face === "shock", rx = (big ? 20 : 16) * s, ry = (big ? 25 : 20) * s;
      P.ell(ex, ey, rx, ry, WHITE, INK, 3.5 * s);
      const px = ex + look[0] * 6 * s, py = ey + look[1] * 8 * s; P.circle(px, py, (big ? 6 : 8.5) * s, INK); P.circle(px + 2.5 * s, py - 3 * s, 2.2 * s, WHITE);
      if (face === "tired" || face === "deadpan") P.chord(ex, ey, rx + 1, ry + 1, 180, 360, "#c8cdda", INK, 3 * s); }
    const [bi, bo] = BROW[face] || [0, 0], by = ey - 31 * s;
    P.line([[ex - e * 13 * s, by + bi * s], [ex + e * 13 * s, by + bo * s]], 5 * s, INK);
  }
  const mx = hx, my = hy + 44 * s;
  if (face === "happy" || face === "wink") P.arc(mx, my - 8 * s, 20 * s, 14 * s, 20, 160, INK, 4.5 * s);
  else if (face === "joy") { P.pie(mx, my - 10 * s, 26 * s, 24 * s, 0, 180, "#821928", INK, 4 * s); P.ell(mx, my + 7 * s, 10 * s, 5 * s, "#f06e78"); }
  else if (face === "shock") P.ell(mx, my + 2 * s, 13 * s, 17 * s, "#6e1423", INK, 3.5 * s);
  else if (face === "angry" || face === "sad") P.arc(mx, my + 8 * s, 18 * s, 11 * s, 200, 340, INK, 4.5 * s);
  else if (face === "worried" || face === "pain" || face === "dizzy") { const ch = o.cold ? 6 : 4, ph = o.cold ? Math.floor(t * 20) : 0;
    P.line([...Array(7)].map((_, i) => [mx - 18 * s + i * 6 * s, my + ((i + ph) % 2 ? ch : -ch) * s]), 4 * s, INK); }
  else if (face === "sip") P.circle(mx, my, 6 * s, "#6e1423", INK, 3 * s);
  else P.line([[mx - 12 * s, my], [mx + 12 * s, my + s]], 4.5 * s, INK);
  if (o.sweat) [-1, 1, -1].forEach((e, i) => { const k = (t * 1.1 + i * .37) % 1; P.drop(hx + e * (r + 8 * s), hy - 25 * s + k * 90 * s, 8 * s, "#5ab4ff"); });
  P.chord(hx, hy - 22 * s, 80 * s, 80 * s, 198, 342, hat, INK, 4 * s);
  P.rrect(hx - 78 * s, hy - 60 * s, hx + 78 * s, hy - 40 * s, 9 * s, "#1e4fa9", INK, 3.5 * s);
  P.circle(hx, hy - 104 * s, 15 * s, WHITE, INK, 3.5 * s);
  P.drop(hx, hy - 74 * s, 8 * s, "#a0dcff");
  return { head: [hx, hy], r, ar: hands.ar, al: hands.al, s, P };
}

// ------------------------------------------------------------------ canvas textures for signs and grounds
export function textTexture(lines, { w = 512, h = 256, bg = "#faf8f0", fg = INK, size = 80, border = 10 } = {}) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const c = cv.getContext("2d"), P = pen(c);
  P.rrect(border / 2, border / 2, w - border / 2, h - border / 2, 24, bg, INK, border);
  lines.forEach((ln, i) => P.text(w / 2, h * (i + .5) / lines.length, ln, size, fg));
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function crackTexture(base, line, seed = 1, size = 1024, n = 60) {
  const cv = document.createElement("canvas"); cv.width = cv.height = size; const c = cv.getContext("2d"), r = rng(seed);
  c.fillStyle = base; c.fillRect(0, 0, size, size); c.strokeStyle = line; c.lineWidth = 4; c.lineCap = "round";
  for (let i = 0; i < n; i++) { let x = r() * size, y = r() * size; c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += (r() - .5) * 90; y += (r() - .5) * 90; c.lineTo(x, y); } c.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function sign(lines, w = 1.4, h = 0.7, opts = {}) {
  const g = new THREE.Group();
  const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), [toon("#ddd"), toon("#ddd"), toon("#ddd"), toon("#ddd"),
    new THREE.MeshBasicMaterial({ map: textTexture(lines, opts) }), toon("#ddd")]);
  ink(board); board.position.y = 1.4 + h / 2; g.add(board);
  g.add(at(cyl(.05, .05, 1.45, "#7a5a3c"), 0, .72, -0.05)); return g;
}

// ------------------------------------------------------------------ overlays (DOM): captions, chip, button
export function overlays(root) {
  const css = document.createElement("style");
  css.textContent = `#cap{position:absolute;left:0;right:0;top:1270px;text-align:center;font:900 104px/1 Inter;color:#fff;
    -webkit-text-stroke:22px #16161e;paint-order:stroke fill;letter-spacing:-1px;will-change:transform}
    #chip{position:absolute;top:222px;left:50%;transform:translateX(-50%);background:#16161e;color:#fff;font:900 46px/80px Inter;
    padding:0 36px 0 66px;border-radius:40px;white-space:nowrap}
    #chip:before{content:"";position:absolute;left:30px;top:24px;width:22px;height:22px;background:#46a0ff;border-radius:50% 0 50% 50%;transform:rotate(-45deg)}
    #btn{position:absolute;top:488px;left:50%;background:#e61e2d;color:#fff;font:900 62px/144px Inter;padding:0 60px;border-radius:72px;
    border:6px solid #16161e;white-space:nowrap}
    #count{position:absolute;left:0;right:0;top:330px;text-align:center;font:900 112px/1 Inter;color:#46e07a;
    -webkit-text-stroke:20px #16161e;paint-order:stroke fill;letter-spacing:-2px}
    #vig{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse 75% 70% at 50% 50%,rgba(0,0,0,0) 55%,rgba(0,0,0,.28) 100%)}`;
  document.head.appendChild(css);
  const mk = (id, txt = "") => { const d = document.createElement("div"); d.id = id; d.textContent = txt; root.appendChild(d); return d; };
  const vig = mk("vig"), chip = mk("chip"), cap = mk("cap"), btn = mk("btn", "FOLLOW FOR MORE"), count = mk("count");
  return {
    set(t, TL, button, counter) {
      if (counter != null) { count.textContent = counter; count.style.display = ""; } else count.style.display = "none";
      const w = TL.words.find((w) => t >= w.start && t < w.end);
      if (w) { const k = eout((t - w.start) / 0.07); cap.textContent = w.word; cap.style.color = w.hi ? "#ffdc28" : "#fff"; cap.style.transform = `scale(${lerp(.82, 1, k)})`; cap.style.display = ""; }
      else cap.style.display = "none";
      const line = TL.lines.find((l) => t >= l.start && t < l.start + l.dur);
      if (line && line.chip) { chip.textContent = line.chip; chip.style.display = ""; } else chip.style.display = "none";
      if (button > 0) { btn.style.display = ""; btn.style.transform = `translateX(-50%) scale(${button * (1 + .05 * Math.sin(t * 8))})`; } else btn.style.display = "none";
    },
  };
}

// ------------------------------------------------------------------ the shot runner
export function run({ studio, TL, SHOTS, sets, ui }) {
  // SHOTS[name] = {set, light, cam(p,t,shot) -> {pos,look,fov,roll}, act(p,t,shot), shake:[[t0,amp,decay]], button(p)}
  const render = (t) => {
    t = clamp(t, 0, TL.total - 1e-4);
    const sh = TL.shots.find((s) => t >= s.start && t < s.start + s.dur) || TL.shots[TL.shots.length - 1];
    const S = SHOTS[sh.name], lt = t - sh.start, p = clamp(lt / sh.dur), ctx = { lt, dur: sh.dur, t };
    for (const [k, g] of Object.entries(sets)) g.visible = k === S.set;
    studio.light(typeof S.light === "function" ? S.light(p, lt) : typeof S.light === "string" ? LIGHTS[S.light] : S.light);
    if (S.act) S.act(p, lt, ctx);
    const k = S.cam(p, lt, ctx);
    for (const [t0, amp, dec] of S.shake || []) { const at0 = t0 * sh.dur; if (lt >= at0) { const a = amp * Math.exp(-(lt - at0) * dec);
      k.pos = [k.pos[0] + a * Math.sin(lt * 83), k.pos[1] + a * Math.cos(lt * 71), k.pos[2]]; k.roll = (k.roll || 0) + a * 20 * Math.sin(lt * 57); } }
    studio.cam(k);
    studio.scene.traverse((o) => { if (o.userData.card && o.visible) o.userData.card.face(studio.camera); });
    studio.renderer.render(studio.scene, studio.camera);
    ui.set(t, TL, S.button ? S.button(p) : 0, S.count ? S.count(p, lt) : null);
  };
  window.__yt_render = render;   // index.html registers the hf-seek listener synchronously and calls this
  render(0);
}
export function camKeys(p, a, b, e = ease) { const q = e(p); return { pos: lerp3(a.pos, b.pos, q), look: lerp3(a.look, b.look, q), fov: lerp(a.fov || 38, b.fov || 38, q), roll: lerp(a.roll || 0, b.roll || 0, q) }; }

// ------------------------------------------------------------------ common set pieces
export const ground = (w, d, c, o) => { const m = plane(w, d, c, o); m.rotation.x = -Math.PI / 2; return m; };
export const glow = (r, c, op = 1) => new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), new THREE.MeshBasicMaterial({ color: c, fog: false, transparent: op < 1, opacity: op }));
export function stars(n = 900, seed = 7) {
  const r = rng(seed), pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * Math.PI * 2, k = Math.sqrt(1 - u * u); pos.set([500 * k * Math.cos(a), 500 * Math.abs(u) + 20, 500 * k * Math.sin(a)], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ color: "#ffffff", size: 3, sizeAttenuation: false, fog: false }));
}
export const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
// flutter: falling or thrown flat pieces (bills, paper, confetti, leaves). State is a pure function of t.
//   rain:  f(t, {center:[x,y,z], area:[w,d], top, floor, life, seed, rate})   loops forever
//   burst: f(t, {origin:[x,y,z], vel:[vx,vy,vz], spread, life, seed, gravity})  t = time since the throw
export function flutter(parent, n, map, w = .34, h = .16) {
  const mat = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }), geo = new THREE.PlaneGeometry(w, h);
  const ms = [...Array(n)].map(() => { const m = new THREE.Mesh(geo, mat); m.visible = false; parent.add(m); return m; });
  return (t, o = {}) => {
    const R = rng(o.seed || 1), life = o.life || 2.5, rate = o.rate ?? 1;
    ms.forEach((m) => {
      const a1 = R(), a2 = R(), a3 = R(), a4 = R(), a5 = R(), keep = R() < rate;
      if (!keep || t < 0) { m.visible = false; return; }
      let a, x, y, z;
      if (o.origin) {
        a = t - a4 * (o.stagger || 0); if (a < 0 || a > life) { m.visible = false; return; }
        const sp = o.spread || 2, v = o.vel || [0, 3, 0];
        x = o.origin[0] + (v[0] + (a1 - .5) * sp) * a; z = o.origin[2] + (v[2] + (a2 - .5) * sp) * a;
        y = Math.max(o.floor ?? 0, o.origin[1] + (v[1] + a3 * sp * .5) * a - (o.gravity ?? 3) * a * a / 2);
      } else {
        const [cx, cy, cz] = o.center || [0, 0, 0], [aw, ad] = o.area || [6, 6], top = o.top ?? 6, floor = o.floor ?? 0;
        a = ((t + a4 * life) % life) / life;
        x = cx + (a1 - .5) * aw + .25 * Math.sin(a * 9 + a5 * 6); z = cz + (a2 - .5) * ad; y = cy + top - (top - floor) * a;
      }
      m.visible = true; m.position.set(x, y, z); m.rotation.set(a * (3 + a3 * 6), a * (2 + a5 * 5), a * (1 + a1 * 4));
    });
  };
}
export function billTexture() {
  const cv = document.createElement("canvas"); cv.width = 128; cv.height = 60; const c = cv.getContext("2d"), P = pen(c);
  P.rrect(2, 2, 126, 58, 6, "#7fc77a", "#2f6b33", 4); P.ell(64, 30, 17, 20, "#cfeccc", "#2f6b33", 3); P.text(64, 31, "$", 26, "#2f6b33");
  P.text(18, 16, "1", 16, "#2f6b33"); P.text(110, 46, "1", 16, "#2f6b33");
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function drawBill(ctx, x, y, s, rot = 0) {
  const P = pen(ctx); ctx.save(); ctx.translate(x, y); ctx.rotate(rot * Math.PI / 180);
  P.rrect(-30 * s, -14 * s, 30 * s, 14 * s, 3 * s, "#7fc77a", INK, 3 * s); P.ell(0, 0, 8 * s, 9 * s, "#cfeccc", "#2f6b33", 2 * s);
  P.text(0, 1, "$", 12 * s, "#2f6b33"); ctx.restore();
}

// ------------------------------------------------------------------ rich backgrounds: textured surfaces, light shafts, clutter
// Pattern textures are near-white detail, so the material colour tints them: surf("brick") on "#c0504d" = red brick.
const _surf = {};
export function surf(kind, rx = 1, ry = 1) {
  let base = _surf[kind];
  if (!base) {
    const S = 256, cv = document.createElement("canvas"); cv.width = cv.height = S; const c = cv.getContext("2d"), r = rng(kind.length * 977 + kind.charCodeAt(0));
    const fill = (x, y, w, h, col, a = 1) => { c.globalAlpha = a; c.fillStyle = col; c.fillRect(x, y, w, h); };
    const line = (pts, w, col, a) => { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
    const tone = (lo) => { const v = Math.round(lo + r() * (255 - lo)); return `rgb(${v},${v},${v})`; };
    fill(0, 0, S, S, "#ffffff");
    if (kind === "grass") { fill(0, 0, S, S, "#e4e4e4"); for (let i = 0; i < 2600; i++) { const x = r() * S, y = r() * S, l = 4 + r() * 8; line([[x, y], [x + (r() - .5) * 3, y - l]], 1.6, r() < .55 ? "#000" : "#fff", .07 + r() * .08); } }
    else if (kind === "planks") { for (let b = 0; b < 8; b++) { const y = b * 32; fill(0, y, S, 32, tone(205));
        for (let k = 0; k < 5; k++) { const yy = y + 4 + r() * 24; line([[0, yy], [S / 2, yy + (r() - .5) * 4], [S, yy]], 1, "#000", .09); }
        fill(0, y + 30, S, 2, "#000", .45); const jx = r() * S; fill(jx, y, 2, 32, "#000", .4); } }
    else if (kind === "brick") { fill(0, 0, S, S, "#f4f4f4"); for (let row = 0; row < 8; row++) for (let k = -1; k < 4; k++) { const x = k * 64 + (row % 2) * 32 + 3, y = row * 32 + 3;
        fill(x, y, 58, 26, tone(185)); fill(x, y + 22, 58, 4, "#000", .14); fill(x, y, 58, 3, "#fff", .25); } }
    else if (kind === "tiles") { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) fill(i * 64, j * 64, 64, 64, tone(232));
      for (let k = 0; k <= 4; k++) { fill(k * 64 - 1.5, 0, 3, S, "#000", .22); fill(0, k * 64 - 1.5, S, 3, "#000", .22); } }
    else if (kind === "asphalt") { fill(0, 0, S, S, "#d8d8d8"); for (let i = 0; i < 7000; i++) fill(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2, r() < .5 ? "#000" : "#fff", .12 + r() * .2);
      for (let k = 0; k < 4; k++) { let x = r() * S, y = r() * S; const p = [[x, y]]; for (let s = 0; s < 5; s++) p.push([x += (r() - .5) * 40, y += (r() - .5) * 40]); line(p, 1.5, "#000", .25); } }
    else if (kind === "sand") { for (let i = 0; i < 3500; i++) fill(r() * S, r() * S, 1.5, 1.5, r() < .5 ? "#000" : "#fff", .1 + r() * .12);
      for (let k = 0; k < 10; k++) { const y0 = r() * S, p = []; for (let x = 0; x <= S; x += 16) p.push([x, y0 + 5 * Math.sin(x / 30 + k)]); line(p, 3, "#000", .06); } }
    else if (kind === "rock") { fill(0, 0, S, S, "#e6e6e6"); for (let i = 0; i < 70; i++) { c.globalAlpha = .1 + r() * .1; c.fillStyle = r() < .5 ? "#000" : "#fff"; c.beginPath(); c.arc(r() * S, r() * S, 8 + r() * 36, 0, 7); c.fill(); }
      for (let k = 0; k < 9; k++) { let x = r() * S, y = r() * S; const p = [[x, y]]; for (let s = 0; s < 6; s++) p.push([x += (r() - .5) * 50, y += r() * 30]); line(p, 2, "#000", .35); } }
    else if (kind === "wallpaper") { for (let x = 0; x < S; x += 32) fill(x, 0, 16, S, "#000", .05); for (let y = 16; y < S; y += 32) for (let x = 24; x < S; x += 32) fill(x - 3, y - 3, 6, 6, "#000", .08); }
    else if (kind === "carpet") { for (let i = 0; i < 9000; i++) fill(r() * S, r() * S, 1.5, 1.5, r() < .5 ? "#000" : "#fff", .1 + r() * .12); }
    else { for (let i = 0; i < 30; i++) { c.globalAlpha = .012; c.fillStyle = "#000"; c.beginPath(); c.arc(r() * S, r() * S, 20 + r() * 60, 0, 7); c.fill(); }   // plaster
      for (let i = 0; i < 2500; i++) fill(r() * S, r() * S, 1.2, 1.2, "#000", .06); }
    base = _surf[kind] = new THREE.CanvasTexture(cv); base.colorSpace = THREE.SRGBColorSpace; base.wrapS = base.wrapT = THREE.RepeatWrapping; base.anisotropy = 8;
  }
  const t = base.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return t;
}
// skin: a textured floor (default) or wall (o.wall) laid just over an existing surface. tile = metres per pattern repeat.
export function skin(kind, c, w, d, { x = 0, y = .006, z = 0, wall = false, tile = 2 } = {}) {
  const m = plane(w, d, c, { map: surf(kind, w / tile, d / tile) });
  if (!wall) m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); return m;
}
let _beamA;
export function beam(rt, rb, h, c = "#fff6d0", op = .2) {   // volumetric light shaft, top at the origin
  if (!_beamA) { const cv = document.createElement("canvas"); cv.width = 4; cv.height = 128; const g = cv.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, "#fff"); gr.addColorStop(1, "#000"); g.fillStyle = gr; g.fillRect(0, 0, 4, 128); _beamA = new THREE.CanvasTexture(cv); }
  const g = new THREE.CylinderGeometry(rt, rb, h, 24, 1, true); g.translate(0, -h / 2, 0);
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, alphaMap: _beamA, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
}
// scatter: n instanced copies of geo over area [x0,x1,z0,z1], skipping the action zone `avoid` (same shape)
export function scatter(geo, color, n, area, { avoid, seed = 1, s = [.7, 1.3], y = 0 } = {}) {
  const im = new THREE.InstancedMesh(geo, toon(color), n), r = rng(seed), o = new THREE.Object3D(); let k = 0;
  for (let i = 0; i < n * 4 && k < n; i++) { const x = lerp(area[0], area[1], r()), z = lerp(area[2], area[3], r());
    if (avoid && x > avoid[0] && x < avoid[1] && z > avoid[2] && z < avoid[3]) continue;
    o.position.set(x, y, z); o.rotation.set(0, r() * 6.28, 0); o.scale.setScalar(lerp(s[0], s[1], r())); o.updateMatrix(); im.setMatrixAt(k++, o.matrix); }
  im.count = k; return im;
}
const _tuft = (() => { const g = new THREE.ConeGeometry(.05, .32, 4); g.translate(0, .16, 0); return g; })();
export const tufts = (c, n, area, o) => scatter(_tuft, c, n, area, o);
export function flowers(n, area, o = {}) { const g = new THREE.Group(), cols = o.colors || ["#ff6b8b", "#ffd23f", "#ffffff", "#c77dff"];
  const stem = new THREE.CylinderGeometry(.012, .012, .3, 4); stem.translate(0, .15, 0); const head = new THREE.SphereGeometry(.06, 8, 6); head.translate(0, .31, 0);
  const h = scatter(head, "#ffffff", n, area, o), c = new THREE.Color(); for (let i = 0; i < h.count; i++) h.setColorAt(i, c.set(cols[i % cols.length]));
  g.add(scatter(stem, "#2f8a3a", n, area, o), h); return g; }
export const pebbles = (c, n, area, o) => scatter(new THREE.DodecahedronGeometry(.12, 0).scale(1, .5, 1), c, n, area, o);
export function bush(seed = 1, s = 1, c = "#3f9e4a") { const g = new THREE.Group(), r = rng(seed);
  for (let i = 0; i < 4; i++) g.add(at(ball((.45 + r() * .25) * s, i % 2 ? c : col(c, "#000", .15).getStyle()), (r() - .5) * .9 * s, (.35 + r() * .25) * s, (r() - .5) * .5 * s)); return g; }
export function cloud(seed = 1, s = 1) { const g = new THREE.Group(), r = rng(seed);
  for (let i = 0; i < 5; i++) g.add(at(mesh(new THREE.SphereGeometry((2 + r() * 1.5) * s, 20, 12), new THREE.MeshBasicMaterial({ color: i % 2 ? "#ffffff" : "#f1f5fb" }), { outline: false }), (i - 2) * 2.2 * s, r() * 1.2 * s, (r() - .5) * s)); return g; }
export function lampPost(h = 3.4, c = "#ffe6a0", on = false) { const g = new THREE.Group(), head = glow(.18, c); g.add(at(cyl(.06, .09, h, "#2b2e36"), 0, h / 2, 0), at(box(.5, .08, .08, "#2b2e36"), .2, h, 0), at(head, .4, h - .12, 0));
  const b = beam(.15, 1.4, h, c, .18); b.position.set(.4, h - .12, 0); g.add(b); g.userData.set = (v) => { b.visible = v; head.material.color.set(v ? c : "#c9c9c9"); }; g.userData.set(on); return g; }
export function tube(len = 2, c = "#f4fbff", op = .16, h = 4) { const g = new THREE.Group(); g.add(box(len, .08, .25, "#d8dde4"), at(new THREE.Mesh(new THREE.BoxGeometry(len * .95, .02, .18), new THREE.MeshBasicMaterial({ color: c })), 0, -.05, 0));
  const b = beam(.2, 1.4, h, c, op); b.scale.x = len / .4 * .5; b.position.y = -.06; g.add(b); return g; }
export function stringLights(a, b, n = 14, sag = .5, cols = ["#ffd878", "#ff9a5a", "#fff1c0"]) { const g = new THREE.Group(), pts = [];
  for (let i = 0; i <= n; i++) { const k = i / n, p = lerp3(a, b, k); p[1] -= sag * 4 * k * (1 - k); pts.push(new THREE.Vector3(...p)); if (i && i < n) g.add(at(glow(.07, cols[i % cols.length]), ...p)); }
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: "#2b2e36" }))); return g; }
export function frame(w, h, c = "#ffffff", art = "#7fb2e5") { const g = new THREE.Group(); g.add(box(w, h, .06, "#5a3d2b"), at(box(w * .82, h * .82, .02, c, { outline: false }), 0, 0, .035));
  g.add(at(new THREE.Mesh(new THREE.CircleGeometry(Math.min(w, h) * .25, 20), new THREE.MeshBasicMaterial({ color: art })), 0, 0, .05)); return g; }
export function shelf(w = 1.6, seed = 1) { const g = new THREE.Group(), r = rng(seed); g.add(box(w, .06, .3, "#8a5a3c"));
  for (let x = -w / 2 + .1; x < w / 2 - .1; x += .09 + r() * .04) { const h = .22 + r() * .14; g.add(at(box(.07, h, .22, ["#e64a3c", "#3d7fd6", "#ffd23f", "#2fb39a", "#8e5bd6"][Math.floor(r() * 5)], { outline: false }), x, .03 + h / 2, 0)); } return g; }

// kit: one call dresses a whole setting on top of an existing set (same coordinates as the episodes' sets)
export const kit = {
  park(g, { grass = "#7cc46a", area = [-25, 25, -30, 8], avoid = [-4.5, 4, -3.5, 3], seed = 1, hills = true, base } = {}) {
    const dark = col(grass, "#123d12", .35).getStyle(), r = rng(seed), tf = tufts(dark, 1400, area, { seed, s: [.45, .85] });
    if (base) { base.material.map = surf("grass", 240, 240); base.material.needsUpdate = true; } else g.add(skin("grass", grass, 160, 120, { z: -40, tile: 2.5 }));
    g.add(tf, flowers(160, area, { avoid, seed: seed + 1 }), pebbles("#b8b0a2", 70, area, { avoid, seed: seed + 2 }));
    for (let i = 0; i < 9; i++) g.add(at(bush(seed + i, .8 + r() * .7), (r() - .5) * 40, 0, -6 - r() * 22));
    if (hills) [[-60, -150, 40], [10, -170, 55], [70, -140, 38]].forEach(([x, z, s], i) => { const h = ball(s, ["#6fb85a", "#5fa94e", "#7cc46a"][i], { outline: false }); h.scale.y = .35; g.add(at(h, x, -2, z)); });
    [[-30, 45, -190, 1.6], [25, 52, -230, 2], [70, 40, -180, 1.4], [-80, 48, -220, 1.8]].forEach(([x, y, z, s], i) => g.add(at(cloud(seed + 20 + i, s), x, y, z)));
    return tf;
  },
  room(g, { floor = "#c98f5a", wall = "#f1dfc0", wallZ = -3.05, frames = [[-2.6, 3.2], [4.4, 3.1]], shelfAt = [4.4, 2.1], rug, floorTex = "planks", ftile = 2.4 } = {}) {
    g.add(skin(floorTex, floor, 40, 40, { tile: ftile }), skin("wallpaper", wall, 40, 12, { wall: true, y: 6, z: wallZ + .01, tile: 1.2 }), at(box(40, .25, .06, "#ffffff"), 0, .125, wallZ + .03));
    frames.forEach(([x, y], i) => g.add(at(frame(.8 + i * .2, 1.0, "#fff8ee", ["#7fb2e5", "#f2a65a", "#6cc04a"][i % 3]), x, y, wallZ + .04)));
    if (shelfAt) g.add(at(shelf(1.6, 3), shelfAt[0], shelfAt[1], wallZ + .16));
    if (rug) g.add(skin("carpet", rug[2], rug[3], rug[4], { x: rug[0], z: rug[1], y: .03, tile: .8 }));
  },
  street(g, { roadZ = 3, walkZ = -.4, x0 = -60, x1 = 60, seed = 3 } = {}) {
    g.add(skin("asphalt", "#4b4f58", 800, 8, { z: roadZ, y: .012, tile: 3 }), skin("tiles", "#c9c9c9", 800, 3, { z: walkZ, y: .206, tile: 1 }));
    const lamps = []; for (let x = x0; x <= x1; x += 14) { const l = lampPost(); lamps.push(l); g.add(at(l, x, .2, walkZ - 1.2)); }
    return lamps;
  },
  indoor(g, { floor = "tiles", fc = "#dcdcd6", wall = "#eef0e6", wallZ = -4.05, tubes = [-3, 3], ceil = 4.6, tile = 1.2 } = {}) {
    g.add(skin(floor, fc, 40, 40, { tile }), skin("plaster", wall, 40, 12, { wall: true, y: 6, z: wallZ + .01, tile: 3 }), at(box(40, .2, .06, "#b9bec6"), 0, .1, wallZ + .03));
    tubes.forEach((x) => g.add(at(tube(2.2, "#f4fbff", .14, ceil), x, ceil, wallZ + 2)));
  },
};
