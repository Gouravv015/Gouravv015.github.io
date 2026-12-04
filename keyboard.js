// Toolkit section: a detailed 75% mechanical keyboard in 3D. Akhil's skills are the logo keycaps
// on the main typing rows; every other key has normal legends. Every key you press on your real
// keyboard presses the matching 3D key; hover dips, click presses. It never moves on its own.
// Logos: Simple Icons (CC0), loaded from jsDelivr.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createTimeline, stagger } from "animejs";
import { LOW, adaptiveDPR } from "./perf.js";

// Akhil's toolkit, from his resume and GitHub (AKHIL-SAURABH). [name, simpleicons.org slug, logo colour, version?]
// They go on these keys, in order: number row first, then the letter rows (up to 36).
const SKILL_KEYS = "1234567890QWERTYUIOPASDFGHJKLZXCVBNM";
const SKILLS = [
  ["Python", "python", "3776AB"], ["TypeScript", "typescript", "3178C6"], ["Kubernetes", "kubernetes", "326CE5"], ["C++", "cplusplus", "00599C"],
  ["FastAPI", "fastapi", "009688"], ["Langfuse", "langfuse", "FF5D5F", "assets/icons/langfuse.svg"], ["Pydantic", "pydantic", "E92063"], ["SQLAlchemy", "sqlalchemy", "D71F00"],
  ["LangChain", "langchain", "7FC8FF"], ["LangGraph", "langgraph", "7FC8FF"],
  ["Claude", "claude", "D97757"], ["MCP", "modelcontextprotocol", "000000"], ["Hugging Face", "huggingface", "FFD21E"], ["PyTorch", "pytorch", "EE4C2C"],
  ["TensorFlow", "tensorflow", "FF6F00"], ["Keras", "keras", "D00000"], ["scikit-learn", "scikitlearn", "F7931E"], ["OpenCV", "opencv", "5C3EE8"],
  ["pandas", "pandas", "150458"], ["NumPy", "numpy", "013243"],
  ["Jupyter", "jupyter", "F37626"], ["Streamlit", "streamlit", "FF4B4B"], ["React", "react", "61DAFB"], ["Next.js", "nextdotjs", "000000"],
  ["Tailwind CSS", "tailwindcss", "06B6D4"], ["PostgreSQL", "postgresql", "4169E1"], ["MongoDB", "mongodb", "47A248"], ["Redis", "redis", "FF4438"],
  ["Qdrant", "qdrant", "DC244C"],
  ["Neo4j", "neo4j", "4581C3"], ["AWS", "amazonwebservices", "FF9900", "13"], ["Docker", "docker", "6172FF"], ["GitHub Actions", "githubactions", "2088FF"],
  ["Git", "git", "F03C2E"], ["GitHub", "github", "181717"], ["Rust", "rust", "000000"],
];
// Role keys: Caps, both Shifts and Enter carry Akhil's roles instead of their legends. Hovering one lights its
// skills' backlights red (like a key press, but held) and dims the other skills a little.
const ROLES = {
  "DevOps": ["Kubernetes", "Docker", "AWS", "GitHub Actions", "Git", "GitHub", "Langfuse"],
  "Full Stack": ["TypeScript", "React", "Next.js", "Tailwind CSS", "FastAPI", "Pydantic", "SQLAlchemy", "PostgreSQL", "MongoDB", "Redis", "Rust", "C++"],
  "AI Engineer": ["Python", "LangChain", "LangGraph", "Claude", "MCP", "Hugging Face", "PyTorch", "Langfuse", "Qdrant", "Neo4j", "FastAPI", "Pydantic"],
  "Data Science": ["Python", "pandas", "NumPy", "Jupyter", "scikit-learn", "TensorFlow", "Keras", "PyTorch", "OpenCV", "Streamlit"],
};
// Simple Icons (CC0). AWS was dropped from later versions, so it comes from v13. Langfuse isn't in Simple
// Icons: its own logo (from langfuse.com, in its brand colours) is served from assets/icons.
const ICONS = (ver = "16.39.0") => `https://cdn.jsdelivr.net/npm/simple-icons@${ver}/icons/`;
// near-black brand colours would vanish on the dark caps: print those in off-white
const onDark = (hex) => {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.2 ? "F2EFE9" : hex;
};

