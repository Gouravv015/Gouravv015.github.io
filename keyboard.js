// Toolkit section: a 3D mechanical keyboard whose keycaps carry the logos of Akhil's skills.
// Hover dips a key, click presses it, typing on your real keyboard presses the matching keys,
// and the board tilts toward the pointer. Logos: Simple Icons (CC0), loaded from jsDelivr.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

// Akhil's toolkit. Edit freely: [name, simpleicons.org slug, logo colour]. 16 keys = 4 rows of 4.
const SKILLS = [
  ["JavaScript", "javascript", "F7DF1E"], ["TypeScript", "typescript", "3178C6"], ["React", "react", "61DAFB"], ["Next.js", "nextdotjs", "F2EFE9"],
  ["Node.js", "nodedotjs", "5FA04E"], ["Python", "python", "3776AB"], ["Three.js", "threedotjs", "F2EFE9"], ["Tailwind CSS", "tailwindcss", "06B6D4"],
  ["HTML5", "html5", "E34F26"], ["Git", "git", "F05032"], ["GitHub", "github", "F2EFE9"], ["Docker", "docker", "2496ED"],
  ["PostgreSQL", "postgresql", "4169E1"], ["MongoDB", "mongodb", "47A248"], ["Figma", "figma", "F24E1E"], ["Vercel", "vercel", "F2EFE9"],
];
const COLS = 4;
const LEGENDS = "1234QWERASDFZXCV"; // physical keys that press each cap, row by row
const ICONS = "https://cdn.jsdelivr.net/npm/simple-icons@13/icons/";

const canvas = document.getElementById("keyboard");
const caption = document.getElementById("keyboard-caption");
document.getElementById("skills-list").innerHTML = SKILLS.map(([n]) => `<li>${n}</li>`).join("");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(-3, 8, 4);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
sun.shadow.radius = 4;
scene.add(sun, new THREE.AmbientLight(0xffffff, 0.25));

// --- the board ---
const PITCH = 1.08, CAP = 0.9, CAP_H = 0.42, TRAVEL = 0.16;
const rows = Math.ceil(SKILLS.length / COLS);
const board = new THREE.Group();
scene.add(board);

const W = COLS * PITCH + 0.5, D = rows * PITCH + 0.5;
const caseMesh = new THREE.Mesh(
  new RoundedBoxGeometry(W, 0.5, D, 4, 0.18),
  new THREE.MeshStandardMaterial({ color: 0x17171a, metalness: 0.7, roughness: 0.35 }),
);
caseMesh.position.y = -0.25;
caseMesh.receiveShadow = true;
const plate = new THREE.Mesh(
  new THREE.BoxGeometry(W - 0.3, 0.02, D - 0.3),
  new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.9 }),
);
plate.position.y = 0.011;
plate.receiveShadow = true;
// lime underglow along the front edge
const glow = new THREE.Mesh(new THREE.BoxGeometry(W - 0.4, 0.05, 0.04), new THREE.MeshBasicMaterial({ color: 0xc8ff3d }));
glow.position.set(0, -0.42, D / 2 - 0.05);
board.add(caseMesh, plate, glow);

function capTexture(i) {
  const [name, slug, hex] = SKILLS[i];
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const draw = (logo) => {
    const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#2c2c31"); g.addColorStop(1, "#1c1c20");
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    x.fillStyle = "rgba(242,239,233,.45)";
    x.font = "600 30px 'JetBrains Mono', monospace";
    x.textAlign = "left"; x.fillText(LEGENDS[i] || "", 22, 46);
    if (logo) x.drawImage(logo, 68, 68, 120, 120);
    else { // until (or if never) the logo loads: the skill's name
      x.fillStyle = "#f2efe9"; x.font = "700 30px 'Space Grotesk', sans-serif";
      x.textAlign = "center"; x.fillText(name, 128, 140);
    }
    tex.needsUpdate = true;
  };
  draw(null);
  fetch(ICONS + slug + ".svg")
    .then((r) => (r.ok ? r.text() : Promise.reject(r.status)))
    .then((svg) => {
      const img = new Image();
      img.onload = () => draw(img);
      img.src = URL.createObjectURL(new Blob([svg.replace("<svg ", `<svg fill="#${hex}" width="240" height="240" `)], { type: "image/svg+xml" }));
    })
    .catch(() => {});
  return tex;
}

