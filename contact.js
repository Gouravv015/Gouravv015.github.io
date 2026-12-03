// Contact: an ID card on a lanyard hanging from the top of the screen (after React Bits' Lanyard). The strap is a
// verlet rope pinned above the screen with the card's clip at its free end; grab the card to swing it, let go and it
// swings back and settles, twisting a little as it moves. The card shows just a photo for now.
import * as THREE from "three";

const section = document.querySelector(".contact3d");
const canvas = section?.querySelector(".contact3d__canvas");

if (canvas) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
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

  // ---------- card, clip and strap ----------
  const CARD_W = 0.95, CARD_H = 1.33, N = 16; // N rope points; the last one is the clip
  const photoTex = new THREE.CanvasTexture(document.createElement("canvas"));
  photoTex.colorSpace = THREE.SRGBColorSpace; photoTex.anisotropy = 8;
  const backTex = new THREE.CanvasTexture(document.createElement("canvas"));
  backTex.colorSpace = THREE.SRGBColorSpace;
  const edge = new THREE.MeshStandardMaterial({ color: "#efe8da", roughness: 0.5 });
  const card = new THREE.Mesh(new THREE.BoxGeometry(CARD_W, CARD_H, 0.012), [edge, edge, edge, edge,
    new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.38 }), new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.5 })]);
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.035), new THREE.MeshStandardMaterial({ color: "#b9bcc2", metalness: 0.85, roughness: 0.28 }));
  scene.add(card, clip);
  const strapGeo = new THREE.BufferGeometry();
  const strapPos = new Float32Array(N * 2 * 3), strapUv = new Float32Array(N * 2 * 2), idx = [];
  for (let i = 0; i < N; i++) {
    strapUv.set([(i / (N - 1)) * 4, 0, (i / (N - 1)) * 4, 1], i * 4);
    if (i < N - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  strapGeo.setAttribute("position", new THREE.BufferAttribute(strapPos, 3));
  strapGeo.setAttribute("uv", new THREE.BufferAttribute(strapUv, 2));
  strapGeo.setIndex(idx);
  const strap = new THREE.Mesh(strapGeo, new THREE.MeshStandardMaterial({ map: makeStrapTexture(), side: THREE.DoubleSide, roughness: 0.8 }));
  strap.frustumCulled = false;
  scene.add(strap);

  // ---------- rope state (world units) ----------
  const P = Array.from({ length: N }, () => new THREE.Vector3()), Q = P.map((p) => p.clone());
  const C = new THREE.Vector3(), Cq = new THREE.Vector3(); // the card's centre
  const anchor = new THREE.Vector3();
  let rest = 0.1, yaw = 0, ready = false;
  function hang() { // straight down from the anchor, at rest
    rest = (VIS_H * 0.5) / (N - 1);
    for (let i = 0; i < N; i++) { P[i].set(anchor.x, anchor.y - i * rest, 0); Q[i].copy(P[i]); }
    C.set(anchor.x, P[N - 1].y - CARD_H / 2 - 0.06, 0); Cq.copy(C);
    ready = true;
  }

  // ---------- layout ----------
  let W = 1, H = 1;
  function layout() {
    W = section.clientWidth; H = section.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    const visW = VIS_H * camera.aspect;
    anchor.set(camera.aspect < 1 ? 0 : visW * 0.2, VIS_H / 2 + 0.25, 0); // just above the top edge, right of centre
    hang();
  }

  // ---------- pointer: grab and swing the card ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  let drag = null;
  const at = (x, y) => { ndc.set((x / W) * 2 - 1, 1 - (y / H) * 2); ray.setFromCamera(ndc, camera); };
  const toWorld = (x, y) => { at(x, y); return ray.ray.intersectPlane(plane, new THREE.Vector3()); };
  const hitsCard = (x, y) => { at(x, y); return ray.intersectObject(card).length > 0; };
  const local = (e) => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  canvas.addEventListener("pointermove", (e) => {
    const [x, y] = local(e);
    if (drag) { const p = toWorld(x, y); if (p) C.copy(p.add(drag.offset)); }
    else canvas.classList.toggle("is-grab", ready && hitsCard(x, y));
  });
  canvas.addEventListener("pointerdown", (e) => {
    const [x, y] = local(e);
    if (!ready || !hitsCard(x, y)) return;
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
    const up = d.subVectors(P[N - 1], C).normalize();
    const roll = Math.atan2(-up.x, up.y), vx = (C.x - Cq.x) * 120;
    yaw += ((reduce ? 0 : Math.sin(t * 0.55) * 0.25) + THREE.MathUtils.clamp(vx * 0.8, -1.2, 1.2) - yaw) * 0.07;
    card.position.copy(C); card.rotation.set(0, yaw, roll, "ZYX");
    clip.position.copy(P[N - 1]).addScaledVector(up, -0.03); clip.rotation.set(0, yaw, roll, "ZYX");
    const w = 0.06; // strap: a ribbon along the rope, facing the camera
    for (let i = 0; i < N; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)];
      const side = new THREE.Vector3(0, 0, 1).cross(new THREE.Vector3().subVectors(b, a).normalize()).normalize().multiplyScalar(w);
      strapPos.set([P[i].x + side.x, P[i].y + side.y, P[i].z, P[i].x - side.x, P[i].y - side.y, P[i].z], i * 6);
    }
    strapGeo.attributes.position.needsUpdate = true;
    strapGeo.computeVertexNormals();
  }

  // ---------- loop (only while the section is on screen) ----------
  let visible = false, raf = 0, last = 0, acc = 0;
  function frame(now) {
    raf = visible ? requestAnimationFrame(frame) : 0;
    const t = now / 1000, dt = Math.min(0.05, last ? t - last : 0.016); last = t;
    acc += dt; while (acc > 1 / 120) { step(1 / 120); acc -= 1 / 120; }
    sync(t);
    renderer.render(scene, camera);
  }
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) { last = 0; raf = requestAnimationFrame(frame); }
  }, { rootMargin: "200px" }).observe(section);
  new ResizeObserver(layout).observe(section);
  layout();
  drawCards();

  // ---------- textures ----------
  function makeStrapTexture() {
    const c = Object.assign(document.createElement("canvas"), { width: 512, height: 64 }), x = c.getContext("2d");
    const paint = () => {
      x.fillStyle = "#d8222e"; x.fillRect(0, 0, 512, 64);
      x.fillStyle = "rgba(0,0,0,.18)"; x.fillRect(0, 0, 512, 5); x.fillRect(0, 59, 512, 5);
      x.fillStyle = "#f6efe2"; x.font = "800 30px Urbanist, sans-serif"; x.textBaseline = "middle";
      x.fillText("AKHIL SAURABH  •  AKHIL SAURABH  •", 8, 33);
    };
    paint();
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    document.fonts?.ready.then(() => { paint(); t.needsUpdate = true; });
    return t;
  }
  function drawCards() { // front: cream, the clip slot, and the photo in a thin border; back: red with the logo
    const cw = 570, ch = 798, front = photoTex.image, backC = backTex.image;
    front.width = backC.width = cw; front.height = backC.height = ch;
    const f = front.getContext("2d"), b = backC.getContext("2d");
    const slot = (x) => { x.fillStyle = "rgba(11,11,12,.85)"; x.beginPath(); x.roundRect(cw / 2 - 55, 28, 110, 22, 11); x.fill(); };
    const paintFront = (img) => {
      f.fillStyle = "#f4efe4"; f.fillRect(0, 0, cw, ch); // a cream card, so it reads against the dark page
      const m = 22, top = 78, pw = cw - m * 2, ph = ch - top - m;  // the photo inside a thin border, below the clip slot
      f.fillStyle = "#1a1a1c"; f.fillRect(m, top, pw, ph);
      if (img) { const s = Math.max(pw / img.width, ph / img.height), w = img.width * s, h = img.height * s;
        f.save(); f.beginPath(); f.rect(m, top, pw, ph); f.clip(); f.drawImage(img, m + (pw - w) / 2, top + (ph - h) / 2, w, h); f.restore(); }
      slot(f); photoTex.needsUpdate = true;
    };
    const paintBack = () => {
      b.fillStyle = "#d42430"; b.fillRect(0, 0, cw, ch); slot(b);
      b.fillStyle = "#f6efe2"; b.font = "800 92px Urbanist, sans-serif"; b.textAlign = "center"; b.textBaseline = "middle";
      b.fillText("AKHIL.", cw / 2, ch / 2); backTex.needsUpdate = true;
    };
    paintFront(null); paintBack();
    const img = new Image(); img.src = "assets/about-portrait.webp";
    img.onload = () => paintFront(img);
    document.fonts?.ready.then(paintBack);
  }
}