// --- 75% layout: [legend, width in units, KeyboardEvent.code, kind]  kind: a = alpha, m = modifier, x = accent
const k = (label, w = 1, code = null, kind = "a") => ({ label, w, code, kind });
const letters = (s) => [...s].map((c) => k(c, 1, "Key" + c));
const LAYOUT = [
  [k("Esc", 1, "Escape", "x"), ...Array.from({ length: 12 }, (_, i) => k("F" + (i + 1), 1, "F" + (i + 1), "m")), k("Prt", 1, "PrintScreen", "m"), k("Del", 1, "Delete", "m"), k("", 1, null, "knob")],
  [k("~", 1, "Backquote"), ...[..."1234567890"].map((d) => k(d, 1, "Digit" + d)), k("-", 1, "Minus"), k("=", 1, "Equal"), k("⌫", 2, "Backspace", "m"), k("PgUp", 1, "PageUp", "m")],
  [k("Tab", 1.5, "Tab", "m"), ...letters("QWERTYUIOP"), k("[", 1, "BracketLeft"), k("]", 1, "BracketRight"), k("\\", 1.5, "Backslash", "m"), k("PgDn", 1, "PageDown", "m")],
  [k("DevOps", 1.75, "CapsLock", "x"), ...letters("ASDFGHJKL"), k(";", 1, "Semicolon"), k("'", 1, "Quote"), k("AI Engineer", 2.25, "Enter", "x"), k("Home", 1, "Home", "m")],
  [k("Full Stack", 2.25, "ShiftLeft", "x"), ...letters("ZXCVBNM"), k(",", 1, "Comma"), k(".", 1, "Period"), k("/", 1, "Slash"), k("Data Science", 1.75, "ShiftRight", "x"), k("↑", 1, "ArrowUp", "m"), k("End", 1, "End", "m")],
  [k("Ctrl", 1.25, "ControlLeft", "m"), k("Win", 1.25, "MetaLeft", "m"), k("Alt", 1.25, "AltLeft", "m"), k("", 6.25, "Space"), k("Alt", 1, "AltRight", "m"),
   k("Fn", 1, null, "m"), k("Ctrl", 1, "ControlRight", "m"), k("←", 1, "ArrowLeft", "m"), k("↓", 1, "ArrowDown", "m"), k("→", 1, "ArrowRight", "m")],
];
// sculpted profile: each row angled and raised a little differently, like an OEM keycap set
const ROW_TILT = [-0.14, -0.1, -0.05, 0, 0.05, 0.09], ROW_LIFT = [0.07, 0.05, 0.02, 0, 0, 0.02];
const KIND = {
  a: { side: 0x242428, top: ["#2e2e33", "#222226"], text: "#ebe7df" },
  m: { side: 0x3b3b41, top: ["#4a4a51", "#3c3c42"], text: "#ebe7df" },
  x: { side: 0x92292d, top: ["#d4454a", "#bd3439"], text: "#fbf3ef" },
};

const canvas = document.getElementById("keyboard");
const caption = document.getElementById("keyboard-caption");
document.getElementById("skills-list").innerHTML = SKILLS.map(([n]) => `<li>${n}</li>`).join("");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

// --- renderer / scene ---
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !LOW, alpha: true });
const dpr = adaptiveDPR();
let dirty = true, lastSig = NaN; // dirty: draw the next frame even if nothing moved (resize, a texture changed)
renderer.setPixelRatio(dpr.value);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = LOW ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false; // re-drawn only on frames where something moved (see frame)
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(-6, 14, 7);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(LOW ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 6, bottom: -6, far: 40 });
sun.shadow.radius = 3;
scene.add(sun, new THREE.AmbientLight(0xffffff, 0.18));
const rim = new THREE.DirectionalLight(0xdfe8ff, 1.3); // from behind: catches the cap and case edges
rim.position.set(5, 6, -12);
scene.add(rim);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.45 }));
floor.position.y = -0.64;
floor.receiveShadow = true;
scene.add(floor);

