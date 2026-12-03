// Hero: the 3D head (assets/head.glb) drawn as coloured ASCII, facing forward, over a dim
// black-and-white ASCII field and twinkling ASCII stars.
// The face stays still (rendered once per resize); the eyes follow the pointer and blink,
// characters near the pointer scramble, and the first hover pops a typed greeting.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const hero = document.querySelector(".hero");
const out = document.getElementById("ascii");
const ctx = out.getContext("2d");

const BG = "#0b0b0c";             // page background
const RAMP = " .:-=+*o%#&@";      // head: dark -> bright
const GLITCH = "WXM&%$#@o*+=";    // letters that flicker through the head / near the pointer
const FIELD = ".:-=+*";           // dim background characters
const STARS = "+.*+.+";
const GREETING = ["hey, i'm akhil :)", "i build fast, sharp software."];
const ACCENT = "#c8ff3d";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

// --- 3D: one still, front-facing render per resize ---
const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
scene.add(new THREE.HemisphereLight(0xffffff, 0x6b5a4a, 2.6));
const key = new THREE.DirectionalLight(0xffffff, 2.2);
key.position.set(2, 3, 4);
scene.add(key);
let model = null;
new GLTFLoader().load("assets/head.glb", ({ scene: m }) => {
  m.traverse((o) => { if (o.isMesh) { o.material.flatShading = true; o.material.side = THREE.DoubleSide; } });
  const box = new THREE.Box3().setFromObject(m);
  m.position.sub(box.getCenter(new THREE.Vector3()));
  const g = new THREE.Group();
  g.scale.setScalar(1.75 / box.getSize(new THREE.Vector3()).y);
  g.add(m);
  scene.add(g);
  model = g;
  build();
});

// --- layout + prebuilt layers ---
let dpr, cols, rows, cw, ch, bgLayer, bgx, headLayer;
let cells = [], cellAt = new Map(), blocked = new Set(), stars = [], eyes = [], box = null;

function layer() {
  const c = document.createElement("canvas");
  c.width = out.width; c.height = out.height;
  const x = c.getContext("2d");
  x.font = ctx.font; x.textBaseline = "top";
  return [c, x];
}
function paint(x, c, r, glyph, color) { // opaque cell: background, then glyph
  x.fillStyle = BG; x.fillRect(c * cw, r * ch, cw + 1, ch + 1);
  x.fillStyle = color; x.fillText(glyph, c * cw, r * ch);
}

function build() {
  dpr = Math.min(devicePixelRatio, 2);
  const W = hero.clientWidth, H = hero.clientHeight;
  out.width = W * dpr; out.height = H * dpr;
  const fs = Math.max(8, Math.min(16, Math.round(H / 72)));
  ctx.font = `${fs * dpr}px "JetBrains Mono", monospace`;
  ctx.textBaseline = "top";
  cw = ctx.measureText("M").width; ch = fs * dpr * 1.05;
  cols = Math.ceil(out.width / cw); rows = Math.ceil(out.height / ch);
  camera.aspect = (cols * cw) / (rows * ch); // cells aren't square
  camera.position.set(0, 0, 5 * Math.max(1, 0.85 / camera.aspect)); // phones: back off so it fits the width
  camera.updateProjectionMatrix();

  // head cells from a single offscreen render (one pixel per character cell)
  cells = []; cellAt = new Map(); blocked = new Set(); eyes = []; box = null;
  if (model) {
    const rt = new THREE.WebGLRenderTarget(cols, rows);
    rt.texture.colorSpace = THREE.SRGBColorSpace;
    renderer.setRenderTarget(rt);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
    const buf = new Uint8Array(cols * rows * 4);
    renderer.readRenderTargetPixels(rt, 0, 0, cols, rows, buf);
    rt.dispose();
    let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = ((rows - 1 - r) * cols + c) * 4; // render target rows are bottom-up
        if (buf[i + 3] < 128) continue;
        const raw = [buf[i], buf[i + 1], buf[i + 2]];
        const lum = (0.3 * raw[0] + 0.59 * raw[1] + 0.11 * raw[2]) / 255;
        // boost dark tones (hair) so they read on the dark background, push saturation
        const m = Math.max(...raw, 1), k = Math.min(4, Math.max(1.25, 200 / m)), gray = (raw[0] + raw[1] + raw[2]) / 3;
        const [R8, G8, B8] = raw.map((v) => Math.min(255, (gray + (v - gray) * 1.6) * k) | 0);
        const cell = { c, r, raw, color: `rgb(${R8},${G8},${B8})`, glyph: RAMP[1 + Math.min(RAMP.length - 2, (lum * (RAMP.length - 1)) | 0)] };
        cells.push(cell); cellAt.set(r * cols + c, cell); blocked.add(r * cols + c);
        x0 = Math.min(x0, c); x1 = Math.max(x1, c); y0 = Math.min(y0, r); y1 = Math.max(y1, r);
      }
    }
    if (cells.length) { box = { x0, x1, y0, y1, w: x1 - x0, h: y1 - y0 }; eyes = findEyes(); }
  }

  stars = Array.from({ length: Math.round(cols * rows * 0.014) }, () => ({
    c: (Math.random() * cols) | 0, r: (Math.random() * rows) | 0,
    ch: STARS[(Math.random() * STARS.length) | 0], ph: Math.random() * 6.28, sp: 0.6 + Math.random() * 2,
  })).filter((s) => !blocked.has(s.r * cols + s.c));
  stars.forEach((s) => blocked.add(s.r * cols + s.c));

  // dim black & white field: soft waves of characters, low opacity
  [bgLayer, bgx] = layer();
  bgx.fillStyle = BG; bgx.fillRect(0, 0, out.width, out.height);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) fieldCell(c, r);

  // the head, prebuilt
  let hx;
  [headLayer, hx] = layer();
  for (const cl of cells) paint(hx, cl.c, cl.r, cl.glyph, cl.color);
}

