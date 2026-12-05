// Work: the project cards on a tilted drum you spin by scrolling (motion from Gouravv015/akhil-portfolio
// src/work.js). The cards are real HTML placed in 3D by three.js's CSS3DRenderer, so each one can wear
// React Bits' Border Glow (edge light in a cone toward the cursor, in the card's own colour) and Tilted Card
// (springy tilt toward the cursor, scale-up and glare), with real, clickable buttons.
import * as THREE from "three";
import { CSS3DRenderer, CSS3DObject } from "three/addons/renderers/CSS3DRenderer.js";

const PRAVEG = "PRODUCTSQUADS / PRAVEG.AI";
const pravegLink = [["VISIT PRAVEG.AI", "https://praveg.ai"]];
// facts from Akhil's resume and the BUDDY README (same copy as the other site)
const projects = [
  { title: "Hybrid RAG", logo: true, img: "assets/work/rag.webp", stack: ["QDRANT", "BM25", "RERANKING"], tag: "56% TO 87% ANSWER ACCURACY", note: PRAVEG, color: "#1f4bff", links: pravegLink,
    blurb: "Retrieval for an enterprise data platform. Better chunking and hybrid search raised answer accuracy from 56% to 87% on a 500-document corpus." },
  { title: "Grounded Agents", logo: true, img: "assets/work/agents.webp", stack: ["LANGGRAPH", "LANGFUSE", "EVALS"], tag: "45% TO 90% GROUNDEDNESS", note: PRAVEG, color: "#ff4a1c", links: pravegLink,
    blurb: "Agents that cite their sources and refuse when the evidence is thin. Groundedness went from 45% to 90%." },
  { title: "MCP Host", logo: true, img: "assets/work/mcp.webp", stack: ["MCP", "COMPOSIO", "PYTHON"], tag: "REMOTE TOOLS FOR AGENTS", note: PRAVEG, color: "#0f9d6b", links: pravegLink,
    blurb: "An MCP host and client that lets platform agents discover and use tools on remote MCP servers." },
  { title: "Aegis", img: "assets/work/aegis.webp", stack: ["MCP", "LANGGRAPH", "LANGFUSE"], tag: "MCP SECURITY + RAG DIAGNOSTICS", note: "PROJECT / IN PROGRESS", color: "#7a2cff", links: [],
    blurb: "A security layer that checks MCP tool calls before agents run them, and a tool that explains why a RAG answer failed." },
  { title: "BUDDY", img: "assets/work/buddy.webp", stack: ["FASTAPI", "FAISS", "LLAMA-3"], tag: "SKILL ASSESSMENT AGENT", note: "PROJECT / 2026", color: "#c2185b",
    links: [["GITHUB", "https://github.com/AKHIL-SAURABH/BUDDY"], ["LIVE DEMO", "https://catalyst-frontend-fja2.onrender.com"], ["VIDEO", "https://github.com/user-attachments/assets/df852d61-e7c2-4a9c-bb8a-97e3961942a2"]],
    blurb: "Reads a job description and a resume, interviews the candidate, then builds a week-by-week plan to close the skill gaps." },
  { title: "AI Scorecard", img: "assets/work/scorecard.webp", stack: ["REACT", "FASTAPI"], tag: "REACT + FASTAPI", note: "PRODUCTSQUADS", color: "#a86f00", links: [],
    blurb: "An AI Readiness quiz for the company website, owned end to end, from the React interface to the emailed report." },
  { title: "More on GitHub", img: "assets/work/github.webp", stack: ["HEALTHSPHERE", "RETAILSENSE", "CROPAI"], tag: "EVERYTHING ELSE", note: "GITHUB.COM/AKHIL-SAURABH", color: "#F02D3A",
    links: [["VISIT GITHUB", "https://github.com/AKHIL-SAURABH"]], noCase: true,
    blurb: "For more, head to his GitHub: data analytics and ML projects, HealthSphere, RetailSense, CropAI and the code behind everything above." },
];