const capGeo = new RoundedBoxGeometry(CAP, CAP_H, CAP, 4, 0.12);
const capMat = new THREE.MeshStandardMaterial({ color: 0x222226, metalness: 0.05, roughness: 0.55 });
const topGeo = new THREE.PlaneGeometry(CAP * 0.84, CAP * 0.84).rotateX(-Math.PI / 2);
const REST_Y = CAP_H / 2 + 0.1; // caps float on (hidden) switches above the plate
const keys = SKILLS.map((_, i) => {
  const g = new THREE.Group();
  const capMesh = new THREE.Mesh(capGeo, capMat);
  capMesh.castShadow = true;
  const top = new THREE.Mesh(topGeo, new THREE.MeshStandardMaterial({ map: capTexture(i), roughness: 0.6 }));
  top.position.y = CAP_H / 2 + 0.002;
  capMesh.userData.key = top.userData.key = i;
  g.add(capMesh, top);
  g.position.set(((i % COLS) - (COLS - 1) / 2) * PITCH, REST_Y, (Math.floor(i / COLS) - (rows - 1) / 2) * PITCH);
  board.add(g);
  return { g, y: 0, pressedUntil: 0 };
});
const hitTargets = keys.flatMap((k) => k.g.children);

// --- interaction ---
const ptr = new THREE.Vector2(9, 9), ray = new THREE.Raycaster();
let hovered = -1, tiltX = 0, tiltY = 0, inView = false;
const say = (i) => { caption.innerHTML = i < 0 ? "hover, click or type on the keys" : `<strong>${SKILLS[i][0]}</strong>`; };
function press(i) {
  keys[i].pressedUntil = performance.now() + 160;
  say(i);
}
canvas.addEventListener("pointermove", (e) => {
  const b = canvas.getBoundingClientRect();
  ptr.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
});
canvas.addEventListener("pointerleave", () => { ptr.set(9, 9); hovered = -1; say(-1); canvas.style.cursor = ""; });
canvas.addEventListener("pointerdown", () => { if (hovered >= 0) press(hovered); });
addEventListener("keydown", (e) => {
  if (!inView || e.repeat || e.metaKey || e.ctrlKey || e.altKey || /input|textarea/i.test(document.activeElement?.tagName)) return;
  const i = LEGENDS.indexOf(e.key.toUpperCase());
  if (i >= 0 && i < keys.length) press(i);
});

// --- sizing, visibility, render loop ---
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const dist = 9.5 * Math.max(1, 1.35 / camera.aspect); // narrow screens: step back so the (tilting) board fits
  camera.position.set(0, dist * 0.78, dist * 0.62);
  camera.lookAt(0, -0.2, 0.15);
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvas);
resize();

let raf = 0, last = 0;
new IntersectionObserver(([e]) => {
  inView = e.isIntersecting;
  if (inView && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
}).observe(canvas);

function frame(now) {
  raf = 0;
  if (!inView) return;
  const dt = Math.min((now - last) / 1000, 0.1), k = (rate) => (reduce ? 1 : 1 - Math.exp(-dt * rate));
  last = now;

  ray.setFromCamera(ptr, camera);
  const hit = ray.intersectObjects(hitTargets)[0];
  const h = hit ? hit.object.userData.key : -1;
  if (h !== hovered) { hovered = h; if (h >= 0) say(h); canvas.style.cursor = h >= 0 ? "pointer" : ""; }

  for (const [i, key] of keys.entries()) {
    const target = now < key.pressedUntil ? -TRAVEL : i === hovered ? -0.05 : 0;
    key.y += (target - key.y) * k(target < key.y ? 40 : 18); // snappy down, springier up
    key.g.position.y = REST_Y + key.y;
  }

  // tilt toward the pointer; gentle idle sway otherwise
  const px = Math.abs(ptr.x) <= 1 ? ptr.x : reduce ? 0 : Math.sin(now / 2400) * 0.25;
  const py = Math.abs(ptr.y) <= 1 ? ptr.y : 0;
  tiltY += (px * 0.22 - tiltY) * k(4); tiltX += (-py * 0.12 - tiltX) * k(4);
  board.rotation.set(tiltX, tiltY, 0);

  renderer.render(scene, camera);
  raf = requestAnimationFrame(frame);
}