// Procedural surface textures: fine grain (PBT keycaps) and horizontal brushing (aluminium case).
function noiseTexture(size, paint) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const x = c.getContext("2d");
  paint(x, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const grain = noiseTexture(256, (x, n) => {
  const img = x.createImageData(n, n);
  for (let i = 0; i < img.data.length; i += 4) { const v = 110 + Math.random() * 40; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
  x.putImageData(img, 0, 0);
});
const brushedRough = noiseTexture(512, (x, n) => {
  x.fillStyle = "#6b6b6b"; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 2600; i++) {
    const v = 80 + Math.random() * 90 | 0;
    x.fillStyle = `rgba(${v},${v},${v},.35)`;
    x.fillRect(Math.random() * n, Math.random() * n, 30 + Math.random() * 220, 1);
  }
});
brushedRough.repeat.set(3, 1);

const U = 1, GAP = 0.07, CAP_H = 0.46, TAPER = 0.075, TRAVEL = 0.16, FROW_GAP = 0.3, BEZEL = 0.5;
const KEYS_W = 16 * U, KEYS_D = 6 * U + FROW_GAP;
const W = KEYS_W + 2 * BEZEL, D = KEYS_D + 2 * BEZEL;
const board = new THREE.Group();
board.rotation.x = 0.06; // typing angle
scene.add(board);

// --- case: base + raised bezel walls around a recessed plate ---
const metal = new THREE.MeshPhysicalMaterial({ color: 0x2a2b30, metalness: 1, roughness: 0.5, roughnessMap: brushedRough, clearcoat: 0.4, clearcoatRoughness: 0.3 });
const shadowed = (m) => { m.castShadow = m.receiveShadow = true; return m; };
const base = shadowed(new THREE.Mesh(new RoundedBoxGeometry(W, 0.6, D, 5, 0.22), metal));
base.position.y = -0.3;
const plate = new THREE.Mesh(new THREE.BoxGeometry(KEYS_W + 0.1, 0.02, KEYS_D + 0.1), new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.85 }));
plate.position.y = 0.012;
plate.receiveShadow = true;
board.add(base, plate);
const wall = (w, d, x, z) => {
  const m = shadowed(new THREE.Mesh(new RoundedBoxGeometry(w, 0.34, d, 3, 0.06), metal));
  m.position.set(x, 0.17, z);
  board.add(m);
};
wall(W, BEZEL, 0, -(D - BEZEL) / 2);
wall(W, BEZEL, 0, (D - BEZEL) / 2);
wall(BEZEL, D, -(W - BEZEL) / 2, 0);
wall(BEZEL, D, (W - BEZEL) / 2, 0);
// screws in the bezel corners
const screwGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.03, 20);
const screwMat = new THREE.MeshStandardMaterial({ color: 0x9a9aa2, metalness: 1, roughness: 0.25 });
for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
  const s = new THREE.Mesh(screwGeo, screwMat);
  s.position.set(sx * (W / 2 - BEZEL / 2), 0.35, sz * (D / 2 - BEZEL / 2));
  board.add(s);
}
// red underglow under the front edge
const glow = new THREE.Mesh(new THREE.BoxGeometry(W - 0.6, 0.05, 0.05), new THREE.MeshBasicMaterial({ color: 0xf02d3a }));
glow.position.set(0, -0.58, D / 2 - 0.12);
board.add(glow);
// engraved name badge on the front wall
{
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 64;
  const x = c.getContext("2d");
  x.fillStyle = "rgba(240,45,58,.8)";
  x.font = "700 40px 'Space Grotesk', sans-serif";
  x.textBaseline = "middle";
  x.fillText("AKHIL.SAURABH  //  75%", 8, 34);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.25), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
  badge.position.set(-W / 2 + 2.6, -0.2, D / 2 + 0.002);
  board.add(badge);
}
// --- keycaps ---
const DISH = 0.035; // depth of the scoop in each keycap's top
const capGeoCache = new Map();
// Tapered, rounded keycap with a cylindrical dish on top (across the key; along it for long keys).
// The top face (BoxGeometry group 2) gets the legend texture, so the print follows the dish.
function capGeometry(wu) {
  if (capGeoCache.has(wu)) return capGeoCache.get(wu);
  const w = wu * U - GAP, d = U - GAP, g = new RoundedBoxGeometry(w, CAP_H, d, 6, 0.07);
  const p = g.attributes.position, n = g.attributes.normal, alongZ = wu > 2.25;
  for (let i = 0; i < p.count; i++) {
    const t = (p.getY(i) + CAP_H / 2) / CAP_H; // 0 bottom .. 1 top
    const x = p.getX(i) * (1 - (TAPER * 2 * t) / w), z = p.getZ(i) * (1 - (TAPER * 2 * t) / d);
    let y = p.getY(i);
    const top = Math.min(1, Math.max(0, (t - 0.9) / 0.1)); // only the flat top area
    if (top > 0) {
      const half = (alongZ ? d : w) / 2 - TAPER, u = Math.max(-1, Math.min(1, (alongZ ? z : x) / half));
      y -= DISH * (1 - u * u) * top;
      if (n.getY(i) > 0.98) { // slope of the dish -> tilt the normal so the light reads the scoop
        const s = (-2 * DISH * u / half) * top, len = Math.hypot(s, 1);
        n.setXYZ(i, alongZ ? 0 : s / len, 1 / len, alongZ ? s / len : 0);
      }
    }
    p.setXYZ(i, x, y, z);
  }
  capGeoCache.set(wu, g);
  return g;
}
const sideMats = Object.fromEntries(Object.entries(KIND).map(([kd, v]) =>
  [kd, new THREE.MeshStandardMaterial({ color: v.side, roughness: 0.72, bumpMap: grain, bumpScale: 0.6 })]));

