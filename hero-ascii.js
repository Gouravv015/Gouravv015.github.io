// Hero: the 3D head (assets/head.glb) drawn as coloured ASCII, facing forward, over a dim
// black-and-white ASCII field and twinkling ASCII stars.
// The head turns a little toward the pointer (eases back to front when idle); the eyes follow
// the pointer and blink, characters near it scramble, and the first hover pops a typed greeting.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const hero = document.querySelector(".hero");
const out = document.getElementById("ascii");
const ctx = out.getContext("2d");

const BG = "#0b0b0c";             // page background
// Real ASCII text, not just symbols: letters and digits ordered by how much ink they put on screen
const RAMP = " .,:;ilrtfjvxnuczJLCUYXZO0Qmwqpdbkhao8MW#B@"; // head: dark -> bright
const GLITCH = "AKHIL0123456789XQWZ";                    // flicker through the face / near the pointer
const FIELD = "abcdefghijklmnopqrstuvwxyz0123456789";    // dim background characters
const STARS = "+.*+.+";
const GREETING = ["hey, i'm akhil :)", "i build fast, sharp software."];
const ACCENT = "#F02D3A";
const DIM = 0.6; // everything except the face is drawn at 60%
const NAME = "AKHIL SAURABH";
const NAME_GLYPHS = NAME.replace(/ /g, "");
const MARQUEE_COLOR = "rgba(240,45,58,.42)"; // site accent, behind the face (kept below the face)
const MARQUEE_SPEED = 70;                      // CSS px per second

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

// --- 3D (rendered offscreen at one pixel per character cell) ---
const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
// low fill + strong key light from upper left: real shadows under brows, nose, cheekbones and jaw
scene.add(new THREE.HemisphereLight(0xffffff, 0x3a2e26, 1.2));
const key = new THREE.DirectionalLight(0xffffff, 3.4);
key.position.set(-2.5, 3, 4);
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
  window.__heroReady = true;
  dispatchEvent(new Event("hero:ready")); // lets the preloader finish only once the face can show
});

// --- layout + prebuilt layers ---
// Two grids: the background, stars, name and greeting use the normal cells (cols x rows, cw x ch); the face is
// drawn on a grid FINE times denser each way (fcols x frows, fcw x fch) with letters that much smaller, so it
// shows far more detail. Face cells, cellAt, box and the eyes are all in fine-grid units.
const FINE = 2;
let dpr, cols, rows, cw, ch, bgLayer, bgx, rt, buf;
let fcols, frows, fcw, fch, fineFont, faceCover = new Set(); // faceCover: normal-grid cells the face covers
// perf: the face is drawn into its own layer only when the head re-renders, and the marquee uses pre-drawn
// glyph tiles, so a frame is a few image copies instead of thousands of fillText calls
let faceLayer, faceCtx, faceDirty = true, marqueeTiles = {}, lastDraw = 0, headAt = 0;
let cells = [], cellAt = new Map(), blocked = new Set(), stars = [], eyes = [], box = null;
const MAX_YAW = 0.45, MAX_PITCH = 0.22; // how far the head turns toward the pointer (radians)
let yaw = 0, pitch = 0, renderedAt = null, lastT = 0;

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
function paintF(x, c, r, glyph, color) { // the same on the face's fine grid (x must have fineFont set)
  x.fillStyle = BG; x.fillRect(c * fcw, r * fch, fcw + 0.5, fch + 0.5);
  x.fillStyle = color; x.fillText(glyph, c * fcw, r * fch);
}
const withFine = (fn) => { const f = ctx.font; ctx.font = fineFont; fn(); ctx.font = f; };

