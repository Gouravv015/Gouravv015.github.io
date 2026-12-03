// Contact: the hero's 3D head on the right, drawn as a 1-bit ordered dither (cream dots on the page's black) that
// the cursor burns through to full colour, knitting back cell by cell as it lingers (after React Bits' Dither
// Veil). An ID card hangs from the neck on a lanyard (after React Bits' Lanyard): a verlet rope pinned at both sides
// of the neck with the card's clip at its lowest point; grab the card to swing it, click it to email.
// One WebGL renderer, three passes a frame: the head into a render target -> a full-screen dither shader that reads
// it (plus a small cursor-trail mask) -> the lanyard and card drawn normally on top.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const section = document.querySelector(".contact3d");
const canvas = section?.querySelector(".contact3d__canvas");
const EMAIL = "akhilsaurabh65@gmail.com";

if (canvas) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 7);
  const VIS_H = 2 * Math.tan(THREE.MathUtils.degToRad(15)) * 7; // visible height at z = 0

  // ---------- the head (rendered into a target, then dithered) ----------
  const headScene = new THREE.Scene();
  headScene.add(new THREE.HemisphereLight(0xffffff, 0x2a2018, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 3.2);
  key.position.set(-2.5, 3, 4);
  headScene.add(key);
  const head = new THREE.Group();
  headScene.add(head);
  let size = null; // the model's size (its own units, centred on the origin)
  const rt = new THREE.WebGLRenderTarget(2, 2);

  // dither pass: one full-screen triangle
  const mask = { w: 2, h: 2, data: new Uint8Array(4), tex: null, live: false };
  mask.tex = new THREE.DataTexture(mask.data, 2, 2, THREE.RedFormat);
  const ditherMat = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: {
      tHead: { value: rt.texture }, tMask: { value: mask.tex },
      uRes: { value: new THREE.Vector2(1, 1) }, uCell: { value: 3 },
      uInk: { value: new THREE.Color("#0b0b0c") }, uPaper: { value: new THREE.Color("#f2efe9") },
    },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `
      uniform sampler2D tHead; uniform sampler2D tMask; uniform vec2 uRes; uniform float uCell; uniform vec3 uInk; uniform vec3 uPaper;
      float bayer2(vec2 a){ a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
      float bayer4(vec2 a){ return bayer2(0.5 * a) * 0.25 + bayer2(a); }
      float bayer8(vec2 a){ return bayer4(0.5 * a) * 0.25 + bayer2(a); }
      void main(){
        vec2 cell = floor(gl_FragCoord.xy / uCell);
        vec2 uv = (cell + 0.5) * uCell / uRes;
        vec4 h = texture2D(tHead, uv);
        if (h.a < 0.5) discard;                        // outside the head: the page shows through
        vec3 c = pow(h.rgb, vec3(1.0 / 2.2));           // the target holds linear light
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        l = clamp((l - 0.5) * 1.3 + 0.52, 0.0, 1.0);
        vec3 col = l > bayer8(cell) ? uPaper : uInk;    // 1-bit ordered dither
        float m = texture2D(tMask, uv).r;               // cursor trail: full colour where it's been,
        if (m > bayer8(cell.yx + 3.0)) col = c;         // knitting back cell by cell as it fades
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const fsGeo = new THREE.BufferGeometry();
  fsGeo.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  fsGeo.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const ditherScene = new THREE.Scene();
  ditherScene.add(new THREE.Mesh(fsGeo, ditherMat));
  const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // ---------- the lanyard and card ----------
  const lanScene = new THREE.Scene();
  lanScene.add(new THREE.AmbientLight(0xffffff, 1.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-2, 3, 5);
  lanScene.add(sun);

  const CARD_W = 0.7, CARD_H = 1.0, N = 17, MID = 8; // rope points; the clip is the middle one
  const strapTex = makeStrapTexture();
  const cardTex = new THREE.CanvasTexture(document.createElement("canvas"));
  cardTex.colorSpace = THREE.SRGBColorSpace; cardTex.anisotropy = 8;
  const back = new THREE.MeshStandardMaterial({ color: "#d42430", roughness: 0.55 });
  const edge = new THREE.MeshStandardMaterial({ color: "#e9e2d2", roughness: 0.5 });
  const card = new THREE.Mesh(new THREE.BoxGeometry(CARD_W, CARD_H, 0.01),
    [edge, edge, edge, edge, new THREE.MeshStandardMaterial({ map: cardTex, roughness: 0.42 }), back]);
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.03), new THREE.MeshStandardMaterial({ color: "#b9bcc2", metalness: 0.8, roughness: 0.3 }));
  lanScene.add(card, clip);
  const strapGeo = new THREE.BufferGeometry();
  const strapPos = new Float32Array(N * 2 * 3), strapUv = new Float32Array(N * 2 * 2), strapIdx = [];
  for (let i = 0; i < N; i++) {
    strapUv.set([(i / (N - 1)) * 6, 0, (i / (N - 1)) * 6, 1], i * 4);
    if (i < N - 1) strapIdx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  strapGeo.setAttribute("position", new THREE.BufferAttribute(strapPos, 3));
  strapGeo.setAttribute("uv", new THREE.BufferAttribute(strapUv, 2));
  strapGeo.setIndex(strapIdx);
  const strap = new THREE.Mesh(strapGeo, new THREE.MeshStandardMaterial({ map: strapTex, side: THREE.DoubleSide, roughness: 0.8 }));
  strap.frustumCulled = false;
  lanScene.add(strap);

  // rope state (world units): N points, both ends pinned to the neck; the card's centre is one more point (C)
  const P = Array.from({ length: N }, () => new THREE.Vector3()), Q = P.map((p) => p.clone());
  const C = new THREE.Vector3(), Cq = new THREE.Vector3();
  let rest = 0.1, ready = false, yaw = 0;
  const anchorL = new THREE.Vector3(), anchorR = new THREE.Vector3();
  function anchors() {
    const s = size;
    anchorL.set(-s.x * 0.14, -s.y * 0.36, s.z * 0.12); anchorR.set(s.x * 0.14, -s.y * 0.36, s.z * 0.12);
    head.localToWorld(anchorL); head.localToWorld(anchorR);
  }
  function resetRope() {
    anchors();
    const drop = VIS_H * 0.2, clipAt = anchorL.clone().lerp(anchorR, 0.5).add(new THREE.Vector3(0, -drop, 0.15));
    for (let i = 0; i < N; i++) {
      const t = i <= MID ? i / MID : (i - MID) / (N - 1 - MID);
      P[i].copy(i <= MID ? anchorL.clone().lerp(clipAt, t) : clipAt.clone().lerp(anchorR, t)); Q[i].copy(P[i]);
    }
    rest = anchorL.distanceTo(clipAt) / MID;
    C.copy(clipAt).add(new THREE.Vector3(0, -CARD_H / 2 - 0.05, 0)); Cq.copy(C);
    ready = true;
  }

  // ---------- layout ----------
  let W = 1, H = 1, dpr = 1;
  function layout() {
    W = section.clientWidth; H = section.clientHeight; dpr = Math.min(devicePixelRatio, 2);
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    rt.setSize(Math.round(W * dpr), Math.round(H * dpr));
    ditherMat.uniforms.uRes.value.set(W * dpr, H * dpr);
    ditherMat.uniforms.uCell.value = Math.max(2, Math.round(2.5 * dpr));
    // the cursor mask: one cell per 8 css px, linearly filtered
    mask.w = Math.ceil(W / 8); mask.h = Math.ceil(H / 8); mask.data = new Uint8Array(mask.w * mask.h);
    mask.tex.dispose(); mask.tex = new THREE.DataTexture(mask.data, mask.w, mask.h, THREE.RedFormat);
    mask.tex.magFilter = mask.tex.minFilter = THREE.LinearFilter; mask.tex.needsUpdate = true;
    ditherMat.uniforms.tMask.value = mask.tex;
    if (size) place();
  }
  function place() { // head on the right (centred and smaller on narrow screens), top part of the section
    const visW = VIS_H * camera.aspect, narrow = camera.aspect < 1;
    const h = VIS_H * (narrow ? 0.36 : 0.5);
    head.scale.setScalar(h / size.y);
    head.position.set(narrow ? 0 : visW * 0.2, VIS_H * (narrow ? 0.22 : 0.2), 0);
    head.updateMatrixWorld(true);
    resetRope();
  }

  new GLTFLoader().load("assets/head.glb", ({ scene: m }) => {
    m.traverse((o) => { if (o.isMesh) { o.material.flatShading = true; o.material.side = THREE.DoubleSide; } });
    const box = new THREE.Box3().setFromObject(m);
    m.position.sub(box.getCenter(new THREE.Vector3()));
    size = box.getSize(new THREE.Vector3());
    head.add(m);
    place();
  });

  // ---------- pointer: head turns, trail burns, card drags ----------
  const ptr = { x: -1, y: -1, nx: 0, ny: 0, in: false };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  let drag = null; // { offset, start, t0, moved }
  const toWorld = (x, y, z) => {
    ndc.set((x / W) * 2 - 1, 1 - (y / H) * 2); ray.setFromCamera(ndc, camera);
    plane.constant = -z; return ray.ray.intersectPlane(plane, new THREE.Vector3());
  };
  const hitsCard = (x, y) => { ndc.set((x / W) * 2 - 1, 1 - (y / H) * 2); ray.setFromCamera(ndc, camera); return ray.intersectObject(card).length > 0; };
  const local = (e) => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  canvas.addEventListener("pointermove", (e) => {
    [ptr.x, ptr.y] = local(e); ptr.in = true;
    ptr.nx = (ptr.x / W) * 2 - 1; ptr.ny = (ptr.y / H) * 2 - 1;
    if (drag) {
      const p = toWorld(ptr.x, ptr.y, C.z); if (p) C.copy(p.add(drag.offset));
      if (Math.hypot(ptr.x - drag.sx, ptr.y - drag.sy) > 5) drag.moved = true;
    } else canvas.classList.toggle("is-grab", ready && hitsCard(ptr.x, ptr.y));
  });
  canvas.addEventListener("pointerleave", () => { ptr.in = false; });
  canvas.addEventListener("pointerdown", (e) => {
    const [x, y] = local(e);
    if (!ready || !hitsCard(x, y)) return;
    e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch {} // (fails only for synthetic pointers)
    const p = toWorld(x, y, C.z);
    drag = { offset: C.clone().sub(p), sx: x, sy: y, t0: performance.now(), moved: false };
    canvas.classList.add("is-dragging"); canvas.style.touchAction = "none";
  });
  const release = () => {
    if (!drag) return;
    if (!drag.moved && performance.now() - drag.t0 < 400) location.href = `mailto:${EMAIL}`; // a click: write an email
    drag = null; canvas.classList.remove("is-dragging"); canvas.style.touchAction = "";
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);

  // ---------- simulation ----------
  const G = new THREE.Vector3(0, -7.5, 0), tmp = new THREE.Vector3();
  function step(dt) {
    anchors();
    P[0].copy(anchorL); P[N - 1].copy(anchorR); Q[0].copy(anchorL); Q[N - 1].copy(anchorR);
    const g = tmp.copy(G).multiplyScalar(dt * dt);
    for (let i = 1; i < N - 1; i++) { const p = P[i], v = p.clone().sub(Q[i]).multiplyScalar(0.985); Q[i].copy(p); p.add(v).add(g); }
    if (!drag) { const v = C.clone().sub(Cq).multiplyScalar(0.99); Cq.copy(C); C.add(v).add(g); } else Cq.copy(C);
    const link = (a, b, len, wa, wb) => {
      const d = tmp.subVectors(b, a), dist = d.length() || 1e-6, k = (dist - len) / dist / (wa + wb);
      a.addScaledVector(d, k * wa); b.addScaledVector(d, -k * wb);
    };
    for (let it = 0; it < 14; it++) {
      for (let i = 0; i < N - 1; i++) link(P[i], P[i + 1], rest, i === 0 ? 0 : 1, i + 1 === N - 1 ? 0 : 1);
      link(P[MID], C, CARD_H / 2 + 0.05, 1, drag ? 0 : 0.35); // the card is heavier than the strap
      for (let i = 1; i < N - 1; i++) P[i].z = Math.max(P[i].z, anchorL.z); // the strap hangs in front of the neck
    }
  }

  function syncMeshes(t) {
    // card: hangs from the clip, rolls with the rope and twists a little as it swings
    const up = tmp.subVectors(P[MID], C).normalize();
    const roll = Math.atan2(-up.x, up.y), vx = (C.x - Cq.x) * 60;
    yaw += ((reduce ? 0 : Math.sin(t * 0.6) * 0.22) + THREE.MathUtils.clamp(vx * 0.9, -1.1, 1.1) - yaw) * 0.08;
    card.position.copy(C); card.rotation.set(0, yaw, roll, "ZYX");
    clip.position.copy(P[MID]).addScaledVector(up, -0.02); clip.rotation.set(0, yaw, roll, "ZYX");
    // strap: a ribbon along the rope, turned to face the camera
    const w = 0.045;
    for (let i = 0; i < N; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)];
      const tng = new THREE.Vector3().subVectors(b, a).normalize(), side = new THREE.Vector3(0, 0, 1).cross(tng).normalize().multiplyScalar(w);
      strapPos.set([P[i].x + side.x, P[i].y + side.y, P[i].z + side.z, P[i].x - side.x, P[i].y - side.y, P[i].z - side.z], i * 6);
    }
    strapGeo.attributes.position.needsUpdate = true;
    strapGeo.computeVertexNormals();
  }

  // ---------- cursor trail ----------
  function trail(dt) {
    const d = mask.data; let any = false;
    const fade = Math.round((dt / 1.2) * 255);
    for (let i = 0; i < d.length; i++) if (d[i]) { d[i] = Math.max(0, d[i] - fade); any = true; }
    if (ptr.in && !drag && !reduce) {
      const R = 150 / 8, cx = ptr.x / 8, cy = (H - ptr.y) / 8; // rows count from the bottom, like gl_FragCoord
      for (let y = Math.max(0, Math.floor(cy - R)); y < Math.min(mask.h, cy + R); y++)
        for (let x = Math.max(0, Math.floor(cx - R)); x < Math.min(mask.w, cx + R); x++) {
          const k = 1 - Math.hypot(x - cx, y - cy) / R; if (k <= 0) continue;
          const v = Math.min(255, k * 2.2 * 255) | 0; if (v > d[y * mask.w + x]) d[y * mask.w + x] = v;
        }
      any = true;
    }
    if (any || mask.live) mask.tex.needsUpdate = true;
    mask.live = any;
  }

  // ---------- loop (only while the section is on screen) ----------
  let visible = false, raf = 0, last = 0, acc = 0, look = { y: 0, x: 0 };
  function frame(now) {
    raf = visible ? requestAnimationFrame(frame) : 0;
    const t = now / 1000, dt = Math.min(0.05, last ? t - last : 0.016); last = t;
    if (size) {
      const ty = -0.28 + (ptr.in ? ptr.nx * 0.35 : 0), tx = ptr.in ? ptr.ny * 0.15 : 0; // faces the page, follows the cursor
      look.y += (ty - look.y) * (1 - Math.exp(-dt * 4)); look.x += (tx - look.x) * (1 - Math.exp(-dt * 4));
      head.rotation.set(look.x, look.y, 0); head.updateMatrixWorld(true);
      acc += dt; while (acc > 1 / 120) { step(1 / 120); acc -= 1 / 120; }
      syncMeshes(t);
    }
    trail(dt);
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(headScene, camera);
    renderer.setRenderTarget(null); renderer.clear();
    renderer.render(ditherScene, orthoCam);
    renderer.autoClear = false; renderer.clearDepth(); renderer.render(lanScene, camera); renderer.autoClear = true;
  }
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) { last = 0; raf = requestAnimationFrame(frame); }
  }, { rootMargin: "200px" }).observe(section);
  new ResizeObserver(layout).observe(section);
  layout();
  drawCard(cardTex);

  // ---------- textures ----------
  function makeStrapTexture() {
    const c = Object.assign(document.createElement("canvas"), { width: 512, height: 64 }), x = c.getContext("2d");
    x.fillStyle = "#d8222e"; x.fillRect(0, 0, 512, 64);
    x.fillStyle = "rgba(0,0,0,.18)"; x.fillRect(0, 0, 512, 5); x.fillRect(0, 59, 512, 5);
    x.fillStyle = "#f6efe2"; x.font = "800 30px Urbanist, sans-serif"; x.textBaseline = "middle";
    x.fillText("AKHIL SAURABH  •  AKHIL SAURABH  •", 8, 33);
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    document.fonts?.ready.then(() => { x.fillStyle = "#d8222e"; x.fillRect(0, 5, 512, 54); x.fillStyle = "#f6efe2"; x.fillText("AKHIL SAURABH  •  AKHIL SAURABH  •", 8, 33); t.needsUpdate = true; });
    return t;
  }
  function drawCard(tex) {
    const cw = 560, ch = 800, c = tex.image; c.width = cw; c.height = ch;
    const x = c.getContext("2d");
    const paint = (photo) => {
      x.clearRect(0, 0, cw, ch);
      x.fillStyle = "#f4efe4"; x.fillRect(0, 0, cw, ch);
      x.fillStyle = "#F02D3A"; x.fillRect(0, 0, cw, 150);
      x.fillStyle = "#0b0b0c"; x.beginPath(); x.roundRect(cw / 2 - 50, 26, 100, 20, 10); x.fill(); // slot for the clip
      x.fillStyle = "#fff"; x.font = "800 50px Urbanist, sans-serif"; x.textBaseline = "alphabetic"; x.fillText("AKHIL", 40, 118);
      x.fillStyle = "#0b0b0c"; x.fillText(".", 40 + x.measureText("AKHIL").width, 118);
      x.fillStyle = "rgba(255,255,255,.85)"; x.font = "500 20px 'Space Grotesk', sans-serif"; x.textAlign = "right"; x.fillText("ID · 0042", cw - 40, 116); x.textAlign = "left";
      // photo
      const px = 40, py = 185, pw = 200, ph = 250;
      x.fillStyle = "#d9cfbd"; x.fillRect(px, py, pw, ph);
      if (photo) { const s = Math.max(pw / photo.width, ph / photo.height), w = photo.width * s, h = photo.height * s; x.save(); x.beginPath(); x.rect(px, py, pw, ph); x.clip(); x.drawImage(photo, px + (pw - w) / 2, py + (ph - h) / 2, w, h); x.restore(); }
      // details beside the photo
      x.fillStyle = "#8a8780"; x.font = "500 16px 'Space Grotesk', sans-serif"; x.fillText("ROLE", 264, 210);
      x.fillStyle = "#0b0b0c"; x.font = "600 22px 'Space Grotesk', sans-serif"; x.fillText("AI Software", 264, 240); x.fillText("Engineer", 264, 268);
      x.fillStyle = "#8a8780"; x.font = "500 16px 'Space Grotesk', sans-serif"; x.fillText("BASED IN", 264, 316);
      x.fillStyle = "#0b0b0c"; x.font = "600 22px 'Space Grotesk', sans-serif"; x.fillText("India", 264, 344);
      x.fillStyle = "#8a8780"; x.font = "500 16px 'Space Grotesk', sans-serif"; x.fillText("STATUS", 264, 392);
      x.fillStyle = "#F02D3A"; x.font = "600 22px 'Space Grotesk', sans-serif"; x.fillText("Open to work", 264, 420);
      // name
      x.fillStyle = "#0b0b0c"; x.font = "800 54px Urbanist, sans-serif"; x.fillText("AKHIL", 40, 520); x.fillText("SAURABH", 40, 572);
      x.fillStyle = "#F02D3A"; x.fillRect(40, 596, 60, 5);
      // contact
      x.fillStyle = "#0b0b0c"; x.font = "500 21px 'Space Grotesk', sans-serif";
      x.fillText(EMAIL, 40, 640); x.fillText("github.com/AKHIL-SAURABH", 40, 672); x.fillText("akhilsaurabh.in", 40, 704);
      // barcode
      let bx = 40; for (let i = 0; i < 52 && bx < cw - 40; i++) { const bw = [2, 3, 5][(i * 7 + 3) % 3]; x.fillStyle = "#0b0b0c"; x.fillRect(bx, 730, bw, 46); bx += bw + [2, 4, 3][(i * 5 + 1) % 3]; }
      tex.needsUpdate = true;
    };
    paint(null);
    const img = new Image(); img.src = "assets/about-portrait.webp";
    const redraw = () => paint(img.complete && img.naturalWidth ? img : null);
    img.onload = redraw; document.fonts?.ready.then(redraw);
  }
}