function fieldCell(c, r) {
  if (blocked.has(r * cols + c)) return;
  const v = 0.5 + 0.5 * Math.sin(c * 0.19 + Math.sin(r * 0.15) * 2.2) * Math.cos(r * 0.11 - c * 0.04);
  bgx.fillStyle = BG; bgx.fillRect(c * cw, r * ch, cw + 1, ch + 1);
  if (Math.random() < 0.3) return; // gaps keep it airy
  bgx.fillStyle = `rgba(205,210,220,${(0.05 + 0.13 * v).toFixed(3)})`;
  bgx.fillText(FIELD[Math.min(FIELD.length - 1, (v * FIELD.length) | 0)], c * cw, r * ch);
}

// Eyes: the brightest, least-coloured cells (eye whites) in the eye band of the face, one cluster per side.
function findEyes() {
  const { x0, y0, w, h } = box, mid = x0 + w / 2, sides = [[], []];
  for (const cl of cells) {
    if (cl.r < y0 + h * 0.25 || cl.r > y0 + h * 0.5) continue;
    const mx = Math.max(...cl.raw), mn = Math.min(...cl.raw);
    if (mn > 110 && mx - mn < 60) sides[cl.c < mid ? 0 : 1].push(cl);
  }
  const fallback = [[0.36, 0.4], [0.64, 0.4]];
  return sides.map((s, i) => {
    const cx = s.length ? s.reduce((a, cl) => a + cl.c, 0) / s.length : x0 + w * fallback[i][0];
    const cy = s.length ? s.reduce((a, cl) => a + cl.r, 0) / s.length : y0 + h * fallback[i][1];
    return { cx, cy, rx: Math.max(3, w * 0.09), ry: Math.max(1, h * 0.03), ox: 0, oy: 0 };
  });
}

// --- interaction ---
const ptr = { x: -1, y: -1, at: -1e9 };
let greetAt = null;
function onPointer(e) {
  const b = out.getBoundingClientRect();
  ptr.x = e.clientX - b.left; ptr.y = e.clientY - b.top; ptr.at = performance.now();
  if (greetAt === null) greetAt = performance.now() / 1000 + 0.15; // first hover: say hi
}
hero.addEventListener("pointermove", onPointer);
hero.addEventListener("pointerdown", onPointer);
hero.addEventListener("pointerleave", () => { ptr.at = -1e9; });

let visible = true, raf = 0;
new IntersectionObserver(([e]) => {
  visible = e.isIntersecting;
  if (visible && !raf) raf = requestAnimationFrame(frame);
}).observe(hero);
let lastW = 0, lastH = 0;
new ResizeObserver(() => {
  if (hero.clientWidth === lastW && hero.clientHeight === lastH) return;
  lastW = hero.clientWidth; lastH = hero.clientHeight;
  build();
}).observe(hero);

function frame(now) {
  raf = 0;
  if (!visible || !bgLayer) { if (visible) raf = requestAnimationFrame(frame); return; }
  const t = now / 1000, active = now - ptr.at < 2500;
  const pc = (ptr.x * dpr) / cw, pr = (ptr.y * dpr) / ch;

  // background field: a few cells change each frame
  if (!reduce) for (let k = 0; k < 30; k++) fieldCell((Math.random() * cols) | 0, (Math.random() * rows) | 0);
  ctx.drawImage(bgLayer, 0, 0);

  for (const s of stars) {
    const near = active ? Math.max(0, 1 - Math.hypot(s.c - pc, (s.r - pr) * 2) / 21) : 0;
    const a = reduce ? 0.5 : 0.2 + 0.7 * Math.max(0, Math.sin(t * s.sp + s.ph)) ** 3;
    ctx.fillStyle = `rgba(235,240,255,${Math.min(1, a + near)})`;
    ctx.fillText(s.ch, s.c * cw, s.r * ch);
  }

  if (box) {
    ctx.drawImage(headLayer, 0, 0);
    // flicker: a few random letters through the face
    if (!reduce) for (let k = 0; k < cells.length * 0.012; k++) {
      const cl = cells[(Math.random() * cells.length) | 0];
      paint(ctx, cl.c, cl.r, GLITCH[(Math.random() * GLITCH.length) | 0], cl.color);
    }
    // pointer ripple: scramble + glow
    if (active) {
      const R = 6;
      for (let r = Math.floor(pr - R / 2); r <= pr + R / 2; r++) {
        for (let c = Math.floor(pc - R); c <= pc + R; c++) {
          const cl = cellAt.get(r * cols + c), d = Math.hypot(c - pc, (r - pr) * 2);
          if (!cl || d >= R) continue;
          const g = 1 - d / R, [a, b, e] = cl.raw.map((v) => (Math.min(255, v * 1.8) + (255 - Math.min(255, v * 1.8)) * g) | 0);
          paint(ctx, c, r, GLITCH[((t * 20 + c + r) | 0) % GLITCH.length], `rgb(${a},${b},${e})`);
        }
      }
    }
    drawEyes(t, active, pc, pr);
  }
  if (greetAt !== null && t > greetAt) drawGreeting(t - greetAt, t);
  raf = requestAnimationFrame(frame);
}