function build() {
  dpr = Math.min(devicePixelRatio, 2);
  const W = hero.clientWidth, H = hero.clientHeight;
  out.width = W * dpr; out.height = H * dpr;
  const fs = Math.max(7, Math.min(14, Math.round(H / 88))); // smaller cells = more facial detail
  ctx.font = `500 ${fs * dpr}px "Space Grotesk", sans-serif`; // glyphs sit in fixed "M"-wide cells, so a proportional font still keeps the grid
  ctx.textBaseline = "top";
  cw = ctx.measureText("M").width; ch = fs * dpr * 1.05;
  cols = Math.ceil(out.width / cw); rows = Math.ceil(out.height / ch);
  fineFont = `500 ${(fs * dpr) / FINE}px "Space Grotesk", sans-serif`;
  ctx.font = fineFont; fcw = ctx.measureText("M").width; ctx.font = `500 ${fs * dpr}px "Space Grotesk", sans-serif`;
  fch = ch / FINE;
  fcols = Math.ceil(out.width / fcw); frows = Math.ceil(out.height / fch);
  camera.aspect = (fcols * fcw) / (frows * fch); // cells aren't square
  camera.position.set(0, 0, 5 * Math.max(1, 0.85 / camera.aspect)); // phones: back off so it fits the width
  camera.updateProjectionMatrix();

  rt?.dispose();
  rt = new THREE.WebGLRenderTarget(fcols, frows); // one pixel per fine face cell
  rt.texture.colorSpace = THREE.SRGBColorSpace;
  buf = new Uint8Array(fcols * frows * 4);
  blocked = new Set(); eyes = []; box = null;
  if (model) {
    // front-facing render: find the face's box and the eyes, then pin each eye to its point on the 3D face
    model.rotation.set(0, 0, 0);
    renderHead();
    if (cells.length) {
      box = cellBox();
      eyes = findEyes().map((e) => {
        const ray = new THREE.Raycaster();
        ray.setFromCamera(new THREE.Vector2(((e.cx + 0.5) / fcols) * 2 - 1, 1 - ((e.cy + 0.5) / frows) * 2), camera);
        const hit = ray.intersectObject(model, true)[0];
        return { ...e, local: hit ? model.worldToLocal(hit.point.clone()) : null };
      }).filter((e) => e.local);
    }
    renderedAt = null; // force a render at the current angle on the next frame
  }

  stars = Array.from({ length: Math.round(cols * rows * 0.014) }, () => ({
    c: (Math.random() * cols) | 0, r: (Math.random() * rows) | 0,
    ch: STARS[(Math.random() * STARS.length) | 0], ph: Math.random() * 6.28, sp: 0.6 + Math.random() * 2,
  })).filter((s) => !blocked.has(s.r * cols + s.c));
  stars.forEach((s) => blocked.add(s.r * cols + s.c));

  // dim black & white field: soft waves of characters, low opacity
  [bgLayer, bgx] = layer();
  [faceLayer, faceCtx] = layer(); faceCtx.font = fineFont; faceDirty = true;
  bgx.fillStyle = BG; bgx.fillRect(0, 0, out.width, out.height);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) fieldCell(c, r);
  makeMarquee();
  marqueeTiles = Object.fromEntries([...new Set(NAME_GLYPHS)].map((g) => {
    const t = document.createElement("canvas");
    t.width = Math.ceil(cw) + 1; t.height = Math.ceil(ch) + 1;
    const x = t.getContext("2d");
    x.font = ctx.font; x.textBaseline = "top";
    x.fillStyle = BG; x.fillRect(0, 0, t.width, t.height);
    x.fillStyle = MARQUEE_COLOR; x.fillText(g, 0, 0);
    return [g, t];
  }));

}