// case-study write-ups for the CASE STUDY button (from the other site's content.js)
const cases = [{"context": "Praveg.ai is an agentic enterprise data platform. Its RAG answers over a 500-document enterprise corpus started at 56% accuracy.", "built": ["Optimized the chunking strategies.", "Hybrid retrieval in Qdrant: dense embeddings plus BM25 sparse vectors.", "Cross-encoder reranking.", "Validation against golden datasets covering direct, multi-turn, table/chart and summarization queries."], "role": "AI SOFTWARE ENGINEER INTERN", "impact": [{"label": "ANSWER ACCURACY", "before": 56, "after": 87, "unit": "%"}], "stats": [["500", "DOCUMENT CORPUS"], ["4", "QUERY TYPES IN THE GOLDEN SET"]], "facts": null, "stack": ["Qdrant", "Dense embeddings", "BM25", "Cross-encoder reranking"], "linkNote": "The platform code is not public. The link opens the product Akhil works on."}, {"context": "Agent answers on the platform measured 45% grounded. The goal was answers backed by evidence, and a refusal when there is not enough of it.", "built": ["Enforced grounding checks in the LangGraph orchestrator.", "Source citations.", "Low-evidence refusal.", "Measurement through Langfuse traces and an automated evaluation harness."], "role": "AI SOFTWARE ENGINEER INTERN", "impact": [{"label": "AGENT GROUNDEDNESS", "before": 45, "after": 90, "unit": "%"}], "stats": null, "facts": null, "stack": ["LangGraph", "Langfuse", "Evaluation harness"], "linkNote": "The platform code is not public. The link opens the product Akhil works on."}, {"context": "Platform agents needed to find and call tools that live on remote servers, next to toolkits managed by Composio.", "built": ["MCP host and client for discovering and invoking tools on remote MCP servers.", "Tool-catalog caching and token handling.", "Works alongside Composio-managed toolkits.", "Co-built in-house MCP servers for an enterprise client."], "role": "AI SOFTWARE ENGINEER INTERN", "impact": null, "stats": null, "facts": ["HOST + CLIENT", "TOOL-CATALOG CACHING", "ENTERPRISE MCP SERVERS"], "stack": ["MCP", "Composio"], "linkNote": "The platform code is not public. The link opens the product Akhil works on."}, {"context": "Agents can call tools with risky permissions, and a wrong RAG answer rarely says what went wrong. Aegis works on both.", "built": ["A layer that scans and guards MCP servers and tool calls for risky permissions and unsafe actions before agents execute them.", "A RAG failure diagnoser that traces retrieval and generation through Langfuse.", "It pinpoints a retrieval miss, weak grounding or a prompt issue, and recommends fixes."], "role": "PERSONAL PROJECT", "impact": null, "stats": null, "facts": ["TOOL-CALL GUARD", "RAG FAILURE DIAGNOSER", "IN PROGRESS"], "stack": ["Python", "LangGraph", "MCP", "Langfuse", "Open-source LLMs"], "linkNote": null}, {"context": "A resume says what someone claims to know, not how well they know it. BUDDY tests the claim in conversation and plans what to learn next.", "built": ["Parses the job description and resume with parallel async LLM calls.", "Maps matched, missing and adjacent skills.", "Adaptive LLaMA-3-70B interview: difficulty moves with each answer, scored by a deterministic 0-100 state machine.", "FAISS RAG over learning resources, with the embedding model lazy-loaded for faster cold starts.", "Week-by-week roadmap and Plotly gap-analysis dashboards, deployed on Render."], "role": "PERSONAL PROJECT", "impact": null, "stats": [["0-100", "SCORED INTERVIEW"], ["3-6", "QUESTIONS PER SKILL"], ["70B", "LLAMA-3 INTERVIEWER"]], "facts": null, "stack": ["Python", "FastAPI", "FAISS", "SentenceTransformers", "LLaMA-3", "Groq", "Streamlit", "Plotly"], "linkNote": "The live demo sleeps when idle and can take a few minutes to wake. The video shows it straight away."}, {"context": "The AI Readiness Scorecard is a quiz on the company website that reports back by email and routes leads.", "built": ["React quiz interface.", "FastAPI validation.", "Automated email reports.", "Lead routing."], "role": "AI SOFTWARE ENGINEER INTERN", "impact": null, "stats": null, "facts": ["REACT QUIZ", "FASTAPI VALIDATION", "EMAIL REPORTS + LEAD ROUTING"], "stack": ["React", "FastAPI"], "linkNote": null}];
projects.forEach((p, i) => (p.case = cases[i]));