function drawEyes(t, active, pc, pr) {
  const blink = !reduce && t % 4.2 < 0.14;
  for (const e of eyes) {
    // pupil target: toward the pointer, limited to the eye; rest = straight ahead
    let tx = 0, ty = 0;
    if (active) {
      const dx = pc - e.cx, dy = (pr - e.cy) * 2, len = Math.hypot(dx, dy) || 1, k = Math.min(1, len / 20);
      tx = (dx / len) * k * (e.rx - 2); ty = (dy / len) * k * Math.max(0, e.ry - 0.5);
    }
    e.ox += (tx - e.ox) * 0.25; e.oy += (ty - e.oy) * 0.25;
    const px = e.cx + e.ox, py = e.cy + e.oy;
    for (let r = Math.round(e.cy - e.ry); r <= Math.round(e.cy + e.ry); r++) {
      for (let c = Math.round(e.cx - e.rx); c <= Math.round(e.cx + e.rx); c++) {
        if (((c - e.cx) / e.rx) ** 2 + ((r - e.cy) / e.ry) ** 2 > 1.05) continue;
        const skin = cellAt.get(r * cols + c)?.color || "#7a5a44";
        if (blink) { paint(ctx, c, r, r === Math.round(e.cy) ? "-" : " ", skin); continue; }
        // white, brown iris ring, dark pupil hole (cells are ~2x taller than wide)
        const d = Math.hypot(c - px, (r - py) * 2);
        if (d < 1) paint(ctx, c, r, " ", BG);
        else if (d < 2.2) paint(ctx, c, r, "@", "#9a6438");
        else paint(ctx, c, r, "#", "#ece6dc");
      }
    }
  }
}

// ASCII speech bubble next to the face, typed out
function drawGreeting(el, t) {
  const n = reduce ? 1e9 : Math.floor(el * 32);
  const w = Math.max(...GREETING.map((s) => s.length)) + 4, h = GREETING.length + 2;
  let bx, by, tail;
  if (box && box.x1 + 4 + w < cols - 1) { bx = box.x1 + 4; by = Math.max(1, Math.round(box.y0 + box.h * 0.18)); tail = "left"; }
  else { bx = Math.max(1, Math.round(cols / 2 - w / 2)); by = Math.max(2, (box ? box.y0 : rows / 3) - h - 2); tail = "down"; }
  const line = "-".repeat(w - 2), edge = "rgba(232,230,225,.85)";
  const rowsTxt = ["." + line + ".", ...GREETING.map((s) => "| " + s.padEnd(w - 4) + " |"), "'" + line + "'"];
  let typed = n;
  rowsTxt.forEach((row, i) => {
    for (let j = 0; j < row.length; j++) {
      const isText = i > 0 && i < h - 1 && j >= 2 && j < w - 2;
      if (isText) {
        const k = j - 2, s = GREETING[i - 1];
        const before = GREETING.slice(0, i - 1).reduce((a, x) => a + x.length, 0);
        if (k >= s.length || before + k >= typed) { paint(ctx, bx + j, by + i, " ", edge); continue; }
        paint(ctx, bx + j, by + i, s[k], ACCENT);
      } else paint(ctx, bx + j, by + i, row[j], edge);
    }
  });
  // blinking caret after the last typed letter
  const total = GREETING.reduce((a, s) => a + s.length, 0);
  if (typed < total || Math.floor(t * 2) % 2) {
    let left = Math.min(typed, total), li = 0;
    while (li < GREETING.length - 1 && left > GREETING[li].length) left -= GREETING[li++].length;
    paint(ctx, bx + 2 + left, by + 1 + li, "_", ACCENT);
  }
  if (tail === "left") paint(ctx, bx - 1, by + 1, "<", edge);
  else paint(ctx, bx + Math.floor(w / 2), by + h, "v", edge);
}

build();
raf = requestAnimationFrame(frame);