// Render the head at its current angle and turn every covered pixel into a coloured character cell.
function drawHead() {
  renderer.setRenderTarget(rt);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(scene, camera);
}
function renderHead() { // synchronous: used while building, where the result is needed right away
  drawHead();
  const gl = renderer.getContext(); // an async read may still have its pack buffer bound: clear it first
  if (gl.PIXEL_PACK_BUFFER) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  renderer.readRenderTargetPixels(rt, 0, 0, fcols, frows, buf);
  letterHead();
}
// While the head turns, read the pixels back without stalling the page on the GPU (WebGL2 async read);
// the new lettering lands a frame or two later. Falls back to the synchronous read.
let headPending = false;
async function renderHeadAsync() {
  if (!renderer.readRenderTargetPixelsAsync) return renderHead();
  const target = rt;
  headPending = true;
  try {
    drawHead();
    await renderer.readRenderTargetPixelsAsync(target, 0, 0, fcols, frows, buf);
    if (target === rt) letterHead(); // skip if a resize rebuilt everything meanwhile
  } finally { headPending = false; }
}
function letterHead() {
  const px = [];
  for (let r = 0; r < frows; r++) {
    for (let c = 0; c < fcols; c++) {
      const i = ((frows - 1 - r) * fcols + c) * 4; // render target rows are bottom-up
      if (buf[i + 3] >= 128) px.push([c, r, i, (0.3 * buf[i] + 0.59 * buf[i + 1] + 0.11 * buf[i + 2]) / 255]);
    }
  }
  if (!px.length) return; // empty read: keep the face we already have
  cells = []; cellAt = new Map(); faceCover = new Set();
  // stretch this frame's own dark..bright range over the full ramp, so features separate clearly
  const sorted = px.map((p) => p[3]).sort((a, b) => a - b);
  const lo = sorted[(sorted.length * 0.03) | 0], hi = sorted[(sorted.length * 0.985) | 0], span = Math.max(hi - lo, 0.05);
  for (const [c, r, i, lum] of px) {
    const n = Math.min(1, Math.max(0, (lum - lo) / span));
    const raw = [buf[i], buf[i + 1], buf[i + 2]], gray = (raw[0] + raw[1] + raw[2]) / 3;
    // keep the texture's hue, set brightness from the stretched value (hair stays dark but readable)
    const f = ((0.2 + 0.8 * n) * 255) / Math.max(lum * 255, 6);
    const [R8, G8, B8] = raw.map((v) => Math.min(255, Math.max(0, (gray + (v - gray) * 1.3) * f)) | 0);
    const cell = { c, r, raw, rgb: [R8, G8, B8], color: `rgb(${R8},${G8},${B8})`, glyph: RAMP[1 + Math.min(RAMP.length - 2, (n * (RAMP.length - 1)) | 0)] };
    cells.push(cell); cellAt.set(r * fcols + c, cell);
    faceCover.add(((r / FINE) | 0) * cols + ((c / FINE) | 0));
  }
  faceDirty = true;
}
function cellBox() {
  let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
  for (const { c, r } of cells) { x0 = Math.min(x0, c); x1 = Math.max(x1, c); y0 = Math.min(y0, r); y1 = Math.max(y1, r); }
  return { x0, x1, y0, y1, w: x1 - x0, h: y1 - y0 };
}

// Paint the face layer. Thousands of tiny letters each with their own colour is slow as fillText calls (every
// colour change costs), so: write all the letters in plain white into a mask, build the colours as a tiny image
// (one pixel per cell) and scale it up blocky, keep it only where the letters are, and lay that over the face's
// dark backing (another one-pixel-per-cell image). About a quarter of the time of colouring letter by letter.
let maskC, maskX, gridC, gridX, tintC, tintX;
function paintFace() {
  const W = out.width, H = out.height, gw = fcols * fcw, gh = frows * fch;
  if (!maskC || maskC.width !== W || maskC.height !== H) {
    [maskC, maskX] = layer(); [tintC, tintX] = layer();
    gridC = document.createElement("canvas"); gridX = gridC.getContext("2d");
  }
  if (gridC.width !== fcols || gridC.height !== frows) { gridC.width = fcols; gridC.height = frows; }
  maskX.font = fineFont; maskX.textBaseline = "top";
  maskX.clearRect(0, 0, W, H); maskX.fillStyle = "#fff";
  const col = gridX.createImageData(fcols, frows), back = gridX.createImageData(fcols, frows), bg = [11, 11, 12];
  for (const cl of cells) {
    maskX.fillText(cl.glyph, cl.c * fcw, cl.r * fch);
    const i = (cl.r * fcols + cl.c) * 4;
    col.data.set(cl.rgb, i); col.data[i + 3] = 255;
    back.data.set(bg, i); back.data[i + 3] = 255;
  }
  faceCtx.clearRect(0, 0, W, H); faceCtx.imageSmoothingEnabled = false;
  gridX.putImageData(back, 0, 0); faceCtx.drawImage(gridC, 0, 0, gw, gh); // dark backing under the face
  gridX.putImageData(col, 0, 0);
  tintX.globalCompositeOperation = "source-over"; tintX.clearRect(0, 0, W, H); tintX.imageSmoothingEnabled = false;
  tintX.drawImage(gridC, 0, 0, gw, gh);
  tintX.globalCompositeOperation = "destination-in"; tintX.drawImage(maskC, 0, 0); // colours only where the letters are
  faceCtx.drawImage(tintC, 0, 0);
}