const N = projects.length;
const HOLD = 0.88; // share of the drum's scroll used for turning; the rest holds the last card
const FOCUS = 6.6; // camera -> focused card
const DRUM_Z = 1; // drum axis sits just behind the camera
const DRUM_R = FOCUS + DRUM_Z;
const STEP = 0.6; // angle between cards on the drum (rad): wide enough that big cards never touch
const CARD_W = 5.0; // world units; ~65% of a desktop screen, with room above and below
const PX_W = 1280, PX_H = 800; // the card's HTML size; scaled into the world
const CARD_H = (CARD_W * PX_H) / PX_W;

const esc = (t) => String(t).replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[m]);
// a button label in React Bits Pill Nav markup (style.css .pill): the rising fill, the label, and the copy that rolls in
const pill = (label) => `<span class="pill__fill" aria-hidden="true"></span><span class="pill__face">${label}</span><span class="pill__alt" aria-hidden="true">${label}</span>`;
// "#rrggbb" -> "h s l" for Border Glow's glowColor (kept bright so it reads as light)
function hsl(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return `${Math.round((h * 60 + 360) % 360)} ${d ? 90 : 0} 72`;
}
const tint = (hex, k) => "#" + [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16); return Math.round(v + (255 - v) * k).toString(16).padStart(2, "0"); }).join("");

// ---- Border Glow (React Bits): same CSS variables the component builds ----
function borderGlowVars(p) {
  const [h, s, l] = hsl(p.color).split(" ");
  const vars = { "--card-bg": "#121214", "--edge-sensitivity": 30, "--border-radius": "26px", "--glow-padding": "40px", "--cone-spread": 25, "--fill-opacity": 0.5 };
  ["", "-60", "-50", "-40", "-30", "-20", "-10"].forEach((k, i) => (vars[`--glow-color${k}`] = `hsl(${h}deg ${s}% ${l}% / ${[100, 60, 50, 40, 30, 20, 10][i]}%)`));
  const colors = [tint(p.color, 0.35), tint(p.color, 0.6), p.color];
  const pos = ["80% 55%", "69% 34%", "8% 6%", "41% 38%", "86% 85%", "82% 18%", "51% 4%"], map = [0, 1, 2, 0, 1, 2, 1];
  ["one", "two", "three", "four", "five", "six", "seven"].forEach((k, i) => (vars[`--gradient-${k}`] = `radial-gradient(at ${pos[i]}, ${colors[map[i]]} 0px, transparent 50%)`));
  vars["--gradient-base"] = `linear-gradient(${colors[0]} 0 100%)`;
  return Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(";");
}

// Each card gets its own copy of the logo's gradient/clip ids: shared ids all resolve to the first card's copy,
// which the browser may not have painted yet (that's what made card 3's logo show up late)
const logoSVG = (i) => (document.getElementById("praveg-logo")?.innerHTML ?? "").replace(/(paint\d_linear_763_1493|praveg-face)/g, `$1-${i}`);