function legendTexture(key) {
  const st = KIND[key.kind], H = 192, Wpx = Math.round(H * key.w), S = H / 128;
  const c = document.createElement("canvas");
  c.width = Wpx; c.height = H;
  const x = c.getContext("2d"), tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  let logo = null;
  const draw = () => {
    x.setTransform(S, 0, 0, S, 0, 0); // draw in 128px-per-unit coordinates, render at 192
    const H = 128, Wpx = Math.round(128 * key.w);
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, st.top[0]); g.addColorStop(1, st.top[1]);
    x.fillStyle = g; x.fillRect(0, 0, Wpx, H);
    x.fillStyle = st.text; x.textBaseline = "middle";
    if (key.skill) {
      if (logo) {
        // very lightly highlighted: a faint halo in the logo's own colour and a thin soft edge glow
        const hex = "#" + onDark(key.skill[2]), halo = x.createRadialGradient(64, 64, 6, 64, 64, 62);
        halo.addColorStop(0, hex + "1a"); halo.addColorStop(1, hex + "00");
        x.fillStyle = halo; x.fillRect(0, 0, 128, 128);
        x.save(); x.shadowColor = hex + "66"; x.shadowBlur = 6;
        x.drawImage(logo, 16, 16, 96, 96);
        x.restore();
      }
      else { x.font = "700 18px 'Space Grotesk', sans-serif"; x.textAlign = "center"; x.fillText(key.skill[0], Wpx / 2, H / 2); }
    } else if (key.code === "Backspace") { // long left arrow across the key
      const y = H / 2, l = Wpx * 0.28, r = Wpx * 0.72;
      x.strokeStyle = st.text; x.lineWidth = 5; x.lineCap = x.lineJoin = "round";
      x.beginPath(); x.moveTo(r, y); x.lineTo(l, y); x.moveTo(l + 16, y - 14); x.lineTo(l, y); x.lineTo(l + 16, y + 14); x.stroke();
    } else if (key.label.length === 1) {
      x.font = "500 50px 'Space Grotesk', sans-serif"; x.textAlign = "center"; x.fillText(key.label, Wpx / 2, H / 2 + 3);
    } else if (ROLES[key.label]) { // role keys: big and bold, centred, as large as fits the cap
      x.font = "700 40px 'Space Grotesk', sans-serif"; x.textAlign = "center";
      const fit = Math.min(40, (40 * (Wpx - 20)) / x.measureText(key.label).width);
      x.font = `700 ${fit.toFixed(1)}px 'Space Grotesk', sans-serif`;
      x.fillText(key.label, Wpx / 2, H / 2 + 2);
    } else if (key.w > 1) { // modifiers: legend top-left, like real caps
      x.font = "500 28px 'Space Grotesk', sans-serif"; x.textAlign = "left"; x.fillText(key.label, 16, 34);
    } else {
      x.font = `500 ${key.label.length > 3 ? 24 : key.label.length > 2 ? 27 : 32}px 'Space Grotesk', sans-serif`; x.textAlign = "center"; x.fillText(key.label, Wpx / 2, H / 2 + 2);
    }
    tex.needsUpdate = true; dirty = true;
  };
  draw();
  if (key.skill) {
    const [, slug, hex, ver] = key.skill;
    fetch(ver?.endsWith(".svg") ? ver : ICONS(ver) + slug + ".svg")
      .then((r) => (r.ok ? r.text() : Promise.reject(r.status)))
      .then((svg) => {
        const img = new Image();
        img.onload = () => { logo = img; draw(); };
        img.src = URL.createObjectURL(new Blob([svg.replace("<svg ", `<svg fill="#${onDark(hex)}" width="192" height="192" `)], { type: "image/svg+xml" }));
      })
      .catch(() => {});
  }
  document.fonts?.ready.then(draw); // re-letter once the web fonts are in
  return tex;
}