// Marquee: "AKHIL SAURABH" in big bold type, sampled at one point per character cell.
// mask[r * maskW + x] = 1 where the letters are; drawn behind the face, scrolling sideways.
let mask = null, maskW = 0, band = null;
function makeMarquee() {
  const bandRows = Math.max(6, Math.round(rows * 0.3));
  const H = bandRows * ch, text = NAME + "  •  ";
  const m = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const font = `800 ${Math.round(H * 0.95)}px "Urbanist", sans-serif`;
  m.font = font;
  maskW = Math.ceil(m.measureText(text).width);
  m.canvas.width = maskW; m.canvas.height = Math.ceil(H);
  m.font = font; m.textBaseline = "middle"; m.fillStyle = m.strokeStyle = "#fff";
  m.lineWidth = H * 0.07; m.lineJoin = "round"; // thicker strokes so the letters read in characters
  m.fillText(text, 0, H * 0.55); m.strokeText(text, 0, H * 0.55);
  const img = m.getImageData(0, 0, maskW, m.canvas.height).data;
  mask = new Uint8Array(maskW * bandRows);
  for (let r = 0; r < bandRows; r++) {
    const y = Math.min(m.canvas.height - 1, Math.round((r + 0.5) * ch));
    for (let x = 0; x < maskW; x++) mask[r * maskW + x] = img[(y * maskW + x) * 4 + 3] > 128 ? 1 : 0;
  }
  band = { r0: Math.round(rows / 2 - bandRows / 2), rows: bandRows }; // centred on the face
}
document.fonts?.ready.then(() => { if (cols) build(); }); // rebuild glyph tiles + marquee once Space Grotesk / Urbanist have loaded

function fieldCell(c, r) {
  if (blocked.has(r * cols + c)) return;
  bgx.fillStyle = BG; bgx.fillRect(c * cw, r * ch, cw + 1, ch + 1);
  if (Math.random() < 0.3) return; // gaps keep it airy
  bgx.fillStyle = `rgba(205,210,220,${(0.03 + 0.08 * Math.random()).toFixed(3)})`; // even, no pattern
  bgx.fillText(FIELD[(Math.random() * FIELD.length) | 0], c * cw, r * ch);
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
    return { cx, cy, rx: Math.max(2.5 * FINE, w * 0.06), ox: 0 }; // half-width in fine cells
  });
}

// --- interaction ---
const ptr = { x: -1, y: -1, at: -1e9 };
let greetAt = null;
function onPointer(e) {
  const b = out.getBoundingClientRect();
  ptr.x = e.clientX - b.left; ptr.y = e.clientY - b.top; ptr.at = performance.now();
  if (greetAt === null) greetAt = performance.now() / 1000 + 0.15; // first hover: say hi
  if (!reduce && cw) scrambleAt((ptr.x * dpr) / cw, (ptr.y * dpr) / ch, ptr.at);
}
hero.addEventListener("pointermove", onPointer);
hero.addEventListener("pointerdown", onPointer);
hero.addEventListener("pointerleave", () => { ptr.at = -1e9; });
hero.addEventListener("pointerdown", pixelWave); // click: one ripple out from here

