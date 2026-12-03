// 3D head preloader: assets/head.glb (made by tools/optimize_glb.py from the AI-generated model, grid 100),
// flat-shaded for hard low-poly facets, spinning a full 360°.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const canvas = document.getElementById("head");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
camera.position.set(0, 0, 5);

scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d2c5, 2.2));
const key = new THREE.DirectionalLight(0xffffff, 1.6);
key.position.set(2, 3, 4);
scene.add(key);

const head = new THREE.Group();
scene.add(head);

new GLTFLoader().load("assets/head.glb", ({ scene: m }) => {
  m.traverse((o) => {
    // DoubleSide: mesh simplification flips a few triangles; without it they'd show as pinholes
    if (o.isMesh) { o.material.flatShading = true; o.material.side = THREE.DoubleSide; o.material.needsUpdate = true; }
  });
  // center on the spin axis and fit ~1.6 units tall
  const box = new THREE.Box3().setFromObject(m);
  const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
  m.position.sub(center);
  head.scale.setScalar(1.6 / size.y);
  head.add(m);
});

function resize() {
  const s = canvas.clientWidth;
  renderer.setSize(s, s, false);
}
resize();
addEventListener("resize", resize);

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let last = performance.now(), running = true;
function frame(now) {
  if (!running) return;
  if (!reduce) head.rotation.y += ((now - last) / 1000) * 1.3; // ~5s per turn
  last = now;
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

addEventListener("loader:done", () => { running = false; renderer.dispose(); });

// Debug: ?head=90 freezes the loader at that angle (degrees)
const dbg = new URLSearchParams(location.search).get("head");
if (dbg) { running = false; head.rotation.y = (+dbg * Math.PI) / 180; setInterval(() => renderer.render(scene, camera), 300); }
