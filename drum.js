// Work: the project cards on a tilted drum you spin by scrolling, ported from Gouravv015/akhil-portfolio
// (src/work.js): bulged cards that snap to the nearest one. Here it's pared down: no post pass (fisheye,
// glitch, grain), no scanlines, a transparent canvas over the page, and the site's own fonts. Cards and
// buttons are drawn on canvas; real buttons stay for keyboard and screen readers.
import * as THREE from "three";

const PRAVEG = "PRODUCTSQUADS / PRAVEG.AI";
const pravegLink = [["VISIT PRAVEG.AI", "https://praveg.ai"]];
// facts from Akhil's resume and the BUDDY README (same copy as the other site)
const projects = [
  { title: "Hybrid RAG", img: "assets/work/rag.webp", stack: ["QDRANT", "BM25", "RERANKING"], tag: "56% TO 87% ANSWER ACCURACY", note: PRAVEG, color: "#1f4bff", links: pravegLink,
    blurb: "Retrieval for an enterprise data platform. Better chunking and hybrid search raised answer accuracy from 56% to 87% on a 500-document corpus." },
  { title: "Grounded Agents", img: "assets/work/agents.webp", stack: ["LANGGRAPH", "LANGFUSE", "EVALS"], tag: "45% TO 90% GROUNDEDNESS", note: PRAVEG, color: "#ff4a1c", links: pravegLink,
    blurb: "Agents that cite their sources and refuse when the evidence is thin. Groundedness went from 45% to 90%." },
  { title: "MCP Host", img: "assets/work/mcp.webp", stack: ["MCP", "COMPOSIO", "PYTHON"], tag: "REMOTE TOOLS FOR AGENTS", note: PRAVEG, color: "#0f9d6b", links: pravegLink,
    blurb: "An MCP host and client that lets platform agents discover and use tools on remote MCP servers." },
  { title: "Aegis", img: "assets/work/aegis.webp", stack: ["MCP", "LANGGRAPH", "LANGFUSE"], tag: "MCP SECURITY + RAG DIAGNOSTICS", note: "PROJECT / IN PROGRESS", color: "#7a2cff", links: [],
    blurb: "A security layer that checks MCP tool calls before agents run them, and a tool that explains why a RAG answer failed." },
  { title: "BUDDY", img: "assets/work/buddy.webp", stack: ["FASTAPI", "FAISS", "LLAMA-3"], tag: "SKILL ASSESSMENT AGENT", note: "PROJECT / 2026", color: "#c2185b",
    links: [["GITHUB", "https://github.com/AKHIL-SAURABH/BUDDY"], ["LIVE DEMO", "https://catalyst-frontend-fja2.onrender.com"], ["VIDEO", "https://github.com/user-attachments/assets/df852d61-e7c2-4a9c-bb8a-97e3961942a2"]],
    blurb: "Reads a job description and a resume, interviews the candidate, then builds a week-by-week plan to close the skill gaps." },
  { title: "AI Scorecard", img: "assets/work/scorecard.webp", stack: ["REACT", "FASTAPI"], tag: "REACT + FASTAPI", note: "PRODUCTSQUADS", color: "#a86f00", links: [],
    blurb: "An AI Readiness quiz for the company website, owned end to end, from the React interface to the emailed report." },
];