const keys = [], byCode = new Map(), hitTargets = [], housings = [];
LAYOUT.forEach((row, r) => {
  let x = -KEYS_W / 2;
  const z = -KEYS_D / 2 + 0.5 * U + r * U + (r > 0 ? FROW_GAP : 0);
  for (const key of row) {
    const cx = x + (key.w * U) / 2;
    x += key.w * U;
    if (key.kind === "knob") { // rotary encoder instead of a key
      const knob = new THREE.Group();
      const body = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.42, 0.46, 48), new THREE.MeshStandardMaterial({ color: 0xb9b9c0, metalness: 1, roughness: 0.3 })));
      const ridges = new THREE.Mesh(new THREE.CylinderGeometry(0.425, 0.445, 0.3, 48, 1, true), new THREE.MeshStandardMaterial({ color: 0x8a8a92, metalness: 1, roughness: 0.55, wireframe: true }));
      const dot = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.18), new THREE.MeshBasicMaterial({ color: 0xf02d3a }));
      dot.position.set(0, 0.235, -0.22);
      knob.add(body, ridges, dot);
      knob.position.set(cx, 0.3, z);
      board.add(knob);
      keys.knob = knob;
      continue;
    }
    const slot = /^(Key|Digit)/.test(key.code || "") ? key.label : null;
    const si = slot ? SKILL_KEYS.indexOf(slot) : -1;
    if (si >= 0 && si < SKILLS.length) key.skill = SKILLS[si];
    const g = new THREE.Group();
    const side = sideMats[key.kind];
    const legendTex = legendTexture(key);
    const legend = new THREE.MeshStandardMaterial({ map: legendTex, roughness: 0.68, bumpMap: grain, bumpScale: 0.6 });
    if (key.skill) Object.assign(legend, { emissive: new THREE.Color(0xffffff), emissiveMap: legendTex, emissiveIntensity: 0.12 }); // skill logos glow a little
    const cap = new THREE.Mesh(capGeometry(key.w), [side, side, legend, side, side, side]); // +x -x +y -y +z -z
    cap.castShadow = cap.receiveShadow = true;
    const rest = CAP_H / 2 + 0.1 + ROW_LIFT[r];
    g.add(cap);
    housings.push([cx, z]);
    // backlight: red light that leaks out around the cap when it's pressed
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xf02d3a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const glowPlane = new THREE.Mesh(new THREE.PlaneGeometry(key.w * U + 0.05, U + 0.05).rotateX(-Math.PI / 2), glowMat);
    glowPlane.position.set(cx, 0.03, z);
    board.add(glowPlane);
    g.position.set(cx, rest, z);
    g.rotation.x = ROW_TILT[r];
    board.add(g);
    const entry = { g, key, rest, y: 0, pressedUntil: 0, glow: glowMat, lit: 0, drop: 0, s: 1, spin: 0, legend, dim: 0 };
    cap.userData.k = keys.length;
    keys.push(entry);
    hitTargets.push(cap);
    if (key.code) byCode.set(key.code, entry);
  }
});
// switch housings under every cap (one instanced draw call), visible through the gaps
{
  const geo = new RoundedBoxGeometry(0.62, 0.24, 0.62, 2, 0.05);
  const inst = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.45 }), housings.length);
  const m = new THREE.Matrix4();
  housings.forEach(([x, z], i) => inst.setMatrixAt(i, m.makeTranslation(x, 0.13, z)));
  board.add(inst);
}

