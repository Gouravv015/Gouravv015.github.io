// Contact: an ID card on a lanyard hanging from the top of the screen (after React Bits' Lanyard). Two straps come
// down from above the screen in a V to the card's clip: one verlet rope pinned at both top ends with the clip at its
// lowest point, and the card hangs from the clip. Grab the card to swing it; let go and it swings back and settles,
// twisting a little. Hovering the card tilts it toward the cursor and lifts it a touch (after React Bits' Tilted
// Card). The card is rounded at the corners and shows the photo with a message box under it.
import * as THREE from "three";

const section = document.querySelector(".contact3d");
const canvas = section?.querySelector(".contact3d__canvas");
// the link rows rise in once the section is in view (kept outside the WebGL code so they show even if it fails)
if (section) new IntersectionObserver(([e], io) => { if (e.isIntersecting) { section.classList.add("is-in"); io.disconnect(); } }, { threshold: 0.35 }).observe(section);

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

  // ---------- card (two rounded faces), clip and straps ----------
  const CARD_W = 0.95, CARD_H = 1.33, N = 25, MID = 12, SPREAD = 0.3; // rope points; the clip is the middle one
  const face = (tex) => new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, roughness: 0.42 });
  const frontTex = canvasTexture(), backTex = canvasTexture();
  const card = new THREE.Group();
  const front = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W, CARD_H), face(frontTex));
  const back = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W, CARD_H), face(backTex));
  front.position.z = 0.004; back.position.z = -0.004; back.rotation.y = Math.PI;
  card.add(front, back);
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.035), new THREE.MeshStandardMaterial({ color: "#b9bcc2", metalness: 0.85, roughness: 0.28 }));
  scene.add(card, clip);
  const strapGeo = new THREE.BufferGeometry();
  const strapPos = new Float32Array(N * 2 * 3), strapUv = new Float32Array(N * 2 * 2), idx = [];
  for (let i = 0; i < N; i++) {
    strapUv.set([(i / (N - 1)) * 8, 0, (i / (N - 1)) * 8, 1], i * 4);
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
  const top = new THREE.Vector3(), aL = new THREE.Vector3(), aR = new THREE.Vector3();
  let rest = 0.1, yaw = 0, ready = false;
  function hang() { // a V from the two top anchors down to the clip, at rest
    aL.set(top.x - SPREAD, top.y, 0); aR.set(top.x + SPREAD, top.y, 0);
    const clipAt = new THREE.Vector3(top.x, top.y - VIS_H * (camera.aspect < 1 ? 0.17 : 0.5), 0); // portrait: higher, the links sit below
    for (let i = 0; i < N; i++) {
      P[i].copy(i <= MID ? aL.clone().lerp(clipAt, i / MID) : clipAt.clone().lerp(aR, (i - MID) / (N - 1 - MID))); Q[i].copy(P[i]);
    }
    rest = aL.distanceTo(clipAt) / MID;
    C.set(clipAt.x, clipAt.y - CARD_H / 2 - 0.06, 0); Cq.copy(C);
    ready = true;
  }

  // ---------- layout ----------
  let W = 1, H = 1;
  function layout() {
    W = section.clientWidth; H = section.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    const visW = VIS_H * camera.aspect;
    top.set(camera.aspect < 1 ? 0 : visW * 0.2, VIS_H / 2 + 0.25, 0); // just above the top edge, right of centre
    hang();
  }

  // ---------- pointer: hover tilts the card, drag swings it ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  let drag = null;
  const tilt = { x: 0, y: 0, s: 1, tx: 0, ty: 0, ts: 1 }; // current and target tilt (radians) and scale
  const TILT = THREE.MathUtils.degToRad(14);
  const at = (x, y) => { ndc.set((x / W) * 2 - 1, 1 - (y / H) * 2); ray.setFromCamera(ndc, camera); };
  const toWorld = (x, y) => { at(x, y); return ray.ray.intersectPlane(plane, new THREE.Vector3()); };
  const hitCard = (x, y) => { at(x, y); return ray.intersectObjects(card.children)[0]; };
  const local = (e) => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  canvas.addEventListener("pointermove", (e) => {
    const [x, y] = local(e);
    if (drag) { const p = toWorld(x, y); if (p) C.copy(p.add(drag.offset)); return; }
    const hit = ready && hitCard(x, y);
    canvas.classList.toggle("is-grab", !!hit);
    if (hit && !reduce) { // tilt toward the point under the cursor (uv: 0..1 across the face)
      const u = hit.object === back ? 1 - hit.uv.x : hit.uv.x;
      tilt.tx = (hit.uv.y - 0.5) * -2 * TILT; tilt.ty = (u - 0.5) * 2 * TILT; tilt.ts = 1.05;
    } else { tilt.tx = tilt.ty = 0; tilt.ts = 1; }
  });
  canvas.addEventListener("pointerleave", () => { tilt.tx = tilt.ty = 0; tilt.ts = 1; });
  canvas.addEventListener("pointerdown", (e) => {
    const [x, y] = local(e);
    if (!ready || !hitCard(x, y)) return;
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch {} // (fails only for synthetic pointers)
    drag = { offset: C.clone().sub(toWorld(x, y)) };
    tilt.tx = tilt.ty = 0; tilt.ts = 1;
    canvas.classList.add("is-dragging"); canvas.style.touchAction = "none";
  });
  const release = () => { drag = null; canvas.classList.remove("is-dragging"); canvas.style.touchAction = ""; };
  canvas.addEventListener("pointerup", release);
  // hovering a link gives the card a little push, so it swings as if the row brushed it
  section.querySelectorAll(".contact3d__links a").forEach((a, i) => a.addEventListener("pointerenter", () => {
    if (ready && !drag && !reduce) Cq.x += (i % 2 ? -1 : 1) * 0.035;
  }));
  canvas.addEventListener("pointercancel", release);

  // ---------- simulation ----------
  const G = new THREE.Vector3(0, -7.5, 0), d = new THREE.Vector3();
  const link = (a, b, len, wa, wb) => {
    d.subVectors(b, a); const dist = d.length() || 1e-6, k = (dist - len) / dist / (wa + wb);
    a.addScaledVector(d, k * wa); b.addScaledVector(d, -k * wb);
  };
  function step(dt) {
    const g = G.clone().multiplyScalar(dt * dt);
    P[0].copy(aL); Q[0].copy(aL); P[N - 1].copy(aR); Q[N - 1].copy(aR);
    for (let i = 1; i < N - 1; i++) { const v = P[i].clone().sub(Q[i]).multiplyScalar(0.985); Q[i].copy(P[i]); P[i].add(v).add(g); }
    if (drag) Cq.copy(C); else { const v = C.clone().sub(Cq).multiplyScalar(0.99); Cq.copy(C); C.add(v).add(g); }
    for (let it = 0; it < 16; it++) {
      for (let i = 0; i < N - 1; i++) link(P[i], P[i + 1], rest, i === 0 ? 0 : 1, i + 1 === N - 1 ? 0 : 1);
      link(P[MID], C, CARD_H / 2 + 0.06, 1, drag ? 0 : 0.3); // the card is heavier than the straps
    }
  }
  function sync(t, dt) {
    const up = d.subVectors(P[MID], C).normalize();
    const roll = Math.atan2(-up.x, up.y), vx = (C.x - Cq.x) * 120;
    yaw += ((reduce ? 0 : Math.sin(t * 0.55) * 0.25) + THREE.MathUtils.clamp(vx * 0.8, -1.2, 1.2) - yaw) * 0.07;
    const k = 1 - Math.exp(-dt * 9); // the tilt eases in and out like a damped spring
    tilt.x += (tilt.tx - tilt.x) * k; tilt.y += (tilt.ty - tilt.y) * k; tilt.s += (tilt.ts - tilt.s) * k;
    card.position.copy(C); card.rotation.set(tilt.x, yaw + tilt.y, roll, "ZYX"); card.scale.setScalar(tilt.s);
    clip.position.copy(P[MID]).addScaledVector(up, -0.03); clip.rotation.set(0, yaw, roll, "ZYX");
    const w = 0.05; // straps: a ribbon along the rope, facing the camera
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
    sync(t, dt);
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
  function canvasTexture() {
    const t = new THREE.CanvasTexture(document.createElement("canvas"));
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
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
  // front: cream with rounded corners, the clip slot, the photo, and a message box under it; back: red, the logo
  function drawCards() {
    const cw = 570, ch = 798, R = 40;
    const setup = (tex) => { const c = tex.image; c.width = cw; c.height = ch; return c.getContext("2d"); };
    const f = setup(frontTex), b = setup(backTex);
    const round = (x, l, t, w, h, r) => { x.beginPath(); x.roundRect(l, t, w, h, r); };
    const slot = (x) => { x.fillStyle = "rgba(11,11,12,.85)"; round(x, cw / 2 - 55, 28, 110, 22, 11); x.fill(); };
    const paintFront = (img) => {
      f.clearRect(0, 0, cw, ch);
      f.fillStyle = "#f4efe4"; round(f, 0, 0, cw, ch, R); f.fill();
      slot(f);
      // photo
      const m = 24, pt = 74, pw = cw - m * 2, ph = 470;
      f.save(); round(f, m, pt, pw, ph, 18); f.clip();
      f.fillStyle = "#1a1a1c"; f.fillRect(m, pt, pw, ph);
      if (img) { const s = Math.max(pw / img.width, ph / img.height), w = img.width * s, h = img.height * s; f.drawImage(img, m + (pw - w) / 2, pt + (ph - h) * 0.3, w, h); }
      f.restore();
      // message box: a dark speech bubble pointing up at the photo
      const by = pt + ph + 30, bh = ch - by - m;
      f.fillStyle = "#141416"; round(f, m, by, pw, bh, 18); f.fill();
      f.beginPath(); f.moveTo(m + 60, by + 1); f.lineTo(m + 82, by - 16); f.lineTo(m + 104, by + 1); f.fill();
      f.fillStyle = "#F02D3A"; f.beginPath(); f.arc(m + 34, by + 38, 7, 0, Math.PI * 2); f.fill();
      f.fillStyle = "rgba(242,239,233,.55)"; f.font = "500 18px 'Space Grotesk', sans-serif"; f.textBaseline = "middle";
      f.fillText("message", m + 52, by + 39);
      f.fillStyle = "#f2efe9"; f.font = "800 40px Urbanist, sans-serif"; f.textBaseline = "alphabetic";
      f.fillText("Let’s build", m + 26, by + 112); f.fillText("something together.", m + 26, by + 158);
      frontTex.needsUpdate = true;
    };
    const paintBack = () => {
      b.clearRect(0, 0, cw, ch);
      b.fillStyle = "#d42430"; round(b, 0, 0, cw, ch, R); b.fill(); slot(b);
      b.fillStyle = "#f6efe2"; b.font = "800 92px Urbanist, sans-serif"; b.textAlign = "center"; b.textBaseline = "middle";
      b.fillText("AKHIL.", cw / 2, ch / 2); backTex.needsUpdate = true;
    };
    const img = new Image(); img.src = "assets/about-portrait.webp";
    const redraw = () => { paintFront(img.complete && img.naturalWidth ? img : null); paintBack(); };
    redraw(); img.onload = redraw; document.fonts?.ready.then(redraw);
  }
}