// case-study write-ups for the CASE STUDY button (from the other site's content.js)
const cases = [{"context": "Praveg.ai is an agentic enterprise data platform. Its RAG answers over a 500-document enterprise corpus started at 56% accuracy.", "built": ["Optimized the chunking strategies.", "Hybrid retrieval in Qdrant: dense embeddings plus BM25 sparse vectors.", "Cross-encoder reranking.", "Validation against golden datasets covering direct, multi-turn, table/chart and summarization queries."], "role": "AI SOFTWARE ENGINEER INTERN", "impact": [{"label": "ANSWER ACCURACY", "before": 56, "after": 87, "unit": "%"}], "stats": [["500", "DOCUMENT CORPUS"], ["4", "QUERY TYPES IN THE GOLDEN SET"]], "facts": null, "stack": ["Qdrant", "Dense embeddings", "BM25", "Cross-encoder reranking"], "linkNote": "The platform code is not public. The link opens the product Akhil works on."}, {"context": "Agent answers on the platform measured 45% grounded. The goal was answers backed by evidence, and a refusal when there is not enough of it.", "built": ["Enforced grounding checks in the LangGraph orchestrator.", "Source citations.", "Low-evidence refusal.", "Measurement through Langfuse traces and an automated evaluation harness."], "role": "AI SOFTWARE ENGINEER INTERN", "impact": [{"label": "AGENT GROUNDEDNESS", "before": 45, "after": 90, "unit": "%"}], "stats": null, "facts": null, "stack": ["LangGraph", "Langfuse", "Evaluation harness"], "linkNote": "The platform code is not public. The link opens the product Akhil works on."}, {"context": "Platform agents needed to find and call tools that live on remote servers, next to toolkits managed by Composio.", "built": ["MCP host and client for discovering and invoking tools on remote MCP servers.", "Tool-catalog caching and token handling.", "Works alongside Composio-managed toolkits.", "Co-built in-house MCP servers for an enterprise client."], "role": "AI SOFTWARE ENGINEER INTERN", "impact": null, "stats": null, "facts": ["HOST + CLIENT", "TOOL-CATALOG CACHING", "ENTERPRISE MCP SERVERS"], "stack": ["MCP", "Composio"], "linkNote": "The platform code is not public. The link opens the product Akhil works on."}, {"context": "Agents can call tools with risky permissions, and a wrong RAG answer rarely says what went wrong. Aegis works on both.", "built": ["A layer that scans and guards MCP servers and tool calls for risky permissions and unsafe actions before agents execute them.", "A RAG failure diagnoser that traces retrieval and generation through Langfuse.", "It pinpoints a retrieval miss, weak grounding or a prompt issue, and recommends fixes."], "role": "PERSONAL PROJECT", "impact": null, "stats": null, "facts": ["TOOL-CALL GUARD", "RAG FAILURE DIAGNOSER", "IN PROGRESS"], "stack": ["Python", "LangGraph", "MCP", "Langfuse", "Open-source LLMs"], "linkNote": null}, {"context": "A resume says what someone claims to know, not how well they know it. BUDDY tests the claim in conversation and plans what to learn next.", "built": ["Parses the job description and resume with parallel async LLM calls.", "Maps matched, missing and adjacent skills.", "Adaptive LLaMA-3-70B interview: difficulty moves with each answer, scored by a deterministic 0-100 state machine.", "FAISS RAG over learning resources, with the embedding model lazy-loaded for faster cold starts.", "Week-by-week roadmap and Plotly gap-analysis dashboards, deployed on Render."], "role": "PERSONAL PROJECT", "impact": null, "stats": [["0-100", "SCORED INTERVIEW"], ["3-6", "QUESTIONS PER SKILL"], ["70B", "LLAMA-3 INTERVIEWER"]], "facts": null, "stack": ["Python", "FastAPI", "FAISS", "SentenceTransformers", "LLaMA-3", "Groq", "Streamlit", "Plotly"], "linkNote": "The live demo sleeps when idle and can take a few minutes to wake. The video shows it straight away."}, {"context": "The AI Readiness Scorecard is a quiz on the company website that reports back by email and routes leads.", "built": ["React quiz interface.", "FastAPI validation.", "Automated email reports.", "Lead routing."], "role": "AI SOFTWARE ENGINEER INTERN", "impact": null, "stats": null, "facts": ["REACT QUIZ", "FASTAPI VALIDATION", "EMAIL REPORTS + LEAD ROUTING"], "stack": ["React", "FastAPI"], "linkNote": null}];
projects.forEach((p, i) => (p.case = cases[i]));

const N = projects.length;
const FOCUS = 6.6; // camera -> focused card
const DRUM_Z = 1; // drum axis sits just behind the camera
const DRUM_R = FOCUS + DRUM_Z;
const STEP = 0.38; // angle between cards on the drum (rad): wide enough that big cards never touch
const SKEW = 0.45; // tilts the drum axis: top cards drift left, bottom cards right
const CARD_W = 3.8;
const CARD_H = CARD_W * 0.625;

