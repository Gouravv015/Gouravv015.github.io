// Hero background: the 3D head (assets/head.glb) rendered as coloured ASCII over a night sky of
// twinkling ASCII stars. The head is rendered offscreen at one pixel per character cell.
// Interactive: the head turns toward the pointer, characters near it scramble and glow; idle = spin.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const hero = document.querySelector(".hero");
const out = document.getElementById("ascii");
const ctx = out.getContext("2d");

const BG = "#0b0b0c";             // matches the page background
const RAMP = " .:-=+*o%#&@";      // dark -> bright
const GLITCH = "WXM&%$#@o*+=";    // random letters that flicker through the head
const STARS = "+.*+.+";

const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
scene.add(new THREE.HemisphereLight(0xffffff, 0x6b5a4a, 2.6));
const key = new THREE.DirectionalLight(0xffffff, 2.2);
key.position.set(2, 3, 4);
scene.add(key);

const head = new THREE.Group();
scene.add(head);
new GLTFLoader().load("assets/head.glb", ({ scene: m }) => {
  m.traverse((o) => { if (o.isMesh) { o.material.flatShading = true; o.material.side = THREE.DoubleSide; } });
  const box = new THREE.Box3().setFromObject(m);
  m.position.sub(box.getCenter(new THREE.Vector3()));
  head.scale.setScalar(1.75 / box.getSize(new THREE.Vector3()).y);
  head.add(m);
});

// --- grid of character cells sized to the hero ---
let cols, rows, cw, ch, fs, dpr, rt, buf, stars, wide;
function resize() {
  dpr = Math.min(devicePixelRatio, 2);
  const W = hero.clientWidth, H = hero.clientHeight;
  out.width = W * dpr; out.height = H * dpr;
  fs = Math.max(8, Math.min(16, Math.round(H / 72)));
  ctx.font = `${fs * dpr}px "JetBrains Mono", monospace`;
  cw = ctx.measureText("M").width; ch = fs * dpr * 1.05;
  cols = Math.ceil(out.width / cw); rows = Math.ceil(out.height / ch);
  wide = W / H > 1.05;
  camera.aspect = (cols * cw) / (rows * ch); // cells aren't square
  camera.position.set(0, 0, 5 * Math.max(1, 0.85 / camera.aspect)); // phones: back off so it fits the width
  // wide screens: head on the right third, clear of the headline
  const halfW = Math.tan(THREE.MathUtils.degToRad(12)) * camera.position.z * camera.aspect;
  head.position.x = wide ? halfW * 0.48 : 0;
  camera.updateProjectionMatrix();
  rt?.dispose();
  rt = new THREE.WebGLRenderTarget(cols, rows);
  rt.texture.colorSpace = THREE.SRGBColorSpace;
  buf = new Uint8Array(cols * rows * 4);
  stars = Array.from({ length: Math.round(cols * rows * 0.018) }, () => ({
    c: (Math.random() * cols) | 0, r: (Math.random() * rows) | 0,
    ch: STARS[(Math.random() * STARS.length) | 0], ph: Math.random() * 6.28, sp: 0.6 + Math.random() * 2,
  }));
}
resize();
new ResizeObserver(resize).observe(hero);

// --- interaction: pointer steers the head; idle = auto spin ---
const ptr = { x: -1, y: -1, at: -1e9 };
hero.addEventListener("pointermove", (e) => {
  const b = out.getBoundingClientRect();
  ptr.x = e.clientX - b.left; ptr.y = e.clientY - b.top; ptr.at = performance.now();
});
hero.addEventListener("pointerleave", () => { ptr.at = -1e9; });

// only animate while the hero is on screen
let visible = true, raf = 0;
new IntersectionObserver(([e]) => {
  visible = e.isIntersecting;
  if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
}).observe(hero);

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let yaw = -0.5, pitch = 0, last = performance.now(), fpsAvg = 60;