// --- interaction ---
const ptr = new THREE.Vector2(9, 9), ray = new THREE.Raycaster();
let hovered = -1, tiltX = 0, tiltY = 0, inView = false, lastInput = -1e9;
const DEFAULT_CAPTION = "type on your keyboard, or click a red role key";
function show(entry) {
  if (!entry) { caption.textContent = DEFAULT_CAPTION; return; }
  const role = ROLES[entry.key.label];
  caption.innerHTML = entry.key.skill ? `<strong>${entry.key.skill[0]}</strong>`
    : role ? `<strong>${entry.key.label}</strong> <span>· ${role.length} skills</span>` : `<span>${entry.key.label || "space"}</span>`;
}
function press(entry, user = true, sound = false) {
  entry.pressedUntil = performance.now() + 150;
  entry.lit = 1;
  if (user) { lastInput = performance.now(); show(entry); }
  if (sound) clack(entry, "down");
}
// Real Gateron Red Ink recordings (assets/sounds/redink), only for the visitor's real keyboard
// (not clicks). Five press takes for ordinary keys; Space/Enter/Backspace have their own.
const SND = "assets/sounds/redink/", BIG = { Space: "SPACE", Enter: "ENTER", Backspace: "BACKSPACE" };
let actx = null, bank = null;
function loadBank() {
  const get = (f) => fetch(SND + f + ".mp3").then((r) => r.arrayBuffer()).then((b) => actx.decodeAudioData(b)).catch(() => null);
  const names = ["press/GENERIC_R0", "press/GENERIC_R1", "press/GENERIC_R2", "press/GENERIC_R3", "press/GENERIC_R4", "release/GENERIC",
    ...Object.values(BIG).flatMap((n) => ["press/" + n, "release/" + n])];
  bank = {};
  names.forEach((n) => get(n).then((buf) => (bank[n] = buf)));
}
function audio() { // decoding works before any gesture, so samples are ready by the first keystroke
  actx ||= new (window.AudioContext || window.webkitAudioContext)();
  if (!bank) loadBank();
}
function clack(entry, type) {
  try {
    audio();
    if (actx.state === "suspended") actx.resume();
    const big = BIG[entry.key.code];
    const name = type === "down" ? "press/" + (big || "GENERIC_R" + ((Math.random() * 5) | 0)) : "release/" + (big || "GENERIC");
    const buf = bank[name];
    if (!buf) return; // still loading (first keystroke)
    const src = actx.createBufferSource(), g = actx.createGain();
    src.buffer = buf;
    src.playbackRate.value = 0.97 + Math.random() * 0.06;
    g.gain.value = (type === "down" ? 0.8 : 0.6) * 0.7; // 70% volume
    src.connect(g).connect(actx.destination);
    src.start();
  } catch { /* no audio: fine */ }
}
canvas.addEventListener("pointermove", (e) => {
  const b = canvas.getBoundingClientRect();
  ptr.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
  lastInput = performance.now();
});
canvas.addEventListener("pointerleave", () => { ptr.set(9, 9); hovered = -1; show(null); canvas.style.cursor = ""; });
let lockedRole = null; // a clicked role key keeps its skills up until another role key is clicked (or it's clicked again)
canvas.addEventListener("pointerdown", () => {
  if (hovered < 0) return;
  press(keys[hovered]);
  const label = keys[hovered].key.label;
  if (ROLES[label]) lockedRole = lockedRole === label ? null : label;
});
addEventListener("keydown", (e) => {
  if (!inView || e.repeat || /input|textarea|select/i.test(document.activeElement?.tagName)) return;
  const entry = byCode.get(e.code);
  if (entry) press(entry, true, true);
});
addEventListener("keyup", (e) => {
  if (!inView || /input|textarea|select/i.test(document.activeElement?.tagName)) return;
  const entry = byCode.get(e.code);
  if (entry) clack(entry, "up");
});