function cardHTML(p, i) {
  const buttons = [p.noCase ? "" : `<button type="button" class="dc__btn dc__btn--solid pill" data-case="${i}">${pill("CASE STUDY →")}</button>`,
    ...p.links.map(([l, u], n) => `<a class="dc__btn pill${p.noCase && !n ? " dc__btn--solid" : ""}" href="${esc(u)}" target="_blank" rel="noopener">${pill(`${esc(l)} ↗`)}</a>`)].join("");
  return `
    <div class="border-glow-card" style="${borderGlowVars(p)}">
      <span class="edge-light"></span>
      <div class="border-glow-inner dc" style="--c:${p.color}">
        <div class="dc__pic"><img src="${p.img}" alt="" draggable="false"></div>
        <div class="dc__body">
          <div class="dc__top"><span class="dc__n">${i + 1}</span><span class="dc__of">/ ${N}</span><span class="dc__k">${esc(p.tag)}</span></div>
          <h3 class="dc__t">${esc(p.title)}${p.logo ? `<span class="dc__logo" aria-hidden="true">${logoSVG(i)}</span>` : ""}</h3>
          <p class="dc__note">${esc(p.note)}</p>
          <p class="dc__d">${esc(p.blurb)}</p>
          <ul class="dc__tags">${p.stack.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
          <div class="dc__btns">${buttons}</div>
        </div>
        <span class="dc__glare"></span>
      </div>
    </div>`;
}