// ---------- card shader: CRT-curved plane ----------
const cardVert = /* glsl */ `
  uniform float uBend;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    p.z -= (p.x * p.x * 0.12 + p.y * p.y * 0.16) * uBend; // tube-screen bulge
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
const cardFrag = /* glsl */ `
  uniform sampler2D uTex;
  uniform float uOpacity;
  uniform float uTime;
  uniform vec2 uMouse;  // pointer on the card, 0..1
  uniform float uGlow;  // 0 = off .. 1 = pointer right at the edge
  varying vec2 vUv;
  void main() {
    vec2 uv = vUv;
    vec3 c = texture2D(uTex, uv).rgb;
    vec2 e = smoothstep(0.0, 0.03, uv) * smoothstep(0.0, 0.03, 1.0 - uv);
    c *= mix(0.7, 1.0, e.x * e.y); // dark tube edges
    // Border Glow (after React Bits): the rim lights up in the site red around the pointer
    float edge = min(min(uv.x, 1.0 - uv.x) * 1.6, min(uv.y, 1.0 - uv.y));
    float rim = smoothstep(0.014, 0.0, edge) + 0.35 * smoothstep(0.06, 0.0, edge);
    float near = exp(-length((uv - uMouse) * vec2(1.6, 1.0)) * 4.5);
    c += vec3(1.0, 0.36, 0.33) * rim * near * uGlow * 1.4;
    gl_FragColor = vec4(c, uOpacity);
  }