// --- sizing, visibility, render loop ---
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setPixelRatio(dpr.value);
  renderer.setSize(w, h, false);
  dirty = true;
  camera.aspect = w / h;
  // Fit: project the case's corners and back the camera off until they sit
  // inside the frame with room for the pointer tilt. Perspective makes the near edge widest.
  const el = THREE.MathUtils.degToRad(52); // looking down at a typing angle
  const pts = [];
  for (const x of [-W / 2, W / 2]) for (const y of [-0.6, 0.85]) for (const z of [-D / 2, D / 2]) pts.push(new THREE.Vector3(x, y, z));
  board.position.set(0, 0, 0); board.scale.setScalar(1); board.rotation.set(0.06, 0, 0); // fit the resting pose, not a mid-intro one
  board.updateMatrixWorld();
  let dist = 15;
  for (let i = 0; i < 6; i++) {
    camera.position.set(0, dist * Math.sin(el), dist * Math.cos(el));
    camera.lookAt(0, -0.3, 0.2);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    let m = 0;
    for (const p of pts) { const q = board.localToWorld(p.clone()).project(camera); m = Math.max(m, Math.abs(q.x) / 0.88, Math.abs(q.y) / 0.9); }
    dist *= m;
  }
}
new ResizeObserver(resize).observe(canvas);
resize();

let raf = 0, last = 0;
// --- entrance (anime.js): the board swings down onto the desk, the caps rain in from the centre
// outwards and bounce into their switches (each flashing its backlight as it lands), the knob spins,
// a light sweep runs across the board, then the caption types in. Plays once, the first time it's in view.
const intro = { y: 0, rx: 0, ry: 0, s: 1, knob: 0, sweep: -99 };
let introDone = reduce;
if (!reduce) {
  Object.assign(intro, { y: -2.4, rx: 1.1, ry: -0.55, s: 0.72, knob: Math.PI * 2 });
  for (const e of keys) Object.assign(e, { drop: 3.2, s: 0, spin: (Math.random() - 0.5) * 1.4 });
  caption.style.opacity = 0;
}
function playIntro() {
  introDone = true;
  const dist = (e) => Math.hypot(e.g.position.x / 1.6, e.g.position.z); // centre-out ripple, a bit wider than tall
  const far = Math.max(...keys.map(dist));
  createTimeline()
    .add(intro, { y: 0, rx: 0, ry: 0, s: 1, duration: 1500, ease: "outExpo" }, 0)
    .add(keys, { drop: 0, duration: 900, ease: "outBounce", delay: (e) => (dist(e) / far) * 700 }, 350)
    .add(keys, { s: 1, spin: 0, duration: 650, ease: "outBack(2)", delay: (e) => (dist(e) / far) * 700 }, 350)
    .add(intro, { knob: 0, duration: 1600, ease: "outElastic(1, .6)" }, 600)
    .add(intro, { sweep: [-KEYS_W / 2 - 1, KEYS_W / 2 + 1], duration: 900, ease: "inOutSine" }, 1500)
    .call(() => {
      caption.style.opacity = 1;
      caption.innerHTML = [...caption.textContent].map((c) => `<span style="display:inline-block;white-space:pre">${c}</span>`).join("");
      createTimeline().add([...caption.children], { opacity: [0, 1], y: ["0.8em", 0], duration: 500, ease: "outExpo", delay: stagger(18) });
    }, 2100);
}

// Warm-up, so reaching the keyboard never stutters: its ~90 key textures are uploaded to the GPU a few at a time
// in idle moments, and its shaders compile in the background (KHR_parallel_shader_compile). It only starts
// drawing once both are done; until then the canvas is simply empty, well before you scroll to it.
let ready = false;
{
  const textures = [];
  scene.traverse((o) => [].concat(o.material || []).forEach((m) => ["map", "bumpMap", "roughnessMap"].forEach((k) => m[k] && !textures.includes(m[k]) && textures.push(m[k]))));
  const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 200 }) : setTimeout(fn, 16));
  const upload = (deadline) => {
    do { const t = textures.pop(); if (t) renderer.initTexture(t); } while (textures.length && (!deadline || deadline.timeRemaining() > 4));
    if (textures.length) idle(upload);
    else (renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve()).catch(() => {}).finally(() => {
      ready = true;
      if (inView && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    });
  };
  idle(upload);
}