function initWork(section, { reduced, lenis, openCase }) {
  const stage = section.querySelector(".work-3d");
  const renderer = new CSS3DRenderer();
  stage.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);

  const cards = projects.map((p, i) => {
    const el = document.createElement("div");
    el.className = "dcard";
    el.style.width = PX_W + "px";
    el.style.height = PX_H + "px";
    el.innerHTML = `<div class="tc">${cardHTML(p, i)}</div>`; // Tilted Card wraps Border Glow
    el.querySelector("[data-case]")?.addEventListener("click", () => openCase(i));
    const obj = new CSS3DObject(el);
    obj.scale.setScalar(CARD_W / PX_W);
    obj.userData = { el, tilt: el.querySelector(".tc"), glow: el.querySelector(".border-glow-card"),
      s: { rx: 0, ry: 0, sc: 1, vrx: 0, vry: 0, vsc: 0 }, aim: { rx: 0, ry: 0, sc: 1 } };
    scene.add(obj);
    return obj;
  });

  let spread = 1;
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    spread = Math.min(1, camera.aspect / 1.4);
    camera.position.z = Math.max(0, (CARD_W * 1.12) / (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect) - FOCUS);
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener("resize", resize);

  // ----- scroll: one card per stretch, snapping through Lenis -----
  let target = 0, current = 0, active = -1, visible = false;
  const trigger = ScrollTrigger.create({
    trigger: section, start: "top top", end: "bottom bottom",
    // the cards are spread over the first 88% of the scroll; the rest holds the last card fully in place, so it
    // has arrived and settled before the section scrolls away
    onUpdate: (st) => (target = Math.min(1, st.progress / HOLD) * (N - 1)),
  }); // (drawing is gated by the IntersectionObserver below: the trigger turns inactive at its very last pixel,
      //  which froze the drum half-turned on card 6)
  const cardY = (i) => trigger.start + (trigger.end - trigger.start) * HOLD * (i / (N - 1));
  let snapTimer;
  lenis?.on("scroll", () => {
    clearTimeout(snapTimer);
    snapTimer = setTimeout(() => {
      if (trigger.progress <= 0 || trigger.progress >= 1) return;
      if (trigger.progress >= HOLD) return; // in the hold after the last card: let the page move on
      const at = (trigger.progress / HOLD) * (N - 1), dir = lenis.direction || 0;
      const y = cardY(Math.max(0, Math.min(N - 1, dir > 0 ? Math.ceil(at - 0.15) : dir < 0 ? Math.floor(at + 0.15) : Math.round(at))));
      if (Math.abs(scrollY - y) > 2) lenis.scrollTo(y, { duration: 0.9 });
    }, 160);
  });
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(section);

  // Each card's place is a function of its distance d from focus, along a direction of its own: it arrives from
  // one random side and leaves toward another, and both are re-rolled whenever it's out of sight, so you can't
  // guess where the next card will come from (or where a card will reappear if you scroll back). Whatever the
  // direction, the card curves in on the drum, leans back (never past ~70deg) and fades before it could overlap.
  // a random direction at least 100deg away from `avoid`, so a card arriving never shares a path with the
  // card leaving at the same moment (they'd cross mid-turn)
  const roll = (avoid) => {
    for (let k = 0; k < 20; k++) {
      const t = Math.random() * Math.PI * 2;
      if (avoid === undefined || Math.abs(Math.atan2(Math.sin(t - avoid), Math.cos(t - avoid))) > 1.75) return t;
    }
    return avoid + Math.PI;
  };
  cards.forEach((o) => Object.assign(o.userData, { inDir: roll(), outDir: roll() }));
  cards.forEach((o, i) => { if (i) o.userData.inDir = roll(cards[i - 1].userData.outDir); });
  function place(o, d) {
    const u = o.userData, i = cards.indexOf(o);
    const op = Math.min(1, Math.max(0, (1.7 - Math.abs(d)) * 2.5));
    if (op <= 0.001) { // out of sight: pick new directions for next time, clear of its neighbours' paths
      u.inDir = roll(cards[i - 1]?.userData.outDir);
      u.outDir = roll(cards[i + 1]?.userData.inDir);
    }
    const th = d > 0 ? u.inDir : u.outDir, cx = Math.cos(th), cy = Math.sin(th);
    const a = Math.abs(d) * STEP * 1.07, r = DRUM_R * Math.sin(a);
    // the card is wider than tall, so sideways paths travel further to clear the focused card
    o.position.set(cx * r * 1.7 * spread, cy * r, DRUM_Z - DRUM_R * Math.cos(a));
    const lean = Math.min(1.22, a * 2.3); // tip its outer edge away from you
    o.rotation.set(cy * lean, -cx * lean, Math.sin(th * 2) * a * 0.35);
    u.el.style.opacity = op.toFixed(3);
    o.visible = op > 0.001;
  }

  // the camera leans a touch toward the pointer, so the drum feels like a physical object
  const look = { x: 0, y: 0 };
  const fine = matchMedia("(pointer: fine)").matches;
  if (!reduced && fine) addEventListener("pointermove", (e) => { look.x = (e.clientX / innerWidth) * 2 - 1; look.y = (e.clientY / innerHeight) * 2 - 1; });

  // ----- Tilted Card + Border Glow on the focused card -----
  const AMP = 12, SCALE = 1.05; // Tilted Card defaults: rotateAmplitude 12, scaleOnHover 1.05
  cards.forEach((o) => {
    const { el, tilt, glow, aim } = o.userData;
    el.addEventListener("pointermove", (e) => {
      if (reduced || !fine) return;
      const r = tilt.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top, cx = r.width / 2, cy = r.height / 2, dx = x - cx, dy = y - cy;
      // Tilted Card: lean toward the cursor, lift, glare where it points
      aim.rx = (-dy / cy) * AMP; aim.ry = (dx / cx) * AMP; aim.sc = SCALE;
      tilt.style.setProperty("--gx", `${(x / r.width) * 100}%`);
      tilt.style.setProperty("--gy", `${(y / r.height) * 100}%`);
      tilt.classList.add("is-hover");
      // Border Glow: edge proximity + cursor angle, exactly as the component computes them
      const kx = dx ? cx / Math.abs(dx) : Infinity, ky = dy ? cy / Math.abs(dy) : Infinity;
      const edge = Math.min(Math.max(1 / Math.min(kx, ky), 0), 1);
      let ang = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
      if (ang < 0) ang += 360;
      glow.style.setProperty("--edge-proximity", (edge * 100).toFixed(3));
      glow.style.setProperty("--cursor-angle", `${ang.toFixed(3)}deg`);
    });
    el.addEventListener("pointerleave", () => { aim.rx = aim.ry = 0; aim.sc = 1; tilt.classList.remove("is-hover"); });
  });
  // Tilted Card's spring (damped harmonic step, sub-stepped like the component)
  const spring = (s, key, target, dt, omega = 9, zeta = 0.72) => {
    const v = "v" + key, n = Math.max(1, Math.ceil(dt / (1 / 240))), h = dt / n;
    for (let k = 0; k < n; k++) { s[v] += (omega * omega * (target - s[key]) - 2 * zeta * omega * s[v]) * h; s[key] += s[v] * h; }
  };

  const clock = new THREE.Clock();
  function frame() {
    requestAnimationFrame(frame);
    if (!visible || document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.1);
    current += (target - current) * (reduced ? 1 : 1 - Math.exp(-dt * 6));
    const ease = 1 - Math.exp(-dt * 3);
    camera.rotation.y += (-look.x * 0.045 - camera.rotation.y) * ease;
    camera.rotation.x += (-look.y * 0.03 - camera.rotation.x) * ease;
    const a = Math.round(current);
    if (a !== active) active = a;
    cards.forEach((o, i) => {
      place(o, i - current);
      const { el, tilt, s, aim } = o.userData;
      const on = i === active && Math.abs(i - current) < 0.08;
      const pe = on ? "auto" : "none"; if (el.style.pointerEvents !== pe) el.style.pointerEvents = pe;
      if (!on) { aim.rx = aim.ry = 0; aim.sc = 1; }
      spring(s, "rx", aim.rx, dt); spring(s, "ry", aim.ry, dt); spring(s, "sc", aim.sc, dt);
      // only touch the styles when the tilt actually changed: re-setting them each frame re-painted every card's
      // shadows (they're driven by these variables) even while nothing moved
      const key = `${s.rx.toFixed(2)} ${s.ry.toFixed(2)} ${s.sc.toFixed(3)}`;
      if (key === o.userData.lastTilt) return;
      o.userData.lastTilt = key;
      tilt.style.transform = `perspective(1600px) rotateX(${s.rx.toFixed(3)}deg) rotateY(${s.ry.toFixed(3)}deg) scale(${s.sc.toFixed(4)})`;
      // feeds the buttons' 3D float (style.css): they ride above the card and shift with the tilt
      tilt.style.setProperty("--rx", s.rx.toFixed(3)); tilt.style.setProperty("--ry", s.ry.toFixed(3));
      tilt.style.setProperty("--hover", Math.max(0, (s.sc - 1) / (SCALE - 1)).toFixed(3));
    });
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
  // the case study: a full-screen panel. A top bar (count, prev/next, close, reading progress), a hero in the
  // project's colour, then Before → After, the problem, what was built, the stack, links, and the next case.
  const order = projects.map((p, i) => i).filter((i) => !projects[i].noCase);
  const body = dlg.querySelector(".case__body"), bar = dlg.querySelector(".case__progress");
  const two = (n) => String(n).padStart(2, "0");
  let at = 0;
  const status = (p) => /IN PROGRESS/.test(p.note) ? "In progress" : p.links.some(([l]) => l === "LIVE DEMO") ? "Live demo" : "Shipped";
  const label = (t) => `<p class="case__label"><span aria-hidden="true"></span>${t}</p>`;
  const openCase = (i) => {
    const p = projects[i], c = p.case, k = order.indexOf(i), next = projects[order[(k + 1) % order.length]];
    at = k;
    dlg.style.cssText = borderGlowVars(p); // Border Glow's colours (as on the contact tiles), inherited by the cards
    dlg.style.setProperty("--cc", p.color);
    dlg.style.setProperty("--cc-soft", tint(p.color, 0.35));
    dlg.querySelector(".case__n").textContent = two(k + 1);
    dlg.querySelector(".case__of").textContent = two(order.length);
    const meta = [["Role", c.role], ["Where", p.note], ["Status", status(p)], ["Stack", `${c.stack.length} tools`]];
    const impact = (c.impact || []).map((x) => `
      <div class="case__ba">
        <div class="case__ba-nums">
          <div class="case__ba-was"><small>Before</small><b data-num="${x.before}">${x.before}</b><i>${esc(x.unit)}</i></div>
          <span class="case__ba-arrow" aria-hidden="true">→</span>
          <div class="case__ba-now"><small>After</small><b data-num="${x.after}">${x.after}</b><i>${esc(x.unit)}</i></div>
          <span class="case__ba-delta" data-num="+${x.after - x.before} pts">+${x.after - x.before} pts</span>
        </div>
        <p class="case__ba-label">${esc(x.label)}</p>
        <div class="case__bars">
          <span>Before</span><div class="case__track"><i style="--v:${x.before / 100}"></i></div><em data-num="${x.before}${esc(x.unit)}">${x.before}${esc(x.unit)}</em>
          <span>After</span><div class="case__track is-now"><i style="--v:${x.after / 100}"></i></div><em data-num="${x.after}${esc(x.unit)}">${x.after}${esc(x.unit)}</em>
        </div>
      </div>`).join("");
    const tiles = [...(c.stats || []).map(([v, l]) => `<div class="case__tile border-glow-card"><span class="edge-light" aria-hidden="true"></span><b data-num="${esc(v)}">${esc(v)}</b><span>${esc(l)}</span></div>`),
      ...(c.facts || []).map((f) => `<div class="case__tile is-fact border-glow-card"><span class="edge-light" aria-hidden="true"></span><i class="case__dot" aria-hidden="true"></i><span>${esc(f)}</span></div>`)].join("");
    body.innerHTML = `
      <header class="case__hero">
        <p class="case__tag" data-num="${two(k + 1)} — ${esc(p.tag)}">${two(k + 1)} — ${esc(p.tag)}</p>
        <h2 class="case__t">${esc(p.title)}</h2>
        <p class="case__lead">${esc(p.blurb)}</p>
        <dl class="case__meta">${meta.map(([d, v]) => `<div><dt>${d}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
      </header>
      ${impact || tiles ? `<section class="case__sec">${impact ? label("Before → After") + impact : label("At a glance")}${tiles ? `<div class="case__tiles">${tiles}</div>` : ""}</section>` : ""}
      <section class="case__sec">${label("The problem")}<p class="case__prose">${esc(c.context)}</p></section>
      <section class="case__sec">${label(c.role === "PERSONAL PROJECT" ? "What Akhil is building" : "What Akhil built")}
        <ol class="case__built">${c.built.map((b, n) => `<li class="border-glow-card"><span class="edge-light" aria-hidden="true"></span><span data-num="${two(n + 1)}">${two(n + 1)}</span><p>${esc(b)}</p></li>`).join("")}</ol></section>
      <section class="case__sec">${label("Stack")}<ul class="case__stack">${c.stack.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></section>
      ${p.links.length || c.linkNote ? `<section class="case__sec">${label("Links")}
        ${p.links.length ? `<div class="case__links">${p.links.map(([l, u]) => `<a class="pill" href="${esc(u)}" target="_blank" rel="noopener">${pill(`${esc(l)} ↗`)}</a>`).join("")}</div>` : ""}
        ${c.linkNote ? `<p class="case__note">${esc(c.linkNote)}</p>` : ""}</section>` : ""}
      <button type="button" class="case__next border-glow-card" data-step="1" style="--nc:${next.color}"><span class="edge-light" aria-hidden="true"></span><span class="case__next-fill" aria-hidden="true"></span>
        <small>Next case · ${two(((k + 1) % order.length) + 1)}</small><strong>${esc(next.title)}</strong><span class="case__next-arrow" aria-hidden="true">→</span>
      </button>`;
    body.scrollTop = 0;
    bar.style.transform = "scaleX(0)";
    if (!dlg.open) { lenis?.stop(); dlg.showModal(); }
    reveal();
  };
  // entrance: hero lines rise in; each section, its bars and counters play as it scrolls into the panel
  let io;
  function reveal() {
    io?.disconnect();
    const secs = body.querySelectorAll(".case__hero > *, .case__sec, .case__next");
    if (reduced || !window.gsap) { secs.forEach((s) => s.classList.add("is-in")); return; }
    body.querySelectorAll(".case__hero [data-num]").forEach((el) => countUp(el));
    gsap.fromTo(body.querySelectorAll(".case__hero > *"), { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.05, ease: "expo.out", clearProps: "transform" });
    io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      e.target.classList.add("is-in");
      if (e.target.matches(".case__ba, .case__tile, .case__built li")) e.target.querySelectorAll("[data-num]").forEach(countUp);
    }), { root: body, threshold: 0.05 }); // plays as soon as each piece starts to come on screen
    // sections fade in; each block of numbers counts up when it itself appears (not when its section does)
    body.querySelectorAll(".case__sec, .case__next, .case__ba, .case__tile, .case__built li").forEach((s) => io.observe(s));
  }
  // each number rises out of a blur and counts up from 0: the same animation as before, just quick, so it lands in
  // about a second and nobody waits for the final value
  function countUp(el) {
    const end = el.dataset.num, o = { t: 0 };
    gsap.fromTo(el, { yPercent: 40, opacity: 0, filter: "blur(6px)" }, { yPercent: 0, opacity: 1, filter: "blur(0px)", duration: 0.5, ease: "expo.out", clearProps: "filter,transform" });
    gsap.to(o, { t: 1, duration: 0.9, ease: "power3.out", onUpdate: () => {
      el.textContent = end.replace(/\d+/g, (d) => String(Math.round(+d * o.t)).padStart(d.length, "0"));
    } });
  }
  // Border Glow: the border lights up in a cone toward the pointer (same maths as the contact tiles)
  body.addEventListener("pointermove", (e) => {
    const c = e.target.closest?.(".border-glow-card");
    if (!c) return;
    const r = c.getBoundingClientRect(), cx = r.width / 2, cy = r.height / 2, dx = e.clientX - r.left - cx, dy = e.clientY - r.top - cy;
    const kx = dx ? cx / Math.abs(dx) : Infinity, ky = dy ? cy / Math.abs(dy) : Infinity;
    let ang = Math.atan2(dy, dx) * (180 / Math.PI) + 90; if (ang < 0) ang += 360;
    c.style.setProperty("--edge-proximity", (Math.min(Math.max(1 / Math.min(kx, ky), 0), 1) * 100).toFixed(2));
    c.style.setProperty("--cursor-angle", `${ang.toFixed(2)}deg`);
  });
  body.addEventListener("scroll", () => {
    const m = body.scrollHeight - body.clientHeight;
    bar.style.transform = `scaleX(${m > 0 ? body.scrollTop / m : 1})`;
  }, { passive: true });
  dlg.addEventListener("click", (e) => {
    const s = e.target.closest("[data-step]");
    if (s) openCase(order[(at + +s.dataset.step + order.length) % order.length]);
  });
  dlg.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") openCase(order[(at + (e.key === "ArrowRight" ? 1 : -1) + order.length) % order.length]);
  });
  dlg.addEventListener("close", () => lenis?.start());
  const start = () => initWork(section, {
    reduced, lenis, openCase,
    scrollTo: (y) => (lenis ? lenis.scrollTo(y, { duration: 1 }) : scrollTo({ top: y, behavior: "smooth" })),
  });
  start();
}