`;

// card artwork, buttons included, so they bend and tilt with the card. Layout (after pranshu-portfolio):
// the project's picture on the left; on the right the number, a tag, the title, the description, tech chips
// and the buttons, in the previous style (project colour over white).
// `hot` / `focus` index the button under the pointer / with keyboard focus. Returns the buttons' rects.
const pictures = {};
function paintCard(g, p, i, actions, hot = -1, focus = -1) {
  const X = 520, R = 1280 - 56; // right panel starts at X, text ends at R
  g.fillStyle = "#121214";
  g.fillRect(0, 0, 1280, 800);
  const pic = pictures[p.img];
  if (pic?.complete && pic.naturalWidth) { // cover the left panel
    const s = Math.max(X / pic.naturalWidth, 800 / pic.naturalHeight), w = pic.naturalWidth * s, h = pic.naturalHeight * s;
    g.drawImage(pic, (X - w) / 2, (800 - h) / 2, w, h);
  }
  const grd = g.createLinearGradient(0, 0, 0, 800);
  grd.addColorStop(0, p.color);
  grd.addColorStop(0.36, p.color);
  grd.addColorStop(0.56, "#ffffff"); // description, chips and buttons sit on the white half
  g.fillStyle = grd;
  g.fillRect(X, 0, 1280 - X, 800);

  // number, "/ 06" and the tag pill
  g.fillStyle = "#fff";
  g.font = "800 128px Urbanist";
  g.fillText(String(i + 1).padStart(2, "0"), X + 48, 150);
  const nw = g.measureText(String(i + 1).padStart(2, "0")).width;
  g.font = '500 24px "JetBrains Mono"';
  g.globalAlpha = 0.7;
  g.fillText(`/ ${String(N).padStart(2, "0")}`, X + 48 + nw + 14, 62);
  g.globalAlpha = 1;
  g.font = '500 20px "JetBrains Mono"';
  const tw = g.measureText(p.tag).width + 36;
  g.fillStyle = "rgba(255,255,255,.2)";
  g.beginPath(); g.roundRect(R - tw, 36, tw, 44, 22); g.fill();
  g.fillStyle = "#fff";
  g.fillText(p.tag, R - tw + 18, 65);

  // title + where it was built
  g.font = "800 66px Urbanist";
  g.fillText(p.title, X + 48, 262, R - X - 48);
  g.font = '500 20px "JetBrains Mono"';
  g.globalAlpha = 0.8;
  g.fillText(p.note, X + 48, 302);
  g.globalAlpha = 1;

  // description
  g.fillStyle = "#151515";
  g.font = '500 29px "Space Grotesk"';
  let line = "", y = 470;
  for (const word of p.blurb.split(" ")) {
    if (g.measureText(line + word).width > R - X - 48) { g.fillText(line, X + 48, y); line = ""; y += 40; }
    line += word + " ";
  }
  g.fillText(line, X + 48, y);

  // tech chips
  g.font = '500 18px "JetBrains Mono"';
  let cx = X + 48;
  for (const t of p.stack) {
    const w = g.measureText(t).width + 30;
    g.strokeStyle = "rgba(0,0,0,.28)"; g.lineWidth = 2;
    g.beginPath(); g.roundRect(cx, y + 30, w, 38, 19); g.stroke();
    g.fillStyle = "#333"; g.fillText(t, cx + 15, y + 55);
    cx += w + 10;
  }

  if (!actions.length) return [];
  // buttons along the bottom, shrunk to fit one row
  let font = 22, rects;
  do {
    g.font = `700 ${font}px "Space Grotesk"`;
    const h = font * 2.4, pad = font, gap = 12;
    let x = X + 48;
    rects = actions.map((a) => {
      const w = g.measureText(a.label).width + pad * 2, r = { x, y: 752 - h, w, h };
      x += w + gap;
      return r;
    });
    font -= 2;
  } while (rects.at(-1).x + rects.at(-1).w > R && font > 14);
  rects.forEach((r, n) => {
    const filled = n === 0 || n === hot || n === focus;
    g.fillStyle = n === hot || n === focus ? p.color : "#0d0d0d";
    if (filled) g.fillRect(r.x, r.y, r.w, r.h);
    g.lineWidth = 3;
    g.strokeStyle = n === hot || n === focus ? p.color : "#0d0d0d";
    g.strokeRect(r.x + 1.5, r.y + 1.5, r.w - 3, r.h - 3);
    if (n === focus) { g.setLineDash([8, 6]); g.strokeStyle = "#0d0d0d"; g.strokeRect(r.x - 8, r.y - 8, r.w + 16, r.h + 16); g.setLineDash([]); }
    g.fillStyle = filled ? "#fff" : "#0d0d0d";
    g.textBaseline = "middle";
    g.fillText(actions[n].label, r.x + (r.w - g.measureText(actions[n].label).width) / 2, r.y + r.h / 2 + 2);
    g.textBaseline = "alphabetic";
  });
  return rects;
}

function initWork(section, { reduced, scrollTo, lenis, openCase }) {
  const canvas = section.querySelector('.work-gl');
  

  // ----- three -----
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);

  const geo = new THREE.PlaneGeometry(CARD_W, CARD_H, 40, 24);
  const cards = projects.map((p, i) => {
    const art = document.createElement('canvas');
    art.width = 1280;
    art.height = 800;
    const tex = new THREE.CanvasTexture(art);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.ShaderMaterial({
      vertexShader: cardVert,
      fragmentShader: cardFrag,
      transparent: true,
      side: THREE.DoubleSide,
      uniforms: { uTex: { value: tex }, uBend: { value: 1 }, uOpacity: { value: 1 }, uTime: { value: 0 }, uMouse: { value: new THREE.Vector2(0.5, 0.5) }, uGlow: { value: 0 } },
    });
    const m = new THREE.Mesh(geo, mat);
    // the card's buttons: each public link
    m.userData.actions = [{ label: 'CASE STUDY ->', cursor: 'OPEN', run: () => openCase(i) },
      ...p.links.map(([label, url]) => ({ label: `${label} ->`, cursor: 'VISIT', run: () => open(url, '_blank', 'noopener') }))];
    m.userData.paint = (hot, focus) => {
      m.userData.rects = paintCard(art.getContext('2d'), p, i, m.userData.actions, hot, focus);
      tex.needsUpdate = true;
    };
    m.userData.paint();
    const pic = (pictures[p.img] = new Image());
    pic.onload = () => m.userData.paint(m.userData.hot ?? -1);
    pic.src = p.img;
    scene.add(m);
    return m;
  });



  let spread = 1; // narrower path on phones
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    spread = Math.min(1, camera.aspect / 1.4);
    // pull back until the whole card fits the width (portrait screens)
    camera.position.z = Math.max(0, (CARD_W * 1.12) / (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect) - FOCUS);
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);

  // ----- scroll -----
  let target = 0, current = 0, active = -1, visible = false;
  const trigger = ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (st) => (target = st.progress * (N - 1)),
    onToggle: (st) => (visible = st.isActive),
  });
  // snap to the nearest card once scrolling settles; done through Lenis so the two never fight
  const cardY = (i) => trigger.start + (trigger.end - trigger.start) * (i / (N - 1));
  let snapTimer;
  lenis?.on('scroll', () => {
    clearTimeout(snapTimer);
    snapTimer = setTimeout(() => {
      if (!trigger.isActive) return;
      const y = cardY(Math.round(trigger.progress * (N - 1)));
      if (Math.abs(scrollY - y) > 2) lenis.scrollTo(y, { duration: 0.9 });
    }, 160);
  });
  // also render while the section scrolls into / out of view
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(section);

  // ----- layout: each card's place is a function of its distance d from focus -----
  function place(m, d) {
    const up = d > 0; // the upcoming card sits lower and further right than the passed one
    const a = -d * STEP * (up ? 1.07 : 1);
    const y = DRUM_R * Math.sin(a);
    m.position.set(-y * (up ? 0.75 : SKEW) * spread, y, DRUM_Z - DRUM_R * Math.cos(a));
    m.rotation.set(a * 4, a * 1.2, a * 0.3); // over-rotated so neighbours read as steep slivers
    const u = m.material.uniforms;
    u.uBend.value = 1 - Math.min(Math.abs(d), 1) * 0.85; // only the focused card bulges
    u.uOpacity.value = Math.min(1, Math.max(0, (2 - Math.abs(d)) * 2));
    m.visible = u.uOpacity.value > 0.001;
  }

  // the camera leans a touch toward the pointer, so the drum feels like a physical object
  const look = { x: 0, y: 0 };
  if (!reduced && matchMedia('(pointer: fine)').matches) {
    addEventListener('pointermove', (e) => {
      look.x = (e.clientX / innerWidth) * 2 - 1;
      look.y = (e.clientY / innerHeight) * 2 - 1;
    });
  }

  // ----- the focused card's buttons are drawn on it; clicks are traced back onto the bent card -----
  const info = section.querySelector('.work-info');
  const actions = info.querySelector('.work-actions');
  let hot = -1;
  const settled = () => visible && Math.abs(current - active) < 0.08;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), inv = new THREE.Matrix4();
  // screen point -> where it lands on the focused card, in card pixels (1280 x 800), or null
  const cardPoint = (e) => {
    const m = cards[active];
    if (!settled() || !m) return null;
    const r = canvas.getBoundingClientRect();
    const cx = (e.clientX - r.left) / r.width - 0.5, cy = 0.5 - (e.clientY - r.top) / r.height;
    ndc.set(cx * 2, cy * 2);
    ray.setFromCamera(ndc, camera);
    inv.copy(m.matrixWorld).invert();
    const o = ray.ray.origin.clone().applyMatrix4(inv), d = ray.ray.direction.clone().transformDirection(inv);
    const bend = m.material.uniforms.uBend.value;
    let x = 0, y = 0, z = 0;
    for (let n = 0; n < 4; n++) { // the vertex shader bulges the card; walk the ray onto that surface
      const t = (z - o.z) / d.z;
      x = o.x + t * d.x;
      y = o.y + t * d.y;
      z = -(x * x * 0.12 + y * y * 0.16) * bend;
    }
    return { px: (x / CARD_W + 0.5) * 1280, py: (0.5 - y / CARD_H) * 800 };
  };
  // which drawn button of the focused card is under the pointer (-1 for none)
  const hit = (e) => {
    const p = cardPoint(e), rects = cards[active]?.userData.rects;
    if (!p || !rects) return -1;
    return rects.findIndex((b) => p.px >= b.x && p.px <= b.x + b.w && p.py >= b.y && p.py <= b.y + b.h);
  };
  // Tilted Card + Border Glow on the focused card: it leans toward the pointer and lifts a touch, and its
  // rim glows red near the pointer, brightest when the pointer is close to an edge
  const tilt = { x: 0, y: 0, g: 0 }, aim = { x: 0, y: 0, g: 0 };
  const aimAt = (e) => {
    const p = cardPoint(e);
    if (!p || p.px < 0 || p.px > 1280 || p.py < 0 || p.py > 800) { aim.x = aim.y = aim.g = 0; return; }
    const u = p.px / 1280, v = p.py / 800;
    aim.x = (v - 0.5) * 0.24; aim.y = (u - 0.5) * 0.34;
    const d = Math.min(u, 1 - u, v * 0.625, (1 - v) * 0.625); // distance to the nearest edge, in card widths
    aim.g = Math.max(0.35, 1 - d / 0.18);
    cards[active].material.uniforms.uMouse.value.set(u, 1 - v);
  };
  const setHot = (n) => {
    if (n === hot) return;
    hot = n;
    cards[active].userData.paint(hot);
    canvas.dataset.cursor = hot < 0 ? 'SCROLL' : cards[active].userData.actions[hot].cursor;
    canvas.dispatchEvent(new PointerEvent('pointerover', { bubbles: true })); // refresh the custom cursor's label
  };
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; setHot(hit(e)); if (!reduced) aimAt(e); });
  canvas.addEventListener('pointerleave', () => { setHot(-1); aim.x = aim.y = aim.g = 0; });
  canvas.addEventListener('click', (e) => { const n = hit(e); if (n >= 0) cards[active].userData.actions[n].run(); });

  // real buttons for keyboard and screen readers, visually hidden: focusing one lights it up on the card
  const showInfo = (i) => {
    const p = projects[i];
    info.querySelector('h3').textContent = p.title;
    info.querySelector('p').textContent = p.blurb;
    actions.replaceChildren(...cards[i].userData.actions.map((a, n) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = a.label.replace(' ->', '');
      b.addEventListener('click', a.run);
      b.addEventListener('focus', () => cards[i].userData.paint(-1, n));
      b.addEventListener('blur', () => cards[i].userData.paint());
      return b;
    }));
  };

  const clock = new THREE.Clock();
  function frame() {
    requestAnimationFrame(frame);
    if (!visible || document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.1);
    const t = clock.elapsedTime;
    const prev = current;
    current += (target - current) * (reduced ? 1 : 1 - Math.exp(-dt * 5)); // same feel at any fps
    const vel = Math.abs(current - prev) / Math.max(dt, 1e-3) / 60;
    const ease = 1 - Math.exp(-dt * 3);
    camera.rotation.y += (-look.x * 0.045 - camera.rotation.y) * ease;
    camera.rotation.x += (-look.y * 0.03 - camera.rotation.x) * ease;

    const k = 1 - Math.exp(-dt * 8);
    for (const key of ["x", "y", "g"]) tilt[key] += (aim[key] - tilt[key]) * k;
    cards.forEach((m, i) => {
      place(m, i - current);
      m.material.uniforms.uTime.value = t;
      const on = i === active;
      if (on) { m.rotation.x += tilt.x; m.rotation.y += tilt.y; }
      m.scale.setScalar(on ? 1 + tilt.g * 0.03 : 1);
      m.material.uniforms.uGlow.value = on ? tilt.g : 0;
    });


    const a = Math.round(current);
    if (a !== active) {
      if (active >= 0) cards[active].userData.paint();
      hot = -1; aim.x = aim.y = aim.g = 0;
      active = a;
      showInfo(a);
    }

    renderOnce();
  }
  function renderOnce() {
    renderer.render(scene, camera);
  }
  frame();
}

// boot: ScrollTrigger and Lenis come from the CDN scripts set up in script.js
const section = document.querySelector(".drum");
if (section && window.ScrollTrigger) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lenis = window.lenis;
  const dlg = document.getElementById("case");
  const openCase = (i) => {
    const p = projects[i], c = p.case, esc = (t) => String(t).replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[m]);
    const nums = [...(c.impact || []).map((x) => [`${x.before}${x.unit} → ${x.after}${x.unit}`, x.label]), ...(c.stats || [])];
    dlg.querySelector(".case__body").innerHTML = `
      <p class="case__k">${esc(p.note)} · ${esc(c.role)}</p>
      <h2 class="case__t">${esc(p.title)}</h2>
      <p class="case__lead">${esc(c.context)}</p>
      ${nums.length ? `<dl class="case__nums">${nums.map(([v, l]) => `<div><dt>${esc(l)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""}
      ${c.facts ? `<ul class="case__facts">${c.facts.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>` : ""}
      <h3>What was built</h3><ul class="case__built">${c.built.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>
      <h3>Stack</h3><ul class="case__stack">${c.stack.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
      ${p.links.length ? `<div class="case__links">${p.links.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)} ↗</a>`).join("")}</div>` : ""}
      ${c.linkNote ? `<p class="case__note">${esc(c.linkNote)}</p>` : ""}`;
    dlg.querySelector(".case__body").scrollTop = 0;
    lenis?.stop();
    dlg.showModal();
  };
  dlg.addEventListener("close", () => lenis?.start());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); }); // click outside the panel
  const start = () => initWork(section, {
    reduced, lenis, openCase,
    scrollTo: (y) => (lenis ? lenis.scrollTo(y, { duration: 1 }) : scrollTo({ top: y, behavior: "smooth" })),
  });
  // the cards are drawn in the site's fonts: wait for them so the first paint isn't in a fallback font
  (document.fonts ? Promise.all(['800 120px Urbanist', '500 28px "JetBrains Mono"', '500 34px "Space Grotesk"', '700 26px "Space Grotesk"'].map((f) => document.fonts.load(f))) : Promise.resolve()).finally(start);
}