new IntersectionObserver(([e]) => {
  inView = e.isIntersecting;
  if (inView) try { audio(); } catch { /* no audio */ }
  if (inView && ready && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
}).observe(canvas);

function frame(now) {
  raf = 0;
  if (!inView) return;
  const dt = Math.min((now - last) / 1000, 0.1), ease = (rate) => (reduce ? 1 : 1 - Math.exp(-dt * rate));
  last = now;
  // start the entrance once the loader is gone and the board is well into the viewport
  if (!introDone && !document.body.classList.contains("loading") && canvas.getBoundingClientRect().top < innerHeight * 0.6) playIntro();

  ray.setFromCamera(ptr, camera);
  const hit = ray.intersectObjects(hitTargets)[0];
  const h = hit ? hit.object.userData.k : -1;
  if (h !== hovered) { hovered = h; if (h >= 0) show(keys[h]); canvas.style.cursor = h >= 0 ? "pointer" : ""; }


  const role = (hovered >= 0 && ROLES[keys[hovered].key.label]) || ROLES[lockedRole] || null; // a role key under the pointer, else the clicked one
  for (const [i, entry] of keys.entries()) {
    let shift = 0; // role hover: its skills pop up a little, the other skills sink
    if (role && entry.key.skill) { // its skills glow red and stay lit; the other skills dim a little
      const mine = role.includes(entry.key.skill[0]);
      shift = mine ? 0.3 : -0.1;
      if (mine) entry.lit = Math.max(entry.lit, 0.9);
      entry.dim += ((mine ? 0 : 1) - entry.dim) * ease(10);
    } else entry.dim += (0 - entry.dim) * ease(10);
    if (entry.key.skill) entry.legend.color.setScalar(1 - 0.45 * entry.dim);
    const target = now < entry.pressedUntil ? -TRAVEL : i === hovered ? -0.05 : shift;
    entry.y += (target - entry.y) * ease(target < entry.y ? 45 : 18); // snappy down, springier up
    entry.g.position.y = entry.rest + entry.y + entry.drop;
    entry.g.scale.setScalar(entry.s);
    entry.g.rotation.y = entry.spin;
    if (entry.drop > 0.3) entry.landed = false;
    else if (entry.landed === false && entry.drop < 0.02) { entry.landed = true; entry.lit = 0.9; } // backlight flash on landing
    if (Math.abs(entry.g.position.x - intro.sweep) < 0.6) entry.lit = Math.max(entry.lit, 0.7);
    if (entry.lit > 0.001) { entry.lit *= Math.exp(-dt * 5); entry.glow.opacity = entry.lit * 0.85; } else entry.glow.opacity = 0;
  }
  if (keys.knob && !reduce) keys.knob.rotation.y = -scrollY * 0.004 + intro.knob; // the volume knob turns as you scroll

  // tilt toward the pointer; rests level otherwise
  const px = Math.abs(ptr.x) <= 1 ? ptr.x : 0;
  const py = Math.abs(ptr.y) <= 1 ? ptr.y : 0;
  tiltY += (px * 0.18 - tiltY) * ease(4);
  tiltX += (-py * 0.08 - tiltX) * ease(4);
  board.rotation.set(0.06 + tiltX + intro.rx, tiltY + intro.ry, 0);
  board.position.y = intro.y;
  board.scale.setScalar(intro.s);

  // skip the GPU work entirely while nothing on the board has moved (it sits idle most of the time)
  let sig = board.rotation.x * 7 + board.rotation.y * 13 + intro.y + intro.s + (keys.knob ? keys.knob.rotation.y : 0);
  for (const k of keys) sig += (k.g.position.y + k.g.scale.x + k.g.rotation.y) * 1.7 + k.glow.opacity * 3.1 + k.dim * 2.3;
  if (dirty || Math.abs(sig - lastSig) > 1e-5) {
    lastSig = sig; dirty = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    if (dpr.tick(dt)) resize();
  }
  raf = requestAnimationFrame(frame);
}