// Hover trail: background letters under the cursor flip to symbols/numbers, then settle back.
const SCRAMBLE = "0123456789#$%&*+=?/<>~^|";
const scrambled = new Map(); // cell index -> { g, until }
function scrambleAt(pc, pr, now) {
  const R = 5; // cells; rows count double (cells are ~2x taller than wide)
  for (let r = Math.floor(pr - R / 2); r <= pr + R / 2; r++) for (let c = Math.floor(pc - R); c <= pc + R; c++) {
    if (r < 0 || c < 0 || r >= rows || c >= cols || Math.hypot(c - pc, (r - pr) * 2) > R) continue;
    const i = r * cols + c, old = scrambled.get(i);
    scrambled.set(i, { g: old?.g ?? SCRAMBLE[(Math.random() * SCRAMBLE.length) | 0], until: now + 600 + Math.random() * 600 });
  }
}
function drawScramble(now) {
  const off = (now / 1000) * MARQUEE_SPEED * dpr;
  for (const [i, s] of scrambled) {
    const left = s.until - now;
    if (left <= 0) { scrambled.delete(i); continue; }
    const r = (i / cols) | 0, c = i % cols;
    if (faceCover.has(i) || blocked.has(i)) continue; // face
    if (band && r >= band.r0 && r < band.r0 + band.rows && mask[(r - band.r0) * maskW + (Math.floor((c + 0.5) * cw + off) % maskW)]) continue; // name
    if (Math.random() < 0.08) s.g = SCRAMBLE[(Math.random() * SCRAMBLE.length) | 0]; // keeps flickering while it lives
    paint(ctx, c, r, s.g, `rgba(235,235,240,${(0.15 * Math.min(1, left / 400)).toFixed(3)})`);
  }
}

