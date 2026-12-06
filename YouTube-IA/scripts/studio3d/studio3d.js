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
