// Contact: a plain card on a lanyard (after React Bits' Lanyard). One strap hangs from just above the top of the
// screen to the card's clip: a verlet rope pinned at the top, with the card hanging from its end. Grab the card to
// swing it; let go and it swings back and settles, twisting a little. Each time the section fills the screen the
// whole lanyard drops in from above and bounces to a stop.
import * as THREE from "three";
import { LOW, adaptiveDPR } from "./perf.js";

const section = document.querySelector(".contact3d");
const canvas = section?.querySelector(".contact3d__canvas");
// the link rows rise in once the section is in view (kept outside the WebGL code so they show even if it fails)
if (section) new IntersectionObserver(([e], io) => { if (e.isIntersecting) { section.classList.add("is-in"); io.disconnect(); } }, { threshold: 0.35 }).observe(section);

if (canvas) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !LOW, alpha: true });
  const dpr = adaptiveDPR();
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 7);
  const VIS_H = 2 * Math.tan(THREE.MathUtils.degToRad(15)) * 7; // visible height at z = 0

  const scene = new THREE.Scene();
  scene.add(new THREE.AmbientLight(0xffffff, 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, 1.7);
  sun.position.set(-2, 3, 5);
  scene.add(sun);

  // ---------- card (two plain rounded faces), clip and strap ----------
  const CARD_W = 1.2, CARD_H = 1.68, N = 16; // rope points; the last one is the clip
  const cardMat = new THREE.MeshStandardMaterial({ map: cardTexture(), alphaTest: 0.5, roughness: 0.42 });
  const card = new THREE.Group();
  const front = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W, CARD_H), cardMat);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W, CARD_H), cardMat);
  front.position.z = 0.004; back.position.z = -0.004; back.rotation.y = Math.PI;
  card.add(front, back);
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.035), new THREE.MeshStandardMaterial({ color: "#b9bcc2", metalness: 0.85, roughness: 0.28 }));
  scene.add(card, clip);
  const strapGeo = new THREE.BufferGeometry();
  const strapPos = new Float32Array(N * 2 * 3), idx = [];
  for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  strapGeo.setAttribute("position", new THREE.BufferAttribute(strapPos, 3));
  strapGeo.setIndex(idx);
  const strap = new THREE.Mesh(strapGeo, new THREE.MeshStandardMaterial({ color: "#F02D3A", side: THREE.DoubleSide, roughness: 0.8 }));
  strap.frustumCulled = false;
  scene.add(strap);

  // ---------- rope state (world units) ----------
  const P = Array.from({ length: N }, () => new THREE.Vector3()), Q = P.map((p) => p.clone());
  const C = new THREE.Vector3(), Cq = new THREE.Vector3(); // the card's centre
  const top = new THREE.Vector3(), anchor = new THREE.Vector3(), lift = new THREE.Vector3();
  let rest = 0.1, yaw = 0, dropAt = -1; // dropAt: when the drop started (s), -1 = waiting above the screen
  function hang() { // a straight strap down from the anchor, at rest, lifted off-screen until the drop
    const len = VIS_H * (camera.aspect < 1 ? 0.13 : 0.42); // portrait: higher, the links sit below
    rest = len / (N - 1);
    lift.set(0.2, len + CARD_H + 0.6, 0); // far enough up that nothing shows; the x offset makes it swing as it lands
    anchor.copy(top); if (dropAt < 0) anchor.add(lift);
    for (let i = 0; i < N; i++) { P[i].set(anchor.x, anchor.y - rest * i, 0); Q[i].copy(P[i]); }
    C.set(anchor.x, anchor.y - len - CARD_H / 2 - 0.06, 0); Cq.copy(C);
  }

  // ---------- layout ----------
  let W = 1, H = 1;
  function layout() {
    W = section.clientWidth; H = section.clientHeight;
    renderer.setPixelRatio(dpr.value); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    const visW = VIS_H * camera.aspect;
    top.set(camera.aspect < 1 ? 0 : visW * 0.2, VIS_H / 2 + 0.25, 0); // just above the top edge, right of centre
    hang();
  }

  // ---------- pointer: drag swings the card ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  let drag = null;
  const at = (x, y) => { ndc.set((x / W) * 2 - 1, 1 - (y / H) * 2); ray.setFromCamera(ndc, camera); };
  const toWorld = (x, y) => { at(x, y); return ray.ray.intersectPlane(plane, new THREE.Vector3()); };
  const hitCard = (x, y) => { at(x, y); return ray.intersectObjects(card.children)[0]; };
  const local = (e) => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  canvas.addEventListener("pointermove", (e) => {
    const [x, y] = local(e);
    if (drag) { const p = toWorld(x, y); if (p) C.copy(p.add(drag.offset)); return; }
    canvas.classList.toggle("is-grab", !!hitCard(x, y));
  });
  canvas.addEventListener("pointerdown", (e) => {
    const [x, y] = local(e);
    if (!hitCard(x, y)) return;
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch {} // (fails only for synthetic pointers)
    drag = { offset: C.clone().sub(toWorld(x, y)) };
    canvas.classList.add("is-dragging"); canvas.style.touchAction = "none";
  });
  const release = () => { drag = null; canvas.classList.remove("is-dragging"); canvas.style.touchAction = ""; };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);

  // ---------- simulation ----------
  const G = new THREE.Vector3(0, -7.5, 0), d = new THREE.Vector3();
  const link = (a, b, len, wa, wb) => {
    d.subVectors(b, a); const dist = d.length() || 1e-6, k = (dist - len) / dist / (wa + wb);
    a.addScaledVector(d, k * wa); b.addScaledVector(d, -k * wb);
  };
  function step(dt) {
    const g = G.clone().multiplyScalar(dt * dt);
    P[0].copy(anchor); Q[0].copy(anchor);
    for (let i = 1; i < N; i++) { const v = P[i].clone().sub(Q[i]).multiplyScalar(0.985); Q[i].copy(P[i]); P[i].add(v).add(g); }
    if (drag) Cq.copy(C); else { const v = C.clone().sub(Cq).multiplyScalar(0.99); Cq.copy(C); C.add(v).add(g); }
    for (let it = 0; it < 16; it++) {
      for (let i = 0; i < N - 1; i++) link(P[i], P[i + 1], rest, i === 0 ? 0 : 1, 1);
      link(P[N - 1], C, CARD_H / 2 + 0.06, 1, drag ? 0 : 0.3); // the card is heavier than the strap
    }
  }
  function sync(t) {
    if (dropAt >= 0) { // the anchor comes down from above with an ease-out; the card lags behind and bounces
      const k = Math.min(1, (t - dropAt) / 1.1), e = 1 - (1 - k) ** 3;
      anchor.copy(top).addScaledVector(lift, 1 - e);
    }
    const end = P[N - 1], up = d.subVectors(end, C).normalize();
    const roll = Math.atan2(-up.x, up.y), vx = (C.x - Cq.x) * 120;
    yaw += ((reduce ? 0 : Math.sin(t * 0.55) * 0.25) + THREE.MathUtils.clamp(vx * 0.8, -1.2, 1.2) - yaw) * 0.07;
    card.position.copy(C); card.rotation.set(0, yaw, roll, "ZYX");
    clip.position.copy(end).addScaledVector(up, -0.03); clip.rotation.set(0, yaw, roll, "ZYX");
    const w = 0.05, side = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1); // the strap: a ribbon facing the camera
    for (let i = 0; i < N; i++) {
      side.subVectors(P[Math.min(N - 1, i + 1)], P[Math.max(0, i - 1)]).normalize().cross(z).multiplyScalar(w);
      strapPos.set([P[i].x + side.x, P[i].y + side.y, P[i].z, P[i].x - side.x, P[i].y - side.y, P[i].z], i * 6);
    }
    strapGeo.attributes.position.needsUpdate = true;
    strapGeo.computeVertexNormals();
  }

  // ---------- loop (only while the section is on screen) ----------
  let visible = false, raf = 0, last = 0, acc = 0;
  function frame(ms) {
    raf = visible ? requestAnimationFrame(frame) : 0;
    const t = ms / 1000, dt = Math.min(0.05, last ? t - last : 0.016); last = t;
    acc += dt; while (acc > 1 / 120) { step(1 / 120); acc -= 1 / 120; }
    sync(t);
    renderer.render(scene, camera);
    if (dpr.tick(dt)) { renderer.setPixelRatio(dpr.value); renderer.setSize(W, H, false); }
  }
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) { last = 0; raf = requestAnimationFrame(frame); }
  }, { rootMargin: "200px" }).observe(section);
  // drop in once the contact screen is (nearly) full; when it has fully left, hoist it back up for next time
  new IntersectionObserver(([e]) => {
    if (e.intersectionRatio >= 0.85 && dropAt < 0) { dropAt = performance.now() / 1000; if (reduce) { dropAt = 0; hang(); } }
    else if (!e.isIntersecting && dropAt >= 0) { dropAt = -1; hang(); }
  }, { threshold: [0, 0.85] }).observe(section);
  new ResizeObserver(layout).observe(section);
  layout();

  // ---------- texture: a plain cream card with rounded corners and the clip slot ----------
  function cardTexture() {
    const cw = 570, ch = 798, c = Object.assign(document.createElement("canvas"), { width: cw, height: ch }), x = c.getContext("2d");
    x.fillStyle = "#f4efe4"; x.beginPath(); x.roundRect(0, 0, cw, ch, 40); x.fill();
    x.fillStyle = "rgba(11,11,12,.85)"; x.beginPath(); x.roundRect(cw / 2 - 55, 28, 110, 22, 11); x.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
}