// Pixel ripple (after React Bits' Pixel Card): a click sends one ring of twinkling pixels out from the
// cursor; each pixel pops up as the ring reaches it and fades straight away, so nothing stays behind.
// Background only: skipped under the face and the name.
const PX_COLORS = ["#F02D3A", "#f6858d", "#f2efe9", "#af212a", "#5e1a1f"];
const PX_GAP = 7, PX_SPEED = 1.6, PX_GROW = 120, PX_HOLD = 120; // css px between pixels, ripple px/ms, ms to grow / stay
let pixels = null, pxW = 0, wave = { x: 0, y: 0, t: -1e9 };
function pixelWave() {
  if (reduce) return;
  wave = { x: ptr.x * dpr, y: ptr.y * dpr, t: performance.now() };
}
function drawPixels(now) {
  const el = now - wave.t;
  if (el > Math.hypot(out.width, out.height) / (PX_SPEED * dpr) + 2 * PX_GROW + PX_HOLD) return; // ring has passed
  if (!pixels || pxW !== out.width) { // (re)build the grid for this canvas size
    pxW = out.width; pixels = [];
    const g = PX_GAP * dpr;
    for (let y = g / 2; y < out.height; y += g) for (let x = g / 2; x < out.width; x += g)
      pixels.push({ x, y, c: Math.floor(x / cw), r: Math.floor(y / ch), col: PX_COLORS[(Math.random() * PX_COLORS.length) | 0], sp: 2 + Math.random() * 4, ph: Math.random() * 6.3 });
  }
  const max = 2 * dpr, off = (now / 1000) * MARQUEE_SPEED * dpr;
  ctx.globalAlpha = 0.55;
  for (const px of pixels) {
    if (faceCover.has(px.r * cols + px.c)) continue; // face
    if (band && px.r >= band.r0 && px.r < band.r0 + band.rows &&
        mask[(px.r - band.r0) * maskW + (Math.floor((px.c + 0.5) * cw + off) % maskW)]) continue; // name marquee
    const ph = el - Math.hypot(px.x - wave.x, px.y - wave.y) / (PX_SPEED * dpr); // ms since the ring reached it
    if (ph <= 0) continue;
    const lvl = ph < PX_GROW ? ph / PX_GROW : 1 - (ph - PX_GROW - PX_HOLD) / PX_GROW;
    if (lvl <= 0) continue;
    const s = max * Math.min(1, lvl) * (0.35 + 0.65 * Math.abs(Math.sin(now / 1000 * px.sp + px.ph))); // twinkle
    ctx.fillStyle = px.col;
    ctx.fillRect(px.x - s / 2, px.y - s / 2, s, s);
  }
  ctx.globalAlpha = 1;
}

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
  // nothing to draw behind the preloader (keeps its counter smooth); and ~40fps is plenty for ASCII
  if (document.body.classList.contains("loading") || now - lastDraw < 24) { raf = requestAnimationFrame(frame); return; }
  lastDraw = now;
  const t = now / 1000, active = now - ptr.at < 2500;
  const dt = Math.min(t - (lastT || t), 0.25); lastT = t;
  const ease = (rate) => (reduce ? 1 : 1 - Math.exp(-dt * rate)); // frame-rate independent smoothing
  const pc = (ptr.x * dpr) / cw, pr = (ptr.y * dpr) / ch;
  const fpc = (ptr.x * dpr) / fcw, fpr = (ptr.y * dpr) / fch; // pointer on the face's fine grid

  // background field: a few cells change each frame
  if (!reduce) for (let k = 0; k < 30; k++) fieldCell((Math.random() * cols) | 0, (Math.random() * rows) | 0);
  ctx.drawImage(bgLayer, 0, 0);

  for (const s of stars) {
    const near = active ? Math.max(0, 1 - Math.hypot(s.c - pc, (s.r - pr) * 2) / 21) : 0;
    const a = reduce ? 0.5 : 0.2 + 0.7 * Math.max(0, Math.sin(t * s.sp + s.ph)) ** 3;
    ctx.fillStyle = `rgba(235,240,255,${(DIM * Math.min(1, a + near)).toFixed(3)})`;
    ctx.fillText(s.ch, s.c * cw, s.r * ch);
  }

  drawScramble(now);
  drawPixels(now);

  if (band) {
    const off = reduce ? 0 : t * MARQUEE_SPEED * dpr;
    for (let r = 0; r < band.rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (mask[r * maskW + (Math.floor((c + 0.5) * cw + off) % maskW)])
          ctx.drawImage(marqueeTiles[NAME_GLYPHS[(c + r * 3) % NAME_GLYPHS.length]], c * cw, (band.r0 + r) * ch);
      }
    }
  }

  if (box) {
    // head turns toward the pointer; back to facing front when idle
    const ty = active ? Math.max(-1, Math.min(1, (fpc - (box.x0 + box.w / 2)) / (fcols / 2))) * MAX_YAW : 0;
    const tp = active ? Math.max(-1, Math.min(1, (fpr - (box.y0 + box.h * 0.4)) / (frows / 2))) * MAX_PITCH : 0;
    yaw += (ty - yaw) * ease(5); pitch += (tp - pitch) * ease(5);
    // re-rendering the head (GPU read-back + re-lettering ~thousands of cells) is the costly part, so it
    // happens at most ~14 times a second while the head turns; eyes and the rest still update every frame
    if (!renderedAt || ((!headPending || now - headAt > 500) && Math.abs(renderedAt[0] - yaw) + Math.abs(renderedAt[1] - pitch) > 0.004 && now - headAt > 70)) {
      headAt = now;
      model.rotation.set(pitch, yaw, 0);
      renderHeadAsync();
      renderedAt = [yaw, pitch];
    }
    if (faceDirty) { paintFace(); faceDirty = false; }
    ctx.drawImage(faceLayer, 0, 0);
    withFine(() => {
      // flicker: a few random letters through the face
      if (!reduce) for (let k = 0; k < cells.length * 0.006; k++) {
        const cl = cells[(Math.random() * cells.length) | 0];
        paintF(ctx, cl.c, cl.r, GLITCH[(Math.random() * GLITCH.length) | 0], cl.color);
      }
      // pointer ripple: scramble + glow
      if (active) {
        const R = 6 * FINE;
        for (let r = Math.floor(fpr - R / 2); r <= fpr + R / 2; r++) {
          for (let c = Math.floor(fpc - R); c <= fpc + R; c++) {
            const cl = cellAt.get(r * fcols + c), d = Math.hypot(c - fpc, (r - fpr) * 2);
            if (!cl || d >= R) continue;
            const g = 1 - d / R, [a, b, e] = cl.raw.map((v) => (Math.min(255, v * 1.8) + (255 - Math.min(255, v * 1.8)) * g) | 0);
            paintF(ctx, c, r, GLITCH[((t * 20 + c + r) | 0) % GLITCH.length], `rgb(${a},${b},${e})`);
          }
        }
      }
      drawEyes(t, active, fpc, fpr, ease(12));
    });
  }
  if (greetAt !== null && t > greetAt) { ctx.globalAlpha = DIM; drawGreeting(t - greetAt, t); ctx.globalAlpha = 1; }
  raf = requestAnimationFrame(frame);
}