function frame(now) {
  raf = 0;
  if (!visible) return;
  const dt = Math.min((now - last) / 1000, 0.1), t = now / 1000;
  last = now;
  fpsAvg += (1 / Math.max(dt, 1e-3) - fpsAvg) * 0.05;

  const W = out.width / dpr, H = out.height / dpr;
  const active = now - ptr.at < 2500;
  if (active) {
    // look toward the pointer (a half turn across the hero), eased
    const ty = (ptr.x / W - 0.5) * Math.PI, tp = (ptr.y / H - 0.5) * 0.7;
    const base = Math.round(yaw / (2 * Math.PI)) * 2 * Math.PI; // keep the spin count, steer within it
    yaw += (base + ty - yaw) * Math.min(dt * 5, 1);
    pitch += (tp - pitch) * Math.min(dt * 5, 1);
  } else if (!reduce) {
    yaw += dt * 0.7;
    pitch += (0 - pitch) * Math.min(dt * 2, 1);
  }
  head.rotation.set(pitch, yaw, 0);

  renderer.setRenderTarget(rt);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(scene, camera);
  renderer.readRenderTargetPixels(rt, 0, 0, cols, rows, buf);

  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.textBaseline = "top";
  ctx.textAlign = "left";

  const pc = ptr.x * dpr / cw, pr = ptr.y * dpr / ch, R = 7;

  // stars: twinkle, and brighten near the pointer
  for (const s of stars) {
    const near = active ? Math.max(0, 1 - Math.hypot(s.c - pc, (s.r - pr) * 2) / (R * 3)) : 0;
    const a = reduce ? 0.5 : 0.2 + 0.7 * Math.max(0, Math.sin(t * s.sp + s.ph)) ** 3;
    ctx.fillStyle = `rgba(235,240,255,${Math.min(1, a + near)})`;
    ctx.fillText(s.ch, s.c * cw, s.r * ch);
  }

  // head: one character per pixel, coloured by the model's texture (dimmed behind text on phones)
  ctx.globalAlpha = wide ? 1 : 0.45;
  let count = 0;
  for (let r = 0; r < rows; r++) {
    const row = (rows - 1 - r) * cols; // render target rows are bottom-up
    for (let c = 0; c < cols; c++) {
      const i = (row + c) * 4;
      if (buf[i + 3] < 128) continue;
      let R8 = buf[i], G8 = buf[i + 1], B8 = buf[i + 2];
      const lum = (0.3 * R8 + 0.59 * G8 + 0.11 * B8) / 255;
      // boost dark tones (hair) so they still read on the night background, push saturation
      const m = Math.max(R8, G8, B8, 1), k = Math.min(4, Math.max(1.25, 200 / m));
      const gray = (R8 + G8 + B8) / 3, sat = 1.6;
      R8 = (gray + (R8 - gray) * sat) * k; G8 = (gray + (G8 - gray) * sat) * k; B8 = (gray + (B8 - gray) * sat) * k;
      let glyph = RAMP[1 + Math.min(RAMP.length - 2, (lum * (RAMP.length - 1)) | 0)];
      if (!reduce && Math.random() < 0.025) glyph = GLITCH[(Math.random() * GLITCH.length) | 0];
      // pointer ripple: scramble + glow
      const d = active ? Math.hypot(c - pc, (r - pr) * 2) : 99;
      if (d < R) {
        const g = 1 - d / R;
        glyph = GLITCH[((t * 20 + c + r) | 0) % GLITCH.length];
        R8 += (255 - R8) * g; G8 += (255 - G8) * g; B8 += (255 - B8) * g;
      }
      ctx.fillStyle = `rgb(${R8 | 0},${G8 | 0},${B8 | 0})`;
      ctx.fillText(glyph, c * cw, r * ch);
      count++;
    }
  }
  ctx.globalAlpha = 1;

  // terminal-style readout, bottom right
  ctx.fillStyle = "rgba(232,230,225,.45)";
  ctx.textAlign = "right";
  const deg = (((yaw * 180) / Math.PI) % 360 + 360) % 360;
  [`akhil.ascii`, `rotation ${deg.toFixed(2)}°`, `chars ${count.toLocaleString()}`, `${Math.round(fpsAvg)} fps`]
    .forEach((s, i) => ctx.fillText(s, out.width - cw * 2, out.height - ch * (6 - i)));

  raf = requestAnimationFrame(frame);
}
raf = requestAnimationFrame(frame);