function drawEyes(t, active, pc, pr, k) {
  const blink = !reduce && t % 4.2 < 0.14;
  model.updateMatrixWorld();
  for (const e of eyes) {
    const p = model.localToWorld(e.local.clone()).project(camera);
    e.cx = ((p.x + 1) / 2) * fcols - 0.5; e.cy = ((1 - p.y) / 2) * frows - 0.5;
    // iris slides toward the pointer (sideways only: the eye is a single row), rest = straight ahead
    let tx = 0;
    if (active) tx = Math.max(-1, Math.min(1, (pc - e.cx) / (20 * FINE))) * (e.rx - 1.5);
    e.ox += (tx - e.ox) * k;
    // on the fine grid the eye is FINE rows tall, narrowing toward the corners; the iris is a little round
    const px = e.cx + e.ox, r0 = Math.round(e.cy - (FINE - 1) / 2);
    for (let r = r0; r < r0 + FINE; r++) {
      const inset = r === r0 || r === r0 + FINE - 1 ? 0.25 : 0; // top and bottom rows are a touch shorter
      for (let c = Math.round(e.cx - e.rx * (1 - inset)); c <= Math.round(e.cx + e.rx * (1 - inset)); c++) {
        const skin = cellAt.get(r * fcols + c)?.color || "#7a5a44";
        if (blink) { paintF(ctx, c, r, r === r0 + FINE - 1 ? "-" : " ", skin); continue; }
        const d = Math.abs(c - px), edge = Math.abs(c - e.cx) / e.rx; // 0 centre .. 1 corner
        if (d < 0.5 * FINE) paintF(ctx, c, r, "o", "#120a05");        // pupil
        else if (d < 1.5 * FINE) paintF(ctx, c, r, "O", "#6e4426");   // iris
        else if (edge > 0.8) paintF(ctx, c, r, ".", "#a69a8a");       // tapered corners
        else paintF(ctx, c, r, "c", "#cfc5b6");                       // soft off-white
      }
    }
  }
}

// ASCII speech bubble next to the face, typed out
function drawGreeting(el, t) {
  const n = reduce ? 1e9 : Math.floor(el * 32);
  const w = Math.max(...GREETING.map((s) => s.length)) + 4, h = GREETING.length + 2;
  let bx, by, tail;
  const b = box && { x1: Math.ceil(box.x1 / FINE), y0: Math.floor(box.y0 / FINE), h: box.h / FINE }; // face box in normal cells
  if (b && b.x1 + 4 + w < cols - 1) { bx = b.x1 + 4; by = Math.max(1, Math.round(b.y0 + b.h * 0.18)); tail = "left"; }
  else { bx = Math.max(1, Math.round(cols / 2 - w / 2)); by = Math.max(2, (b ? b.y0 : rows / 3) - h - 2); tail = "down"; }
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

